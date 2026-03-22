const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    activate: (key) => ipcRenderer.invoke('activate-license', key),
    saveKSeF: (data) => ipcRenderer.invoke('save-ksef-data', data),
    getKSeFData: () => ipcRenderer.invoke('get-ksef-data'),
    checkAutoLogin: () => ipcRenderer.invoke('check-auto-login'),
    queryInvoices: (data) => ipcRenderer.invoke('query-invoices', data),
    downloadInvoice: (data) => ipcRenderer.invoke('download-invoice', data),
    getInvoiceXml: (ksefNumber) => ipcRenderer.invoke('get-invoice-xml', ksefNumber)
});