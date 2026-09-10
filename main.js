const { app, BrowserWindow, ipcMain, safeStorage, dialog, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const log = require('electron-log');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const forge = require('node-forge');
const { machineIdSync } = require('node-machine-id');
const { parseStringPromise, processors } = require('xml2js');

const iconv = require('iconv-lite');

// --- KONFIGURACJA I ŚCIEŻKI ---
const configPath = path.join(app.getPath('userData'), 'config.json');
const PUBLIC_KEY_PATH = path.join(__dirname, 'publicKey.pem');
const BASE_URL = "https://api.ksef.mf.gov.pl/v2";
const HWID = machineIdSync();
const historyPath = path.join(app.getPath('userData'), 'history.json');

const { InvoiceCache } = require('./invoice-cache');
const invoiceCachePath = path.join(app.getPath('userData'), 'invoice-cache.db');
const invoiceCache = new InvoiceCache(invoiceCachePath);
const PAGE_SIZE = 250;
const CACHE_SYNC_TTL_MS = 60 * 60 * 1000;
const INITIAL_INCREMENTAL_LOOKBACK_MS = 6 * 60 * 60 * 1000;
const CACHE_RETENTION_DAYS = 180;
const activeBackgroundSyncs = new Set();
const backgroundSyncTimers = new Map();


let mainWindow;

// --- FUNKCJA OTWIERAJĄCA OKNO ---
function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        },
        autoHideMenuBar: true
    });

    mainWindow.loadFile('index.html');

    // --- MECHANIZM AUTO-AKTUALIZACJI ---
    mainWindow.once('ready-to-show', () => {
        // Uruchamiamy automatyczne sprawdzanie tylko na systemie Windows
        if (process.platform === 'win32') {
            try {
                const { autoUpdater } = require('electron-updater');
                console.log("[AutoUpdater] Sprawdzanie dostępności nowych aktualizacji...");
                autoUpdater.checkForUpdatesAndNotify();
            } catch (error) {
                console.error("[AutoUpdater] Błąd podczas sprawdzania aktualizacji:", error);
            }
        }
    });
}

// --- POMOCNICZE ---
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function isKsefRateLimitError(error) {
    const status = error?.response?.status;
    const message =
        error?.response?.data?.status?.description ||
        error?.response?.data?.message ||
        error?.message ||
        '';

    const msg = String(message).toLowerCase();

    return (
        status === 429 ||
        msg.includes('przekroczono limit zapytań') ||
        msg.includes('too many requests') ||
        msg.includes('rate limit')
    );
}

function getRetryDelayMs(attempt = 0) {
    const delays = [10000, 20000, 30000, 60000, 120000];
    return delays[Math.min(attempt, delays.length - 1)];
}

function sendToRenderer(event, channel, payload) {
    try {
        if (event?.sender && !event.sender.isDestroyed()) {
            event.sender.send(channel, payload);
        } else if (mainWindow?.webContents && !mainWindow.webContents.isDestroyed()) {
            mainWindow.webContents.send(channel, payload);
        }
    } catch (e) {
        console.error(`Nie udało się wysłać eventu ${channel}:`, e.message);
    }
}

// --- ZARZĄDZANIE SESJĄ KSeF ---
let activeKsefSession = {
    accessToken: null,
    expiresAt: 0,
    nip: null
};

async function getValidAccessToken() {
    const NOW = Date.now();

    // 1. Bezpieczne wczytanie konfiguracji
    let config;
    try {
        const fileData = fs.readFileSync(configPath, 'utf8');
        config = JSON.parse(fileData);
    } catch (err) {
        throw new Error("Nie udało się odczytać pliku konfiguracji. Sprawdź, czy plik istnieje.");
    }

    // 2. Wybór aktywnego konta
    let activeAccount = null;
    if (config.accounts && Array.isArray(config.accounts) && config.accounts.length > 0) {
        const idx = config.activeAccountIndex || 0;
        activeAccount = config.accounts[idx];
    } else if (config.nip && config.token) {
        activeAccount = config; // Fallback dla starego formatu
    }

    if (!activeAccount || !activeAccount.nip || !activeAccount.token) {
        throw new Error("Brak skonfigurowanego konta lub tokenu KSeF.");
    }

    const NIP = activeAccount.nip.replace(/[^0-9]/g, '');

    // 3. Sprawdzenie istniejącej sesji w pamięci RAM
    if (
        activeKsefSession.accessToken &&
        activeKsefSession.nip === NIP &&
        activeKsefSession.expiresAt > NOW + (5 * 60 * 1000) // Bufor 5 minut przed wygaśnięciem
    ) {
        return activeKsefSession.accessToken;
    }

    // 4. Deszyfrowanie tokenu autoryzacyjnego (Klucza stałego)
    let plainAuthToken;
    try {
        if (!safeStorage.isEncryptionAvailable()) {
            throw new Error("Szyfrowanie systemowe (safeStorage) jest niedostępne.");
        }
        const buffer = Buffer.from(activeAccount.token, 'base64');
        plainAuthToken = safeStorage.decryptString(buffer);
    } catch (err) {
        throw new Error("Błąd deszyfrowania tokenu. Prawdopodobnie klucz został zapisany przez innego użytkownika lub na innym komputerze.");
    }

    // 5. KSeF Handshake: Krok 1 - Challenge
    const chalRes = await axios.post(`${BASE_URL}/auth/challenge`, {
        contextIdentifier: { type: 'Nip', value: NIP }
    });

    // 6. KSeF Handshake: Krok 2 - Szyfrowanie tokenu (używając timestampu z MF)
    const encryptedToken = encryptToken(plainAuthToken, chalRes.data.timestampMs);

    // 7. KSeF Handshake: Krok 3 - Inicjalizacja sesji (InitToken)
    const authRes = await axios.post(`${BASE_URL}/auth/ksef-token`, {
        challenge: chalRes.data.challenge,
        contextIdentifier: { type: 'Nip', value: NIP },
        encryptedToken: encryptedToken
    });

    const { referenceNumber } = authRes.data;
    const authToken = authRes.data.authenticationToken.token;

    // 8. KSeF Handshake: Krok 4 - Polling (czekanie aż MF otworzy sesję)
    let isReady = false;
    for (let i = 0; i < 15; i++) {
        await sleep(1000);
        const st = await axios.get(`${BASE_URL}/auth/${referenceNumber}`, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });

        // MF zwraca status 200 w kodzie odpowiedzi lub w polu processingCode
        if (st.status === 200 && (st.data.status?.code === 200 || st.data.processingCode === 200)) {
            isReady = true;
            break;
        }

        if (st.data.processingCode === 405) {
            throw new Error("MF: Sesja odrzucona (Błędny token lub brak uprawnień).");
        }
    }

    if (!isReady) {
        throw new Error("Ministerstwo Finansów: Przekroczono czas oczekiwania na otwarcie sesji.");
    }

    // 9. KSeF Handshake: Krok 5 - Redeem (wymiana na ostateczny Access Token)
    const redRes = await axios.post(`${BASE_URL}/auth/token/redeem`, {}, {
        headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json'
        }
    });

    const newAccessToken = redRes.data.accessToken.token;

    // 10. Zapisanie nowej sesji do pamięci podręcznej (RAM)
    activeKsefSession.accessToken = newAccessToken;
    activeKsefSession.expiresAt = NOW + (100 * 60 * 1000); // Sesje MF trwają zazwyczaj ok. 2h
    activeKsefSession.nip = NIP;

    return newAccessToken;
}

function encryptToken(token, timestamp) {
    if (!fs.existsSync(PUBLIC_KEY_PATH)) throw new Error(`Brak klucza publicznego w ${PUBLIC_KEY_PATH}`);
    const pem = fs.readFileSync(PUBLIC_KEY_PATH, 'utf8');
    let publicKey;
    if (pem.includes('BEGIN CERTIFICATE')) {
        publicKey = forge.pki.certificateFromPem(pem).publicKey;
    } else {
        publicKey = forge.pki.publicKeyFromPem(pem);
    }
    const message = `${token}|${timestamp}`;
    const encrypted = publicKey.encrypt(message, 'RSA-OAEP', {
        md: forge.md.sha256.create(),
        mgf1: { md: forge.md.sha256.create() }
    });
    return forge.util.encode64(encrypted);
}

function scheduleBackgroundSyncIfNeeded(event, params) {
    const { syncKey, attempt = 0 } = params;

    if (activeBackgroundSyncs.has(syncKey) || backgroundSyncTimers.has(syncKey)) {
        return;
    }

    activeBackgroundSyncs.add(syncKey);

    fetchAndCacheInBackgroundWithRetry(event, {
        ...params,
        attempt
    }).catch(err => {
        console.error("Błąd synchronizacji w tle:", err);

        activeBackgroundSyncs.delete(syncKey);
        backgroundSyncTimers.delete(syncKey);

        sendToRenderer(event, 'invoice-sync-status', {
            syncKey,
            status: 'error',
            error: err.message || 'Nieznany błąd synchronizacji'
        });
    });
}

async function fetchAndCacheInBackgroundWithRetry(event, {
    accessToken,
    accountNip,
    subjectType,
    filters,
    fromIso,
    toIso,
    syncKey,
    attempt = 0
}) {
    try {
        sendToRenderer(event, 'invoice-sync-status', {
            syncKey,
            status: 'running',
            retryInMs: 0,
            message: 'Pobieranie faktur z KSeF...'
        });

        if (!accessToken) {
            accessToken = await getValidAccessToken();
        }

        await fetchAndCacheInBackground(event, {
            accessToken,
            accountNip,
            subjectType,
            filters,
            fromIso,
            toIso,
            syncKey
        });

        activeBackgroundSyncs.delete(syncKey);
        backgroundSyncTimers.delete(syncKey);

        sendToRenderer(event, 'invoice-sync-status', {
            syncKey,
            status: 'completed',
            retryInMs: 0,
            message: 'Synchronizacja zakończona.'
        });

        sendToRenderer(event, 'invoice-sync-refresh-needed', { syncKey });

    } catch (error) {
        activeBackgroundSyncs.delete(syncKey);

        if (isKsefRateLimitError(error)) {
            const retryInMs = getRetryDelayMs(attempt);

            sendToRenderer(event, 'invoice-sync-status', {
                syncKey,
                status: 'waiting_for_retry',
                retryInMs,
                message: 'Oczekiwanie na możliwość pobrania pozostałych faktur z KSeF...'
            });

            const timer = setTimeout(() => {
                backgroundSyncTimers.delete(syncKey);

                scheduleBackgroundSyncIfNeeded(event, {
                    accessToken: null,
                    accountNip,
                    subjectType,
                    filters,
                    fromIso,
                    toIso,
                    syncKey,
                    attempt: attempt + 1
                });
            }, retryInMs);

            backgroundSyncTimers.set(syncKey, timer);
            return;
        }

        backgroundSyncTimers.delete(syncKey);

        sendToRenderer(event, 'invoice-sync-status', {
            syncKey,
            status: 'error',
            retryInMs: 0,
            message: error.message || 'Błąd synchronizacji'
        });

        throw error;
    }
}

async function fetchAndCacheInBackground(event, params) {
    const { accessToken, accountNip, subjectType, filters, fromIso, toIso, syncKey } = params;

    const requestData = buildMetadataRequest(filters, subjectType, fromIso, toIso);
    const fetchFull = shouldFetchFullRange(filters);

    let pageOffset = 0;
    let pagesFetched = 0;
    let complete = false;
    let anyTruncated = false;
    let totalFetchedInRun = 0;

    while (true) {
        const data = await fetchInvoiceMetadataPage({
            accessToken,
            requestData,
            pageOffset,
            pageSize: 250,
            sortOrder: 'Desc'
        });

        const invoices = data.invoices || [];

        if (invoices.length > 0) {
            invoiceCache.upsertInvoices(accountNip, subjectType, invoices);
            totalFetchedInRun += invoices.length;

            const isSales = subjectType === 'Subject1' || subjectType === 'Sales';

            let mappedInvoices = invoices.map(inv => {
                const contractorName = isSales
                    ? (inv.subjectTo?.issuedToName || inv.seller?.name)
                    : (inv.subjectBy?.issuedByName || inv.seller?.name);

                const contractorNip = isSales
                    ? (inv.subjectTo?.issuedToTaxNumber || inv.seller?.nip)
                    : (inv.subjectBy?.issuedByTaxNumber || inv.seller?.nip);

                const net = inv.net || inv.netAmount || 0;
                const gross = inv.gross || inv.grossAmount || (net + (inv.vat || 0)) || 0;

                return {
                    ksefReferenceNumber: inv.ksefReferenceNumber || inv.ksefNumber || '-',
                    issueDate: inv.issueDate || '-',
                    invoicingDate: inv.invoicingDate || '-',
                    net: Number(net),
                    gross: Number(gross),
                    sellerName: contractorName || 'Nieznany',
                    sellerNip: contractorNip || '---',
                    invoiceNumber: inv.invoiceReferenceNumber || inv.invoiceNumber || '-',
                    type: inv.invoiceType || 'VAT',
                    hasThirdParty: Array.isArray(inv.thirdSubjects) && inv.thirdSubjects.length > 0
                };
            });

            const shouldEnrichFromXml = isSales && mappedInvoices
                .slice(0, 100)
                .some(inv => normalizeNip(inv.sellerNip) === accountNip);

            if (shouldEnrichFromXml) {
                mappedInvoices = await enrichSalesInvoiceContractorsFromXml(mappedInvoices, {
                    accessToken,
                    accountNip,
                    subjectType
                });
            }

            sendToRenderer(event, 'invoices-background-chunk', { newInvoices: mappedInvoices });
        }

        sendToRenderer(event, 'invoice-sync-status', {
            syncKey,
            status: 'running',
            retryInMs: 0,
            fetchedInRun: totalFetchedInRun,
            message: 'Pobieranie faktur z KSeF...'
        });

        pagesFetched += 1;
        anyTruncated = anyTruncated || !!data.isTruncated;

        if (!data.hasMore && !data.isTruncated) {
            complete = true;
            break;
        }

        if (!fetchFull) break;
        if (pagesFetched >= 100) break;
        if (data.isTruncated) break;

        pageOffset += 1;
        await sleep(1000);
    }

    if (complete) {
        invoiceCache.markRangeCovered(accountNip, subjectType, 'Invoicing', fromIso, toIso);
    }

    sendToRenderer(event, 'invoices-background-complete', {
        isTruncated: anyTruncated,
        message: complete ? null : (anyTruncated ? 'Wynik ucięty przez KSeF.' : 'Pobrano tylko część wyników.')
    });

    activeBackgroundSyncs.delete(syncKey);
}

function clearKsefSession() {
    activeKsefSession.accessToken = null;
    activeKsefSession.expiresAt = 0;
    activeKsefSession.nip = null;
}

// --- HANDLERY SYSTEMOWE (LICENCJA I DANE) ---

ipcMain.handle('activate-license', async (event, licenseKey) => {
    try {
        const response = await axios.post('https://ksef-manager-gamma.vercel.app//api/license/activate', {
            licenseKey,
            hwid: HWID
        });
        if (response.data.success) {
            let config = fs.existsSync(configPath) ? JSON.parse(fs.readFileSync(configPath)) : {};
            config.licenseKey = licenseKey;
            fs.writeFileSync(configPath, JSON.stringify(config));
        }
        return { success: true, data: response.data };
    } catch (error) {
        return { success: false, error: error.response?.data?.error || "Błąd serwera" };
    }
});

ipcMain.handle('check-auto-login', async () => {
    try {
        if (!fs.existsSync(configPath)) return { success: false };
        const config = JSON.parse(fs.readFileSync(configPath));
        if (!config.licenseKey) return { success: false };

        const res = await axios.post('https://ksef-manager-gamma.vercel.app//api/license/verify', {
            licenseKey: config.licenseKey,
            hwid: HWID
        });

        return { success: res.data.success };
    } catch (e) {
        return { success: false };
    }
});

ipcMain.on('print-to-pdf', async (event, data) => {
    // Tworzymy niewidoczne okno, które posłuży nam jako "drukarka"
    let printWindow = new BrowserWindow({
        show: false,
        webPreferences: { nodeIntegration: false }
    });

    // Ładujemy wygenerowany przed chwilą kod HTML z KSeF-a
    await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(data.html)}`);

    try {
        // Electron generuje z tego prawdziwego PDF-a
        const pdfBuffer = await printWindow.webContents.printToPDF({
            printBackground: true,
            pageSize: 'A4',
            margin: { top: 0, bottom: 0, left: 0, right: 0 }
        });

        // Pytamy użytkownika, gdzie chce zapisać plik
        const { filePath } = await dialog.showSaveDialog({
            title: 'Zapisz fakturę KSeF',
            defaultPath: `Faktura_${data.ksefNumber}.pdf`,
            filters: [{ name: 'Pliki PDF', extensions: ['pdf'] }]
        });

        if (filePath) {
            fs.writeFileSync(filePath, pdfBuffer);
            shell.openPath(filePath).catch(err => {
                console.error("Nie udało się otworzyć pliku:", err);
            });
        }
    } catch (error) {
        console.error('Błąd podczas drukowania do PDF:', error);
    } finally {
        // Sprzątamy po sobie zamykając ukryte okno
        printWindow.close();
    }
});

ipcMain.handle('print-ksef-html', async (event, data) => {
    let printWindow = new BrowserWindow({
        show: false,
        webPreferences: { nodeIntegration: false }
    });

    try {
        await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(data.html)}`);

        return await new Promise((resolve) => {
            printWindow.webContents.print({
                silent: false,
                printBackground: true,
                pageSize: 'A4'
            }, (success, failureReason) => {
                resolve({
                    success,
                    error: success ? null : failureReason || 'Nie udało się wydrukować faktury.'
                });
            });
        });
    } catch (error) {
        console.error('Błąd podczas drukowania faktury:', error);
        return { success: false, error: error.message };
    } finally {
        if (printWindow && !printWindow.isDestroyed()) {
            printWindow.close();
        }
    }
});

ipcMain.handle('save-ksef-data', (event, accountsList, activeIndex = 0) => {
    try {
        let config = fs.existsSync(configPath)
            ? JSON.parse(fs.readFileSync(configPath, 'utf8'))
            : {};

        const encryptedAccounts = accountsList.map(acc => ({
            ...acc,
            token: safeStorage.encryptString(acc.token).toString('base64')
        }));

        const safeActiveIndex =
            encryptedAccounts.length === 0
                ? 0
                : Math.max(0, Math.min(activeIndex, encryptedAccounts.length - 1));

        config.accounts = encryptedAccounts;
        config.activeAccountIndex = safeActiveIndex;

        fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');

        clearKsefSession();

        return { success: true };
    } catch (e) {
        return { success: false, error: e.message };
    }
});

ipcMain.handle('get-ksef-data', () => {
    try {
        if (!fs.existsSync(configPath)) return { success: false, accounts: [], activeAccountIndex: 0 };
        const config = JSON.parse(fs.readFileSync(configPath));

        // MIGRACJA: Jeśli ktoś ma stary config (tylko 1 konto), przerabiamy go na nową strukturę
        if (!config.accounts && config.nip) {
            config.accounts = [{
                nip: config.nip,
                token: config.token,
                bankAccount: config.bankAccount || "",
                companyName: config.companyName || ""
            }];
            config.activeAccountIndex = 0;
        }

        if (!config.accounts || config.accounts.length === 0) {
            return { success: false, accounts: [], activeAccountIndex: 0 };
        }

        // Odszyfrowujemy tokeny
        const decryptedAccounts = config.accounts.map(acc => {
            try {
                const tokenDecrypted = safeStorage.decryptString(Buffer.from(acc.token, 'base64'));
                return { ...acc, token: tokenDecrypted };
            } catch (err) {
                return { ...acc, token: "" };
            }
        });

        return {
            success: true,
            accounts: decryptedAccounts,
            activeAccountIndex: config.activeAccountIndex || 0
        };
    } catch (e) {
        return { success: false, accounts: [], activeAccountIndex: 0 };
    }
});

function getActiveAccountFromConfig() {
    if (!fs.existsSync(configPath)) {
        throw new Error("Brak pliku konfiguracyjnego.");
    }

    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

    let activeAccount;
    if (config.accounts && config.accounts.length > 0) {
        const idx = config.activeAccountIndex || 0;
        activeAccount = config.accounts[idx];
    } else {
        activeAccount = config;
    }

    if (!activeAccount || !activeAccount.nip) {
        throw new Error("Brak skonfigurowanego aktywnego konta.");
    }

    return activeAccount;
}

function normalizeNip(value) {
    return String(value || '').replace(/\D/g, '');
}

function resolveSubjectType(subjectType) {
    if (subjectType === "Subject2") return "Subject2";
    if (subjectType === "Subject3") return "Subject3";
    if (subjectType === "Authorized") return "SubjectAuthorized";
    return "Subject1";
}

function mapUiInvoiceTypeToKsef(value) {
    if (!value || value === 'all') return null;

    const map = {
        VAT: 'Vat',
        KOR: 'Kor',
        ZAL: 'Zal',
        ROZ: 'Roz',
        UPR: 'Upr'
    };

    return map[String(value).toUpperCase()] || value;
}

function makeInvoicingRange(dateFrom, dateTo) {
    return {
        fromIso: `${dateFrom}T00:00:00.000Z`,
        toIso: `${dateTo}T23:59:59.999Z`
    };
}

function buildMetadataRequest(filters, ksefSubject, fromIso, toIso) {
    const {
        contractorNip,
        ksefNumber,
        invoiceNumber,
        amountFrom,
        amountTo,
        invoiceType
    } = filters;

    const requestData = {
        subjectType: ksefSubject,
        dateRange: {
            dateType: "Invoicing",
            from: fromIso,
            to: toIso
        }
    };

    if (ksefNumber && ksefNumber.trim()) {
        requestData.ksefNumber = ksefNumber.trim();
    }

    if (invoiceNumber && invoiceNumber.trim()) {
        requestData.invoiceNumber = invoiceNumber.trim();
    }

    const sellerNip = normalizeNip(contractorNip);
    if (sellerNip) {
        requestData.sellerNip = sellerNip;
    }

    const ksefInvoiceType = mapUiInvoiceTypeToKsef(invoiceType);
    if (ksefInvoiceType) {
        requestData.invoiceTypes = [ksefInvoiceType];
    }

    if (Number.isFinite(amountFrom) || Number.isFinite(amountTo)) {
        requestData.amount = {
            type: "Brutto"
        };

        if (Number.isFinite(amountFrom)) requestData.amount.from = Number(amountFrom);
        if (Number.isFinite(amountTo)) requestData.amount.to = Number(amountTo);
    }

    return requestData;
}

async function fetchInvoiceMetadataPage({ accessToken, requestData, pageOffset = 0, pageSize = 250, sortOrder = 'Desc' }) {
    const url = `${BASE_URL}/invoices/query/metadata?pageOffset=${pageOffset}&pageSize=${pageSize}&sortOrder=${sortOrder}`;

    const response = await axios.post(url, requestData, {
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
        }
    });

    return response.data;
}

async function fetchInvoiceXmlString(accessToken, ksefNumber) {
    const response = await axios.get(`${BASE_URL}/invoices/ksef/${ksefNumber}`, {
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Accept': 'application/xml'
        }
    });

    return response.data;
}

function asArray(value) {
    if (value == null) return [];
    return Array.isArray(value) ? value : [value];
}

function xmlText(value) {
    if (value == null) return '';
    if (typeof value === 'string' || typeof value === 'number') return String(value).trim();
    if (typeof value === 'object' && value._ != null) return String(value._).trim();
    return '';
}

function findXmlNodeByName(node, name) {
    if (!node || typeof node !== 'object') return null;

    if (Object.prototype.hasOwnProperty.call(node, name)) {
        return asArray(node[name])[0] || null;
    }

    for (const value of Object.values(node)) {
        for (const child of asArray(value)) {
            const found = findXmlNodeByName(child, name);
            if (found) return found;
        }
    }

    return null;
}

function getXmlField(node, name) {
    if (!node || typeof node !== 'object') return '';
    return xmlText(asArray(node[name])[0]);
}

async function extractBuyerFromInvoiceXml(xmlString) {
    const xml = await parseStringPromise(String(xmlString || ''), {
        explicitArray: false,
        trim: true,
        tagNameProcessors: [processors.stripPrefix]
    });

    const buyer = findXmlNodeByName(xml, 'Podmiot2');
    const identity = findXmlNodeByName(buyer, 'DaneIdentyfikacyjne') || buyer;
    if (!identity) return null;

    const firstName = getXmlField(identity, 'ImiePierwsze');
    const lastName = getXmlField(identity, 'Nazwisko');
    const name = getXmlField(identity, 'Nazwa') || [firstName, lastName].filter(Boolean).join(' ');

    const nip = getXmlField(identity, 'NIP')
        || [getXmlField(identity, 'KodUE'), getXmlField(identity, 'NrVatUE')].filter(Boolean).join('')
        || [getXmlField(identity, 'KodKraju'), getXmlField(identity, 'NrID')].filter(Boolean).join(' ')
        || '';

    if (!name) return null;

    return {
        name,
        nip: String(nip || '').replace(/\s+/g, ' ').trim()
    };
}

async function enrichSalesInvoiceContractorsFromXml(invoiceList, { accessToken, accountNip, subjectType }) {
    if (subjectType !== 'Subject1' || !Array.isArray(invoiceList) || invoiceList.length === 0) {
        return invoiceList;
    }

    const enriched = [...invoiceList];
    const limit = Math.min(enriched.length, 100);

    for (let i = 0; i < limit; i++) {
        const invoice = enriched[i];
        const ksefNumber = invoice?.ksefReferenceNumber;
        if (!ksefNumber || ksefNumber === '-') continue;

        try {
            const xmlString = await fetchInvoiceXmlString(accessToken, ksefNumber);
            const buyer = await extractBuyerFromInvoiceXml(xmlString);
            if (!buyer?.name) continue;

            enriched[i] = {
                ...invoice,
                sellerName: buyer.name,
                sellerNip: buyer.nip || '---'
            };

            invoiceCache.updateContractor(accountNip, subjectType, ksefNumber, buyer.name, buyer.nip);
        } catch (error) {
            console.warn(`Nie udało się uzupełnić nabywcy z XML dla ${ksefNumber}:`, error.message);
        }
    }

    return enriched;
}

function getDiffInDays(dateFrom, dateTo) {
    const start = new Date(`${dateFrom}T00:00:00.000Z`);
    const end = new Date(`${dateTo}T23:59:59.999Z`);
    return Math.max(1, Math.ceil((end - start) / (24 * 60 * 60 * 1000)));
}

function shouldFetchFullRange(filters) {
    if (filters.ksefNumber?.trim()) return true;
    if (filters.invoiceNumber?.trim()) return true;
    return getDiffInDays(filters.dateFrom, filters.dateTo) <= 1;
}

async function ensureIncrementalSync({ accessToken, accountNip, subjectType }) {
    const existingState = invoiceCache.getSyncState(accountNip, subjectType);
    const nowMs = Date.now();

    if (existingState?.synced_at) {
        const age = nowMs - new Date(existingState.synced_at).getTime();
        if (age < CACHE_SYNC_TTL_MS) {
            return { success: true, skipped: true, saved: 0 };
        }
    }

    let currentFromIso = existingState?.last_permanent_storage_date
        || new Date(nowMs - INITIAL_INCREMENTAL_LOOKBACK_MS).toISOString();

    const nowIso = new Date(nowMs).toISOString();
    let pageOffset = 0;
    let totalSaved = 0;
    let lastPermanentStorageDate = existingState?.last_permanent_storage_date || null;
    let lastHwmDate = existingState?.last_hwm_date || null;

    while (true) {
        const requestData = {
            subjectType,
            dateRange: {
                dateType: 'PermanentStorage',
                from: currentFromIso,
                to: nowIso,
                restrictToPermanentStorageHwmDate: true
            }
        };

        let data;
        try {
            data = await fetchInvoiceMetadataPage({
                accessToken,
                requestData,
                pageOffset,
                pageSize: PAGE_SIZE,
                sortOrder: 'Asc'
            });
        } catch (error) {
            const message = error.response?.data?.status?.description || error.message || '';

            if (String(message).includes('PermanentStorageHwmDate')) {
                invoiceCache.setSyncState(
                    accountNip,
                    subjectType,
                    existingState?.last_permanent_storage_date || currentFromIso,
                    existingState?.last_hwm_date || null
                );
                return { success: true, skipped: true, saved: totalSaved };
            }

            if (isKsefRateLimitError(error)) {
                // Zapisz stan częściowy, żeby następne podejście nie zaczynało od zera
                invoiceCache.setSyncState(
                    accountNip,
                    subjectType,
                    lastPermanentStorageDate || currentFromIso,
                    lastHwmDate
                );
            }

            throw error;
        }

        const invoices = data.invoices || [];
        if (invoices.length > 0) {
            totalSaved += invoiceCache.upsertInvoices(accountNip, subjectType, invoices);

            const lastInvoice = invoices[invoices.length - 1];
            if (lastInvoice?.permanentStorageDate) {
                lastPermanentStorageDate = new Date(lastInvoice.permanentStorageDate).toISOString();
            }
        }

        if (data.permanentStorageHwmDate) {
            lastHwmDate = new Date(data.permanentStorageHwmDate).toISOString();
        }

        if (!data.hasMore) {
            break;
        }

        if (data.isTruncated) {
            if (!lastPermanentStorageDate) {
                break;
            }
            currentFromIso = lastPermanentStorageDate;
            pageOffset = 0;
            await sleep(1500);
            continue;
        }

        pageOffset += 1;
        await sleep(1000);
    }

    invoiceCache.setSyncState(
        accountNip,
        subjectType,
        lastPermanentStorageDate || currentFromIso,
        lastHwmDate
    );

    return { success: true, skipped: false, saved: totalSaved };
}

ipcMain.handle('clear-invoice-cache', async () => {
    try {
        const result = invoiceCache.clearAll();
        return {
            success: true,
            ...result
        };
    } catch (e) {
        return {
            success: false,
            error: e.message
        };
    }
});

ipcMain.handle('query-invoices', async (event, filters) => {
    try {
        const {
            dateFrom,
            dateTo,
            subjectType,
            contractorName,
            contractorNip,
            ksefNumber,
            invoiceNumber,
            amountFrom,
            amountTo,
            invoiceType,
            onlyThirdParty
        } = filters;

        const activeAccount = getActiveAccountFromConfig();
        const accountNip = normalizeNip(activeAccount.nip);
        const ksefSubject = resolveSubjectType(subjectType);
        const { fromIso, toIso } = makeInvoicingRange(dateFrom, dateTo);

        const syncKey = `${accountNip}-${ksefSubject}-${fromIso}-${toIso}`;

        let accessToken = null;

        // 1. Cichy sync przyrostowy po PermanentStorage
        const syncState = invoiceCache.getSyncState(accountNip, ksefSubject);
        const syncIsFresh =
            syncState?.synced_at &&
            (Date.now() - new Date(syncState.synced_at).getTime()) < CACHE_SYNC_TTL_MS;

        let initialSyncDeferred = false;
        let initialSyncMessage = null;

        if (!syncIsFresh) {
            try {
                accessToken = await getValidAccessToken();
                await ensureIncrementalSync({ accessToken, accountNip, subjectType: ksefSubject });
            } catch (error) {
                if (isKsefRateLimitError(error)) {
                    initialSyncDeferred = true;
                    initialSyncMessage = "KSeF chwilowo ogranicza liczbę zapytań. Synchronizacja będzie kontynuowana w tle.";

                    scheduleBackgroundSyncIfNeeded(event, {
                        syncKey,
                        accountNip,
                        subjectType: ksefSubject,
                        filters,
                        fromIso,
                        toIso,
                        accessToken: null
                    });
                } else {
                    throw error;
                }
            }
        }

        // 2. Najpierw wyciągamy co się da z LOKALNEJ bazy
        let localResults = invoiceCache.searchInvoices({
            accountNip,
            subjectType: ksefSubject,
            dateFromIso: fromIso,
            dateToIso: toIso,
            contractorName,
            contractorNip,
            ksefNumber,
            invoiceNumber,
            amountFrom,
            amountTo,
            invoiceType: mapUiInvoiceTypeToKsef(invoiceType),
            onlyThirdParty
        });

        const shouldEnrichLocalFromXml = ksefSubject === 'Subject1' && localResults
            .slice(0, 100)
            .some(inv => normalizeNip(inv.sellerNip) === accountNip);

        if (shouldEnrichLocalFromXml) {
            accessToken = accessToken || await getValidAccessToken();
            localResults = await enrichSalesInvoiceContractorsFromXml(localResults, {
                accessToken,
                accountNip,
                subjectType: ksefSubject
            });
        }

        // 3. Sprawdzamy czy zakres jest pełny
        const rangeCovered = invoiceCache.isRangeCovered(
            accountNip,
            ksefSubject,
            'Invoicing',
            fromIso,
            toIso
        );

        if (rangeCovered) {
            return {
                success: true,
                invoiceList: localResults,
                source: 'local-cache',
                isComplete: true,
                syncStatus: 'completed'
            };
        }

        // 4. Jeśli brakuje części faktur, odpalamy pobieranie w tle
        scheduleBackgroundSyncIfNeeded(event, {
            syncKey,
            accountNip,
            subjectType: ksefSubject,
            filters,
            fromIso,
            toIso,
            accessToken
        });

        // 5. Zwracamy to, co mamy lokalnie NATYCHMIAST do widoku
        return {
            success: true,
            invoiceList: localResults,
            source: localResults.length > 0 ? 'local-partial' : 'local-empty-pending',
            isComplete: false,
            syncStatus: initialSyncDeferred ? 'waiting_for_retry' : 'running',
            message: initialSyncMessage || "Szukam kolejnych faktur w KSeF. Pojawią się za chwilę na liście..."
        };

    } catch (error) {
        return {
            success: false,
            error: `Błąd początkowy: ${error.message}`
        };
    }
});

ipcMain.handle('get-invoice-xml', async (event, ksefNumber) => {
    try {
        // BŁYSKAWICZNE POBRANIE SESJI
        const accessToken = await getValidAccessToken();

        const response = await axios.get(`${BASE_URL}/invoices/ksef/${ksefNumber}`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Accept': 'application/xml'
            }
        });

        return { success: true, xmlString: response.data };
    } catch (error) {
        console.error("Błąd pobierania XML:", error.message);
        return { success: false, error: error.message };
    }
});

ipcMain.handle('download-invoice', async (event, { ksefNumber, type }) => {
    try {
        // BŁYSKAWICZNE POBRANIE SESJI
        const accessToken = await getValidAccessToken();

        const acceptHeader = type === 'pdf' ? 'application/pdf' : 'application/xml';
        const invoiceRes = await axios.get(`${BASE_URL}/invoices/ksef/${ksefNumber}`, {
            headers: { 'Authorization': `Bearer ${accessToken}`, 'Accept': acceptHeader },
            responseType: 'arraybuffer'
        });

        const extension = type === 'pdf' ? 'pdf' : 'xml';
        const { filePath } = await dialog.showSaveDialog({
            title: `Zapisz fakturę ${type.toUpperCase()}`,
            defaultPath: `faktura-${ksefNumber}.${extension}`,
            filters: [{ name: type.toUpperCase(), extensions: [extension] }]
        });

        if (filePath) {
            fs.writeFileSync(filePath, Buffer.from(invoiceRes.data));
            return { success: true };
        }
        return { success: false, error: "Anulowano zapis" };
    } catch (error) {
        return { success: false, error: error.message };
    }
});


// 1. Otwiera okienko wyboru folderu i zwraca ścieżkę
ipcMain.handle('select-folder', async () => {
    const { filePaths } = await dialog.showOpenDialog({ properties: ['openDirectory'] });
    return filePaths && filePaths.length > 0 ? filePaths[0] : null;
});

ipcMain.handle('save-xml-silently', async (event, { folder, filename, content }) => {
    try {
        const filePath = path.join(folder, filename);
        // Zapisujemy plik jako zwykły tekst UTF-8
        fs.writeFileSync(filePath, content, 'utf8');
        return { success: true };
    } catch (error) {
        console.error("Błąd zapisu XML:", error);
        return { success: false, error: error.message };
    }
});

// 2. Odbiera wygenerowany PDF i zapisuje go cicho na dysku
ipcMain.handle('save-pdf-silently', async (event, data) => {
    // 1. Tworzymy niewidoczne okno-drukarkę
    let printWindow = new BrowserWindow({
        show: false,
        webPreferences: { nodeIntegration: false }
    });

    try {
        // 2. Ładujemy do niego otrzymany z frontendu kod HTML faktury
        await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(data.html)}`);

        // 3. Wbudowany silnik Chromium generuje z tego idealny plik PDF
        const pdfBuffer = await printWindow.webContents.printToPDF({
            printBackground: true,
            pageSize: 'A4',
            margin: { top: 0, bottom: 0, left: 0, right: 0 }
        });

        // 4. Budujemy bezpieczną nazwę pliku i pełną ścieżkę zapisu
        const safeFilename = `Faktura_${data.ksefNumber.trim().replace(/[\/\\:*?"<>|]/g, '_')}.pdf`;
        const fullPath = path.join(data.folderPath, safeFilename);

        // 5. Zapisujemy gotowy plik prosto na dysk
        fs.writeFileSync(fullPath, pdfBuffer);
        return { success: true };

    } catch (error) {
        console.error('Błąd podczas cichego generowania PDF:', error);
        return { success: false, error: error.message };
    } finally {
        // Zawsze sprzątamy i zamykamy ukryte okno
        printWindow.close();
    }
});

// Zapisywanie pliku tekstowego (np. paczki PLI)
ipcMain.handle('save-text-file', async (event, { defaultFilename, content }) => {
    try {
        const { filePath } = await dialog.showSaveDialog({
            title: 'Zapisz paczkę przelewów',
            defaultPath: defaultFilename,
            filters: [
                { name: 'Plik PLI (MultiCash)', extensions: ['pli'] },
                { name: 'Wszystkie pliki', extensions: ['*'] }
            ]
        });

        if (!filePath) {
            return { success: false, error: 'Anulowano zapis' };
        }

        const normalizedContent = content.replace(/\r?\n/g, '\r\n');
        const encodedBuffer = iconv.encode(normalizedContent, 'win1250');
        fs.writeFileSync(filePath, encodedBuffer);

        return { success: true, path: filePath };
    } catch (error) {
        return { success: false, error: error.message };
    }
});

ipcMain.handle('get-exported-pli', () => {
    try {
        if (!fs.existsSync(historyPath)) return { success: true, exported: [] };
        const history = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
        return { success: true, exported: history.exportedPli || [] };
    } catch (e) {
        return { success: false, exported: [] };
    }
});

ipcMain.handle('mark-exported-pli', (event, ksefNumbers) => {
    try {
        let history = { exportedPli: [] };
        if (fs.existsSync(historyPath)) {
            history = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
        }
        if (!history.exportedPli) history.exportedPli = [];

        // Dodajemy nowe numery, pilnując by się nie dublowały
        ksefNumbers.forEach(num => {
            if (!history.exportedPli.includes(num)) history.exportedPli.push(num);
        });

        fs.writeFileSync(historyPath, JSON.stringify(history), 'utf8');
        return { success: true };
    } catch (e) {
        return { success: false };
    }
});

// --- CYKL ŻYCIA APLIKACJI ---
app.whenReady().then(() => {
    try {
        const purgeResult = invoiceCache.purgeOlderThan(CACHE_RETENTION_DAYS);
        console.log('Cache purge result:', purgeResult);
    } catch (e) {
        console.error('Błąd czyszczenia starego cache:', e);
    }

    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

autoUpdater.on('update-available', () => {
    console.log('[AutoUpdater] Znalazłem nową wersję! Rozpoczynam pobieranie w tle...');
});

autoUpdater.on('update-not-available', () => {
    console.log('[AutoUpdater] Masz najnowszą wersję programu. Brak aktualizacji.');
});

autoUpdater.on('update-downloaded', () => {
    console.log('[AutoUpdater] Aktualizacja została pobrana!');
    console.log('[AutoUpdater] Zostanie zainstalowana automatycznie po zamknięciu programu.');
    // Jeśli chciałbyś wymusić instalację i restart od razu, możesz odkomentować poniższą linię:
    // autoUpdater.quitAndInstall();
});

autoUpdater.on('error', (err) => {
    console.error('[AutoUpdater] Wystąpił błąd:', err.message);
});
