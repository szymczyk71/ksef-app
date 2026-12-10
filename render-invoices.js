// render-invoices.js

function escapePliText(value = "") {
    return String(value)
        .replace(/\r?\n/g, " ")
        .replace(/\|/g, " ")
        .replace(/"/g, '""')
        .replace(/\s+/g, " ")
        .trim();
}

function splitIntoLines(text, maxLen = 35, maxLines = 4) {
    const clean = escapePliText(text);
    if (!clean) return Array(maxLines).fill("");

    const words = clean.split(" ");
    const lines = [];
    let current = "";

    for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;

        if (candidate.length <= maxLen) {
            current = candidate;
        } else {
            if (current) {
                lines.push(current);
                current = word;
            } else {
                lines.push(word.slice(0, maxLen));
                current = word.slice(maxLen);
            }
        }

        if (lines.length >= maxLines) break;
    }

    if (lines.length < maxLines && current) {
        lines.push(current);
    }

    while (lines.length < maxLines) {
        lines.push("");
    }

    return lines.slice(0, maxLines);
}

function buildBeneficiaryLines(name, address) {
    const cleanName = escapePliText(name);
    const cleanAddress = escapePliText(address);

    // Najpierw cała nazwa do maks. 4 linii
    const allNameLines = splitIntoLines(cleanName, 35, 4);
    const result = allNameLines.filter(Boolean);

    // Ostrzeżenie tylko wtedy, gdy sama nazwa nie mieści się w 4x35
    const wasNameTruncated = cleanName.length > result.join(" ").length;

    // Jeśli nazwa zajęła mniej niż 4 linie, próbujemy dołożyć adres
    if (result.length < 4 && cleanAddress) {
        const freeSlots = 4 - result.length;
        const addressLines = splitIntoLines(cleanAddress, 35, freeSlots).filter(Boolean);
        result.push(...addressLines);
    }

    while (result.length < 4) {
        result.push("");
    }

    return {
        lines: result.slice(0, 4),
        wasNameTruncated
    };
}

const invoiceHtmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const invoiceDateFormatter = new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', dateStyle: 'short' });

function escapeInvoiceHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, character => invoiceHtmlEntities[character]);
}

function formatInvoiceDay(value) {
    const timestamp = Date.parse(value);
    return Number.isFinite(timestamp) ? invoiceDateFormatter.format(timestamp) : '-';
}

function renderPliBadges(container, { exportedPli, manualTransfers }) {
    const exportedNumbers = new Set(exportedPli);
    for (const badge of container.querySelectorAll('[data-pli-status]')) {
        const ksefNumber = badge.dataset.pliStatus;
        const exported = exportedNumbers.has(ksefNumber);
        const reason = Object.hasOwn(manualTransfers, ksefNumber) ? manualTransfers[ksefNumber] : '';
        const colors = exported ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-red-100 text-red-600 border-red-200';
        badge.className = `${colors} border text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wider whitespace-nowrap`;
        badge.textContent = exported ? 'W PLI' : (reason ? 'Wymaga ręcznego przelewu' : '');
        badge.title = exported ? '' : reason;
        badge.hidden = !badge.textContent;
    }
}

function clearInvoiceSelection() {
    const selectAll = document.getElementById('select-all-cb');
    if (selectAll) selectAll.checked = false;
    document.querySelectorAll('.row-cb').forEach(checkbox => { checkbox.checked = false; });
    document.getElementById('bulk-actions')?.classList.add('hidden');
}

window.renderInvoices = async (invoices, isCurrent = () => true) => {
    const container = document.getElementById('results-container');

    if (invoices && invoices.length > 0) {
        container.classList.remove('flex', 'items-center', 'justify-center', 'border-dashed', 'text-center', 'p-20');
        container.classList.add('p-0', 'items-start', 'justify-start', 'block', 'w-full');
    } else {
        container.classList.add('flex', 'items-center', 'justify-center', 'border-dashed', 'text-center', 'p-20');
        container.innerHTML = '<div class="text-slate-400 text-sm">Nie znaleziono faktur dla podanych filtrów.</div>';
        return;
    }

    // --- POBIERANIE HISTORII PLI ---
    const pliHistory = await window.api.getPliHistory();
    if (!isCurrent()) return;

    // --- PASEK AKCJI MASOWYCH Z MIEJSCEM NA STATUS ---
    let html = `
        <div class="w-full bg-slate-50 border border-slate-200 rounded-t-lg p-3 flex justify-between items-center mb-0">
            <div class="flex items-center gap-3">
                <span class="text-xs font-bold text-slate-600">Znaleziono: ${invoices.length} faktur(y)</span>
            </div>
            
            <div id="bulk-actions" class="hidden flex gap-2">
                <button id="bulk-xml-btn" class="bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded font-bold text-[11px] uppercase shadow-sm">
                    Pobierz XML
                </button>
                <button id="bulk-pdf-btn" class="bg-red-600 hover:bg-red-500 text-white px-4 py-1.5 rounded font-bold text-[11px] uppercase shadow-sm">
                    Pobierz PDF
                </button>
                <button id="bulk-pli-btn" class="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-1.5 rounded font-bold text-[11px] uppercase shadow-sm">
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
        // Bezpieczne formatowanie kwoty (zawsze 2 miejsca po przecinku)
        const formattedGross = Number(inv.gross).toFixed(2);
        const ksefNumber = escapeInvoiceHtml(inv.ksefReferenceNumber);

        html += `
        <tr class="hover:bg-slate-50/50 transition-colors">
            <td class="p-4 text-center align-top">
                <input type="checkbox" value="${ksefNumber}" class="row-cb w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-0 cursor-pointer">
            </td>

            <td class="p-4 align-top min-w-[220px]">
                <div class="text-blue-600 font-bold text-sm mb-1 flex items-center flex-wrap gap-2">
                    ${escapeInvoiceHtml(inv.invoiceNumber)} <span data-pli-status="${ksefNumber}" hidden></span>
                </div>
                <div class="text-slate-400 font-mono text-[9px] leading-tight break-all">${ksefNumber}</div>
            </td>

            <td class="p-4 align-top whitespace-nowrap">
                <div class="text-slate-800 font-medium text-sm">
                    Wyst.: ${escapeInvoiceHtml((inv.issueDate || "-").split("T")[0])}
                </div>
                <div class="text-slate-800 font-medium text-sm mt-0.5">
                    KSeF: ${escapeInvoiceHtml(formatInvoiceDay(inv.invoicingDate))}
                </div>
                <span class="inline-block bg-slate-100 text-slate-500 text-[9px] font-bold px-1.5 py-0.5 rounded mt-1 border border-slate-200 uppercase">${escapeInvoiceHtml(inv.type)}</span>
            </td>

            <td class="p-4 align-top min-w-[240px]">
                <div class="text-slate-900 font-bold text-sm uppercase leading-tight mb-1 break-words">${escapeInvoiceHtml(inv.sellerName)}</div>
                <div class="text-slate-500 text-[10px]">NIP: ${escapeInvoiceHtml(inv.sellerNip || '---')}</div>
            </td>

            <td class="p-4 text-right align-top whitespace-nowrap">
                <div class="text-green-600 font-black text-sm">${formattedGross} ${escapeInvoiceHtml(inv.currency || "")}</div>
            </td>

            <td class="p-4 text-center align-top">
                <div class="flex justify-center items-center gap-2">
                <button
                    data-action="preview-invoice"
                    data-ksef="${ksefNumber}"
                    title="Podgląd"
                    class="w-9 h-9 inline-flex items-center justify-center border border-blue-200 text-blue-600 hover:bg-blue-50 rounded font-bold transition-all shadow-sm shrink-0"
                >
                        <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                    </button>

                <button
                    data-action="download-pdf"
                    data-ksef="${ksefNumber}"
                    class="w-9 h-9 inline-flex items-center justify-center border border-red-200 text-red-500 hover:bg-red-50 rounded font-bold text-[10px] uppercase transition-all shadow-sm shrink-0"
                >PDF</button>
                </div>
            </td>
        </tr>`;
    });

    html += `</tbody></table></div>`;
    container.innerHTML = html;
    if (pliHistory.success) renderPliBadges(container, pliHistory);

    const bulkXmlBtn = document.getElementById('bulk-xml-btn');
    const bulkPdfBtn = document.getElementById('bulk-pdf-btn');
    const bulkPliBtn = document.getElementById('bulk-pli-btn');

    bulkXmlBtn?.addEventListener('click', window.downloadSelectedXml);
    bulkPdfBtn?.addEventListener('click', window.downloadSelectedPdf);
    bulkPliBtn?.addEventListener('click', window.downloadSelectedPli);

    container.querySelectorAll('[data-action="preview-invoice"]').forEach(btn => {
        btn.addEventListener('click', () => {
            const ksef = btn.dataset.ksef || '';
            window.previewInvoice(ksef);
        });
    });

    container.querySelectorAll('[data-action="download-pdf"]').forEach(btn => {
        btn.addEventListener('click', () => {
            const ksef = btn.dataset.ksef || '';
            window.downloadFile(ksef, 'pdf');
        });
    });

    // --- LOGIKA ZAZNACZANIA CHECKBOXÓW ---
    const selectAllCb = document.getElementById('select-all-cb');
    const rowCbs = document.querySelectorAll('.row-cb');
    const bulkActionsContainer = document.getElementById('bulk-actions');

    const toggleBulkButton = () => {
        const anyChecked = Array.from(rowCbs).some(cb => cb.checked);
        if (bulkActionsContainer) {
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
    const selectedKsefNumbers = Array.from(document.querySelectorAll('.row-cb:checked')).map(cb => cb.value);
    if (selectedKsefNumbers.length === 0) return;

    const targetFolder = await api.selectFolder();
    if (!targetFolder) return;

    const btn = document.getElementById('bulk-xml-btn');
    const originalText = btn.innerText;
    btn.innerText = "POBIERANIE...";
    btn.disabled = true;

    let successCount = 0;

    for (const ksef of selectedKsefNumbers) {
        try {
            const res = await api.getInvoiceXml(ksef);
            if (res.success) {
                await api.saveXmlSilently({
                    folder: targetFolder,
                    filename: `Faktura_${ksef.replace(/[\/\\:*?"<>|]/g, '_')}.xml`,
                    content: res.xmlString
                });
                successCount++;
            }
        } catch (error) {
            // Ciche pominięcie błędu pojedynczego pliku
        }
    }

    alert(`Zakończono! Pobrano i zapisano ${successCount} plików XML w folderze:\n${targetFolder}`);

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

        await window.previewKsefHtml(
            res.xmlString,
            ksefNumber
        );
    } catch (error) {
        console.error('Błąd podglądu faktury:', error);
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

    const folderResponse = await window.api.selectFolder();
    const targetFolder = typeof folderResponse === 'object'
        ? folderResponse.folderPath
        : folderResponse;

    if (!targetFolder) return;

    const btn = document.getElementById('bulk-pdf-btn');
    const originalText = btn ? btn.innerText : '';

    if (btn) {
        btn.innerText = "GENEROWANIE...";
        btn.disabled = true;
    }

    let successCount = 0;
    let errorCount = 0;

    for (const ksefNumber of selectedKsefNumbers) {
        try {
            console.log('Generowanie PDF — numer KSeF:', ksefNumber);

            const res = await window.api.getInvoiceXml(ksefNumber);

            if (!res.success) {
                console.warn('Nie udało się pobrać XML dla:', ksefNumber, res.error);
                errorCount++;
                continue;
            }

            const htmlString = await window.generateKsefHtml(
                res.xmlString,
                ksefNumber
            );

            const saveRes = await window.api.savePdfSilently({
                html: htmlString,
                ksefNumber: ksefNumber,
                folderPath: targetFolder
            });

            if (saveRes && saveRes.success) {
                successCount++;
            } else {
                console.warn('Nie udało się zapisać PDF dla:', ksefNumber, saveRes);
                errorCount++;
            }
        } catch (error) {
            console.error('Błąd generowania PDF dla:', ksefNumber, error);
            errorCount++;
        }
    }

    alert(
        `Zakończono!\n` +
        `Wygenerowano i zapisano ${successCount} plików PDF.\n` +
        `Błędy: ${errorCount}\n\n` +
        `Folder:\n${targetFolder}`
    );

    if (btn) {
        btn.innerText = originalText;
        btn.disabled = false;
    }

    clearInvoiceSelection();
};

window.downloadSelectedPli = async () => {
    const selectedKsefNumbers = Array.from(document.querySelectorAll('.row-cb:checked')).map(cb => cb.value);
    if (selectedKsefNumbers.length === 0) return;

    const configData = await window.api.getKSeFData();
    if (!configData.success || !configData.accounts || configData.accounts.length === 0) {
        alert("Brak skonfigurowanego konta!");
        return;
    }

    const activeAcc = configData.accounts[configData.activeAccountIndex || 0];

    const rachNadawcyClean = String(activeAcc?.bankAccount || '').replace(/\D/g, '');
    if (rachNadawcyClean.length < 10) {
        alert("Brak numeru konta nadawcy! Przejdź do Ustawień i wpisz swój numer konta przed wygenerowaniem paczki PLI.");
        return;
    }

    const btn = document.getElementById('bulk-pli-btn');
    const originalText = btn.innerText;
    btn.innerText = "TWORZENIE PLI...";
    btn.disabled = true;

    let pliContent = "";
    const skipped = [];
    const prepared = [];
    const truncatedBeneficiaries = [];

    const today = new Date();
    const dataRozliczenia = today.toISOString().split('T')[0].replace(/-/g, '');

    try {
        for (const ksef of selectedKsefNumbers) {
            try {
                const res = await window.api.getInvoiceXml(ksef);
                if (!res.success) {
                    skipped.push({ ksefNumber: ksef, reason: 'Nie udało się pobrać faktury z KSeF.' });
                    continue;
                }

                const parser = new DOMParser();
                const xml = parser.parseFromString(res.xmlString, "text/xml");
                if (xml.querySelector('parsererror')) {
                    skipped.push({ ksefNumber: ksef, reason: 'Nie udało się odczytać XML faktury.' });
                    continue;
                }

                const findVal = (name) => {
                    const els = xml.getElementsByTagName("*");
                    for (let i = 0; i < els.length; i++) {
                        if (els[i].localName === name || els[i].nodeName.endsWith(`:${name}`)) {
                            return (els[i].textContent || "").trim();
                        }
                    }
                    return "";
                };

                const kwotaBruttoZl = findVal('P_15');
                const nrFaktury = findVal('P_2');
                const rachunekOdbiorcy = findVal('NrRB');

                if (!rachunekOdbiorcy) {
                    skipped.push({ ksefNumber: ksef, reason: 'Brak rachunku odbiorcy na fakturze.' });
                    continue;
                }

                const kwotaGrosze = Math.round(parseFloat(kwotaBruttoZl) * 100);
                if (!Number.isFinite(kwotaGrosze)) {
                    skipped.push({ ksefNumber: ksef, reason: 'Nie udało się odczytać kwoty brutto.' });
                    continue;
                }

                const nazwaOdb = findVal('Nazwa') || `${findVal('ImiePierwsze')} ${findVal('Nazwisko')}`.trim();
                const ulica = findVal('Ulica');
                const nrDomu = findVal('NrDomu');
                const kod = findVal('KodPocztowy');
                const miasto = findVal('Miejscowosc');

                const rachOdbiorcyClean = String(rachunekOdbiorcy || "").replace(/\D/g, '');

                if (rachOdbiorcyClean.length < 10) {
                    skipped.push({ ksefNumber: ksef, reason: 'Nieprawidłowy rachunek odbiorcy.' });
                    continue;
                }

                const sorterNadawcy = rachNadawcyClean.substring(2, 10);
                const sorterOdbiorcy = rachOdbiorcyClean.substring(2, 10);

                // ODBIORCA: dynamiczne zarządzanie 4 liniami
                const pelnyAdresOdb = [ulica, nrDomu, kod, miasto].filter(Boolean).join(" ");
                const beneficiary = buildBeneficiaryLines(nazwaOdb, pelnyAdresOdb);
                const poleOdbiorcy = `"${beneficiary.lines.join("|")}"`;

                if (beneficiary.wasNameTruncated) {
                    truncatedBeneficiaries.push({
                        ksef,
                        invoiceNumber: nrFaktury || ksef,
                        name: nazwaOdb
                    });
                }

                // NADAWCA: 2 linie nazwy + 2 linie adresu
                const wpisanaNazwa = activeAcc.companyName || `NIP: ${activeAcc.nip}`;
                const wpisanyAdres = activeAcc.companyAddress || "";

                const nazwaNadawcyLines = splitIntoLines(wpisanaNazwa, 35, 2);
                const adresParts = wpisanyAdres
                    ? wpisanyAdres.split('|').map(czesc => escapePliText(czesc))
                    : [];

                const linieNadawcy = [
                    nazwaNadawcyLines[0] || "",
                    nazwaNadawcyLines[1] || "",
                    (adresParts[0] || "").substring(0, 35),
                    ([adresParts[1], adresParts[2]].filter(Boolean).join(" ") || "").substring(0, 35)
                ];

                const poleNadawcy = `"${linieNadawcy.join("|")}"`;

                // TYTUŁ: 4 linie po 35 znaków
                const tytulLines = splitIntoLines(`Zapłata za fakturę ${nrFaktury}`, 35, 4);
                const poleTytulu = `"${tytulLines.join("|")}"`;

                const line =
                    `110,${dataRozliczenia},${kwotaGrosze},${sorterNadawcy},${sorterOdbiorcy},` +
                    `"${rachNadawcyClean}","${rachOdbiorcyClean}",${poleNadawcy},${poleOdbiorcy},` +
                    `,${sorterOdbiorcy},${poleTytulu},"","","51","",""\n`;

                pliContent += line;
                prepared.push(ksef);
            } catch (error) {
                console.error(`Błąd tworzenia PLI dla ${ksef}:`, error);
                skipped.push({ ksefNumber: ksef, reason: 'Błąd przygotowania faktury do paczki PLI.' });
            }
        }

        let saveResult = null;
        if (prepared.length > 0) {
            try {
                saveResult = await window.api.saveTextFile({
                    defaultFilename: `Paczka_Przelewow_${today.toISOString().split('T')[0]}.pli`,
                    content: pliContent
                });
            } catch (error) {
                saveResult = { success: false, error: error.message };
            }
        }

        const exported = saveResult?.success ? prepared : [];
        let message = 'Nie utworzono paczki PLI.';
        if (saveResult?.success) {
            message = `Zapisano paczkę PLI z ${exported.length} przelewami.\n${saveResult.path}`;
        } else if (saveResult?.error === 'Anulowano zapis') {
            message = 'Anulowano zapis paczki PLI.';
        } else if (saveResult) {
            message = `Nie udało się zapisać paczki PLI. ${saveResult.error || ''}`.trim();
        }

        if (skipped.length > 0) message += `\n\nPominięte faktury: ${skipped.length}.`;
        if (exported.length > 0 || skipped.length > 0) {
            try {
                const history = await window.api.recordPliResult({ exported, skipped });
                if (!history.success) throw new Error('Zapis historii PLI nie powiódł się.');
                renderPliBadges(document.getElementById('results-container'), history);
            } catch (error) {
                console.error('Błąd aktualizacji oznaczeń PLI:', error);
                message += '\n\nNie udało się zaktualizować oznaczeń w tabeli.';
            }
        }

        if (saveResult?.success && truncatedBeneficiaries.length > 0) {
            const previewList = truncatedBeneficiaries
                .slice(0, 5)
                .map(item => `- ${item.invoiceNumber}: ${item.name}`)
                .join('\n');

            message += `\n\nUwaga: ${truncatedBeneficiaries.length} nazw odbiorców przekroczyło limit 140 znaków (4x35) w formacie PLI. Nazwy zostały skrócone.\n\n${previewList}`;
            if (truncatedBeneficiaries.length > 5) {
                message += `\n... i ${truncatedBeneficiaries.length - 5} kolejnych.`;
            }
        }
        if (saveResult?.success) clearInvoiceSelection();
        alert(message);
    } finally {
        btn.innerText = originalText;
        btn.disabled = false;
    }
};
