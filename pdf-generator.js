window.generateKsefPdf = async (xmlString, ksefNumber) => {
    try {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlString, "text/xml");

        // 1. Load the government stylesheet
        const xsltResponse = await fetch('./styl.xsl');
        const xsltText = await xsltResponse.text();
        const xsltDoc = parser.parseFromString(xsltText, "text/xml");

        // 2. Perform the transformation
        const xsltProcessor = new XSLTProcessor();
        xsltProcessor.importStylesheet(xsltDoc);
        const resultDocument = xsltProcessor.transformToDocument(xmlDoc);

        // 3. INJECT CUSTOM CSS
        const styleElement = resultDocument.createElement('style');
        styleElement.textContent = `
            body { 
                font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important; 
                font-size: 11px !important;
                color: #333 !important;
            }
            h1, h2, h3 { color: #2c3e50 !important; }
            table { 
                border-collapse: collapse !important; 
                width: 100% !important; 
                margin-bottom: 15px !important;
            }
            th { 
                background-color: #f8f9fa !important; 
                color: #495057 !important; 
                font-weight: 600 !important;
                border: 1px solid #dee2e6 !important;
                padding: 8px !important;
                text-align: left !important;
            }
            td { 
                border: 1px solid #dee2e6 !important; 
                padding: 6px !important;
            }
            /* Target specific ugly government classes if needed */
            .naglowek { background-color: #e9ecef !important; border: none !important; }
        `;
        resultDocument.head.appendChild(styleElement);

        // 4. Serialize to HTML
        const htmlString = new XMLSerializer().serializeToString(resultDocument);

        // 5. Send to Main Process
        window.api.printKsefToPdf(htmlString, ksefNumber);

    } catch (error) {
        console.error("Error generating invoice:", error);
    }
};