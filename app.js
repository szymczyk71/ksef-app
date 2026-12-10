// ==========================================
// 1. ZMIENNE GLOBALNE I FUNKCJE INTERFEJSU
// (Zawsze na zewnątrz, żeby okienka działały natychmiast)
// ==========================================
let currentAccounts = [];
let activeAccountIndex = 0;
let settingsSnapshot = null;

window.showAppScreen = (screen) => {
    const startupScreen = document.getElementById('startup-screen');
    const actScreen = document.getElementById('activation-screen');
    const dashScreen = document.getElementById('dashboard-screen');

    if (startupScreen) startupScreen.classList.add('hidden');
    if (actScreen) actScreen.classList.add('hidden');
    if (dashScreen) dashScreen.classList.add('hidden');

    if (screen === 'activation' && actScreen) {
        actScreen.classList.remove('hidden');
    }

    if (screen === 'dashboard' && dashScreen) {
        dashScreen.classList.remove('hidden');
    }
};

window.refreshLoggedHeader = () => {
    const acc = currentAccounts[activeAccountIndex] || {};

    const companyEl = document.getElementById('display-company-name');
    const nipEl = document.getElementById('display-nip');

    if (companyEl) {
        companyEl.textContent = acc.companyName || '---';
    }

    if (nipEl) {
        nipEl.textContent = `NIP: ${acc.nip || '---'}`;
    }
};

window.openSettings = () => {
    settingsSnapshot = {
        currentAccounts: JSON.parse(JSON.stringify(currentAccounts)),
        activeAccountIndex
    };

    const modal = document.getElementById('settings-modal');
    if (modal) modal.classList.remove('hidden');
};

window.hideSettingsModal = () => {
    const modal = document.getElementById('settings-modal');
    if (modal) modal.classList.add('hidden');
};

window.closeSettings = () => {
    if (settingsSnapshot) {
        currentAccounts = JSON.parse(JSON.stringify(settingsSnapshot.currentAccounts));
        activeAccountIndex = settingsSnapshot.activeAccountIndex;

        window.renderAccountSelector();
        window.fillFormWithActiveAccount();
    }

    settingsSnapshot = null;
    window.hideSettingsModal();
};

window.renderAccountSelector = () => {
    const selector = document.getElementById('account-selector');
    if (!selector) return;

    if (activeAccountIndex >= currentAccounts.length) {
        activeAccountIndex = Math.max(0, currentAccounts.length - 1);
    }

    selector.innerHTML = '';

    currentAccounts.forEach((acc, index) => {
        const option = document.createElement('option');
        option.value = index;
        option.innerText = acc.companyName || acc.nip || `Konto ${index + 1}`;
        if (index === activeAccountIndex) option.selected = true;
        selector.appendChild(option);
    });
};

window.fillFormWithActiveAccount = () => {
    if (currentAccounts.length === 0) return;
    const acc = currentAccounts[activeAccountIndex];
    document.getElementById('nip-input').value = acc.nip || '';
    document.getElementById('token-input').value = acc.token || '';
    if (document.getElementById('bank-account-input')) {
        document.getElementById('bank-account-input').value = acc.bankAccount || '';
    }
    if (document.getElementById('company-name-input')) {
        document.getElementById('company-name-input').value = acc.companyName || '';
    }
};

window.saveFormToArray = () => {
    if (currentAccounts.length === 0) return;
    currentAccounts[activeAccountIndex] = {
        nip: document.getElementById('nip-input').value.trim(),
        token: document.getElementById('token-input').value.trim(),
        bankAccount: (document.getElementById('bank-account-input')?.value || '').replace(/\s+/g, ''),
        companyName: document.getElementById('company-name-input')?.value.trim() || ''
    };
};

window.switchAccount = () => {
    window.saveFormToArray();
    activeAccountIndex = parseInt(document.getElementById('account-selector').value, 10);
    window.fillFormWithActiveAccount();
};

window.addNewAccount = () => {
    if (currentAccounts.length > 0) window.saveFormToArray();

    currentAccounts.push({
        nip: '',
        token: '',
        bankAccount: '',
        companyName: 'Nowe Konto'
    });

    activeAccountIndex = currentAccounts.length - 1;
    window.renderAccountSelector();
    window.fillFormWithActiveAccount();
    window.refreshLoggedHeader();
};

window.deleteCurrentAccount = () => {
    if (currentAccounts.length === 0) return;

    const acc = currentAccounts[activeAccountIndex] || {};
    const accountLabel = acc.companyName || acc.nip || `Konto ${activeAccountIndex + 1}`;

    const confirmed = window.confirm(`Usunąć konto: ${accountLabel}?`);
    if (!confirmed) return;

    if (currentAccounts.length === 1) {
        // zostawiamy jedno puste konto, żeby UI się nie rozsypało
        currentAccounts = [{
            nip: '',
            token: '',
            bankAccount: '',
            companyName: ''
        }];
        activeAccountIndex = 0;
    } else {
        currentAccounts.splice(activeAccountIndex, 1);

        if (activeAccountIndex >= currentAccounts.length) {
            activeAccountIndex = currentAccounts.length - 1;
        }
    }

    window.renderAccountSelector();
    window.fillFormWithActiveAccount();
};

window.downloadFile = async (ksefNumber, type) => {
    if (!ksefNumber) return;
    const api = window.api;
    console.log(`Pobieranie ${type} dla: ${ksefNumber}`);

    if (type === 'pdf') {
        const res = await api.getInvoiceXml(ksefNumber);
        if( res.success) {
            if (typeof window.generateKsefPdf !== 'function') {
                alert("Generator PDF nie został poprawnie załadowany.");
                return;
            }
            await window.generateKsefPdf(res.xmlString, ksefNumber);
        } else {
            alert("Błąd: " + res.error);
        }
    } else {
        const res = await api.downloadInvoice({ ksefNumber, type: 'xml' });
        if (!res.success) alert("Błąd pobierania: " + res.error);
    }
};

window.clearInvoiceCache = async () => {
    const confirmed = window.confirm(
        'Usunąć lokalny cache faktur?\n\nTo nie usunie faktur z KSeF. Skasuje tylko lokalną bazę wyszukiwania.'
    );

    if (!confirmed) return;

    try {
        const res = await window.api.clearInvoiceCache();

        if (!res.success) {
            alert(res.error || 'Nie udało się wyczyścić lokalnego cache.');
            return;
        }

        alert(`Wyczyszczono cache.\nUsunięte rekordy faktur: ${res.deletedInvoices}`);
        return true;
    } catch (err) {
        alert('Błąd czyszczenia cache: ' + err.message);
    }
};

// ==========================================
// 2. GŁÓWNA LOGIKA APLIKACJI (Uruchamiana po stracie)
// ==========================================
window.addEventListener('DOMContentLoaded', async () => {
    const { api } = window;

    const displayNip = document.getElementById('display-nip');
    const displayCompanyName = document.getElementById('display-company-name');
    const searchBtn = document.getElementById('search-btn');
    const syncStatus = document.getElementById('sync-status');
    let searchSequence = 0;
    let activeSearchId = null;

    function resetSearchResults() {
        activeSearchId = null;
        if (searchBtn) searchBtn.disabled = false;
        document.getElementById('results-container').replaceChildren();
        syncStatus.textContent = '';
    }

    const settingsBtn = document.getElementById('settings-btn');
    const openSettingsHeaderBtn = document.getElementById('open-settings-header');
    const quickDownloadXmlBtn = document.getElementById('quick-download-xml');
    const quickDownloadPdfBtn = document.getElementById('quick-download-pdf');
    const quickKsefInput = document.getElementById('quick-ksef-input');
    const accountSelector = document.getElementById('account-selector');
    const addAccountBtn = document.getElementById('add-account-btn');
    const deleteAccountBtn = document.getElementById('delete-account-btn');
    const clearCacheBtn = document.getElementById('clear-cache-btn');
    const closeSettingsBtn = document.getElementById('close-settings');
    const closeInvoicePreviewBtn = document.getElementById('close-invoice-preview');
    const printInvoicePreviewBtn = document.getElementById('print-invoice-preview');

    settingsBtn?.addEventListener('click', window.openSettings);
    openSettingsHeaderBtn?.addEventListener('click', window.openSettings);

    quickDownloadXmlBtn?.addEventListener('click', () => {
        window.downloadFile(quickKsefInput?.value || '', 'xml');
    });

    quickDownloadPdfBtn?.addEventListener('click', () => {
        window.downloadFile(quickKsefInput?.value || '', 'pdf');
    });

    accountSelector?.addEventListener('change', window.switchAccount);
    addAccountBtn?.addEventListener('click', window.addNewAccount);
    deleteAccountBtn?.addEventListener('click', window.deleteCurrentAccount);
    clearCacheBtn?.addEventListener('click', async () => {
        if (await window.clearInvoiceCache()) resetSearchResults();
    });
    closeSettingsBtn?.addEventListener('click', window.closeSettings);
                resetSearchResults();
    if (typeof window.closeInvoicePreview === 'function') {
        closeInvoicePreviewBtn?.addEventListener('click', window.closeInvoicePreview);
    }
    if (typeof window.printInvoicePreview === 'function') {
        printInvoicePreviewBtn?.addEventListener('click', window.printInvoicePreview);
    }

    // Funkcja wczytująca dane przy starcie
    async function loadKsefData() {
        try {
            const data = await api.getKSeFData();
            if (data && data.success) {
                currentAccounts = data.accounts && data.accounts.length > 0
                    ? data.accounts
                    : [{ nip: '', token: '', bankAccount: '', companyName: '' }];
                activeAccountIndex = data.activeAccountIndex || 0;
                if (activeAccountIndex >= currentAccounts.length) activeAccountIndex = 0;
                displayNip.innerText = `NIP: ${currentAccounts[activeAccountIndex].nip || '---'}`;
                displayCompanyName.innerText = currentAccounts[activeAccountIndex].companyName || 'Nieznana firma';

            } else {
                currentAccounts = [{ nip: '', token: '', bankAccount: '', companyName: '' }];
                activeAccountIndex = 0;
                displayNip.innerText = 'NIP: ---';
                displayCompanyName.innerText = '---';
            }
            window.renderAccountSelector();
            window.fillFormWithActiveAccount();
            window.refreshLoggedHeader();
        } catch (err) {
            console.error("Błąd ładowania danych:", err);
        }
    }

    // --- 1. Logika Auto-logowania ---
    try {
        const autoRes = await api.checkAutoLogin();

        if (autoRes && autoRes.success) {
            await loadKsefData();
            window.showAppScreen('dashboard');
        } else {
            window.showAppScreen('activation');
        }
    } catch (e) {
        console.error("Problem z autologowaniem", e);
        window.showAppScreen('activation');
    }

    // --- 2. Obsługa Aktywacji ---
    const btnActivate = document.getElementById('activate-btn');
    if (btnActivate) {
        btnActivate.onclick = async () => {
            const key = document.getElementById('license-input').value.trim();
            if (!key) return;
            const res = await api.activate(key);
            if (res.success) {
                await loadKsefData();
                window.showAppScreen('dashboard');
            } else {
                alert(res.error || "Błąd aktywacji");
            }
        };
    }

    // --- 3. Zapisywanie modala (Zapisz Dane) ---
    const btnSaveKsef = document.getElementById('save-ksef');
    if (btnSaveKsef) {
        btnSaveKsef.onclick = async () => {
            window.saveFormToArray();

            const activeAcc = currentAccounts[activeAccountIndex];
            if (!activeAcc.nip || !activeAcc.token) {
                alert("Uzupełnij wymagane dane KSeF (NIP i Token) dla wybranego konta!");
                return;
            }

            const validAccounts = [];
            let newActiveIndex = 0;

            currentAccounts.forEach((acc, index) => {
                if (acc.nip && acc.token) {
                    if (index === activeAccountIndex) {
                        newActiveIndex = validAccounts.length;
                    }
                    validAccounts.push(acc);
                }
            });

            const res = await api.saveKSeFData(validAccounts, newActiveIndex);

            if (res.success) {
                // aktualizacja pamięci frontendu
                currentAccounts = validAccounts;
                activeAccountIndex = newActiveIndex;

                // po zapisie snapshot nie jest już potrzebny
                settingsSnapshot = null;

                // odśwież UI
                window.renderAccountSelector();
                window.fillFormWithActiveAccount();
                window.refreshLoggedHeader();

                // tylko zamknij modal, nie cofaj zmian
                window.hideSettingsModal();
            } else {
                alert("Wystąpił błąd podczas zapisywania ustawień.");
            }
        };
    }



    // --- 4. Pełne Wyszukiwanie ---
    // Zmienna trzymająca obecne wyniki wyszukiwania
    function updateSyncStatus(message, isError = false) {
        syncStatus.textContent = message;
        syncStatus.classList.toggle('text-red-600', isError);
        syncStatus.classList.toggle('text-slate-600', !isError);
    }

    if (searchBtn) {
        searchBtn.onclick = async () => {
            if (activeSearchId !== null) return;
            const fromInput = document.getElementById('date-from');
            const toInput = document.getElementById('date-to');
            if (!fromInput.value && !toInput.value) {
                const today = new Intl.DateTimeFormat('sv-SE', {
                    timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit'
                }).format(new Date());
                fromInput.value = toInput.value = today;
            } else if (!fromInput.value || !toInput.value) {
                updateSyncStatus('Podaj obie daty zakresu.', true);
                return;
            }

            const fromAmount = document.getElementById('filter-amount-from');
            const toAmount = document.getElementById('filter-amount-to');
            if (fromAmount.validity.badInput || toAmount.validity.badInput ||
                fromAmount.valueAsNumber > toAmount.valueAsNumber) {
                updateSyncStatus('Podaj poprawny zakres kwot brutto.', true);
                return;
            }

            const requestId = ++searchSequence;
            activeSearchId = requestId;
            searchBtn.disabled = true;
            updateSyncStatus('Pobieranie faktur z KSeF…');
            try {
                const result = await api.queryInvoices({
                    requestId,
                    dateFrom: fromInput.value,
                    dateTo: toInput.value,
                    subjectType: document.getElementById('subject-select').value,
                    ksefNumber: document.getElementById('filter-ksef-id').value.trim(),
                    invoiceNumber: document.getElementById('filter-invoice-num').value.trim(),
                    contractorName: document.getElementById('seller-search').value.trim(),
                    contractorNip: document.getElementById('filter-nip').value.trim(),
                    invoiceType: document.getElementById('filter-type').value,
                    amountFrom: fromAmount.value === '' ? null : fromAmount.valueAsNumber,
                    amountTo: toAmount.value === '' ? null : toAmount.valueAsNumber,
                    onlyThirdParty: document.getElementById('filter-third-party').checked
                });
                if (activeSearchId !== requestId) return;
                if (!result.success) {
                    updateSyncStatus(result.error, true);
                    return;
                }
                await window.renderInvoices(result.invoiceList, () => activeSearchId === requestId);
                if (activeSearchId !== requestId) return;
                updateSyncStatus(result.syncError
                    ? `Wyniki lokalne mogą być niepełne. ${result.syncError}`
                    : 'Zsynchronizowano.', !!result.syncError);
            } catch (error) {
                if (activeSearchId === requestId) updateSyncStatus(error.message, true);
            } finally {
                if (activeSearchId === requestId) {
                    activeSearchId = null;
                    searchBtn.disabled = false;
                }
            }
        };
    }

    api.onInvoiceSyncStatus(({ requestId, message }) => {
        if (activeSearchId === requestId) updateSyncStatus(message);
    });

    // --- 3. Wykrywanie braku internetu ---
    function handleConnection() {
        const offlineBanner = document.getElementById('offline-status');
        const activateBtn = document.getElementById('activate-btn');
        const searchBtn = document.getElementById('search-btn');

        if (navigator.onLine) {
            // Jesteśmy Online
            if (offlineBanner) offlineBanner.classList.add('hidden');

            // Odblokowujemy przycisk aktywacji
            if (activateBtn) {
                activateBtn.disabled = false;
                activateBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                activateBtn.innerText = "Aktywuj Program";
            }

            // Odblokowujemy przycisk wyszukiwania
            if (searchBtn) {
                searchBtn.style.opacity = "1";
            }
        } else {
            // Jesteśmy Offline
            if (offlineBanner) offlineBanner.classList.remove('hidden');

            // Blokujemy aktywację (bo bez neta i tak się nie uda)
            if (activateBtn) {
                activateBtn.disabled = true;
                activateBtn.classList.add('opacity-50', 'cursor-not-allowed');
                activateBtn.innerText = "Brak internetu";
            }

            // Przyciemniamy przycisk szukaj (jeśli jest na pulpicie)
            if (searchBtn) {
                searchBtn.style.opacity = "0.7";
            }
        }
    }

    // Nasłuchujemy zmian w locie
    window.addEventListener('online', handleConnection);
    window.addEventListener('offline', handleConnection);

    // Sprawdzamy status od razu przy uruchomieniu aplikacji
    handleConnection();
});
