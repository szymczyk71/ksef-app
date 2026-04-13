const { app, BrowserWindow, ipcMain, safeStorage, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const forge = require('node-forge');
const { machineIdSync } = require('node-machine-id');
const iconv = require('iconv-lite');

// --- KONFIGURACJA I ŚCIEŻKI ---
const configPath = path.join(app.getPath('userData'), 'config.json');
const PUBLIC_KEY_PATH = path.join(__dirname, 'publicKey.pem');
const BASE_URL = "https://api.ksef.mf.gov.pl/v2";
const HWID = machineIdSync();
const historyPath = path.join(app.getPath('userData'), 'history.json');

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
}

// --- POMOCNICZE ---
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// --- ZARZĄDZANIE SESJĄ KSeF ---
let activeKsefSession = {
    accessToken: null,
    expiresAt: 0,
    nip: null
};

async function getValidAccessToken() {
    const NOW = Date.now();

    const config = JSON.parse(fs.readFileSync(configPath));

    let activeAccount;
    if (config.accounts && config.accounts.length > 0) {
        const idx = config.activeAccountIndex || 0;
        activeAccount = config.accounts[idx];
    } else {
        activeAccount = config; // fallback dla starego configu
    }

    if (!activeAccount || !activeAccount.nip) {
        throw new Error("Brak skonfigurowanego konta.");
    }

    const NIP = activeAccount.nip.replace(/[^0-9]/g, '');

    // Sprawdzamy, czy mamy aktywną sesję dla TEGO SAMEGO NIP-u
    if (
        activeKsefSession.accessToken &&
        activeKsefSession.nip === NIP &&
        activeKsefSession.expiresAt > NOW + (5 * 60 * 1000)
    ) {
        return activeKsefSession.accessToken;
    }

    const TOKEN = safeStorage.decryptString(Buffer.from(activeAccount.token, 'base64'));

    const chalRes = await axios.post(`${BASE_URL}/auth/challenge`, {
        contextIdentifier: { type: 'Nip', value: NIP }
    });

    const encryptedToken = encryptToken(TOKEN, chalRes.data.timestampMs);

    const authRes = await axios.post(`${BASE_URL}/auth/ksef-token`, {
        challenge: chalRes.data.challenge,
        contextIdentifier: { type: 'Nip', value: NIP },
        encryptedToken: encryptedToken
    });

    const { referenceNumber } = authRes.data;
    const authToken = authRes.data.authenticationToken.token;

    let isReady = false;
    for (let i = 0; i < 15; i++) {
        await sleep(1000);
        const st = await axios.get(`${BASE_URL}/auth/${referenceNumber}`, {
            headers: { Authorization: `Bearer ${authToken}` }
        });

        if (st.data.status?.code === 200 || st.data.processingCode === 200) {
            isReady = true;
            break;
        }
    }

    if (!isReady) {
        throw new Error("Ministerstwo Finansów: Timeout otwierania sesji.");
    }

    const redRes = await axios.post(`${BASE_URL}/auth/token/redeem`, {}, {
        headers: { Authorization: `Bearer ${authToken}` }
    });

    const newAccessToken = redRes.data.accessToken.token;

    activeKsefSession.accessToken = newAccessToken;
    activeKsefSession.expiresAt = NOW + (100 * 60 * 1000);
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
            console.log('Faktura zapisana pomyślnie!');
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


ipcMain.handle('query-invoices', async (event, filters) => {
    try {
        const { dateFrom, dateTo, subjectType, contractorName, contractorNip, ksefNumber, invoiceNumber, amountFrom, amountTo, invoiceType, onlyThirdParty } = filters;

        const accessToken = await getValidAccessToken();

        let ksefSubject = "Subject1";
        if (subjectType === "Subject2") ksefSubject = "Subject2";
        if (subjectType === "Subject3") ksefSubject = "Subject3";
        if (subjectType === "Authorized") ksefSubject = "SubjectAuthorized";

        const requestData = {
            "subjectType": ksefSubject,
            "dateRange": {
                "dateType": "Invoicing", // Szukamy po dacie napłyniecia do ksef
                "from": `${dateFrom}T00:00:00Z`,
                "to": `${dateTo}T23:59:59Z`
            }
        };

        // Zmienne do obsługi stronicowania (paginacji)
        let allInvoices = [];
        let pageOffset = 0;
        const pageSize = 100;
        let hasMore = true; // Flaga mówiąca czy mamy pytać o kolejną stronę

        // Pętla pobierająca faktury paczka po paczce (po 100 sztuk)
        while (hasMore) {
            const url = `${BASE_URL}/invoices/query/metadata?pageOffset=${pageOffset}&pageSize=${pageSize}`;

            const queryRes = await axios.post(url, requestData, {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            });

            // 1. Wyciągamy faktury z tej konkretnej strony
            const currentList = queryRes.data.invoices || [];

            // 2. Dodajemy je do naszej wielkiej listy wszystkich faktur
            allInvoices = allInvoices.concat(currentList);

            // 3. Sprawdzamy w odpowiedzi serwera KSeF, czy są jeszcze kolejne faktury
            if (queryRes.data.hasMore) {
                // Jeśli serwer mówi "jest więcej", to każemy skryptowi pobrać następną stronę
                pageOffset++;
            } else {
                // Jeśli serwer mówi "to wszystko", przerywamy pętlę
                hasMore = false;
            }
        }

        // --- FILTROWANIE PO STRONIE APLIKACJI ---
        // Teraz filtrujemy naszą zebraną paczkę faktur (allInvoices) według ustawień klienta
        let filteredList = allInvoices.map(item => ({
            ksefReferenceNumber: item.ksefNumber || "-",
            issueDate: item.issueDate || "-",
            invoicingDate: item.invoicingDate || "-",
            net: parseFloat(item.netAmount) || 0,
            gross: parseFloat(item.grossAmount) || 0,
            sellerName: item.subjectBy?.name || item.seller?.name || "Nieznany",
            sellerNip: item.subjectBy?.nip || item.seller?.nip || "---",
            invoiceNumber: item.invoiceNumber || "-",
            type: item.invoiceType || "VAT",
            hasThirdParty: Array.isArray(item.thirdSubjects) && item.thirdSubjects.length > 0
        })).filter(inv => {
            const matchKsef = !ksefNumber || inv.ksefReferenceNumber.includes(ksefNumber);
            const matchInvNum = !invoiceNumber || inv.invoiceNumber.toLowerCase().includes(invoiceNumber.toLowerCase());
            const matchName = !contractorName || inv.sellerName.toLowerCase().includes(contractorName.toLowerCase());
            const matchNip = !contractorNip || inv.sellerNip.includes(contractorNip);
            const matchAmount = inv.gross >= amountFrom && inv.gross <= amountTo;
            const matchType = invoiceType === "all" || (inv.type && inv.type.toUpperCase() === invoiceType.toUpperCase());
            const matchThird = !onlyThirdParty || inv.hasThirdParty;

            return matchKsef && matchInvNum && matchName && matchNip && matchAmount && matchType && matchThird;
        });

        return { success: true, invoiceList: filteredList };

    } catch (error) {
        // --- PRZECHWYTYWANIE BŁĘDU 429 (TOO MANY REQUESTS) ---
        if (error.response && error.response.status === 429) {
            const errorData = error.response.data;
            let blockMessage = "Przekroczono limit zapytań do KSeF.";

            // Szukamy w odpowiedzi z KSeF dokładnego czasu blokady
            if (errorData?.status?.details && errorData.status.details.length > 0) {
                // details[0] to zazwyczaj: "Przekroczono limit... Spróbuj ponownie po X minutach..."
                blockMessage = errorData.status.details[0];
            }

            console.warn("KSeF Rate Limit Hit:", blockMessage);
            return {
                success: false,
                error: `Ministerstwo Finansów tymczasowo zablokowało pobieranie.\n\n${blockMessage}`
            };
        }

        // --- STANDARDOWE BŁĘDY ---
        const errorMsg = error.response?.data?.status?.description || error.message;
        console.error("Query Error:", error.response?.data || error.message);

        return { success: false, error: `Błąd komunikacji z serwerem MF:\n${errorMsg}` };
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

// main.js - gdzieś koło innych ipcMain.handle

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

        // Dobrze ujednolicić końce linii do Windows
        const normalizedContent = content.replace(/\r?\n/g, '\r\n');

        // Kodowanie Windows-1250 - starsze formy. nowe formy powinno byc UTF-8
        const encodedBuffer = iconv.encode(normalizedContent, 'win1250');

        // Zapisujemy BUFOR, nie string UTF-8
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
app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});