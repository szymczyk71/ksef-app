// pdf-generator.js

const bufferToBase64 = (buffer) => {
    return new Promise((resolve) => {
        const blob = new Blob([buffer]);
        const reader = new FileReader();
        reader.onload = (e) => resolve((e.target.result).split(',')[1]);
        reader.readAsDataURL(blob);
    });
};

const formatMoney = (value) => {
    const num = parseFloat(value);
    if (Number.isNaN(num)) return "0,00";
    return num.toLocaleString("pl-PL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

window.generateKsefPdf = async (xmlString, ksefNumber, returnBase64 = false) => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const QRCode = window.QRCode;

    // --- ŁADOWANIE CZCIONEK ---
    try {
        const fontUrl = "https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Regular.ttf";
        const fontBoldUrl = "https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Medium.ttf";
        const [resReg, resBold] = await Promise.all([fetch(fontUrl), fetch(fontBoldUrl)]);
        const [bufReg, bufBold] = await Promise.all([resReg.arrayBuffer(), resBold.arrayBuffer()]);

        doc.addFileToVFS("Roboto-Regular.ttf", await bufferToBase64(bufReg));
        doc.addFont("Roboto-Regular.ttf", "Roboto", "normal");
        doc.addFileToVFS("Roboto-Bold.ttf", await bufferToBase64(bufBold));
        doc.addFont("Roboto-Bold.ttf", "Roboto", "bold");
        doc.setFont("Roboto", "normal");
    } catch (err) {
        console.error("Błąd ładowania czcionek:", err);
    }

    const parser = new DOMParser();
    const xml = parser.parseFromString(xmlString, "text/xml");

    const findValue = (parent, name) => {
        if (!parent) return "";
        const elements = parent.getElementsByTagName("*");
        for (let i = 0; i < elements.length; i++) {
            if (elements[i].localName === name) return elements[i].textContent.trim().replace(/&/g, "") || "";
        }
        return "";
    };

    const getAddressBlock = (podmiotType) => {
        let podmiot = null;
        const xmlElements = xml.getElementsByTagName("*");
        for (let i = 0; i < xmlElements.length; i++) {
            if (xmlElements[i].localName === podmiotType) {
                podmiot = xmlElements[i];
                break;
            }
        }

        if (!podmiot) return { nazwa: "Brak danych", nip: "", adres: "Brak adresu" };

        const nazwa = findValue(podmiot, "Nazwa") ||
            `${findValue(podmiot, "ImiePierwsze")} ${findValue(podmiot, "Nazwisko")}`.trim();
        const nip = findValue(podmiot, "NIP");

        let adresNode = null;
        const children = podmiot.getElementsByTagName("*");
        for (let i = 0; i < children.length; i++) {
            if (children[i].localName === "Adres") {
                adresNode = children[i];
                break;
            }
        }

        if (!adresNode) return { nazwa, nip, adres: "Brak adresu" };

        const kraj = findValue(adresNode, "KodKraju") || "PL";
        const adresL1 = findValue(adresNode, "AdresL1");

        if (adresL1) return { nazwa, nip, adres: `${adresL1}\n${kraj === "PL" ? "Polska" : kraj}` };

        const ulica = findValue(adresNode, "Ulica");
        const nrDomu = findValue(adresNode, "NrDomu");
        const nrLokalu = findValue(adresNode, "NrLokalu");
        const kod = findValue(adresNode, "KodPocztowy");
        const miasto = findValue(adresNode, "Miejscowosc");

        let linia1 = `${ulica} ${nrDomu}`.trim();
        if (nrLokalu) linia1 += `/${nrLokalu}`;
        const adres = `${linia1}\n${kod} ${miasto}\n${kraj === "PL" ? "Polska" : kraj}`.trim();

        return { nazwa, nip, adres };
    };

    // --- POBIERANIE DANYCH ---
    const sprzedawca = getAddressBlock('Podmiot1');
    const nabywca = getAddressBlock('Podmiot2');
    const nrFaktury = findValue(xml, 'P_2');
    const dataWystawienia = findValue(xml, 'P_1');
    const waluta = findValue(xml, 'KodWaluty') || 'PLN';
    const brutto = findValue(xml, 'P_15');

    // Szukanie wierszy (potrzebne m.in. do rozpoznania typu faktury)
    const faWiersze = [];
    const zamWiersze = [];
    const allNodes = xml.getElementsByTagName("*");
    for (let i = 0; i < allNodes.length; i++) {
        if (allNodes[i].localName === 'FaWiersz') faWiersze.push(allNodes[i]);
        if (allNodes[i].localName === 'ZamWiersz') zamWiersze.push(allNodes[i]);
    }

    // ROZPOZNAWANIE TYPU FAKTURY
    const rodzajFakturyKod = findValue(xml, 'RodzajFaktury');
    let rodzajFakturyTekst = "Faktura podstawowa";

    // Sprytny mechanizm zgadujący, czy to zaliczka:
    if (rodzajFakturyKod === "ZAL" || zamWiersze.length > 0 || (faWiersze.length === 0 && parseFloat(brutto) > 0)) {
        rodzajFakturyTekst = "Faktura zaliczkowa";
    } else if (rodzajFakturyKod === "ROZ") {
        rodzajFakturyTekst = "Faktura rozliczeniowa";
    } else if (rodzajFakturyKod === "KOR") {
        rodzajFakturyTekst = "Faktura korygująca";
    }

    const terminPlatnosci = findValue(xml, 'TerminPlatnosci') || findValue(xml, 'Termin') || "Nie podano";
    let formaPlatnosci = findValue(xml, 'FormaPlatnosci') || "Nie podano";
    if (formaPlatnosci === "1") formaPlatnosci = "Gotówka";
    if (formaPlatnosci === "2") formaPlatnosci = "Karta";
    if (formaPlatnosci === "6") formaPlatnosci = "Przelew";

    // --- RYSOWANIE NAGŁÓWKA WZOREM MINISTERSTWA ---
    doc.setFont("Roboto", "bold");
    doc.setFontSize(16);
    doc.text("Krajowy System ", 15, 20);
    doc.setTextColor(204, 0, 0);
    doc.text("e", doc.getTextWidth("Krajowy System ") + 15, 20);
    doc.setTextColor(0, 0, 0);
    doc.text("-Faktur", doc.getTextWidth("Krajowy System e") + 15, 20);

    doc.setFontSize(16);
    doc.text(nrFaktury, 195, 18, { align: "right" });

    // TYP FAKTURY W PRAWYM GÓRNYM ROGU
    doc.setFontSize(9);
    doc.setFont("Roboto", "normal");
    doc.text(rodzajFakturyTekst, 195, 23, { align: "right" });

    doc.setFontSize(8);
    doc.setFont("Roboto", "bold");
    doc.text("Numer KSeF: ", 195 - doc.getTextWidth(ksefNumber) - 1, 28, { align: "right" });
    doc.setFont("Roboto", "normal");
    doc.text(ksefNumber, 195, 28, { align: "right" });

    // --- SPRZEDAWCA I NABYWCA (Automatyczne zawijanie tekstu) ---
    doc.setFontSize(10);
    doc.setFont("Roboto", "bold");
    doc.text("Sprzedawca", 15, 45);
    doc.text("Nabywca", 105, 45);

    doc.setFontSize(8);
    doc.setFont("Roboto", "normal");

    const sprzedawcaText = `NIP: ${sprzedawca.nip}\nNazwa: ${sprzedawca.nazwa}\nAdres:\n${sprzedawca.adres}`;
    const nabywcaText = `NIP: ${nabywca.nip}\nNazwa: ${nabywca.nazwa}\nAdres:\n${nabywca.adres}`;

    const sprzedawcaLines = doc.splitTextToSize(sprzedawcaText, 80);
    const nabywcaLines = doc.splitTextToSize(nabywcaText, 90);

    doc.text(sprzedawcaLines, 15, 50);
    doc.text(nabywcaLines, 105, 50);

    const maxLines = Math.max(sprzedawcaLines.length, nabywcaLines.length);
    let currentY = 50 + (maxLines * 3.5) + 10;

    // --- FUNKCJA DO NAGŁÓWKÓW SEKCJI ---
    const drawSectionHeader = (title, y) => {
        doc.setFontSize(11);
        doc.setFont("Roboto", "bold");
        doc.text(title, 15, y);
        doc.setDrawColor(200);
        doc.setLineWidth(0.2);
        doc.line(15, y + 2, 195, y + 2);
        return y + 8;
    };

    // --- SEKACJA: SZCZEGÓŁY ---
    currentY = drawSectionHeader("Szczegóły", currentY);
    doc.setFontSize(8);
    doc.setFont("Roboto", "normal");
    doc.text(`Data wystawienia, z zastrzeżeniem art. 106na ust. 1 ustawy: ${dataWystawienia}`, 15, currentY);

    currentY += 15;

    // --- SEKACJA: POZYCJE ---
    currentY = drawSectionHeader("Pozycje", currentY);
    doc.text(`Faktura wystawiona w cenach netto w walucie ${waluta}`, 15, currentY);

    let tableData = [];

    if (faWiersze.length > 0) {
        // Standardowa faktura z wierszami
        tableData = faWiersze.map((w, index) => [
            index + 1,
            findValue(w, 'P_7') || 'Brak nazwy',
            formatMoney(findValue(w, 'P_9A') || findValue(w, 'P_9B')),
            findValue(w, 'P_8A') || '1',
            findValue(w, 'P_8B') || 'szt',
            findValue(w, 'P_12') === '23' ? '23%' : (findValue(w, 'P_12') + '%'),
            formatMoney(findValue(w, 'P_11'))
        ]);
    } else if (zamWiersze.length > 0) {
        // Faktura zaliczkowa z wierszami zamówienia
        tableData = zamWiersze.map((w, index) => [
            index + 1,
            findValue(w, 'P_7Z') || 'Pozycja zamówienia (Zaliczka)',
            formatMoney(findValue(w, 'P_9AZ')),
            findValue(w, 'P_8AZ') || '1',
            findValue(w, 'P_8BZ') || 'szt',
            findValue(w, 'P_12Z') === '23' ? '23%' : (findValue(w, 'P_12Z') + '%'),
            formatMoney(findValue(w, 'P_11NettoZ'))
        ]);
    } else {
        // ZALICZKA BEZ WIERSZY - Budujemy pozycje z podsumowania VAT!
        const stawki = [
            { rate: "23%", netto: 'P_13_1' },
            { rate: "8%", netto: 'P_13_2' },
            { rate: "5%", netto: 'P_13_3' },
            { rate: "0%", netto: 'P_13_6' }
        ];

        stawki.forEach(s => {
            const wNetto = findValue(xml, s.netto);
            if (wNetto && parseFloat(wNetto) > 0) {
                tableData.push([
                    tableData.length + 1,
                    `Zaliczka / Wpłata (Stawka ${s.rate})`,
                    formatMoney(wNetto),
                    "1",
                    "usł.",
                    s.rate,
                    formatMoney(wNetto)
                ]);
            }
        });

        // Ostateczny fallback (gdyby nawet VATu nie było)
        if (tableData.length === 0) {
            tableData = [[1, "Kwota faktury", "-", "-", "-", "-", formatMoney(brutto)]];
        }
    }

    window.autoTable(doc, {
        startY: currentY + 3,
        head: [['Lp.', 'Nazwa towaru lub usługi', 'Cena jedn. netto', 'Ilość', 'Jedn.', 'Stawka podatku', 'Wartość sprzedaży netto']],
        body: tableData,
        theme: 'grid',
        styles: { font: "Roboto", fontSize: 8, lineColor: [200, 200, 200], lineWidth: 0.1 },
        headStyles: { fillColor: [249, 249, 249], textColor: [0, 0, 0], fontStyle: 'bold' },
        columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 6: { halign: 'right' } }
    });

    currentY = doc.lastAutoTable.finalY + 8;
    doc.setFontSize(9);
    doc.text(`Kwota należności ogółem: ${formatMoney(brutto)} ${waluta}`, 195, currentY, { align: "right" });

    currentY += 15;

    // --- SEKACJA: PODSUMOWANIE PODATKU ---
    currentY = drawSectionHeader("Podsumowanie stawek podatku", currentY);

    const podsumowanieVAT = [];
    const checkTax = (rate, pNetto, pVat) => {
        const netto = findValue(xml, pNetto);
        const vat = findValue(xml, pVat);
        if (netto && parseFloat(netto) > 0) {
            podsumowanieVAT.push([
                podsumowanieVAT.length + 1,
                rate,
                formatMoney(netto),
                formatMoney(vat || 0),
                formatMoney(parseFloat(netto) + parseFloat(vat || 0))
            ]);
        }
    };
    checkTax("23%", "P_13_1", "P_14_1");
    checkTax("8%", "P_13_2", "P_14_2");
    checkTax("5%", "P_13_3", "P_14_3");
    checkTax("0%", "P_13_6", "P_14_6");

    if (podsumowanieVAT.length > 0) {
        window.autoTable(doc, {
            startY: currentY + 3,
            head: [['Lp.', 'Stawka podatku', 'Kwota netto', 'Kwota podatku', 'Kwota brutto']],
            body: podsumowanieVAT,
            theme: 'grid',
            styles: { font: "Roboto", fontSize: 8, lineColor: [200, 200, 200], lineWidth: 0.1 },
            headStyles: { fillColor: [249, 249, 249], textColor: [0, 0, 0], fontStyle: 'bold' },
            columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } }
        });
        currentY = doc.lastAutoTable.finalY + 15;
    } else {
        doc.text("Brak szczegółowego podsumowania VAT w pliku.", 15, currentY + 5);
        currentY += 15;
    }

    // --- SEKACJA: PŁATNOŚĆ ---
    currentY = drawSectionHeader("Płatność", currentY);
    doc.text(`Forma płatności: ${formaPlatnosci}`, 15, currentY);

    window.autoTable(doc, {
        startY: currentY + 4,
        head: [['Termin płatności', 'Opis płatności']],
        body: [[terminPlatnosci, formaPlatnosci]],
        theme: 'grid',
        tableWidth: 100,
        styles: { font: "Roboto", fontSize: 8, lineColor: [200, 200, 200], lineWidth: 0.1 },
        headStyles: { fillColor: [249, 249, 249], textColor: [0, 0, 0], fontStyle: 'bold' }
    });

    // --- KOD QR NA DOLE STRONY ---
    const pageHeight = doc.internal.pageSize.height;
    const qrUrl = `https://ksef-demo.mf.gov.pl/web/verify/${ksefNumber}`;
    const safeFilename = `Faktura_${nrFaktury.replace(/[\/\\:*?"<>|]/g, '_')}.pdf`;

    try {
        const qrDataUrl = await QRCode.toDataURL(qrUrl, { margin: 1 });
        doc.addImage(qrDataUrl, 'PNG', 15, pageHeight - 40, 30, 30);
    } catch (e) {
        console.warn("Nie można wygenerować kodu QR");
    }

    if (returnBase64) {
        const dataUri = doc.output('datauristring');
        return { filename: safeFilename, data: dataUri.split(',')[1] };
    } else {
        doc.save(safeFilename);
    }
};