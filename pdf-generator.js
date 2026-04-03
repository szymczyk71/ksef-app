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

        if (!podmiot) return { nazwa: "Brak danych", nip: "", adres: "Brak adresu", kontakt: "", dodatkowe: "" };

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

        let adres = "Brak adresu";
        if (adresNode) {
            const kraj = findValue(adresNode, "KodKraju") || "PL";
            const adresL1 = findValue(adresNode, "AdresL1");

            if (adresL1) {
                adres = `${adresL1}\n${kraj === "PL" ? "Polska" : kraj}`;
            } else {
                const ulica = findValue(adresNode, "Ulica");
                const nrDomu = findValue(adresNode, "NrDomu");
                const nrLokalu = findValue(adresNode, "NrLokalu");
                const kod = findValue(adresNode, "KodPocztowy");
                const miasto = findValue(adresNode, "Miejscowosc");

                let linia1 = `${ulica} ${nrDomu}`.trim();
                if (nrLokalu) linia1 += `/${nrLokalu}`;
                adres = `${linia1}\n${kod} ${miasto}\n${kraj === "PL" ? "Polska" : kraj}`.trim();
            }
        }

        // NOWE: Wyciąganie danych kontaktowych (Nr klienta, Telefon, Email)
        let kontaktArray = [];
        const nrKlienta = findValue(podmiot, "NrKlienta");
        const telefon = findValue(podmiot, "Telefon");
        const email = findValue(podmiot, "AdresEmail");

        if (telefon) kontaktArray.push(`Telefon: ${telefon}`);
        if (email) kontaktArray.push(`E-mail: ${email}`);
        if (nrKlienta) kontaktArray.push(`Numer klienta: ${nrKlienta}`);

        const kontaktText = kontaktArray.length > 0 ? `\n\nDane kontaktowe\n${kontaktArray.join('\n')}` : "";

        // NOWE: Informacje o JST i Grupie VAT (Zazwyczaj dodawane do Nabywcy)
        let dodatkoweText = "";
        if (podmiotType === 'Podmiot2') {
            // W standardzie MF domyślnie wyświetla się "NIE", chyba że w pliku są mocne powiązania
            const isJST = xml.getElementsByTagName("Podmiot3").length > 0 ? "TAK" : "NIE";
            const isGV = findValue(xml, "GrupaVAT") ? "TAK" : "NIE";
            dodatkoweText = `\n\nFaktura dotyczy jednostki podrzędnej JST: ${isJST}\nFaktura dotyczy członka grupy GV: ${isGV}`;
        }

        return { nazwa, nip, adres, kontakt: kontaktText, dodatkowe: dodatkoweText };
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

    // Dodano zmienne .kontakt oraz .dodatkowe
    const sprzedawcaText = `NIP: ${sprzedawca.nip}\nNazwa: ${sprzedawca.nazwa}\nAdres:\n${sprzedawca.adres}${sprzedawca.kontakt}`;
    const nabywcaText = `NIP: ${nabywca.nip}\nNazwa: ${nabywca.nazwa}\nAdres:\n${nabywca.adres}${nabywca.kontakt}${nabywca.dodatkowe}`;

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

// LEWA KOLUMNA: Daty
    doc.text(`Data wystawienia, z zastrzeżeniem art. 106na ust. 1 ustawy: ${dataWystawienia}`, 15, currentY);

    const p6 = findValue(xml, 'P_6'); // Konkretna data dostawy
    const okresOd = findValue(xml, 'P_6_Od'); // TUTA ZMIANA: z 'Od' na 'P_6_Od'
    const okresDo = findValue(xml, 'P_6_Do'); // TUTA ZMIANA: z 'Do' na 'P_6_Do'

    let dataDostawyStr = "Data dokonania lub zakończenia dostawy towarów lub wykonania usługi: ";
    if (okresOd && okresDo) {
        dataDostawyStr += `od ${okresOd} do ${okresDo}`;
    } else if (p6) {
        dataDostawyStr += p6;
    } else {
        dataDostawyStr += "Brak";
    }

    // Zawijamy tekst daty dostawy, bo może być długi
    const dostawyLines = doc.splitTextToSize(dataDostawyStr, 100);
    doc.text(dostawyLines, 15, currentY + 4);

    // PRAWA KOLUMNA: Miejsce i Waluta
    const miejsceWystawienia = findValue(xml, 'P_1M');
    if (miejsceWystawienia) {
        doc.text(`Miejsce wystawienia: ${miejsceWystawienia}`, 120, currentY);
    }
    doc.text(`Kod waluty: ${waluta}`, 120, currentY + 4);

    currentY += Math.max(15, dostawyLines.length * 4 + 8);

    // --- SEKACJA: POZYCJE ---
    currentY = drawSectionHeader("Pozycje", currentY);

    // Zmieniony napis, usunięte słowo "netto"
    doc.text(`Faktura wystawiona w walucie ${waluta}`, 15, currentY);

    let tableData = [];

    if (faWiersze.length > 0) {
        // Standardowa faktura z wierszami (ZAMIANA NA BRUTTO)
        tableData = faWiersze.map((w, index) => {
            const nazwa = findValue(w, 'P_7') || 'Brak nazwy';
            const ilosc = findValue(w, 'P_8A') || '1';
            const miara = findValue(w, 'P_8B') || 'szt.';
            const stawka = findValue(w, 'P_12');
            const stawkaDisplay = (stawka === 'zw' || stawka === 'np') ? stawka : `${stawka}%`;

            // Wyciągamy mnożnik podatku (np. 23% -> 0.23, zw -> 0)
            const podatekProc = isNaN(stawka) ? 0 : parseFloat(stawka) / 100;

            // Cena Jednostkowa: Szukamy gotowego Brutto (P_9C), jak nie ma, liczymy z Netto (P_9A/P_9B)
            const cenaNetto = findValue(w, 'P_9A') || findValue(w, 'P_9B') || 0;
            const cenaBrutto = findValue(w, 'P_9C') || (parseFloat(cenaNetto) * (1 + podatekProc)).toFixed(2);

            // Wartość Całkowita: Szukamy gotowego Brutto (P_11A), jak nie ma, liczymy z Netto (P_11)
            const wartoscNetto = findValue(w, 'P_11') || 0;
            const wartoscBrutto = findValue(w, 'P_11A') || (parseFloat(wartoscNetto) * (1 + podatekProc)).toFixed(2);

            return [
                index + 1,
                nazwa,
                formatMoney(cenaBrutto),
                ilosc,
                miara,
                stawkaDisplay,
                formatMoney(wartoscBrutto)
            ];
        });
    } else if (zamWiersze.length > 0) {
        // Faktura zaliczkowa z wierszami zamówienia (ZAMIANA NA BRUTTO)
        tableData = zamWiersze.map((w, index) => {
            const nazwa = findValue(w, 'P_7Z') || 'Pozycja zamówienia (Zaliczka)';
            const ilosc = findValue(w, 'P_8AZ') || '1';
            const miara = findValue(w, 'P_8BZ') || 'szt.';
            const stawka = findValue(w, 'P_12Z');
            const stawkaDisplay = (stawka === 'zw' || stawka === 'np') ? stawka : `${stawka}%`;

            const podatekProc = isNaN(stawka) ? 0 : parseFloat(stawka) / 100;

            const cenaNetto = findValue(w, 'P_9AZ') || 0;
            const cenaBrutto = (parseFloat(cenaNetto) * (1 + podatekProc)).toFixed(2);

            const wartoscNetto = findValue(w, 'P_11NettoZ') || 0;
            const wartoscBrutto = (parseFloat(wartoscNetto) * (1 + podatekProc)).toFixed(2);

            return [
                index + 1,
                nazwa,
                formatMoney(cenaBrutto),
                ilosc,
                miara,
                stawkaDisplay,
                formatMoney(wartoscBrutto)
            ];
        });
    } else {
        // ZALICZKA BEZ WIERSZY - Generujemy Brutto z podsumowania VAT
        const stawki = [
            { rate: "23%", netto: 'P_13_1', vat: 'P_14_1' },
            { rate: "8%", netto: 'P_13_2', vat: 'P_14_2' },
            { rate: "5%", netto: 'P_13_3', vat: 'P_14_3' },
            { rate: "0%", netto: 'P_13_6', vat: 'P_14_6' }
        ];

        stawki.forEach(s => {
            const wNetto = parseFloat(findValue(xml, s.netto) || 0);
            const wVat = parseFloat(findValue(xml, s.vat) || 0); // Bierzemy VAT do dodania

            if (wNetto > 0) {
                const wBrutto = wNetto + wVat; // Brutto = Netto + VAT z danej stawki
                tableData.push([
                    tableData.length + 1,
                    `Zaliczka / Wpłata (Stawka ${s.rate})`,
                    formatMoney(wBrutto),
                    "1",
                    "usł.",
                    s.rate,
                    formatMoney(wBrutto)
                ]);
            }
        });

        // Ostateczny fallback
        if (tableData.length === 0) {
            tableData = [[1, "Kwota faktury", "-", "-", "-", "-", formatMoney(brutto)]];
        }
    }

    window.autoTable(doc, {
        startY: currentY + 3,
        // Zaktualizowane nagłówki: Brutto oraz "Miara" zamiast "Jedn."
        head: [['Lp.', 'Nazwa towaru lub usługi', 'Cena jedn. brutto', 'Ilość', 'Miara', 'Stawka podatku', 'Wartość sprzedaży brutto']],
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

    // Szukamy informacji, czy faktura została już opłacona (znacznik Zaplacono)
    const zaplacono = findValue(xml, 'Zaplacono') === '1';
    let infoPlatnosc = zaplacono ? "Zapłacono" : "Do zapłaty";

    // Data zapłaty (pojawia się, jeśli zaznaczono 'Zaplacono')
    const dataZaplaty = findValue(xml, 'DataZaplaty');

    doc.setFontSize(8);
    doc.text(`Informacja o płatności: ${infoPlatnosc}`, 15, currentY);
    if (zaplacono && dataZaplaty) {
        doc.text(`Data zapłaty: ${dataZaplaty}`, 15, currentY + 4);
        currentY += 4;
    }
    doc.text(`Forma płatności: ${formaPlatnosci}`, 15, currentY + 4);

    if (!zaplacono) {
        doc.text(`Termin płatności: ${terminPlatnosci}`, 15, currentY + 8);
        currentY += 8;
    } else {
        currentY += 4;
    }

    currentY += 10;

    // --- SEKACJA: NUMER RACHUNKU BANKOWEGO ---
    // Szukamy węzła RachunekBankowy (może być przypisany do podmiotu lub globalnie)
    let nrb = findValue(xml, 'NrRB');
    if (nrb) {
        doc.setFontSize(10);
        doc.setFont("Roboto", "bold");
        doc.text("Numer rachunku bankowego", 15, currentY);
        doc.setFont("Roboto", "normal");

        const swift = findValue(xml, 'SWIFT') || "";
        const nazwaBanku = findValue(xml, 'NazwaBanku') || "";
        const opisRachunku = findValue(xml, 'OpisRachunku') || "";
        const rachunekWlasny = findValue(xml, 'RachunekWlasnyBanku') === '1' ? "TAK" : "";

        // Formatowanie numeru konta na czytelny (dodawanie spacji)
        let nrbFormatted = nrb;
        if (nrb.length === 26) {
            nrbFormatted = nrb.replace(/(.{2})(.{4})(.{4})(.{4})(.{4})(.{4})(.{4})/, "$1 $2 $3 $4 $5 $6 $7");
        }

        window.autoTable(doc, {
            startY: currentY + 4,
            body: [
                [{ content: 'Pełny numer rachunku', fontStyle: 'bold' }, nrbFormatted],
                [{ content: 'Kod SWIFT', fontStyle: 'bold' }, swift],
                [{ content: 'Rachunek własny banku', fontStyle: 'bold' }, rachunekWlasny],
                [{ content: 'Nazwa banku', fontStyle: 'bold' }, nazwaBanku],
                [{ content: 'Opis rachunku', fontStyle: 'bold' }, opisRachunku]
            ],
            theme: 'grid',
            tableWidth: 140, // Tabela konta nie musi zajmować całej szerokości
            styles: { font: "Roboto", fontSize: 8, lineColor: [200, 200, 200], lineWidth: 0.1 },
            columnStyles: { 0: { cellWidth: 40, fillColor: [249, 249, 249] } } // Szare tło dla pierwszej kolumny
        });
        currentY = doc.lastAutoTable.finalY + 15;
    }

    // --- SEKACJA: REJESTRY ---
    // Szukamy numerów rejestrowych w całym dokumencie XML
    const krs = findValue(xml, 'KRS');
    const regon = findValue(xml, 'REGON');
    const bdo = findValue(xml, 'BDO');

    // Wyświetlamy sekcję TYLKO wtedy, gdy istnieje chociaż jeden z numerów
    if (krs || regon || bdo) {
        currentY = drawSectionHeader("Rejestry", currentY);

        window.autoTable(doc, {
            startY: currentY + 3,
            head: [['KRS', 'REGON', 'BDO']],
            body: [[krs || '-', regon || '-', bdo || '-']],
            theme: 'grid',
            styles: { font: "Roboto", fontSize: 8, lineColor: [200, 200, 200], lineWidth: 0.1 },
            headStyles: { fillColor: [249, 249, 249], textColor: [0, 0, 0], fontStyle: 'bold' }
        });
        currentY = doc.lastAutoTable.finalY + 15;
    }

    // --- SEKACJA: POZOSTAŁE INFORMACJE (Stopka / Dodatkowe info) ---
    // W KSeF informacje dodatkowe są ukryte w polach DodatkowaInfo lub StopkaFaktury
    const stopka = findValue(xml, 'StopkaFaktury') || findValue(xml, 'DodatkowaInfo');

    if (stopka) {
        currentY = drawSectionHeader("Pozostałe informacje", currentY);

        window.autoTable(doc, {
            startY: currentY + 3,
            head: [['Stopka faktury']],
            body: [[stopka]],
            theme: 'grid',
            styles: { font: "Roboto", fontSize: 8, lineColor: [200, 200, 200], lineWidth: 0.1 },
            headStyles: { fillColor: [249, 249, 249], textColor: [0, 0, 0], fontStyle: 'bold' }
        });
        currentY = doc.lastAutoTable.finalY + 15;
    }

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