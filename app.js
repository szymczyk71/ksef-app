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
    clearCacheBtn?.addEventListener('click', window.clearInvoiceCache);
    closeSettingsBtn?.addEventListener('click', window.closeSettings);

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
    function updateSyncStatus(text = "", type = "idle") {
        const syncStatus = document.getElementById('sync-status');
        if (!syncStatus) return;

        syncStatus.innerText = text;

        if (!text) {
            syncStatus.className = "text-xs font-medium transition-colors duration-300";
            return;
        }

        if (type === "running") {
            syncStatus.className = "text-xs font-medium transition-colors duration-300 text-blue-500 animate-pulse ml-2";
        } else if (type === "waiting") {
            syncStatus.className = "text-xs font-medium transition-colors duration-300 text-amber-600 animate-pulse ml-2";
        } else if (type === "success") {
            syncStatus.className = "text-xs font-medium transition-colors duration-300 text-green-600 ml-2";
        } else if (type === "error") {
            syncStatus.className = "text-xs font-medium transition-colors duration-300 text-red-600 ml-2";
        } else {
            syncStatus.className = "text-xs font-medium transition-colors duration-300";
        }
    }
    let currentInvoices = [];

    if (searchBtn) {
        searchBtn.onclick = async () => {
            let dateFrom = document.getElementById('date-from').value;
            let dateTo = document.getElementById('date-to').value;
            const subjectType = document.getElementById('subject-select').value;

            if (!dateFrom || !dateTo) {
                const today = new Date().toISOString().split('T')[0];
                dateFrom = today;
                dateTo = today;
                document.getElementById('date-from').value = dateFrom;
                document.getElementById('date-to').value = dateTo;
            }

            const filters = {
                dateFrom,
                dateTo,
                subjectType,
                ksefNumber: document.getElementById('filter-ksef-id')?.value?.trim() || "",
                invoiceNumber: document.getElementById('filter-invoice-num')?.value?.trim() || "",
                contractorName: document.getElementById('seller-search')?.value?.trim() || "",
                contractorNip: document.getElementById('filter-nip')?.value?.trim() || "",
                invoiceType: document.getElementById('filter-type')?.value || "all",
                amountFrom: parseFloat(document.getElementById('filter-amount-from')?.value) || 0,
                amountTo: parseFloat(document.getElementById('filter-amount-to')?.value) || 9999999,
                onlyThirdParty: document.getElementById('filter-third-party')?.checked || false
            };

            currentInvoices = [];

            const originalBtnText = searchBtn.innerText;
            searchBtn.innerText = "Wyszukiwanie...";
            searchBtn.disabled = true;

            try {
                const res = await window.api.queryInvoices(filters);

                if (!res.success) {
                    if (res.error && res.error.includes("401")) {
                        alert("Twoja sesja KSeF wygasła, lub ministerstwo finanów ma wewnętrzne problemy. Sprawdź ważność tokenu KSeF.");
                    } else {
                        console.error("Błąd wyszukiwania API: ", res.error);
                    }

                    // Błąd? Przywracamy przycisk i przerywamy.
                    searchBtn.innerText = originalBtnText;
                    searchBtn.disabled = false;
                    return;
                }

                // 2. Renderowanie tego, co już mamy
                currentInvoices = res.invoiceList || [];
                if (typeof window.renderInvoices === 'function') {
                    await window.renderInvoices(currentInvoices);
                }

                // 3. OD RAZU odblokowujemy przycisk
                searchBtn.innerText = originalBtnText;
                searchBtn.disabled = false;

                // 4. Logika paska postępu (w tle)
                const syncStatus = document.getElementById('sync-status');

                if (!res.isComplete) {
                    if (currentInvoices.length > 0) {
                        if (res.syncStatus === 'waiting_for_retry') {
                            updateSyncStatus(`• ${res.message || "Oczekiwanie na kolejne faktury z KSeF..."}`, "waiting");
                        } else {
                            updateSyncStatus(`• ${res.message || "Szukam kolejnych w KSeF..."}`, "running");
                        }
                    } else {
                        const container = document.getElementById('results-container');
                        if (container) {
                            container.innerHTML = `
                <div class="flex flex-col items-center justify-center p-20 border-dashed text-center">
                    <div class="w-8 h-8 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-4"></div>
                    <div class="text-blue-500 font-bold text-sm animate-pulse">
                        ${res.message || "Pobieram faktury z KSeF. Za chwilę się tu pojawią..."}
                    </div>
                </div>
            `;
                        }
                    }
                } else {
                    updateSyncStatus("• Zsynchronizowano", "success");
                    setTimeout(() => updateSyncStatus(""), 3000);
                }

            } catch (err) {
                console.error("Wystąpił błąd komunikacji: ", err.message);
                // Krytyczny błąd? Przywracamy przycisk
                searchBtn.innerText = originalBtnText;
                searchBtn.disabled = false;
            }
        };
    }

// --- 5. Nasłuchiwanie na eventy z tła (Streaming) ---
    if (window.api) {
        window.api.onBackgroundChunk((data) => {
            const newInvoices = data.newInvoices || [];

            // --- NAPRAWA DUPLIKATÓW ---
            // Tworzymy mapę (słownik), żeby nadpisywać duplikaty po unikalnym numerze KSeF
            const invoiceMap = new Map();

            // 1. Najpierw wrzucamy to, co już mamy w tabeli
            currentInvoices.forEach(inv => {
                invoiceMap.set(inv.ksefReferenceNumber, inv);
            });

            // 2. Potem wrzucamy nowe z tła. Jeśli nowa faktura ma taki sam numer KSeF,
            // to Mapa automatycznie ją złączy/zignoruje duplikat!
            newInvoices.forEach(inv => {
                invoiceMap.set(inv.ksefReferenceNumber, inv);
            });

            // 3. Zamieniamy Mapę z powrotem na zwykłą tablicę
            currentInvoices = Array.from(invoiceMap.values());
            // --------------------------

            // Płynne doładowanie tabeli
            if (typeof window.renderInvoices === 'function') {
                window.renderInvoices(currentInvoices);
            }
        });

        // Kiedy MF rzuca statusem 429 i każe czekać
        window.api.onBackgroundWarning((data) => {
            console.warn("[OSTRZEŻENIE]:", data.message);
            updateSyncStatus(`• ${data.message || "KSeF chwilowo ogranicza zapytania..."}`, "waiting");
        });

        // Kiedy pobieranie dobiegnie końca
        window.api.onBackgroundComplete((data) => {
            if (searchBtn) {
                searchBtn.disabled = false;
            }

            if (data.isTruncated) {
                console.warn("[OSTRZEŻENIE] KSeF zgłosił isTruncated: true. Zakres dat mógł być zbyt duży dla API Ministerstwa.");
            }
        });

        // Kiedy wystąpi krytyczny błąd w tle
        window.api.onBackgroundError((data) => {
            console.error("[TŁO BŁĄD KRYTYCZNY]: ", data.error);
            updateSyncStatus(`• Błąd synchronizacji: ${data.error || "Nieznany błąd"}`, "error");

            if (searchBtn) {
                searchBtn.disabled = false;
            }
        });

        window.api.onInvoiceSyncStatus((data) => {
            if (!data) return;

            if (data.status === 'running') {
                updateSyncStatus(`• ${data.message || "Pobieranie faktur z KSeF..."}`, "running");
            } else if (data.status === 'waiting_for_retry') {
                const sec = Math.ceil((data.retryInMs || 0) / 1000);
                updateSyncStatus(`• ${data.message || "Oczekiwanie na dalsze pobieranie..."} (${sec}s)`, "waiting");
            } else if (data.status === 'completed') {
                updateSyncStatus("• Zsynchronizowano", "success");
                setTimeout(() => updateSyncStatus(""), 3000);
            } else if (data.status === 'error') {
                updateSyncStatus(`• Błąd synchronizacji: ${data.error || data.message || "Nieznany błąd"}`, "error");
            }
        });

        window.api.onInvoiceSyncRefreshNeeded(() => {
            if (typeof performSearch === 'function') {
                performSearch();
            } else if (searchBtn && typeof searchBtn.onclick === 'function') {
                searchBtn.onclick();
            }
        });
    }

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
