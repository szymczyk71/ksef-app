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
            // Dodajemy replace, żeby upewnić się, że z nazwy/adresu usunięto ewentualne znaki '&'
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

        if (adresL1) {
            return { nazwa, nip, adres: `${adresL1}\n${kraj === "PL" ? "Polska" : kraj}` };
        }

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

    const sprzedawca = getAddressBlock('Podmiot1');
    const nabywca = getAddressBlock('Podmiot2');
    const nrFaktury = findValue(xml, 'P_2');
    const dataWystawienia = findValue(xml, 'P_1');
    const waluta = findValue(xml, 'KodWaluty') || 'PLN';

    // --- NAGŁÓWEK ---
    doc.setFillColor(248, 249, 250);
    doc.rect(0, 0, 210, 45, 'F');
    doc.setFont("Roboto", "bold");
    doc.setFontSize(22);
    doc.setTextColor(0, 0, 0);
    doc.text("FAKTURA", 15, 18);
    doc.setFontSize(10);
    doc.text(`Nr: ${nrFaktury}`, 15, 26);
    doc.setFontSize(8);
    doc.setFont("Roboto", "normal");
    doc.text(`Numer KSeF: ${ksefNumber}`, 15, 32);

    // --- TABELA ADRESOWA ---
    window.autoTable(doc, {
        startY: 50,
        head: [['Sprzedawca', 'Nabywca']],
        body: [[
            `NIP: ${sprzedawca.nip}\nNazwa: ${sprzedawca.nazwa}\n\nAdres:\n${sprzedawca.adres}`,
            `NIP: ${nabywca.nip}\nNazwa: ${nabywca.nazwa}\n\nAdres:\n${nabywca.adres}`
        ]],
        theme: 'plain',
        styles: { font: "Roboto", fontSize: 9, cellPadding: 2 },
        headStyles: { font: "Roboto", fontStyle: 'bold', fontSize: 12, fillColor: [235, 235, 235], textColor: [0, 0, 0] },
        columnStyles: { 0: { cellWidth: 90 }, 1: { cellWidth: 90 } }
    });

    let currentY = doc.lastAutoTable.finalY + 15;

    // --- SZCZEGÓŁY ---
    doc.setFont("Roboto", "bold");
    doc.setFontSize(11);
    doc.text("Szczegóły", 15, currentY);
    doc.setDrawColor(200);
    doc.line(15, currentY + 2, 195, currentY + 2);

    currentY += 10;
    doc.setFont("Roboto", "normal");
    doc.setFontSize(9);
    doc.text(`Data wystawienia: ${dataWystawienia}`, 15, currentY);
    doc.text(`Miejsce wystawienia: ${findValue(xml, 'P_1M') || 'Nie podano'}`, 110, currentY);

    currentY += 15;
    doc.setFont("Roboto", "bold");
    doc.setFontSize(11);
    doc.text("Pozycje", 15, currentY);

    doc.setFont("Roboto", "normal");
    doc.setFontSize(8);
    doc.text(`Faktura wystawiona w cenach netto w walucie ${waluta}`, 15, currentY + 6);

    // --- POZYCJE (BŁĄD Z allElements NAPRAWIONY) ---
    const wierszeNodes = [];
    const allNodes = xml.getElementsByTagName("*"); // <--- Nowa zmienna lokalna
    for (let i = 0; i < allNodes.length; i++) {
        if (allNodes[i].localName === 'FaWiersz') wierszeNodes.push(allNodes[i]);
    }

    const tableData = wierszeNodes.map((w, index) => [
        index + 1,
        findValue(w, 'P_7'),
        formatMoney(findValue(w, 'P_9A') || findValue(w, 'P_9B')), // <--- formatowanie!
        findValue(w, 'P_8A'),
        findValue(w, 'P_8B') || 'szt',
        findValue(w, 'P_12') + '%',
        formatMoney(findValue(w, 'P_11')) // <--- formatowanie!
    ]);

    window.autoTable(doc, {
        startY: currentY + 10,
        head: [['Lp.', 'Nazwa towaru lub usługi', 'Cena jedn. netto', 'Ilość', 'Miara', 'VAT', 'Wartość netto']],
        body: tableData,
        theme: 'grid',
        styles: { font: "Roboto", fontSize: 8 },
        headStyles: { fillColor: [255, 255, 255], textColor: [0, 0, 0], lineWidth: 0.1, fontStyle: 'bold' },
        columnStyles: { 2: { halign: 'right' }, 6: { halign: 'right' } }
    });

    // --- PODSUMOWANIE ---
    currentY = doc.lastAutoTable.finalY + 15;
    const brutto = findValue(xml, 'P_15');
    doc.setFont("Roboto", "bold");
    doc.setFontSize(12);
    doc.text(`Kwota należności ogółem: ${formatMoney(brutto)} ${waluta}`, 195, currentY, { align: "right" });

    // --- KOD QR I STOPKA ---
    const pageHeight = doc.internal.pageSize.height;
    const qrUrl = `https://ksef-demo.mf.gov.pl/web/verify/${ksefNumber}`;

    const safeFilename = `Faktura_${nrFaktury.replace(/[\/\\:*?"<>|]/g, '_')}.pdf`;

    try {
        const qrDataUrl = await QRCode.toDataURL(qrUrl, { margin: 1 });
        doc.setDrawColor(220);
        doc.line(15, pageHeight - 45, 195, pageHeight - 45);
        doc.addImage(qrDataUrl, 'PNG', 15, pageHeight - 40, 30, 30);
        doc.setFontSize(8);
        doc.setFont("Roboto", "normal");
        doc.setTextColor(100);
        doc.text("Weryfikacja autentyczności faktury w KSeF:", 50, pageHeight - 30);
        doc.setTextColor(0, 0, 255);
        doc.text(qrUrl, 50, pageHeight - 24, { maxWidth: 130 });
    } catch (e) {
        console.warn("Nie można wygenerować kodu QR");
    }
    if (returnBase64) {
        // Jeśli pobieramy masowo, zwracamy plik jako tekst (pomijając prefiks data:application/pdf...)
        const dataUri = doc.output('datauristring');
        return { filename: safeFilename, data: dataUri.split(',')[1] };
    } else {
        // Zwykłe kliknięcie "Pobierz PDF"
        doc.save(safeFilename);
    }
};