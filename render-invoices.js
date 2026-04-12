// render-invoices.js

window.renderInvoices = async (invoices) => { // <--- ZMIANA: Dodano 'async'
    const container = document.getElementById('results-container');

    if (invoices && invoices.length > 0) {
        container.classList.remove('flex', 'items-center', 'justify-center', 'border-dashed', 'text-center', 'p-20');
        container.classList.add('p-0', 'items-start', 'justify-start', 'block', 'w-full');
    } else {
        container.classList.add('flex', 'items-center', 'justify-center', 'border-dashed', 'text-center', 'p-20');
        container.innerHTML = '<div class="text-slate-400 text-sm">Nie znaleziono faktur dla podanych filtrów.</div>';
        return;
    }

    // --- POBIERANIE HISTORII PLI (KROK 3) ---
    const exportedRes = await window.api.getExportedPli();
    const exportedPliList = exportedRes.success ? exportedRes.exported : [];

    // --- PASEK AKCJI MASOWYCH ---
    let html = `
        <div class="w-full bg-slate-50 border border-slate-200 rounded-t-lg p-3 flex justify-between items-center mb-0">
            <span class="text-xs font-bold text-slate-600">Znaleziono: ${invoices.length} faktur(y)</span>
            
            <div id="bulk-actions" class="hidden flex gap-2">
                <button onclick="downloadSelectedXml()" id="bulk-xml-btn" class="bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded font-bold text-[11px] uppercase shadow-sm">
                    Pobierz XML
                </button>
                <button onclick="downloadSelectedPdf()" id="bulk-pdf-btn" class="bg-red-600 hover:bg-red-500 text-white px-4 py-1.5 rounded font-bold text-[11px] uppercase shadow-sm">
                    Pobierz PDF
                </button>
                
                <button onclick="downloadSelectedPli()" id="bulk-pli-btn" class="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-1.5 rounded font-bold text-[11px] uppercase shadow-sm">
                    Paczka PLI
                </button>
            </div>
        </div>
    `;

    // --- TABELA Z CHECKBOXAMI ---
    html += `
    <div class="w-full bg-white border border-t-0 border-slate-200 rounded-b-lg overflow-x-auto shadow-sm">
        <table class="w-full text-left text-[11px] table-auto min-w-[980px]">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold">
                <tr>
                    <th class="p-4 w-12 text-center">
                        <input type="checkbox" id="select-all-cb" class="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-0 cursor-pointer">
                    </th>
                    <th class="p-4 tracking-wider">NR FAKTURY / KSEF</th>
                    <th class="p-4 tracking-wider whitespace-nowrap">DATY / TYP</th>
                    <th class="p-4 tracking-wider">KONTRAHENT</th>
                    <th class="p-4 text-right tracking-wider whitespace-nowrap">KWOTA BRUTTO</th>
                    <th class="p-4 text-center tracking-wider w-[110px]">AKCJE</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">`;

    invoices.forEach(inv => {
        const isExported = exportedPliList.includes(inv.ksefReferenceNumber);

        const pliBadge = isExported
            ? `<span class="bg-emerald-100 text-emerald-700 border border-emerald-200 text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider whitespace-nowrap">W PLI</span>`
            : '';

        html += `
        <tr class="hover:bg-slate-50/50 transition-colors">
            <td class="p-4 text-center align-top">
                <input type="checkbox" value="${inv.ksefReferenceNumber}" class="row-cb w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-0 cursor-pointer">
            </td>

            <td class="p-4 align-top min-w-[220px]">
                <div class="text-blue-600 font-bold text-sm mb-1 flex items-center flex-wrap gap-2">
                    ${inv.invoiceNumber} ${pliBadge}
                </div>
                <div class="text-slate-400 font-mono text-[9px] leading-tight break-all">${inv.ksefReferenceNumber}</div>
            </td>

            <td class="p-4 align-top whitespace-nowrap">
                <div class="text-slate-800 font-medium text-sm">
                    Wyst.: ${(inv.issueDate || "-").split("T")[0]}
                </div>
                <div class="text-slate-800 font-medium text-sm mt-0.5">
                    KSeF: ${(inv.invoicingDate || "-").split("T")[0]}
                </div>
                <span class="inline-block bg-slate-100 text-slate-500 text-[9px] font-bold px-1.5 py-0.5 rounded mt-1 border border-slate-200 uppercase">${inv.type}</span>
            </td>

            <td class="p-4 align-top min-w-[240px]">
                <div class="text-slate-900 font-bold text-sm uppercase leading-tight mb-1 break-words">${inv.sellerName}</div>
                <div class="text-slate-500 text-[10px]">NIP: ${inv.sellerNip || '---'}</div>
            </td>

            <td class="p-4 text-right align-top whitespace-nowrap">
                <div class="text-green-600 font-black text-sm">${inv.gross} PLN</div>
            </td>

            <td class="p-4 text-center align-top">
                <div class="flex justify-center items-center gap-2">
                    <button
                        onclick="previewInvoice('${inv.ksefReferenceNumber}')"
                        title="Podgląd"
                        aria-label="Podgląd faktury"
                        class="w-9 h-9 inline-flex items-center justify-center border border-blue-200 text-blue-600 hover:bg-blue-50 rounded font-bold transition-all shadow-sm shrink-0"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                    </button>

                    <button
                        onclick="downloadFile('${inv.ksefReferenceNumber}', 'pdf')"
                        class="w-9 h-9 inline-flex items-center justify-center border border-red-200 text-red-500 hover:bg-red-50 rounded font-bold text-[10px] uppercase transition-all shadow-sm shrink-0"
                    >
                        PDF
                    </button>
                </div>
            </td>
        </tr>`;
    });

    html += `</tbody></table></div>`;
    container.innerHTML = html;


    // --- LOGIKA ZAZNACZANIA CHECKBOXÓW ---
    const selectAllCb = document.getElementById('select-all-cb');
    const rowCbs = document.querySelectorAll('.row-cb');

    // TUTAJ ZMIANA: Szukamy teraz całego diva 'bulk-actions', a nie starego przycisku
    const bulkActionsContainer = document.getElementById('bulk-actions');

    const toggleBulkButton = () => {
        const anyChecked = Array.from(rowCbs).some(cb => cb.checked);
        if (bulkActionsContainer) {
            // Pokazujemy lub ukrywamy cały kontener z oboma przyciskami
            bulkActionsContainer.classList.toggle('hidden', !anyChecked);
        }
    };

    selectAllCb.addEventListener('change', (e) => {
        rowCbs.forEach(cb => cb.checked = e.target.checked);
        toggleBulkButton();
    });

    rowCbs.forEach(cb => {
        cb.addEventListener('change', toggleBulkButton);
    });
};



window.downloadSelectedXml = async () => {
    // 1. Pobieramy numery KSeF z zaznaczonych checkboxów
    const selectedKsefNumbers = Array.from(document.querySelectorAll('.row-cb:checked')).map(cb => cb.value);
    if (selectedKsefNumbers.length === 0) return;

    // 2. Pytamy o folder przez backend
    const targetFolder = await api.selectFolder();
    if (!targetFolder) return; // Jeśli użytkownik kliknął "Anuluj"

    // 3. Blokada przycisku (zwróć uwagę na poprawne ID z Twojego HTML-a)
    const btn = document.getElementById('bulk-xml-btn');
    const originalText = btn.innerText;
    btn.innerText = "POBIERANIE...";
    btn.disabled = true;

    let successCount = 0;

    // 4. Pętla pobierająca i zapisująca XML w tle
    for (const ksef of selectedKsefNumbers) {
        try {
            // Pobieramy surowy XML z backendu
            const res = await api.getInvoiceXml(ksef);

            if (res.success) {
                // Skoro mamy surowy XML jako tekst (res.xmlString), wysyłamy go do zapisu
                await api.saveXmlSilently({
                    folder: targetFolder,
                    filename: `Faktura_${ksef.replace(/[\/\\:*?"<>|]/g, '_')}.xml`, // bezpieczna nazwa pliku
                    content: res.xmlString // wysyłamy czysty tekst, a nie Base64 (jak przy PDF)
                });
                successCount++;
            }
        } catch (error) {
            console.error(`Błąd przy pobieraniu XML dla faktury ${ksef}:`, error);
        }
    }

    // 5. Powiadomienie o sukcesie
    alert(`Zakończono! Pobrano i zapisano ${successCount} plików XML w folderze:\n${targetFolder}`);

    // 6. Reset przycisków i interfejsu (identycznie jak w PDF)
    btn.innerText = originalText;
    btn.disabled = false;
    document.getElementById('select-all-cb').checked = false;
    document.querySelectorAll('.row-cb').forEach(cb => cb.checked = false);
    document.getElementById('bulk-actions').classList.add('hidden');
};

window.previewInvoice = async (ksefNumber) => {
    try {
        const res = await window.api.getInvoiceXml(ksefNumber);

        if (!res.success) {
            alert(res.error || 'Nie udało się pobrać XML faktury.');
            return;
        }

        await window.previewKsefHtml(res.xmlString);
    } catch (error) {
        console.error("Błąd podglądu:", error);
        alert("Nie udało się otworzyć podglądu faktury.");
    }
};

window.downloadSelectedPdf = async () => {
    const selectedCheckboxes = document.querySelectorAll('.row-cb:checked');
    const selectedKsefNumbers = Array.from(selectedCheckboxes).map(cb => cb.value);

    if (selectedKsefNumbers.length === 0) {
        alert("Wybierz przynajmniej jedną fakturę z listy.");
        return;
    }

    // 1. Pytamy o folder przez backend (Zabezpieczenie na różne formaty odpowiedzi)
    const folderResponse = await window.api.selectFolder();
    const targetFolder = typeof folderResponse === 'object' ? folderResponse.folderPath : folderResponse;

    if (!targetFolder) return; // Jeśli użytkownik kliknął "Anuluj"

    const btn = document.getElementById('bulk-pdf-btn');
    const originalText = btn.innerText;
    btn.innerText = "GENEROWANIE...";
    btn.disabled = true;

    let successCount = 0;

    // 2. Pobieramy arkusz stylów
    let xsltDoc;
    try {
        const parser = new DOMParser();
        const xsltResponse = await fetch('./styl.xsl');
        if (!xsltResponse.ok) throw new Error("Nie znaleziono pliku styl.xsl");
        const xsltText = await xsltResponse.text();
        xsltDoc = parser.parseFromString(xsltText, "text/xml");
    } catch (e) {
        alert("Błąd ładowania arkusza stylów XSLT: " + e.message);
        btn.innerText = originalText;
        btn.disabled = false;
        return;
    }

    const xsltProcessor = new XSLTProcessor();
    xsltProcessor.importStylesheet(xsltDoc);
    const parser = new DOMParser();

    // 3. Pętla pobierająca XML i generująca PDF
    for (const ksef of selectedKsefNumbers) {
        try {
            console.log(`[%c${ksef}%c] 1. Pobieranie XML...`, 'color: blue', 'color: black');
            const res = await window.api.getInvoiceXml(ksef);

            if (res.success) {
                console.log(`[%c${ksef}%c] 2. Konwersja XSLT...`, 'color: orange', 'color: black');
                const xmlDoc = parser.parseFromString(res.xmlString, "text/xml");
                const resultDocument = xsltProcessor.transformToDocument(xmlDoc);

                if (!resultDocument) {
                    console.error(`[%c${ksef}%c] BŁĄD: Transformacja XSLT zwróciła null! Plik XML może być uszkodzony lub niezgodny z arkuszem.`, 'color: red', 'color: black');
                    continue; // Pomijamy i idziemy do następnej
                }

                // Wstrzykujemy poprawki kosmetyczne
                const styleElement = resultDocument.createElement('style');
                styleElement.textContent = `
                    body { font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important; font-size: 11px !important; color: #333 !important; }
                    h1, h2, h3 { color: #2c3e50 !important; }
                    table { border-collapse: collapse !important; width: 100% !important; margin-bottom: 15px !important; }
                    th { background-color: #f8f9fa !important; color: #495057 !important; font-weight: 600 !important; border: 1px solid #dee2e6 !important; padding: 8px !important; text-align: left !important; }
                    td { border: 1px solid #dee2e6 !important; padding: 6px !important; }
                    .naglowek { background-color: #e9ecef !important; border: none !important; }
                `;
                resultDocument.head.appendChild(styleElement);

                const htmlString = new XMLSerializer().serializeToString(resultDocument);

                // Wysyłamy HTML do backendu
                console.log(`[%c${ksef}%c] 3. Zapis do PDF w backendzie...`, 'color: purple', 'color: black');
                const saveRes = await window.api.savePdfSilently({
                    html: htmlString,
                    ksefNumber: ksef,
                    folderPath: targetFolder
                });

                if (saveRes && saveRes.success) {
                    console.log(`[%c${ksef}%c] 4. SUKCES!`, 'color: green', 'color: black');
                    successCount++;
                } else {
                    console.error(`[%c${ksef}%c] BŁĄD ZAPISU:`, 'color: red', 'color: black', saveRes ? saveRes.error : "Brak odpowiedzi");
                }
            } else {
                console.error(`[%c${ksef}%c] BŁĄD XML:`, 'color: red', 'color: black', res.error);
            }
        } catch (error) {
            console.error(`[%c${ksef}%c] BŁĄD KRYTYCZNY PĘTLI:`, 'color: red', 'color: black', error);
        }
    }

    alert(`Zakończono! Wygenerowano i zapisano ${successCount} plików PDF w folderze:\n${targetFolder}`);

    // Reset przycisków i UI
    btn.innerText = originalText;
    btn.disabled = false;

    const selectAllCb = document.getElementById('select-all-cb');
    if (selectAllCb) selectAllCb.checked = false;
    document.querySelectorAll('.row-cb').forEach(cb => cb.checked = false);

    const bulkActions = document.getElementById('bulk-actions');
    if (bulkActions) bulkActions.classList.add('hidden');
};

window.downloadSelectedPli = async () => {
    const selectedKsefNumbers = Array.from(document.querySelectorAll('.row-cb:checked')).map(cb => cb.value);
    if (selectedKsefNumbers.length === 0) return;

    // --- ZAKTUALIZOWANE POBIERANIE DANYCH KONTO ---
    const configData = await window.api.getKSeFData();
    if (!configData.success || !configData.accounts || configData.accounts.length === 0) {
        alert("Brak skonfigurowanego konta!");
        return;
    }

    // Wyciągamy aktywne konto na podstawie indeksu
    const activeAcc = configData.accounts[configData.activeAccountIndex || 0];

    // Sprawdzamy czy aktywne konto ma wpisany rachunek
    if (!activeAcc.bankAccount) {
        alert("Brak numeru konta nadawcy! Przejdź do Ustawień i wpisz swój numer konta przed wygenerowaniem paczki PLI.");
        return;
    }

    const btn = document.getElementById('bulk-pli-btn');
    const originalText = btn.innerText;
    btn.innerText = "TWORZENIE PLI...";
    btn.disabled = true;

    let pliContent = "";
    let skippedCount = 0;
    let exportedKsefNumbers = [];

    const today = new Date();
    const dataRozliczenia = today.toISOString().split('T')[0].replace(/-/g, '');

    for (const ksef of selectedKsefNumbers) {
        try {
            const res = await window.api.getInvoiceXml(ksef);
            if (res.success) {
                const parser = new DOMParser();
                const xml = parser.parseFromString(res.xmlString, "text/xml");

                const findVal = (name) => {
                    const els = xml.getElementsByTagName("*");
                    for (let i = 0; i < els.length; i++) {
                        if (els[i].localName === name || els[i].nodeName.endsWith(`:${name}`)) return els[i].textContent.trim();
                    }
                    return "";
                };

                const kwotaBruttoZl = findVal('P_15');
                const nrFaktury = findVal('P_2');
                const rachunekOdbiorcy = findVal('NrRB');

                if (!rachunekOdbiorcy) {
                    skippedCount++;
                    continue;
                }

                const kwotaGrosze = Math.round(parseFloat(kwotaBruttoZl) * 100);
                const nazwaOdb = findVal('Nazwa') || `${findVal('ImiePierwsze')} ${findVal('Nazwisko')}`;
                const ulica = findVal('Ulica');
                const nrDomu = findVal('NrDomu');
                const kod = findVal('KodPocztowy');
                const miasto = findVal('Miejscowosc');

                // Używamy activeAcc zamiast starego configData
                const rachNadawcyClean = activeAcc.bankAccount.replace(/[^0-9]/g, '');
                const rachOdbiorcyClean = rachunekOdbiorcy.replace(/[^0-9]/g, '');

                const sorterNadawcy = rachNadawcyClean.substring(2, 10);
                const sorterOdbiorcy = rachOdbiorcyClean.substring(2, 10);

                const linia1Odb = nazwaOdb.replace(/\|/g, "").replace(/"/g, "'").substring(0, 35);
                const linia2Odb = `${ulica} ${nrDomu}`.replace(/\|/g, "").trim().substring(0, 35);
                const linia3Odb = `${kod} ${miasto}`.replace(/\|/g, "").trim().substring(0, 35);
                const poleOdbiorcy = `"${linia1Odb}|${linia2Odb}|${linia3Odb}|"`;

                // Używamy activeAcc zamiast starego configData
                const wpisanaNazwa = activeAcc.companyName || `NIP: ${activeAcc.nip}`;
                const wpisanyAdres = activeAcc.companyAddress || "";

                let linieNadawcy = [wpisanaNazwa.substring(0, 35), "", "", ""];
                if (wpisanyAdres) {
                    let czesciAdresu = wpisanyAdres.split('|').map(czesc => czesc.trim());
                    if (czesciAdresu[0]) linieNadawcy[1] = czesciAdresu[0].substring(0, 35);
                    if (czesciAdresu[1]) linieNadawcy[2] = czesciAdresu[1].substring(0, 35);
                    if (czesciAdresu[2]) linieNadawcy[3] = czesciAdresu[2].substring(0, 35);
                }
                const poleNadawcy = `"${linieNadawcy[0]}|${linieNadawcy[1]}|${linieNadawcy[2]}|${linieNadawcy[3]}"`;

                const bezpiecznyTytul = `Zapłata za fakturę ${nrFaktury}`.replace(/\|/g, "").replace(/"/g, "'").substring(0, 35);

                const line = `110,${dataRozliczenia},${kwotaGrosze},${sorterNadawcy},0,"${rachNadawcyClean}","${rachOdbiorcyClean}",${poleNadawcy},${poleOdbiorcy},0,${sorterOdbiorcy},"${bezpiecznyTytul}|||","","","51","${Date.now()}"\n`;

                pliContent += line;
                exportedKsefNumbers.push(ksef);
            }
        } catch (error) {
            console.error(`Błąd PLI przy fakturze ${ksef}:`, error);
        }
    }

    if (pliContent === "") {
        alert("Żadna z wybranych faktur nie zawierała numeru konta bankowego w systemie KSeF. Plik nie został utworzony.");
    } else {
        const dateStr = today.toISOString().split('T')[0];
        const saveRes = await window.api.saveTextFile({
            defaultFilename: `Paczka_Przelewow_${dateStr}.pli`,
            content: pliContent
        });

        if (saveRes.success) {
            const successCount = exportedKsefNumbers.length;

            await window.api.markExportedPli(exportedKsefNumbers);

            let msg = `Pomyślnie wygenerowano plik ELIXIR-0 z ${successCount} przelewami!\nZapisano w:\n${saveRes.path}`;
            if (skippedCount > 0) {
                msg += `\n\n(Pominięto ${skippedCount} faktur, które nie miały zdefiniowanego konta bankowego).`;
            }
            alert(msg);

            const searchBtn = document.querySelector('button[onclick="performSearch()"]') || document.getElementById('search-btn');
            if (searchBtn) {
                searchBtn.click();
            } else {
                console.log("Aby zobaczyć zaktualizowane etykiety PLI, odśwież wyniki wyszukiwania.");
            }
        }
    }

    btn.innerText = originalText;
    btn.disabled = false;
};