window.generateKsefHtml = async (xmlString) => {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, "text/xml");

    const xsltResponse = await fetch('./styl.xsl');
    const xsltText = await xsltResponse.text();
    const xsltDoc = parser.parseFromString(xsltText, "text/xml");

    const xsltProcessor = new XSLTProcessor();
    xsltProcessor.importStylesheet(xsltDoc);
    const resultDocument = xsltProcessor.transformToDocument(xmlDoc);

    return new XMLSerializer().serializeToString(resultDocument);
};

window.generateKsefPdf = async (xmlString, ksefNumber) => {
    try {
        const htmlString = await window.generateKsefHtml(xmlString);
        window.api.printKsefToPdf(htmlString, ksefNumber);
    } catch (error) {
        console.error("Error generating PDF:", error);
    }
};

window.previewKsefHtml = async (xmlString) => {
    try {
        const htmlString = await window.generateKsefHtml(xmlString);

        const previewWindow = window.open('', '_blank');
        previewWindow.document.open();
        previewWindow.document.write(htmlString);
        previewWindow.document.close();
    } catch (error) {
        console.error("Error previewing invoice:", error);
    }
};