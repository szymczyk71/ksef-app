const { app, BrowserWindow, ipcMain, safeStorage, dialog, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const log = require('electron-log');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const { createKsefClient, formatKsefError } = require('./ksef-client');
const { invoicingRange, synchronizeInvoices } = require('./invoice-sync');
const { machineIdSync } = require('node-machine-id');

const iconv = require('iconv-lite');

// --- KONFIGURACJA I ŚCIEŻKI ---
const configPath = path.join(app.getPath('userData'), 'config.json');
const HWID = machineIdSync();
const historyPath = path.join(app.getPath('userData'), 'history.json');

const { InvoiceCache } = require('./invoice-cache');
const invoiceCachePath = path.join(app.getPath('userData'), 'invoice-cache.db');
const invoiceCache = new InvoiceCache(invoiceCachePath);
const CACHE_RETENTION_DAYS = 180;
let cacheGeneration = 0;
const ksefClient = createKsefClient(axios, encryptedToken => {
    if (!safeStorage.isEncryptionAvailable()) throw new Error('Szyfrowanie systemowe jest niedostępne.');
    try {
        return safeStorage.decryptString(Buffer.from(encryptedToken, 'base64'));
    } catch {
        throw new Error('Nie udało się odszyfrować zapisanego tokenu KSeF.');
    }
});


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

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        const target = new URL(url);
        if (target.origin === 'https://qr.ksef.mf.gov.pl' && target.pathname.startsWith('/invoice/')) {
            shell.openExternal(target.href).catch(() => console.error('Nie udało się otworzyć weryfikacji KSeF.'));
        }
        return { action: 'deny' };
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
    const printWindow = new BrowserWindow({
        show: false,
        webPreferences: { nodeIntegration: false, javascript: false }
    });

    try {
        await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(data.html)}`);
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
    const printWindow = new BrowserWindow({
        show: false,
        webPreferences: { nodeIntegration: false, javascript: false }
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

        ksefClient.clearSessions();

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

    const nip = normalizeNip(activeAccount?.nip);
    if (!/^\d{10}$/.test(nip) || !activeAccount?.token) {
        throw new Error('Sprawdź NIP i token w ustawieniach aktywnego konta.');
    }
    return { nip, token: activeAccount.token };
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

function invoiceXmlRequest(ksefNumber) {
    const number = String(ksefNumber || '').trim().toUpperCase();
    if (!/^[0-9A-Z-]{35,36}$/.test(number)) throw new Error('Podaj pełny numer faktury KSeF.');
    return ksefClient.request(getActiveAccountFromConfig(), {
        method: 'get',
        url: `/invoices/ksef/${encodeURIComponent(number)}`,
        responseType: 'arraybuffer',
        headers: { Accept: 'application/xml' }
    });
}

ipcMain.handle('clear-invoice-cache', async () => {
    try {
        const result = invoiceCache.clearAll();
        cacheGeneration++;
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
        const { from, to } = invoicingRange(filters.dateFrom, filters.dateTo);
        const account = getActiveAccountFromConfig();
        const subjectType = resolveSubjectType(filters.subjectType);
        const generation = cacheGeneration;
        const assertCurrent = () => {
            if (generation !== cacheGeneration) throw new Error('Pamięć faktur została wyczyszczona. Uruchom wyszukiwanie ponownie.');
        };
        let syncError = null;
        try {
            await synchronizeInvoices({
                client: ksefClient,
                cache: invoiceCache,
                account,
                subjectType,
                range: { from, to },
                assertCurrent,
                reportDelay: delay => {
                    if (!event.sender.isDestroyed()) {
                        event.sender.send('invoice-sync-status', {
                            requestId: filters.requestId,
                            message: `Limit zapytań KSeF. Ponawiam za ${Math.ceil(delay / 1000)} s.`
                        });
                    }
                }
            });
        } catch (error) {
            assertCurrent();
            syncError = formatKsefError(error);
        }

        const invoiceList = invoiceCache.searchInvoices({
            ...filters,
            accountNip: account.nip,
            subjectType,
            dateFromIso: from,
            dateToIso: to,
            invoiceType: mapUiInvoiceTypeToKsef(filters.invoiceType)
        });
        return { success: true, invoiceList, syncError };
    } catch (error) {
        return { success: false, error: formatKsefError(error) };
    }
});

ipcMain.handle('get-invoice-xml', async (event, ksefNumber) => {
    try {
        const { data } = await invoiceXmlRequest(ksefNumber);
        return { success: true, xmlString: Buffer.from(data).toString('utf8') };
    } catch (error) {
        return { success: false, error: formatKsefError(error) };
    }
});

ipcMain.handle('download-invoice', async (event, { ksefNumber, type }) => {
    try {
        if (type !== 'xml') throw new Error('KSeF udostępnia faktury w formacie XML.');
        const { data } = await invoiceXmlRequest(ksefNumber);
        const { filePath } = await dialog.showSaveDialog({
            title: 'Zapisz fakturę XML',
            defaultPath: `faktura-${ksefNumber.trim()}.xml`,
            filters: [{ name: 'XML', extensions: ['xml'] }]
        });
        if (!filePath) return { success: false, error: 'Anulowano zapis' };
        fs.writeFileSync(filePath, Buffer.from(data));
        return { success: true };
    } catch (error) {
        return { success: false, error: formatKsefError(error) };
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
        webPreferences: { nodeIntegration: false, javascript: false }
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
