const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    activate: (key) => ipcRenderer.invoke('activate-license', key),
    getKSeFData: () => ipcRenderer.invoke('get-ksef-data'),
    saveKSeFData: (accountsList, activeIndex) => ipcRenderer.invoke('save-ksef-data', accountsList, activeIndex),
    checkAutoLogin: () => ipcRenderer.invoke('check-auto-login'),
    queryInvoices: (data) => ipcRenderer.invoke('query-invoices', data),
    downloadInvoice: (data) => ipcRenderer.invoke('download-invoice', data),
    getInvoiceXml: (ksefNumber) => ipcRenderer.invoke('get-invoice-xml', ksefNumber),
    saveXmlSilently: (data) => ipcRenderer.invoke('save-xml-silently', data),
    selectFolder: () => ipcRenderer.invoke('select-folder'),
    savePdfSilently: (data) => ipcRenderer.invoke('save-pdf-silently', data),
    saveTextFile: (data) => ipcRenderer.invoke('save-text-file', data),
    printKsefToPdf: (htmlContent, ksefNumber) => ipcRenderer.send('print-to-pdf', { html: htmlContent, ksefNumber: ksefNumber }),
    printKsefHtml: (htmlContent) => ipcRenderer.invoke('print-ksef-html', { html: htmlContent }),
    getExportedPli: () => ipcRenderer.invoke('get-exported-pli'),
    markExportedPli: (numbers) => ipcRenderer.invoke('mark-exported-pli', numbers),
    clearInvoiceCache: () => ipcRenderer.invoke('clear-invoice-cache'),

    onBackgroundChunk: (callback) => ipcRenderer.on('invoices-background-chunk', (_event, value) => callback(value)),
    onBackgroundWarning: (callback) => ipcRenderer.on('invoices-background-warning', (_event, value) => callback(value)),
    onBackgroundComplete: (callback) => ipcRenderer.on('invoices-background-complete', (_event, value) => callback(value)),
    onBackgroundError: (callback) => ipcRenderer.on('invoices-background-error', (_event, value) => callback(value)),

    onInvoiceSyncStatus: (callback) => ipcRenderer.on('invoice-sync-status', (_event, value) => callback(value)),
    onInvoiceSyncRefreshNeeded: (callback) => ipcRenderer.on('invoice-sync-refresh-needed', (_event, value) => callback(value)),
});
