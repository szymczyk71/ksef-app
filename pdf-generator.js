window.generateKsefHtml = async (
    xmlString,
    ksefNumber = '',
    qrCodeDataUri = '',
    qrCodeLink = ''
) => {
    try {
        const parser = new DOMParser();

        const originalXmlString = String(xmlString || '');
        const cleanedXmlString = originalXmlString.replace(
            /<\?xml-stylesheet[\s\S]*?\?>/gi,
            ''
        );

        const xmlDoc = parser.parseFromString(cleanedXmlString, 'text/xml');
        const xmlError = xmlDoc.querySelector('parsererror');
        if (xmlError) {
            throw new Error('Nieprawidłowy XML faktury.');
        }

        const xsltResponse = await fetch('./styl.xsl', { cache: 'no-store' });
        if (!xsltResponse.ok) {
            throw new Error('Nie znaleziono pliku styl.xsl.');
        }

        const xsltText = await xsltResponse.text();
        const xsltDoc = parser.parseFromString(xsltText, 'text/xml');
        const xsltError = xsltDoc.querySelector('parsererror');
        if (xsltError) {
            console.error('Błąd parsowania styl.xsl:', xsltError.textContent);
            throw new Error('Nieprawidłowy plik styl.xsl.');
        }

        const normalizedKsefNumber = normalizeKsefValue(ksefNumber);
        let normalizedQrCodeDataUri = normalizeKsefValue(qrCodeDataUri);
        let normalizedQrCodeLink = normalizeKsefValue(qrCodeLink);

        if (!normalizedQrCodeLink) {
            try {
                const qr = await buildKsefInvoiceQr(originalXmlString || cleanedXmlString);
                normalizedQrCodeLink = qr.link;

                if (!normalizedQrCodeDataUri) {
                    normalizedQrCodeDataUri = qr.dataUri;
                }
            } catch (qrError) {
                console.warn('Nie udało się wygenerować QR KSeF:', qrError);
            }
        }

        const xsltProcessor = new XSLTProcessor();
        xsltProcessor.importStylesheet(xsltDoc);
        xsltProcessor.setParameter(null, 'NumerKSeF', normalizedKsefNumber);
        xsltProcessor.setParameter(null, 'QRCodeDataUri', normalizedQrCodeDataUri);
        xsltProcessor.setParameter(null, 'QRCodeLink', normalizedQrCodeLink);

        const resultDocument = xsltProcessor.transformToDocument(xmlDoc);

        if (!resultDocument || !resultDocument.documentElement) {
            throw new Error('Transformacja XSLT nie zwróciła poprawnego dokumentu.');
        }

        removeLegacyInjectedHeaders(resultDocument);

        return new XMLSerializer().serializeToString(resultDocument);
    } catch (error) {
        console.error('Error generating HTML from XML:', error);
        throw error;
    }
};

window.generateKsefPdf = async (
    xmlString,
    ksefNumber = '',
    qrCodeDataUri = '',
    qrCodeLink = ''
) => {
    try {
        const normalizedKsefNumber = normalizeKsefValue(ksefNumber);

        const htmlString = await window.generateKsefHtml(
            xmlString,
            normalizedKsefNumber,
            qrCodeDataUri,
            qrCodeLink
        );

        window.api.printKsefToPdf(htmlString, normalizedKsefNumber);
    } catch (error) {
        console.error('Error generating PDF:', error);
        alert('Nie udało się wygenerować PDF faktury.');
    }
};

window.previewKsefHtml = async (
    xmlString,
    ksefNumber = '',
    qrCodeDataUri = '',
    qrCodeLink = ''
) => {
    try {
        const htmlString = await window.generateKsefHtml(
            xmlString,
            ksefNumber,
            qrCodeDataUri,
            qrCodeLink
        );

        const modal = document.getElementById('invoice-preview-modal');
        const frame = document.getElementById('invoice-preview-frame');

        if (modal && frame) {
            modal.classList.remove('hidden');
            frame.srcdoc = htmlString;
            window.currentInvoicePreviewHtml = htmlString;
            window.currentInvoicePreviewKsefNumber = ksefNumber;
            return;
        }

        const previewWindow = window.open('', '_blank');
        if (!previewWindow) {
            throw new Error('Nie udało się otworzyć okna podglądu.');
        }

        previewWindow.document.open();
        previewWindow.document.write(htmlString);
        previewWindow.document.close();
    } catch (error) {
        console.error('Error previewing invoice:', error);
        alert('Nie udało się otworzyć podglądu faktury.');
    }
};

window.closeInvoicePreview = () => {
    const modal = document.getElementById('invoice-preview-modal');
    const frame = document.getElementById('invoice-preview-frame');

    if (modal) modal.classList.add('hidden');
    if (frame) frame.srcdoc = '';
    window.currentInvoicePreviewHtml = '';
    window.currentInvoicePreviewKsefNumber = '';
};

window.printInvoicePreview = async () => {
    const frame = document.getElementById('invoice-preview-frame');
    const htmlString = window.currentInvoicePreviewHtml || frame?.srcdoc;

    if (!htmlString) {
        alert('Nie udaĹ‚o siÄ™ otworzyÄ‡ okna drukowania faktury.');
        return;
    }

    try {
        const result = await window.api.printKsefHtml(htmlString);
        if (result && result.success === false && result.error) {
            console.error('Error printing invoice:', result.error);
        }
    } catch (error) {
        console.error('Error printing invoice:', error);
        alert('Nie udaĹ‚o siÄ™ otworzyÄ‡ okna drukowania faktury.');
    }
};

async function buildKsefInvoiceQr(xmlString) {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(String(xmlString || ''), 'text/xml');

    const xmlError = xmlDoc.querySelector('parsererror');
    if (xmlError) {
        throw new Error('Nie można wygenerować QR, bo XML jest nieprawidłowy.');
    }

    const sellerNip = getSellerNip(xmlDoc);
    const issueDateRaw = getFirstXmlTextByLocalName(xmlDoc, 'P_1');
    const issueDate = normalizeKsefQrDate(issueDateRaw);
    const invoiceHash = await sha256Base64Url(String(xmlString || ''));

    if (!sellerNip) {
        throw new Error('Nie można wygenerować QR, bo brakuje NIP sprzedawcy.');
    }

    if (!issueDate) {
        throw new Error('Nie można wygenerować QR, bo brakuje daty wystawienia P_1.');
    }

    const qrBaseUrl = getKsefQrBaseUrl();

    const link = `${qrBaseUrl}/invoice/${encodeURIComponent(sellerNip)}/${encodeURIComponent(issueDate)}/${encodeURIComponent(invoiceHash)}`;

    const dataUri = await generateQrCodeDataUri(link);

    return { link, dataUri };
}

function getKsefQrBaseUrl() {
    // Produkcja:
    return 'https://qr.ksef.mf.gov.pl';

    // Demo / przedprodukcja:
    // return 'https://qr-demo.ksef.mf.gov.pl';

    // Test / Release Candidate:
    // return 'https://qr-test.ksef.mf.gov.pl';
}

function getSellerNip(xmlDoc) {
    const elements = Array.from(xmlDoc.getElementsByTagName('*'));

    const podmiot1 = elements.find(node => node.localName === 'Podmiot1');
    if (!podmiot1) return '';

    const nip = Array.from(podmiot1.getElementsByTagName('*'))
        .find(node => node.localName === 'NIP');

    return String(nip?.textContent || '').replace(/\D/g, '').trim();
}

function getFirstXmlTextByLocalName(xmlDoc, localName) {
    const element = Array.from(xmlDoc.getElementsByTagName('*'))
        .find(node => node.localName === localName);

    return String(element?.textContent || '').trim();
}

function normalizeKsefQrDate(value) {
    const text = String(value || '').trim();

    const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) {
        return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
    }

    const plMatch = text.match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (plMatch) {
        return text;
    }

    return '';
}

async function sha256Base64Url(value) {
    const bytes = new TextEncoder().encode(value);
    const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
    const hashBytes = new Uint8Array(hashBuffer);

    let binary = '';

    hashBytes.forEach(byte => {
        binary += String.fromCharCode(byte);
    });

    return btoa(binary)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/g, '');
}

async function generateQrCodeDataUri(link) {
    const qrOptions = {
        width: 164,
        margin: 1,
        errorCorrectionLevel: 'M'
    };

    if (window.QRCode && typeof window.QRCode.toDataURL === 'function') {
        return await window.QRCode.toDataURL(link, qrOptions);
    }

    if (typeof QRCode !== 'undefined' && typeof QRCode.toDataURL === 'function') {
        return await QRCode.toDataURL(link, qrOptions);
    }

    if (window.api && typeof window.api.generateQrCodeDataUri === 'function') {
        return await window.api.generateQrCodeDataUri(link);
    }

    throw new Error(
        'Brak biblioteki QRCode. Dodaj bibliotekę qrcode albo funkcję window.api.generateQrCodeDataUri(link).'
    );
}

function normalizeKsefValue(value) {
    if (value === null || value === undefined) return '';

    if (typeof value === 'string' || typeof value === 'number') {
        return String(value).trim();
    }

    if (typeof value === 'object') {
        return String(
            value.ksefNumber ||
            value.numerKSeF ||
            value.NumerKSeF ||
            value.numer_ksef ||
            value.ksef ||
            value.number ||
            ''
        ).trim();
    }

    return String(value).trim();
}

function removeLegacyInjectedHeaders(resultDocument) {
    const legacyHeaders = resultDocument.querySelectorAll('header.ksef-modern-header');
    legacyHeaders.forEach(header => header.remove());
}
