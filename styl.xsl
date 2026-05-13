<?xml version='1.0' encoding='UTF-8'?>
<xsl:stylesheet xmlns:xsl="http://www.w3.org/1999/XSL/Transform" xmlns:tns="http://crd.gov.pl/wzor/2025/06/25/13775/" version="1.0" exclude-result-prefixes="tns">
	<xsl:import href="WspolneSzablonyWizualizacji_v12-0E.xsl"/>
	<xsl:output method="html" encoding="UTF-8" indent="yes" version="4.01" doctype-public="-//W3C//DTD HTML 4.01//EN" doctype-system="http://www.w3.org/TR/html4/strict.dtd"/>
	<xsl:decimal-format name="pl" decimal-separator="," grouping-separator=" "/><xsl:template name="TytulDokumentu">
		  e-FAKTURA KSeF
   	</xsl:template>
	<xsl:template name="StyleDlaFormularza">
    <style type="text/css">
        @page {
            size: A4;
            margin: 13mm 14mm;
        }

        html, body {
            background: #ffffff !important;
        }

        body {
            margin: 0 !important;
            padding: 0 !important;
            font-family: "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
            font-size: 12px !important;
            line-height: 1.38 !important;
            color: #222222 !important;
        }

        .tlo-formularza,
        .tlo-zalacznika,
        .deklaracja {
            background: #ffffff !important;
        }

        .deklaracja.ksef-ap {
            width: 100%;
            max-width: 980px;
            margin: 0 auto;
            padding: 44px 48px 36px 48px;
            box-sizing: border-box;
        }

        .ksef-ap * {
            box-sizing: border-box;
        }

        /* Ukrywa tylko nagłówek dokładany przez stary kod JS, ale zostawia nagłówek z XSL. */
        header.ksef-modern-header,
        body &gt; header.ksef-modern-header {
            display: none !important;
            height: 0 !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            border: 0 !important;
            overflow: hidden !important;
        }

        .ksef-main-header {
            display: table !important;
            width: 100%;
            padding-bottom: 18px;
            margin: 0 0 20px 0;
            border-bottom: 1px solid #b8bdc4;
        }

        .ksef-brand,
        .ksef-header-meta {
            display: table-cell !important;
            vertical-align: top;
        }

        .ksef-brand {
            width: 50%;
            text-align: left;
        }

        .ksef-header-meta {
            width: 50%;
            text-align: right;
        }

        .ksef-brand-text {
            display: block !important;
            margin-top: 9px;
            font-size: 26px;
            line-height: 1.15;
            font-weight: 500;
            letter-spacing: 0.1px;
            color: #111111;
            white-space: nowrap;
        }

        .ksef-brand-e {
            color: #c00000;
            font-weight: 700;
        }

        .ksef-label-small {
            display: block !important;
            font-size: 12px;
            color: #3f4650;
            line-height: 1.25;
        }

        .ksef-invoice-number {
            display: block !important;
            margin-top: 2px;
            font-size: 24px;
            line-height: 1.15;
            font-weight: 700;
            color: #111111;
            letter-spacing: 0.2px;
            word-break: break-word;
        }

        .ksef-invoice-kind {
            display: block !important;
            margin-top: 2px;
            font-size: 14px;
            color: #2d333b;
        }

        .ksef-ksef-number {
            display: block !important;
            margin-top: 5px;
            font-size: 12px;
            color: #2d333b;
            word-break: break-word;
        }

        /* Jedna linia między dużymi sekcjami — bez podwójnych ramek i pustych kresek. */
        .ksef-section {
            padding-top: 14px;
            margin-top: 18px;
            border-top: 1px solid #b8bdc4 !important;
        }

        .ksef-main-header + .ksef-section,
        .ksef-section.no-border {
            border-top: 0 !important;
            padding-top: 0 !important;
        }

        .ksef-section-title,
        .ksef-ap h2,
        .ksef-ap h3 {
            margin: 0 0 12px 0 !important;
            padding: 0 !important;
            border: 0 !important;
            font-size: 14px !important;
            line-height: 1.25 !important;
            font-weight: 600 !important;
            color: #333333 !important;
            text-align: left !important;
            letter-spacing: 0 !important;
            text-transform: none !important;
        }

        .ksef-two-col {
            display: flex !important;
            width: 100%;
            gap: 52px;
            align-items: flex-start;
        }

        .ksef-col {
            display: block !important;
            width: calc(50% - 26px) !important;
            flex: 0 0 calc(50% - 26px);
            min-width: 0;
            padding: 0 !important;
            vertical-align: top;
        }

        .ksef-line {
            margin: 0 0 5px 0;
        }

        .ksef-block-gap {
            margin-top: 13px;
        }

        .ksef-muted {
            color: #4b5563;
        }

        .ksef-bold {
            font-weight: 600;
        }

        .ksef-detail-grid {
            display: flex !important;
            width: 100%;
            gap: 52px;
            align-items: flex-start;
        }

        .ksef-detail-col {
            display: block !important;
            width: calc(50% - 26px) !important;
            flex: 0 0 calc(50% - 26px);
            min-width: 0;
            padding: 0 !important;
            vertical-align: top;
        }

        .ksef-currency-note {
            margin: 3px 0 10px 0;
            font-size: 11px;
        }

        .ksef-total-line {
            margin: 18px 0 18px 0;
            text-align: right;
            font-size: 14px;
            font-weight: 600;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            border-spacing: 0;
        }

        .ksef-items-table,
        .ksef-summary-table {
            width: 100%;
            margin: 8px 0 0 0;
            border: 0 !important;
            border-collapse: collapse;
            table-layout: auto;
        }

        .ksef-items-table th,
        .ksef-summary-table th,
        .ksef-items-table td,
        .ksef-summary-table td {
            border: 1px solid #b9bec6 !important;
            padding: 7px 8px;
            font-size: 11px;
            line-height: 1.28;
            vertical-align: top;
            color: #222222;
        }

        .ksef-items-table th,
        .ksef-summary-table th {
            background: #f1f2f4;
            font-weight: 600;
            text-align: left;
        }

        .ksef-items-table td,
        .ksef-summary-table td {
            background: #ffffff;
        }

        .ksef-right {
            text-align: right !important;
            white-space: nowrap;
        }

        .ksef-center {
            text-align: center !important;
        }

        .ksef-nowrap {
            white-space: nowrap;
        }

        .ksef-name-cell {
            min-width: 150px;
        }

        .ksef-ap b,
        .ksef-ap strong {
            font-weight: 600;
        }

        .ksef-ap .niewypelniane,
        .ksef-ap .wypelniane,
        .ksef-ap .lewa,
        .ksef-ap .srodek,
        .ksef-ap .prawa {
            border: 1px solid #b9bec6 !important;
            padding: 6px 7px !important;
            font-size: 11px !important;
            line-height: 1.28 !important;
            vertical-align: top !important;
        }

        .ksef-ap .niewypelniane {
            background: #f1f2f4 !important;
            font-weight: 600 !important;
        }

        .ksef-ap .lewa { text-align: left !important; }
        .ksef-ap .srodek { text-align: center !important; }
        .ksef-ap .prawa { text-align: right !important; }

        .ksef-additional {
            margin-top: 16px;
            padding-top: 12px;
            border-top: 1px solid #d4d7dc;
        }

        .ksef-additional:empty {
            display: none;
        }

        br + br {
            display: none;
        }

        .ksef-ap input[type="checkbox"] {
            transform: scale(0.9);
            vertical-align: middle;
        }



        .ksef-system-info {
            margin-top: 18px;
            font-size: 11px;
            color: #404852;
        }

        .ksef-system-line {
            margin: 0 0 4px 0;
        }

        .ksef-qr-section {
            margin-top: 18px;
            padding-top: 16px;
            border-top: 1px solid #b8bdc4;
        }

        .ksef-qr-title {
            margin: 0 0 12px 0;
            font-size: 14px;
            font-weight: 600;
            color: #333333;
        }

        .ksef-qr-wrap {
            display: flex;
            gap: 18px;
            align-items: flex-start;
        }

        .ksef-qr-image-box {
            width: 172px;
            flex: 0 0 172px;
            text-align: center;
        }

        .ksef-qr-image {
            display: block;
            width: 164px;
            height: 164px;
            margin: 0 auto;
            image-rendering: pixelated;
            image-rendering: crisp-edges;
        }

        .ksef-qr-caption {
            margin-top: 6px;
            font-size: 11px;
            color: #333333;
        }

        .ksef-qr-text {
            flex: 1 1 auto;
            min-width: 0;
            padding-top: 4px;
            font-size: 11px;
            color: #333333;
        }

        .ksef-qr-link {
            margin-top: 8px;
            word-break: break-all;
        }

        .ksef-qr-link a {
            color: #1a0dab;
            text-decoration: none;
        }

        .ksef-qr-link a:hover {
            text-decoration: underline;
        }

        @media print {
            .deklaracja.ksef-ap {
                max-width: none;
                padding: 0;
            }

            .ksef-two-col,
            .ksef-detail-grid {
                display: flex !important;
            }

            .ksef-main-header,
            .ksef-section,
            .ksef-total-line {
                page-break-inside: avoid;
            }

            .ksef-items-table tr,
            .ksef-summary-table tr {
                page-break-inside: avoid;
            }
        }
    </style>
</xsl:template>
<xsl:param name="NumerKSeF"/>
<xsl:param name="QRCodeDataUri"/>
<xsl:param name="QRCodeLink"/>
	<xsl:template match="tns:Faktura">
    <div class="deklaracja ksef-ap">
        <xsl:call-template name="NaglowekTytulowyKSeF"/>
        <xsl:call-template name="PrzyczynaKorekty"/>
        <xsl:call-template name="SprzedawcaNabywca"/>
        <xsl:call-template name="NrFaktury"/>
        <xsl:call-template name="FakturaWiersze"/>
        <xsl:call-template name="PodliczenieVAT"/>
        <div class="ksef-additional">
            <xsl:call-template name="InnyPodmiot"/>
            <xsl:call-template name="PodmiotUpowazniony"/>
            <xsl:call-template name="Platnosc"/>
            <xsl:call-template name="Adnotacje"/>
            <xsl:call-template name="ZaliczkaCzesciowa"/>
            <xsl:call-template name="DodatkowyOpis"/>
            <xsl:call-template name="Rozliczenie"/>
            <xsl:call-template name="WarunkiTransakcji"/>
            <xsl:call-template name="Zamowienie"/>
            <xsl:call-template name="WZ"/>
            <xsl:call-template name="Stopka"/>
            <xsl:call-template name="NaglowekTytulowyZalacznik">
                <xsl:with-param name="uzycie" select="'zalacznik'"/>
                <xsl:with-param name="nazwa">
                    <xsl:text>Załącznik do faktury VAT</xsl:text>
                </xsl:with-param>
            </xsl:call-template>
            <xsl:call-template name="Zalacznik"/>
            <xsl:call-template name="SystemTeleinfor"/>
            <xsl:call-template name="WeryfikacjaKSeFQR"/>
        </div>
    </div>
</xsl:template>
<xsl:template name="NaglowekTytulowyKSeF">
    <xsl:variable name="NumerKSeFWyswietlany">
        <xsl:choose>
            <xsl:when test="string-length(normalize-space($NumerKSeF)) &gt; 0">
                <xsl:value-of select="$NumerKSeF"/>
            </xsl:when>
            <xsl:when test="tns:Naglowek/tns:NumerKSeF">
                <xsl:value-of select="tns:Naglowek/tns:NumerKSeF"/>
            </xsl:when>
            <xsl:when test="tns:Fa/tns:NumerKSeF">
                <xsl:value-of select="tns:Fa/tns:NumerKSeF"/>
            </xsl:when>
            <xsl:otherwise/>
        </xsl:choose>
    </xsl:variable>
    <div class="ksef-main-header">
        <div class="ksef-brand" style="display: table-cell !important; width: 50%; text-align: left; vertical-align: top;">
            <div class="ksef-brand-text" style="display: block !important;">Krajowy System <span class="ksef-brand-e">e</span>-Faktur</div>
        </div>
        <div class="ksef-header-meta" style="display: table-cell !important; width: 50%; text-align: right; vertical-align: top;">
            <div class="ksef-label-small" style="display: block !important;">Numer faktury</div>
            <div class="ksef-invoice-number" style="display: block !important;"><xsl:value-of select="tns:Fa/tns:P_2"/></div>
            <div class="ksef-invoice-kind" style="display: block !important;"><xsl:call-template name="FakturaTypModern"/></div>
            <xsl:if test="string-length(normalize-space($NumerKSeFWyswietlany)) &gt; 0">
                <div class="ksef-ksef-number" style="display: block !important;"><span class="ksef-bold">Numer KSeF: </span><xsl:value-of select="normalize-space($NumerKSeFWyswietlany)"/></div>
            </xsl:if>
        </div>
    </div>
</xsl:template>
<xsl:template name="FakturaTypModern">
    <xsl:choose>
        <xsl:when test="tns:Fa/tns:RodzajFaktury = 'VAT'">faktura podstawowa</xsl:when>
        <xsl:when test="tns:Fa/tns:RodzajFaktury = 'KOR'">faktura korygująca</xsl:when>
        <xsl:when test="tns:Fa/tns:RodzajFaktury = 'ZAL'">faktura zaliczkowa</xsl:when>
        <xsl:when test="tns:Fa/tns:RodzajFaktury = 'ROZ'">faktura rozliczeniowa</xsl:when>
        <xsl:when test="tns:Fa/tns:RodzajFaktury = 'UPR'">faktura uproszczona</xsl:when>
        <xsl:when test="tns:Fa/tns:RodzajFaktury = 'KOR_ZAL'">faktura korygująca fakturę zaliczkową</xsl:when>
        <xsl:when test="tns:Fa/tns:RodzajFaktury = 'KOR_ROZ'">faktura korygująca fakturę rozliczeniową</xsl:when>
        <xsl:otherwise>faktura</xsl:otherwise>
    </xsl:choose>
</xsl:template>
<xsl:template name="KwotaPL">
    <xsl:param name="wartosc"/>
    <xsl:choose>
        <xsl:when test="string-length(normalize-space($wartosc)) &gt; 0 and string(number($wartosc)) != 'NaN'">
            <xsl:value-of select="format-number(number($wartosc), '0,00', 'pl')"/>
        </xsl:when>
        <xsl:otherwise>
            <xsl:value-of select="$wartosc"/>
        </xsl:otherwise>
    </xsl:choose>
</xsl:template>
<xsl:template name="TakNie">
    <xsl:param name="wartosc"/>
    <xsl:choose>
        <xsl:when test="$wartosc = '1'">TAK</xsl:when>
        <xsl:when test="$wartosc = '2'">NIE</xsl:when>
        <xsl:otherwise><xsl:value-of select="$wartosc"/></xsl:otherwise>
    </xsl:choose>
</xsl:template>
<xsl:template name="StawkaVATText">
    <xsl:param name="stawka"/>
    <xsl:choose>
        <xsl:when test="$stawka = '23' or $stawka = '22' or $stawka = '8' or $stawka = '7' or $stawka = '5' or $stawka = '4' or $stawka = '3'">
            <xsl:value-of select="$stawka"/><xsl:text>%</xsl:text>
        </xsl:when>
        <xsl:when test="$stawka = '0 KR' or $stawka = '0 WDT' or $stawka = '0 EX'">0%</xsl:when>
        <xsl:otherwise><xsl:value-of select="$stawka"/></xsl:otherwise>
    </xsl:choose>
</xsl:template>
<xsl:template name="SystemTeleinfor">
    <div class="ksef-system-info">
        <xsl:if test="tns:Naglowek/tns:DataWytworzeniaFa">
            <div class="ksef-system-line">Data i czas wytworzenia faktury: <span class="ksef-bold"><xsl:value-of select="tns:Naglowek/tns:DataWytworzeniaFa"/></span></div>
        </xsl:if>
        <xsl:if test="tns:Naglowek/tns:SystemInfo">
            <div class="ksef-system-line">Nazwa systemu teleinformatycznego, z którego korzysta podatnik: <span class="ksef-bold"><xsl:value-of select="tns:Naglowek/tns:SystemInfo"/></span></div>
        </xsl:if>
    </div>
</xsl:template>

<xsl:template name="WeryfikacjaKSeFQR">
    <xsl:if test="string-length(normalize-space($QRCodeDataUri)) &gt; 0 or string-length(normalize-space($QRCodeLink)) &gt; 0">
        <div class="ksef-qr-section">
            <div class="ksef-qr-title">Sprawdź, czy Twoja faktura znajduje się w KSeF!</div>
            <div class="ksef-qr-wrap">
                <xsl:if test="string-length(normalize-space($QRCodeDataUri)) &gt; 0">
                    <div class="ksef-qr-image-box">
                        <img class="ksef-qr-image">
                            <xsl:attribute name="src"><xsl:value-of select="$QRCodeDataUri"/></xsl:attribute>
                            <xsl:attribute name="alt">Kod QR weryfikacji KSeF</xsl:attribute>
                        </img>
                        <div class="ksef-qr-caption">
                            <xsl:choose>
                                <xsl:when test="string-length(normalize-space($NumerKSeF)) &gt; 0">
                                    <xsl:value-of select="normalize-space($NumerKSeF)"/>
                                </xsl:when>
                                <xsl:otherwise>OFFLINE</xsl:otherwise>
                            </xsl:choose>
                        </div>
                    </div>
                </xsl:if>
                <div class="ksef-qr-text">
                    <div>Nie możesz zeskanować kodu z obrazka? Kliknij w link weryfikacyjny i przejdź do weryfikacji faktury!</div>
                    <xsl:if test="string-length(normalize-space($QRCodeLink)) &gt; 0">
                        <div class="ksef-qr-link">
                            <a target="_blank">
                                <xsl:attribute name="href"><xsl:value-of select="$QRCodeLink"/></xsl:attribute>
                                <xsl:value-of select="$QRCodeLink"/>
                            </a>
                        </div>
                    </xsl:if>
                </div>
            </div>
        </div>
    </xsl:if>
</xsl:template>
	<xsl:template name="NrFaktury">
    <div class="ksef-section">
        <h2 class="ksef-section-title">Szczegóły</h2>
        <div class="ksef-detail-grid">
            <div class="ksef-detail-col">
                <div class="ksef-line">Data wystawienia, z zastrzeżeniem art. 106na ust. 1 ustawy: <span class="ksef-bold"><xsl:value-of select="tns:Fa/tns:P_1"/></span></div>
                <xsl:choose>
                    <xsl:when test="tns:Fa/tns:P_6">
                        <div class="ksef-line">Data dokonania lub zakończenia dostawy towarów lub wykonania usługi: <span class="ksef-bold"><xsl:value-of select="tns:Fa/tns:P_6"/></span></div>
                    </xsl:when>
                    <xsl:when test="tns:Fa/tns:OkresFa">
                        <div class="ksef-line">Data początkowa okresu, którego dotyczy faktura: <span class="ksef-bold"><xsl:value-of select="tns:Fa/tns:OkresFa/tns:P_6_Od"/></span></div>
                        <div class="ksef-line">Data końcowa okresu, którego dotyczy faktura: <span class="ksef-bold"><xsl:value-of select="tns:Fa/tns:OkresFa/tns:P_6_Do"/></span></div>
                    </xsl:when>
                </xsl:choose>
                <xsl:if test="tns:Fa/tns:FP = '1'">
                    <div class="ksef-line">Faktura, o której mowa w art. 109 ust. 3d ustawy: <span class="ksef-bold">TAK</span></div>
                </xsl:if>
            </div>
            <div class="ksef-detail-col">
                <xsl:if test="tns:Fa/tns:P_1M">
                    <div class="ksef-line">Miejsce wystawienia: <span class="ksef-bold"><xsl:value-of select="tns:Fa/tns:P_1M"/></span></div>
                </xsl:if>
                <div class="ksef-line">Kod waluty: <span class="ksef-bold"><xsl:value-of select="tns:Fa/tns:KodWaluty"/></span></div>
                <xsl:if test="tns:Fa/tns:TP = '1'">
                    <div class="ksef-line">Istniejące powiązania między nabywcą a sprzedawcą: <span class="ksef-bold">TAK</span></div>
                </xsl:if>
            </div>
        </div>
    </div>
</xsl:template>
<xsl:template name="SprzedawcaNabywca">
    <div class="ksef-section no-border">
        <div class="ksef-two-col">
            <div class="ksef-col">
                <h2 class="ksef-section-title">Sprzedawca</h2>
                <xsl:if test="tns:Podmiot1/tns:PrefiksPodatnika">
                    <div class="ksef-line">Prefiks VAT: <span class="ksef-bold"><xsl:value-of select="tns:Podmiot1/tns:PrefiksPodatnika"/></span></div>
                </xsl:if>
                <xsl:if test="tns:Podmiot1/tns:DaneIdentyfikacyjne/tns:NIP">
                    <div class="ksef-line">NIP: <span class="ksef-bold"><xsl:value-of select="tns:Podmiot1/tns:DaneIdentyfikacyjne/tns:NIP"/></span></div>
                </xsl:if>
                <div class="ksef-line">Nazwa: <span class="ksef-bold"><xsl:value-of select="tns:Podmiot1/tns:DaneIdentyfikacyjne/tns:Nazwa"/></span></div>
                <xsl:if test="tns:Podmiot1/tns:NrEORI">
                    <div class="ksef-line">Numer EORI: <span class="ksef-bold"><xsl:value-of select="tns:Podmiot1/tns:NrEORI"/></span></div>
                </xsl:if>
                <div class="ksef-block-gap">
                    <div class="ksef-line ksef-bold">Adres</div>
                    <xsl:if test="tns:Podmiot1/tns:Adres/tns:AdresL1 or tns:Podmiot1/tns:Adres/tns:AdresL2">
                        <div class="ksef-line"><xsl:value-of select="tns:Podmiot1/tns:Adres/tns:AdresL1"/><xsl:if test="tns:Podmiot1/tns:Adres/tns:AdresL2"><br/><xsl:value-of select="tns:Podmiot1/tns:Adres/tns:AdresL2"/></xsl:if></div>
                    </xsl:if>
                    <xsl:if test="tns:Podmiot1/tns:Adres/tns:KodKraju">
                        <div class="ksef-line"><xsl:value-of select="tns:Podmiot1/tns:Adres/tns:KodKraju"/></div>
                    </xsl:if>
                    <xsl:if test="tns:Podmiot1/tns:Adres/tns:GLN">
                        <div class="ksef-line">GLN: <xsl:value-of select="tns:Podmiot1/tns:Adres/tns:GLN"/></div>
                    </xsl:if>
                </div>
                <xsl:if test="tns:Podmiot1/tns:DaneKontaktowe">
                    <div class="ksef-block-gap">
                        <div class="ksef-line ksef-bold">Dane kontaktowe</div>
                        <xsl:if test="tns:Podmiot1/tns:DaneKontaktowe/tns:Email">
                            <div class="ksef-line">Adres e-mail: <xsl:for-each select="tns:Podmiot1/tns:DaneKontaktowe/tns:Email"><xsl:if test="position() &gt; 1">, </xsl:if><xsl:value-of select="."/></xsl:for-each></div>
                        </xsl:if>
                        <xsl:if test="tns:Podmiot1/tns:DaneKontaktowe/tns:Telefon">
                            <div class="ksef-line">Numer telefonu: <xsl:for-each select="tns:Podmiot1/tns:DaneKontaktowe/tns:Telefon"><xsl:if test="position() &gt; 1">, </xsl:if><xsl:value-of select="."/></xsl:for-each></div>
                        </xsl:if>
                    </div>
                </xsl:if>
            </div>
            <div class="ksef-col">
                <h2 class="ksef-section-title">Nabywca</h2>
                <xsl:choose>
                    <xsl:when test="tns:Podmiot2/tns:DaneIdentyfikacyjne/tns:NIP">
                        <div class="ksef-line">NIP: <span class="ksef-bold"><xsl:value-of select="tns:Podmiot2/tns:DaneIdentyfikacyjne/tns:NIP"/></span></div>
                    </xsl:when>
                    <xsl:when test="tns:Podmiot2/tns:DaneIdentyfikacyjne/tns:KodUE">
                        <div class="ksef-line">VAT UE: <span class="ksef-bold"><xsl:value-of select="tns:Podmiot2/tns:DaneIdentyfikacyjne/tns:KodUE"/> <xsl:value-of select="tns:Podmiot2/tns:DaneIdentyfikacyjne/tns:NrVatUE"/></span></div>
                    </xsl:when>
                    <xsl:when test="tns:Podmiot2/tns:DaneIdentyfikacyjne/tns:NrID">
                        <div class="ksef-line">Identyfikator podatkowy: <span class="ksef-bold"><xsl:value-of select="tns:Podmiot2/tns:DaneIdentyfikacyjne/tns:KodKraju"/> <xsl:value-of select="tns:Podmiot2/tns:DaneIdentyfikacyjne/tns:NrID"/></span></div>
                    </xsl:when>
                    <xsl:when test="tns:Podmiot2/tns:DaneIdentyfikacyjne/tns:BrakID = '1'">
                        <div class="ksef-line">Podmiot nie posiada identyfikatora podatkowego: <span class="ksef-bold">TAK</span></div>
                    </xsl:when>
                </xsl:choose>
                <xsl:if test="tns:Podmiot2/tns:DaneIdentyfikacyjne/tns:Nazwa">
                    <div class="ksef-line">Nazwa: <span class="ksef-bold"><xsl:value-of select="tns:Podmiot2/tns:DaneIdentyfikacyjne/tns:Nazwa"/></span></div>
                </xsl:if>
                <xsl:if test="tns:Podmiot2/tns:NrEORI">
                    <div class="ksef-line">Numer EORI: <span class="ksef-bold"><xsl:value-of select="tns:Podmiot2/tns:NrEORI"/></span></div>
                </xsl:if>
                <div class="ksef-block-gap">
                    <div class="ksef-line ksef-bold">Adres</div>
                    <xsl:if test="tns:Podmiot2/tns:Adres/tns:AdresL1 or tns:Podmiot2/tns:Adres/tns:AdresL2">
                        <div class="ksef-line"><xsl:value-of select="tns:Podmiot2/tns:Adres/tns:AdresL1"/><xsl:if test="tns:Podmiot2/tns:Adres/tns:AdresL2"><br/><xsl:value-of select="tns:Podmiot2/tns:Adres/tns:AdresL2"/></xsl:if></div>
                    </xsl:if>
                    <xsl:if test="tns:Podmiot2/tns:Adres/tns:KodKraju">
                        <div class="ksef-line"><xsl:value-of select="tns:Podmiot2/tns:Adres/tns:KodKraju"/></div>
                    </xsl:if>
                    <xsl:if test="tns:Podmiot2/tns:Adres/tns:GLN">
                        <div class="ksef-line">GLN: <xsl:value-of select="tns:Podmiot2/tns:Adres/tns:GLN"/></div>
                    </xsl:if>
                </div>
                <xsl:if test="tns:Podmiot2/tns:DaneKontaktowe">
                    <div class="ksef-block-gap">
                        <div class="ksef-line ksef-bold">Dane kontaktowe</div>
                        <xsl:if test="tns:Podmiot2/tns:DaneKontaktowe/tns:Email">
                            <div class="ksef-line">Adres e-mail: <xsl:for-each select="tns:Podmiot2/tns:DaneKontaktowe/tns:Email"><xsl:if test="position() &gt; 1">, </xsl:if><xsl:value-of select="."/></xsl:for-each></div>
                        </xsl:if>
                        <xsl:if test="tns:Podmiot2/tns:DaneKontaktowe/tns:Telefon">
                            <div class="ksef-line">Numer telefonu: <xsl:for-each select="tns:Podmiot2/tns:DaneKontaktowe/tns:Telefon"><xsl:if test="position() &gt; 1">, </xsl:if><xsl:value-of select="."/></xsl:for-each></div>
                        </xsl:if>
                    </div>
                </xsl:if>
                <xsl:if test="tns:Podmiot2/tns:NrKlienta or tns:Podmiot2/tns:IDNabywcy or tns:Podmiot2/tns:JST or tns:Podmiot2/tns:GV">
                    <div class="ksef-block-gap">
                        <xsl:if test="tns:Podmiot2/tns:NrKlienta"><div class="ksef-line">Numer klienta: <xsl:value-of select="tns:Podmiot2/tns:NrKlienta"/></div></xsl:if>
                        <xsl:if test="tns:Podmiot2/tns:IDNabywcy"><div class="ksef-line">ID nabywcy: <xsl:value-of select="tns:Podmiot2/tns:IDNabywcy"/></div></xsl:if>
                        <xsl:if test="tns:Podmiot2/tns:JST"><div class="ksef-line">Faktura dotyczy jednostki podrzędnej JST: <xsl:call-template name="TakNie"><xsl:with-param name="wartosc" select="tns:Podmiot2/tns:JST"/></xsl:call-template></div></xsl:if>
                        <xsl:if test="tns:Podmiot2/tns:GV"><div class="ksef-line">Faktura dotyczy członka GV: <xsl:call-template name="TakNie"><xsl:with-param name="wartosc" select="tns:Podmiot2/tns:GV"/></xsl:call-template></div></xsl:if>
                    </div>
                </xsl:if>
            </div>
        </div>
    </div>
</xsl:template>
<xsl:template name="InnyPodmiot">
		<xsl:for-each select="tns:Podmiot3">
			<table class="break-word">
				<tr>
					<td style="width:50%"/>
					<td style="width:50%">
						<br/>
						<b>Podmiot trzeci <xsl:number value="position()" format="(1) "/>
						</b>
					</td>
				</tr>
				<tr>
					<td style="width:50%"/>
					<td style="width:50%">
						<xsl:if test="tns:IDNabywcy">
							<xsl:text>Unikalny klucz powiązania danych nabywcy na fakturach korygujących, w przypadku gdy dane nabywcy na fakturze korygującej zmieniły się w stosunku do danych na fakturze korygowanej: </xsl:text>
							<xsl:value-of select="tns:IDNabywcy"/>
						</xsl:if>
					</td>
				</tr>
				<tr>
					<td style="width:50%"/>
					<td style="width:50%">
						<xsl:if test="tns:NrEORI">
							<xsl:text>Numer EORI: </xsl:text>
							<xsl:value-of select="tns:NrEORI"/>
						</xsl:if>
					</td>
				</tr>
				<xsl:for-each select="tns:DaneIdentyfikacyjne">
					<tr>
						<td style="width:50%"/>
						<td style="width:50%">
							<xsl:if test="tns:NIP">
								<xsl:text>NIP: </xsl:text>
								<xsl:value-of select="tns:NIP"/>
							</xsl:if>
							<xsl:if test="tns:IDWew">
								<xsl:text>Identyfikator wewnętrzny z NIP: </xsl:text>
								<xsl:value-of select="tns:IDWew"/>
							</xsl:if>
							<xsl:if test="tns:KodUE|tns:NrVatUE">
								<xsl:text>Kod (prefiks) nabywcy VAT UE: </xsl:text>
								<xsl:value-of select="tns:KodUE"/>
								<xsl:text> </xsl:text>
								<xsl:value-of select="tns:NrVatUE"/>
							</xsl:if>
							<xsl:if test="tns:NrID">
								<xsl:text>Identyfikator podatkowy inny: </xsl:text>
								<xsl:value-of select="tns:KodKraju"/>
								<xsl:text> </xsl:text>
								<xsl:value-of select="tns:NrID"/>
							</xsl:if>
							<xsl:if test="tns:BrakID = '1'">
								<xsl:text>Podmiot nie posiada identyfikatora podatkowego lub identyfikator nie występuje na fakturze </xsl:text>
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<b>1. Tak</b>
							</xsl:if>
						</td>
					</tr>
					<tr>
						<td style="width:50%"/>
						<td style="width:50%">
							<xsl:if test="tns:Nazwa">
								<xsl:text>Imię i nazwisko lub nazwa: </xsl:text>
								<xsl:value-of select="tns:Nazwa"/>
							</xsl:if>
						</td>
					</tr>
				</xsl:for-each>
				<xsl:if test="tns:Adres">
					<xsl:for-each select="tns:Adres">
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<br/>
								<b>Adres podmiotu trzeciego</b>
							</td>
						</tr>
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<xsl:text>Kod kraju: </xsl:text>
								<xsl:apply-templates select="tns:KodKraju"/>
							</td>
						</tr>
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<xsl:text>Adres: </xsl:text>
								<xsl:apply-templates select="tns:AdresL1"/>
								<xsl:if test="tns:AdresL2">
									<xsl:text> </xsl:text>
									<xsl:apply-templates select="tns:AdresL2"/>
								</xsl:if>
							</td>
						</tr>
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<xsl:if test="tns:GLN">
									<xsl:text>GLN: </xsl:text>
									<xsl:value-of select="tns:GLN"/>
								</xsl:if>
							</td>
						</tr>
					</xsl:for-each>
				</xsl:if>
				<xsl:if test="tns:AdresKoresp">
					<xsl:for-each select="tns:AdresKoresp">
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<br/>
								<b>Adres korespondencyjny podmiotu trzeciego</b>
							</td>
						</tr>
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<xsl:text>Kod kraju: </xsl:text>
								<xsl:apply-templates select="tns:KodKraju"/>
							</td>
						</tr>
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<xsl:text>Adres: </xsl:text>
								<xsl:apply-templates select="tns:AdresL1"/>
								<xsl:if test="tns:AdresL2">
									<xsl:text> </xsl:text>
									<xsl:apply-templates select="tns:AdresL2"/>
								</xsl:if>
							</td>
						</tr>
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<xsl:if test="tns:GLN">
									<xsl:text>GLN: </xsl:text>
									<xsl:value-of select="tns:GLN"/>
								</xsl:if>
							</td>
						</tr>
					</xsl:for-each>
				</xsl:if>
				<xsl:if test="tns:DaneKontaktowe">
					<tr>
						<td style="width:50%"/>
						<td style="width:50%">
							<br/>
							<b>Dane kontaktowe podmiotu trzeciego</b>
						</td>
					</tr>
					<tr>
						<td style="width:50%"/>
						<td style="width:50%">
							<xsl:if test="tns:DaneKontaktowe/tns:Email">
								<xsl:text>Adres e-mail: </xsl:text>
								<xsl:for-each select="tns:DaneKontaktowe/tns:Email">
									<xsl:value-of select="."/>
									<xsl:text>, </xsl:text>
								</xsl:for-each>
							</xsl:if>
						</td>
					</tr>
					<tr>
						<td style="width:50%"/>
						<td style="width:50%">
							<xsl:if test="tns:DaneKontaktowe/tns:Telefon">
								<xsl:text>Numer telefonu: </xsl:text>
								<xsl:for-each select="tns:DaneKontaktowe/tns:Telefon">
									<xsl:value-of select="."/>
									<xsl:text>, </xsl:text>
								</xsl:for-each>
							</xsl:if>
						</td>
					</tr>
				</xsl:if>
				<tr>
					<xsl:if test="tns:Rola">
						<td style="width:50%"/>
						<td style="width:50%">
							<br/>
							<b>
								<xsl:text>Rola</xsl:text>
							</b>
							<br/>
							<xsl:choose>
								<xsl:when test="tns:Rola = '1'">
									<xsl:text>Faktor - w przypadku gdy na fakturze występują dane faktora</xsl:text>
								</xsl:when>
								<xsl:when test="tns:Rola = '2'">
									<xsl:text>Odbiorca - w przypadku gdy na fakturze występują dane jednostek wewnętrznych, oddziałów, wyodrębnionych w ramach nabywcy, które same nie stanowią nabywcy w rozumieniu ustawy</xsl:text>
								</xsl:when>
								<xsl:when test="tns:Rola = '3'">
									<xsl:text>Podmiot pierwotny - w przypadku gdy na fakturze występują dane podmiotu będącego w stosunku do podatnika podmiotem przejętym lub przekształconym, który dokonywał dostawy lub świadczył usługę. Z wyłączeniem przypadków, o których mowa w art. 106j ust.2 pkt 3 ustawy, gdy dane te wykazywane są w części Podmiot1K</xsl:text>
								</xsl:when>
								<xsl:when test="tns:Rola = '4'">
									<xsl:text>Dodatkowy nabywca - w przypadku gdy na fakturze występują dane kolejnych (innych niż wymieniony w części Podmiot2) nabywców</xsl:text>
								</xsl:when>
								<xsl:when test="tns:Rola = '5'">
									<xsl:text>Wystawca faktury - w przypadku gdy na fakturze występują dane podmiotu wystawiającego fakturę w imieniu podatnika. Nie dotyczy przypadku, gdy wystawcą faktury jest nabywca</xsl:text>
								</xsl:when>
								<xsl:when test="tns:Rola = '6'">
									<xsl:text>Dokonujący płatności - w przypadku gdy na fakturze występują dane podmiotu regulującego zobowiązanie w miejsce nabywcy</xsl:text>
								</xsl:when>
								<xsl:when test="tns:Rola = '7'">
									<xsl:text>Jednostka samorządu terytorialnego - wystawca</xsl:text>
								</xsl:when>
								<xsl:when test="tns:Rola = '8'">
									<xsl:text>Jednostka samorządu terytorialnego - odbiorca</xsl:text>
								</xsl:when>
								<xsl:when test="tns:Rola = '9'">
									<xsl:text>Członek grupy VAT - wystawca</xsl:text>
								</xsl:when>
								<xsl:when test="tns:Rola = '10'">
									<xsl:text>Członek grupy VAT - odbiorca</xsl:text>
								</xsl:when>
								<xsl:when test="tns:Rola = '11'">
									<xsl:text>Pracownik</xsl:text>
								</xsl:when>
							</xsl:choose>
						</td>
					</xsl:if>
					<xsl:if test="tns:RolaInna">
						<td style="width:50%"/>
						<td style="width:50%">
							<br/>
							<b>
								<xsl:text>Rola</xsl:text>
							</b>
							<br/>
							<xsl:choose>
								<xsl:when test="tns:RolaInna = '1'">
									<xsl:text>Znacznik innego podmiotu: 1-Inny podmiot </xsl:text>
									<xsl:value-of select="tns:OpisRoli"/>
									<br/>
								</xsl:when>
							</xsl:choose>
						</td>
					</xsl:if>
				</tr>
				<tr>
					<td style="width:50%"/>
					<td style="width:50%">
						<xsl:if test="tns:Udzial">
							<br/>
							<xsl:text>Udział: </xsl:text>
							<xsl:value-of select="tns:Udzial"/>%
						</xsl:if>
					</td>
				</tr>
				<tr>
					<td style="width:50%"/>
					<td style="width:50%">
						<xsl:if test="tns:NrKlienta">
							<xsl:text>Numer klienta: </xsl:text>
							<xsl:value-of select="tns:NrKlienta"/>
						</xsl:if>
					</td>
				</tr>
			</table>
		</xsl:for-each>
	</xsl:template>
	<xsl:template name="PodmiotUpowazniony">
		<xsl:if test="tns:PodmiotUpowazniony">
			<xsl:for-each select="tns:PodmiotUpowazniony">
				<table class="break-word">
					<tr>
						<td style="width:50%"/>
						<td style="width:50%">
							<br/>
							<b>Podmiot upoważniony</b>
						</td>
					</tr>
					<tr>
						<td style="width:50%"/>
						<td style="width:50%">
							<xsl:if test="tns:NrEORI">
								<xsl:text>Numer EORI: </xsl:text>
								<xsl:value-of select="tns:NrEORI"/>
							</xsl:if>
						</td>
					</tr>
					<tr>
						<td style="width:50%"/>
						<td style="width:50%">
							<xsl:text>NIP: </xsl:text>
							<xsl:value-of select="tns:DaneIdentyfikacyjne/tns:NIP"/>
						</td>
					</tr>
					<tr>
						<td style="width:50%"/>
						<td style="width:50%">
							<xsl:text>Imię i nazwisko lub nazwa: </xsl:text>
							<xsl:value-of select="tns:DaneIdentyfikacyjne/tns:Nazwa"/>
						</td>
					</tr>
					<xsl:for-each select="tns:Adres">
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<br/>
								<b>Adres podmiotu upoważnionego</b>
							</td>
						</tr>
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<xsl:text>Kod kraju: </xsl:text>
								<xsl:apply-templates select="tns:KodKraju"/>
							</td>
						</tr>
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<xsl:text>Adres: </xsl:text>
								<xsl:apply-templates select="tns:AdresL1"/>
								<xsl:if test="tns:AdresL2">
									<xsl:text> </xsl:text>
									<xsl:apply-templates select="tns:AdresL2"/>
								</xsl:if>
							</td>
						</tr>
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<xsl:if test="tns:GLN">
									<xsl:text>GLN: </xsl:text>
									<xsl:value-of select="tns:GLN"/>
								</xsl:if>
							</td>
						</tr>
					</xsl:for-each>
					<xsl:if test="tns:AdresKoresp">
						<xsl:for-each select="tns:AdresKoresp">
							<tr>
								<td style="width:50%"/>
								<td style="width:50%">
									<br/>
									<b>Adres korespondencyjny podmiotu upoważnionego</b>
								</td>
							</tr>
							<tr>
								<td style="width:50%"/>
								<td style="width:50%">
									<xsl:text>Kod kraju: </xsl:text>
									<xsl:apply-templates select="tns:KodKraju"/>
								</td>
							</tr>
							<tr>
								<td style="width:50%"/>
								<td style="width:50%">
									<xsl:text>Adres: </xsl:text>
									<xsl:apply-templates select="tns:AdresL1"/>
									<xsl:if test="tns:AdresL2">
										<xsl:text> </xsl:text>
										<xsl:apply-templates select="tns:AdresL2"/>
									</xsl:if>
								</td>
							</tr>
							<tr>
								<td style="width:50%"/>
								<td style="width:50%">
									<xsl:if test="tns:GLN">
										<xsl:text>GLN: </xsl:text>
										<xsl:value-of select="tns:GLN"/>
									</xsl:if>
								</td>
							</tr>
						</xsl:for-each>
					</xsl:if>
					<xsl:if test="tns:DaneKontaktowe">
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<br/>
								<b>Dane kontaktowe podmiotu upoważnionego</b>
							</td>
						</tr>
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<xsl:if test="tns:DaneKontaktowe/tns:EmailPU">
									<xsl:text>Adres e-mail: </xsl:text>
									<xsl:for-each select="tns:DaneKontaktowe/tns:EmailPU">
										<xsl:value-of select="."/>
									</xsl:for-each>
								</xsl:if>
							</td>
						</tr>
						<tr>
							<td style="width:50%"/>
							<td style="width:50%">
								<xsl:if test="tns:DaneKontaktowe/tns:TelefonPU">
									<xsl:text>Numer telefonu: </xsl:text>
									<xsl:for-each select="tns:DaneKontaktowe/tns:TelefonPU">
										<xsl:value-of select="."/>
									</xsl:for-each>
								</xsl:if>
							</td>
						</tr>
					</xsl:if>
					<tr>
						<td style="width:50%"/>
						<td style="width:50%">
							<br/>
							<b>Rola podmiotu upoważnionego</b>
						</td>
					</tr>
					<tr>
						<td style="width:50%"/>
						<td style="width:50%">
							<xsl:if test="tns:RolaPU">
								<xsl:choose>
									<xsl:when test="tns:RolaPU = '1'">
										<xsl:text>Organ egzekucyjny - w przypadku, o którym mowa w art. 106c pkt 1 ustawy</xsl:text>
									</xsl:when>
									<xsl:when test="tns:RolaPU = '2'">
										<xsl:text>Komornik sądowy - w przypadku, o którym mowa w art. 106c pkt 2 ustawy</xsl:text>
									</xsl:when>
									<xsl:when test="tns:RolaPU = '3'">
										<xsl:text>Przedstawiciel podatkowy - w przypadku gdy na fakturze występują dane przedstawiciela podatkowego, o którym mowa w art. 18a - 18d ustawy</xsl:text>
									</xsl:when>
								</xsl:choose>
							</xsl:if>
						</td>
					</tr>
				</table>
			</xsl:for-each>
		</xsl:if>
	</xsl:template>
	<xsl:template name="FakturaWiersze">
    <xsl:variable name="showVatAmount" select="boolean(tns:Fa/tns:FaWiersz/tns:P_11Vat[normalize-space(.) != ''])"/>
    <xsl:variable name="showStanPrzed" select="boolean(tns:Fa/tns:FaWiersz/tns:StanPrzed[normalize-space(.) != ''])"/>
    <xsl:if test="tns:Fa/tns:FaWiersz">
        <div class="ksef-section">
            <h2 class="ksef-section-title">Pozycje</h2>
            <div class="ksef-currency-note">Faktura wystawiona w walucie <span class="ksef-bold"><xsl:value-of select="tns:Fa/tns:KodWaluty"/></span></div>
            <table class="ksef-items-table">
                <thead>
                    <tr>
                        <th class="ksef-center ksef-nowrap">Lp.</th>
                        <th class="ksef-name-cell">Nazwa towaru lub usługi</th>
                        <th class="ksef-right">Cena jedn.</th>
                        <th class="ksef-right">Ilość</th>
                        <th class="ksef-center">Miara</th>
                        <th class="ksef-center">Stawka podatku</th>
                        <th class="ksef-right">Wartość sprzedaży</th>
                        <xsl:if test="$showVatAmount"><th class="ksef-right">Wartość sprzedaży VAT</th></xsl:if>
                        <xsl:if test="$showStanPrzed"><th class="ksef-center">Stan przed</th></xsl:if>
                    </tr>
                </thead>
                <tbody>
                    <xsl:for-each select="tns:Fa/tns:FaWiersz">
                        <tr>
                            <td class="ksef-center"><xsl:choose><xsl:when test="tns:NrWierszaFa"><xsl:value-of select="tns:NrWierszaFa"/></xsl:when><xsl:otherwise><xsl:value-of select="position()"/></xsl:otherwise></xsl:choose></td>
                            <td class="ksef-name-cell"><xsl:value-of select="tns:P_7"/><xsl:if test="tns:Indeks"><br/><span class="ksef-muted">Indeks: <xsl:value-of select="tns:Indeks"/></span></xsl:if><xsl:if test="tns:UU_ID"><br/><span class="ksef-muted">UU_ID: <xsl:value-of select="tns:UU_ID"/></span></xsl:if></td>
                            <td class="ksef-right">
                                <xsl:choose>
                                    <xsl:when test="tns:P_9B"><xsl:call-template name="KwotaPL"><xsl:with-param name="wartosc" select="tns:P_9B"/></xsl:call-template><br/><span class="ksef-muted">brutto</span></xsl:when>
                                    <xsl:when test="tns:P_9A"><xsl:call-template name="KwotaPL"><xsl:with-param name="wartosc" select="tns:P_9A"/></xsl:call-template><br/><span class="ksef-muted">netto</span></xsl:when>
                                </xsl:choose>
                            </td>
                            <td class="ksef-right"><xsl:value-of select="tns:P_8B"/></td>
                            <td class="ksef-center"><xsl:value-of select="tns:P_8A"/></td>
                            <td class="ksef-center"><xsl:call-template name="StawkaVATText"><xsl:with-param name="stawka" select="tns:P_12"/></xsl:call-template></td>
                            <td class="ksef-right">
                                <xsl:choose>
                                    <xsl:when test="tns:P_11A"><xsl:call-template name="KwotaPL"><xsl:with-param name="wartosc" select="tns:P_11A"/></xsl:call-template><br/><span class="ksef-muted">brutto</span></xsl:when>
                                    <xsl:when test="tns:P_11"><xsl:call-template name="KwotaPL"><xsl:with-param name="wartosc" select="tns:P_11"/></xsl:call-template><br/><span class="ksef-muted">netto</span></xsl:when>
                                </xsl:choose>
                            </td>
                            <xsl:if test="$showVatAmount"><td class="ksef-right"><xsl:call-template name="KwotaPL"><xsl:with-param name="wartosc" select="tns:P_11Vat"/></xsl:call-template></td></xsl:if>
                            <xsl:if test="$showStanPrzed"><td class="ksef-center"><xsl:if test="tns:StanPrzed = '1'">Tak</xsl:if></td></xsl:if>
                        </tr>
                    </xsl:for-each>
                </tbody>
            </table>
        </div>
    </xsl:if>
</xsl:template>
<xsl:template name="PodliczenieVAT">
    <xsl:if test="tns:Fa/tns:P_15">
        <div class="ksef-total-line">
            <xsl:choose>
                <xsl:when test="tns:Fa/tns:RodzajFaktury = 'ZAL' or tns:Fa/tns:RodzajFaktury = 'KOR_ZAL'">Otrzymana kwota zapłaty: </xsl:when>
                <xsl:when test="tns:Fa/tns:RodzajFaktury = 'ROZ' or tns:Fa/tns:RodzajFaktury = 'KOR_ROZ'">Kwota pozostała do zapłaty: </xsl:when>
                <xsl:otherwise>Kwota należności ogółem: </xsl:otherwise>
            </xsl:choose>
            <xsl:call-template name="KwotaPL"><xsl:with-param name="wartosc" select="tns:Fa/tns:P_15"/></xsl:call-template>
            <xsl:text> </xsl:text><xsl:value-of select="tns:Fa/tns:KodWaluty"/>
        </div>
    </xsl:if>
    <xsl:if test="tns:Fa/*[starts-with(local-name(), 'P_13_') and normalize-space(.) != '']">
        <div class="ksef-section">
            <h2 class="ksef-section-title">Podsumowanie stawek podatku</h2>
            <table class="ksef-summary-table">
                <thead>
                    <tr>
                        <th class="ksef-center ksef-nowrap">Lp.</th>
                        <th>Stawka podatku</th>
                        <th class="ksef-right">Kwota netto</th>
                        <th class="ksef-right">Kwota podatku</th>
                        <th class="ksef-right">Kwota brutto</th>
                    </tr>
                </thead>
                <tbody>
                    <xsl:for-each select="tns:Fa/*[starts-with(local-name(), 'P_13_') and normalize-space(.) != '']">
                        <xsl:variable name="pole" select="local-name()"/>
                        <xsl:variable name="vatName">
                            <xsl:choose>
                                <xsl:when test="$pole = 'P_13_1'">P_14_1</xsl:when>
                                <xsl:when test="$pole = 'P_13_2'">P_14_2</xsl:when>
                                <xsl:when test="$pole = 'P_13_3'">P_14_3</xsl:when>
                                <xsl:when test="$pole = 'P_13_4'">P_14_4</xsl:when>
                                <xsl:when test="$pole = 'P_13_5'">P_14_5</xsl:when>
                                <xsl:otherwise/>
                            </xsl:choose>
                        </xsl:variable>
                        <xsl:variable name="vat" select="../*[local-name() = string($vatName)]"/>
                        <tr>
                            <td class="ksef-center"><xsl:value-of select="position()"/></td>
                            <td>
                                <xsl:choose>
                                    <xsl:when test="$pole = 'P_13_1'">23% lub 22%</xsl:when>
                                    <xsl:when test="$pole = 'P_13_2'">8% lub 7%</xsl:when>
                                    <xsl:when test="$pole = 'P_13_3'">5%</xsl:when>
                                    <xsl:when test="$pole = 'P_13_4'">ryczałt taxi</xsl:when>
                                    <xsl:when test="$pole = 'P_13_5'">OSS</xsl:when>
                                    <xsl:when test="$pole = 'P_13_6_1'">0% krajowe</xsl:when>
                                    <xsl:when test="$pole = 'P_13_6_2'">0% WDT</xsl:when>
                                    <xsl:when test="$pole = 'P_13_6_3'">0% eksport</xsl:when>
                                    <xsl:when test="$pole = 'P_13_7'">zw</xsl:when>
                                    <xsl:when test="$pole = 'P_13_8'">np z wyjątkiem art. 100 ust. 1 pkt 4 ustawy</xsl:when>
                                    <xsl:when test="$pole = 'P_13_9'">np wynikające z art. 100 ust. 1 pkt 4 ustawy</xsl:when>
                                    <xsl:when test="$pole = 'P_13_10'">oo</xsl:when>
                                    <xsl:when test="$pole = 'P_13_11'">marża</xsl:when>
                                    <xsl:otherwise><xsl:value-of select="$pole"/></xsl:otherwise>
                                </xsl:choose>
                            </td>
                            <td class="ksef-right"><xsl:call-template name="KwotaPL"><xsl:with-param name="wartosc" select="."/></xsl:call-template></td>
                            <td class="ksef-right">
                                <xsl:choose>
                                    <xsl:when test="string-length(normalize-space($vat)) &gt; 0"><xsl:call-template name="KwotaPL"><xsl:with-param name="wartosc" select="$vat"/></xsl:call-template></xsl:when>
                                    <xsl:otherwise>0,00</xsl:otherwise>
                                </xsl:choose>
                            </td>
                            <td class="ksef-right">
                                <xsl:choose>
                                    <xsl:when test="string-length(normalize-space($vat)) &gt; 0 and string(number(.)) != 'NaN' and string(number($vat)) != 'NaN'">
                                        <xsl:value-of select="format-number(number(.) + number($vat), '0,00', 'pl')"/>
                                    </xsl:when>
                                    <xsl:otherwise><xsl:call-template name="KwotaPL"><xsl:with-param name="wartosc" select="."/></xsl:call-template></xsl:otherwise>
                                </xsl:choose>
                            </td>
                        </tr>
                    </xsl:for-each>
                </tbody>
            </table>
        </div>
    </xsl:if>
    <xsl:if test="tns:Fa/tns:KursWalutyZ">
        <div class="ksef-line ksef-muted ksef-block-gap">Kurs waluty stosowany do wyliczenia kwoty podatku: <span class="ksef-bold"><xsl:value-of select="tns:Fa/tns:KursWalutyZ"/> PLN/<xsl:value-of select="tns:Fa/tns:KodWaluty"/></span></div>
    </xsl:if>
</xsl:template>
<xsl:template name="Rozliczenie">
		<xsl:if test="tns:Fa/tns:Rozliczenie">
			<xsl:for-each select="tns:Fa/tns:Rozliczenie">
				<b>Dodatkowe rozliczenia na fakturze</b>
				<br/>
				<br/>
				<xsl:if test="tns:Obciazenia">
					<table>
						<tr>
							<td class="niewypelniane">Obciążenia</td>
						</tr>
					</table>
					<table class="break-word">
						<tr>
							<td class="niewypelniane" width="80%">Powód obciążenia</td>
							<td class="niewypelniane" width="20%">Kwota doliczona do kwoty należności ogółem</td>
						</tr>
						<xsl:for-each select="tns:Obciazenia">
							<tr>
								<td class="wypelniane" width="80%">
									<xsl:value-of select="tns:Powod"/>
								</td>
								<td class="prawa" width="20%">
									<xsl:value-of select="tns:Kwota"/>
								</td>
							</tr>
						</xsl:for-each>
						<tr>
							<td class="niewypelniane" width="20%">Suma obciążeń</td>
							<td class="prawa" width="80%">
								<xsl:value-of select="tns:SumaObciazen"/>
							</td>
						</tr>
					</table>
				</xsl:if>
				<br/>
				<xsl:if test="tns:Odliczenia">
					<table>
						<tr>
							<td class="niewypelniane">Odliczenia</td>
						</tr>
					</table>
					<table class="break-word">
						<tr>
							<td class="niewypelniane" width="80%">Powód odliczenia</td>
							<td class="niewypelniane" width="20%">Kwota odliczona od kwoty należności ogółem</td>
						</tr>
						<xsl:for-each select="tns:Odliczenia">
							<tr>
								<td class="wypelniane" width="80%">
									<xsl:value-of select="tns:Powod"/>
								</td>
								<td class="prawa" width="20%">
									<xsl:value-of select="tns:Kwota"/>
								</td>
							</tr>
						</xsl:for-each>
						<tr>
							<td class="niewypelniane" width="20%">Suma odliczeń</td>
							<td class="prawa" width="80%">
								<xsl:value-of select="tns:SumaOdliczen"/>
							</td>
						</tr>
					</table>
					<br/>
					<b>Do zapłaty / Do rozliczenia</b>
					<br/>
					<br/>
					<table class="break-word">
						<tr>
							<xsl:choose>
								<xsl:when test="tns:DoZaplaty">
									<td class="niewypelniane" width="20%">Kwota należności do zapłaty równa kwocie należności ogółem powiększonej o sumę obciążeń i pomniejszonej o sumę odliczeń.</td>
									<td class="prawa" width="80%">
										<xsl:value-of select="tns:DoZaplaty"/>
									</td>
								</xsl:when>
								<xsl:when test="tns:DoRozliczenia">
									<td class="niewypelniane" width="20%">Kwota nadpłacona do rozliczenia/zwrotu</td>
									<td class="prawa" width="80%">
										<xsl:value-of select="tns:DoRozliczenia"/>
									</td>
								</xsl:when>
							</xsl:choose>
						</tr>
					</table>
				</xsl:if>
				<br/>
			</xsl:for-each>
		</xsl:if>
	</xsl:template>
	<xsl:template name="Platnosc">
		<xsl:for-each select="tns:Fa/tns:Platnosc">
			<b>Warunki płatności</b>
			<br/>
			<xsl:if test="tns:Zaplacono|tns:DataZaplaty">
				<xsl:if test="tns:Zaplacono = '1'">
					<table class="break-word" width="100%">
						<tr>
							<td>
								Znacznik informujący, że należność wynikająca z faktury została zapłacona:
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<b>1. zapłacono</b>
							</td>
						</tr>
						<tr>
							<td>
								Data zapłaty, jeśli do wystawienia faktury płatność została dokonana:
								<b>
									<xsl:value-of select="tns:DataZaplaty"/>
								</b>
							</td>
						</tr>
					</table>
				</xsl:if>
			</xsl:if>
			<xsl:if test="tns:ZnacznikZaplatyCzesciowej|tns:ZaplataCzesciowa">
				<table class="normalna" width="60%">
					<br/>
					<tr>
						<td class="niewypelniane" width="20%">Znacznik informujący, że należność wynikająca z faktury została zapłacona w części lub w całości:</td>
						<td class="wypelniane, srodek" width="80%">
							<xsl:choose>
								<xsl:when test="tns:ZnacznikZaplatyCzesciowej = '1'">
									<input type="checkbox" checked="checked" disabled="disabled"/>
									<b>1 - zapłacono w części</b>
								</xsl:when>
								<xsl:when test="tns:ZnacznikZaplatyCzesciowej = '2'">
									<input type="checkbox" checked="checked" disabled="disabled"/>
									<b>2 - zapłacono w całości, jeśli należność wynikająca z faktury została zapłacona w dwóch lub więcej częściach, a ostatnia płatność jest płatnością końcową</b>
								</xsl:when>
							</xsl:choose>
						</td>
					</tr>
				</table>
				<table class="normalna">
					<tr>
						<td class="niewypelniane" colspan="4">Dane zapłat częściowych</td>
					</tr>
					<tr>
						<td class="niewypelniane" width="15%">Kwota zapłaty częściowej</td>
						<td class="niewypelniane" width="15%">Data zapłaty częściowej, jeśli do wystawienia faktury płatność częściowa została dokonana</td>
						<td class="niewypelniane" width="15%">Forma płatności / Znacznik innej formy płatności</td>
						<td class="niewypelniane" width="55%">Uszczegółowienie innej formy płatności</td>
					</tr>
					<xsl:for-each select="tns:ZaplataCzesciowa">
						<tr>
							<td class="prawa" width="15%">
								<xsl:value-of select="tns:KwotaZaplatyCzesciowej"/>
							</td>
							<td class="srodek" width="15%">
								<xsl:value-of select="tns:DataZaplatyCzesciowej"/>
								<br/>
							</td>
							<td class="srodek" width="15%">
								<xsl:if test="tns:FormaPlatnosci">
									<xsl:choose>
										<xsl:when test="tns:FormaPlatnosci = '1'">
											<xsl:text>Gotówka</xsl:text>
										</xsl:when>
										<xsl:when test="tns:FormaPlatnosci = '2'">
											<xsl:text>Karta</xsl:text>
										</xsl:when>
										<xsl:when test="tns:FormaPlatnosci = '3'">
											<xsl:text>Bon</xsl:text>
										</xsl:when>
										<xsl:when test="tns:FormaPlatnosci = '4'">
											<xsl:text>Czek</xsl:text>
										</xsl:when>
										<xsl:when test="tns:FormaPlatnosci = '5'">
											<xsl:text>Kredyt</xsl:text>
										</xsl:when>
										<xsl:when test="tns:FormaPlatnosci = '6'">
											<xsl:text>Przelew</xsl:text>
										</xsl:when>
										<xsl:when test="tns:FormaPlatnosci = '7'">
											<xsl:text>Mobilna</xsl:text>
										</xsl:when>
									</xsl:choose> 
								</xsl:if>
								<xsl:if test="tns:PlatnoscInna = '1'">
									<input type="checkbox" checked="checked" disabled="disabled"/>
									1 - inna forma płatności
								</xsl:if>
							</td>
							<td class="lewa" width="55%">
								<xsl:value-of select="tns:OpisPlatnosci"/>
							</td>
						</tr>
					</xsl:for-each>
				</table>
			</xsl:if>
			<xsl:if test="tns:TerminPlatnosci">
				<br/>
				<table class="break-word">
					<tr>
						<td class="niewypelniane" width="20%">Termin płatności</td>
						<td class="niewypelniane" width="80%">Opis terminu płatności</td>
					</tr>
					<xsl:for-each select="tns:TerminPlatnosci">
						<tr>
							<td class="srodek" width="20%">
								<xsl:value-of select="tns:Termin"/>
							</td>
							<td class="wypelniane" width="80%">
								<xsl:value-of select="tns:TerminOpis"/>
							</td>
						</tr>
					</xsl:for-each>
				</table>
			</xsl:if>
			<xsl:if test="tns:FormaPlatnosci">
				<br/>
				<table class="normalna">
					<tr>
						<td class="niewypelniane" width="20%">Forma płatności</td>
					</tr>
					<tr>
						<td class="wypelniane" width="20%">
							<xsl:choose>
								<xsl:when test="tns:FormaPlatnosci = '1'">
									<xsl:text>Gotówka</xsl:text>
								</xsl:when>
								<xsl:when test="tns:FormaPlatnosci = '2'">
									<xsl:text>Karta</xsl:text>
								</xsl:when>
								<xsl:when test="tns:FormaPlatnosci = '3'">
									<xsl:text>Bon</xsl:text>
								</xsl:when>
								<xsl:when test="tns:FormaPlatnosci = '4'">
									<xsl:text>Czek</xsl:text>
								</xsl:when>
								<xsl:when test="tns:FormaPlatnosci = '5'">
									<xsl:text>Kredyt</xsl:text>
								</xsl:when>
								<xsl:when test="tns:FormaPlatnosci = '6'">
									<xsl:text>Przelew</xsl:text>
								</xsl:when>
								<xsl:when test="tns:FormaPlatnosci = '7'">
									<xsl:text>Mobilna</xsl:text>
								</xsl:when>
							</xsl:choose>
						</td>
					</tr>
				</table>
			</xsl:if>
			<xsl:if test="tns:PlatnoscInna">
				<br/>
				<table class="break-word">
					<tr>
						<td class="niewypelniane" width="20%">Znacznik innej formy płatności:</td>
						<td class="niewypelniane" width="80%">Uszczegółowienie innej formy płatności</td>
					</tr>
					<tr>
						<td class="wypelniane, srodek" width="20%">
							<xsl:if test="tns:PlatnoscInna = '1'">
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<b>1. Tak</b>
							</xsl:if>
						</td>
						<td class="wypelniane" width="80%">
							<xsl:value-of select="tns:OpisPlatnosci"/>
						</td>
					</tr>
				</table>
			</xsl:if>
			<xsl:if test="tns:RachunekBankowy">
				<br/>
				<b>Rachunek bankowy</b>
				<table class="break-word">
					<tr>
						<br/>
						<td class="niewypelniane" width="22%">Pełny numer rachunku<br/>Kod SWIFT</td>
						<td class="niewypelniane" width="16%">Rachunek własny banku</td>
						<td class="niewypelniane" width="31%">Nazwa</td>
						<td class="niewypelniane" width="31%">Opis rachunku</td>
					</tr>
					<xsl:for-each select="tns:RachunekBankowy">
						<tr>
							<td class="wypelniane" width="22%">
								<xsl:value-of select="tns:NrRB"/>
								<br/>
								<xsl:if test="tns:SWIFT">
									SWIFT: 
									<xsl:value-of select="tns:SWIFT"/>
								</xsl:if>
							</td>
							<td class="wypelniane" width="16%">
								<xsl:choose>
									<xsl:when test="tns:RachunekWlasnyBanku = '1'">
										<xsl:text>Rachunek banku lub rachunek spółdzielczej kasy oszczędnościowo-kredytowej służący do dokonywania rozliczeń z tytułu nabywanych przez ten bank lub tę kasę wierzytelności pieniężnych</xsl:text>
									</xsl:when>
									<xsl:when test="tns:RachunekWlasnyBanku = '2'">
										<xsl:text>Rachunek banku lub rachunek spółdzielczej kasy oszczędnościowo-kredytowej wykorzystywany przez ten bank lub tę kasę do pobrania należności od nabywcy towarów lub usług za dostawę towarów lub świadczenie usług, potwierdzone fakturą, i przekazania jej w całości albo części dostawcy towarów lub usługodawcy</xsl:text>
									</xsl:when>
									<xsl:when test="tns:RachunekWlasnyBanku = '3'">
										<xsl:text>Rachunek banku lub rachunek spółdzielczej kasy oszczędnościowo-kredytowej prowadzony przez ten bank lub tę kasę w ramach gospodarki własnej, niebędący rachunkiem rozliczeniowym</xsl:text>
									</xsl:when>
								</xsl:choose>
							</td>
							<td class="wypelniane" width="31%">
								<xsl:value-of select="tns:NazwaBanku"/>
							</td>
							<td class="wypelniane" width="31%">
								<xsl:value-of select="tns:OpisRachunku"/>
							</td>
						</tr>
					</xsl:for-each>
				</table>
			</xsl:if>
			<xsl:if test="tns:RachunekBankowyFaktora">
				<br/>
				<b>Rachunek faktora</b>
				<table class="break-word">
					<tr>
						<br/>
						<td class="niewypelniane" width="22%">Pełny numer rachunku<br/>Kod SWIFT</td>
						<td class="niewypelniane" width="16%">Rachunek własny banku</td>
						<td class="niewypelniane" width="31%">Nazwa</td>
						<td class="niewypelniane" width="31%">Opis rachunku</td>
					</tr>
					<xsl:for-each select="tns:RachunekBankowyFaktora">
						<tr>
							<td class="wypelniane" width="22%">
								<xsl:value-of select="tns:NrRB"/>
								<br/>
								<xsl:if test="tns:SWIFT">
									SWIFT: 
									<xsl:value-of select="tns:SWIFT"/>
								</xsl:if>
							</td>
							<td class="wypelniane" width="16%">
								<xsl:choose>
									<xsl:when test="tns:RachunekWlasnyBanku = '1'">
										<xsl:text>Rachunek banku lub rachunek spółdzielczej kasy oszczędnościowo-kredytowej służący do dokonywania rozliczeń z tytułu nabywanych przez ten bank lub tę kasę wierzytelności pieniężnych</xsl:text>
									</xsl:when>
									<xsl:when test="tns:RachunekWlasnyBanku = '2'">
										<xsl:text>Rachunek banku lub rachunek spółdzielczej kasy oszczędnościowo-kredytowej wykorzystywany przez ten bank lub tę kasę do pobrania należności od nabywcy towarów lub usług za dostawę towarów lub świadczenie usług, potwierdzone fakturą, i przekazania jej w całości albo części dostawcy towarów lub usługodawcy</xsl:text>
									</xsl:when>
									<xsl:when test="tns:RachunekWlasnyBanku = '3'">
										<xsl:text>Rachunek banku lub rachunek spółdzielczej kasy oszczędnościowo-kredytowej prowadzony przez ten bank lub tę kasę w ramach gospodarki własnej, niebędący rachunkiem rozliczeniowym</xsl:text>
									</xsl:when>
								</xsl:choose>
							</td>
							<td class="wypelniane" width="31%">
								<xsl:value-of select="tns:NazwaBanku"/>
							</td>
							<td class="wypelniane" width="31%">
								<xsl:value-of select="tns:OpisRachunku"/>
							</td>
						</tr>
					</xsl:for-each>
				</table>
			</xsl:if>
			<br/>
			<xsl:if test="tns:Skonto">
				<b>Skonto</b>
				<br/>
				<table class="break-word">
					<tr>
						<br/>
						<td class="niewypelniane" width="50%">
						Warunki, które nabywca powinien spełnić, aby skorzystać ze skonta
						</td>
						<td class="niewypelniane" width="50%">
						Wysokość skonta
						</td>
					</tr>
					<tr>
						<td class="wypelniane" width="50%">
							<xsl:value-of select="tns:Skonto/tns:WarunkiSkonta"/>
						</td>
						<td class="wypelniane" width="50%">
							<xsl:value-of select="tns:Skonto/tns:WysokoscSkonta"/>
						</td>
					</tr>
				</table>
				<br/>
			</xsl:if>
			<xsl:if test="tns:LinkDoPlatnosci">
				<div>Link do płatności bezgotówkowej -
					<b>
						<xsl:value-of select="tns:LinkDoPlatnosci"/>
					</b>
				</div>
				<br/>
			</xsl:if>
			<xsl:if test="tns:IPKSeF">
				<div>Identyfikator płatności Krajowego Systemu e-Faktur -
					<b>
						<xsl:value-of select="tns:IPKSeF"/>
					</b>
				</div>
				<br/>
			</xsl:if>
		</xsl:for-each>
	</xsl:template>
	<xsl:template name="Adnotacje">
		<b>Adnotacje</b>
		<br/>
		<xsl:for-each select="tns:Fa/tns:Adnotacje">
			<br/>
			<table class="break-word">
				<tr>
					<td class="niewypelniane" width="25%">Metoda kasowa</td>
					<td class="niewypelniane" width="25%">Samofakturowanie</td>
					<td class="niewypelniane" width="25%">Odwrotne obciążenie</td>
					<td class="niewypelniane" width="25%">Mechanizm podzielonej płatności</td>
				</tr>
				<tr>
					<td class="wypelniane, srodek" width="25%">
						<xsl:choose>
							<xsl:when test="tns:P_16 = '1'">
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<b>
									<xsl:text>1. Tak</xsl:text>
								</b>
							</xsl:when>
							<xsl:when test="tns:P_16 = '2'">
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<b>
									<xsl:text>2. Nie</xsl:text>
								</b>
							</xsl:when>
						</xsl:choose>
					</td>
					<td class="wypelniane, srodek" width="25%">
						<xsl:choose>
							<xsl:when test="tns:P_17 = '1'">
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<b>
									<xsl:text>1. Tak</xsl:text>
								</b>
							</xsl:when>
							<xsl:when test="tns:P_17 = '2'">
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<b>
									<xsl:text>2. Nie</xsl:text>
								</b>
							</xsl:when>
						</xsl:choose>
					</td>
					<td class="wypelniane, srodek" width="25%">
						<xsl:choose>
							<xsl:when test="tns:P_18 = '1'">
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<b>
									<xsl:text>1. Tak</xsl:text>
								</b>
							</xsl:when>
							<xsl:when test="tns:P_18 = '2'">
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<b>
									<xsl:text>2. Nie</xsl:text>
								</b>
							</xsl:when>
						</xsl:choose>
					</td>
					<td class="wypelniane, srodek" width="25%">
						<xsl:choose>
							<xsl:when test="tns:P_18A = '1'">
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<b>
									<xsl:text>1. Tak</xsl:text>
								</b>
							</xsl:when>
							<xsl:when test="tns:P_18A = '2'">
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<b>
									<xsl:text>2. Nie</xsl:text>
								</b>
							</xsl:when>
						</xsl:choose>
					</td>
				</tr>
			</table>
			<br/>
			<xsl:for-each select="tns:Zwolnienie">
				<xsl:if test="tns:P_19">
					<table class="break-word">
						<tr>
							<td class="niewypelniane" width="25%">Dostawy towarów lub świadczenia usług zwolnionych</td>
							<td class="niewypelniane" width="75%">Przepis, na podstawie którego podatnik stosuje zwolnienie od podatku </td>
						</tr>
						<tr>
							<td class="wypelniane, srodek" width="25%">
								<xsl:choose>
									<xsl:when test="tns:P_19 = '1'">
										<input type="checkbox" checked="checked" disabled="disabled"/>
										<b>
											<xsl:text>1. Tak</xsl:text>
										</b>
									</xsl:when>
									<xsl:when test="tns:P_19 = '2'">
										<input type="checkbox" checked="checked" disabled="disabled"/>
										<b>
											<xsl:text>2. Nie</xsl:text>
										</b>
									</xsl:when>
								</xsl:choose>
							</td>
							<td class="wypelniane" width="75%">
								<xsl:if test="tns:P_19A">
									<xsl:value-of select="tns:P_19A"/>
								</xsl:if>
								<xsl:if test="tns:P_19B">
									<xsl:value-of select="tns:P_19B"/>
								</xsl:if>
								<xsl:if test="tns:P_19C">
									<xsl:value-of select="tns:P_19C"/>
								</xsl:if>
							</td>
						</tr>
					</table>
				</xsl:if>
				<xsl:if test="tns:P_19N = '1'">
					Znacznik braku dostawy towarów lub świadczenia usług zwolnionych od podatku na podstawie art. 43 ust. 1, art. 113 ust. 1 i 9 ustawy albo przepisów wydanych na podstawie art. 82 ust. 3 ustawy lub na podstawie innych przepisów - 
					<input type="checkbox" checked="checked" disabled="disabled"/>
					<b>1. Tak</b>
					<br/>
				</xsl:if>
			</xsl:for-each>
			<br/>
			<xsl:if test="tns:NoweSrodkiTransportu/tns:P_22 = '1'">
				<xsl:for-each select="tns:NoweSrodkiTransportu">
					<div>Wewnątrzwspólnotowa dostawa nowych środków transportu -
						<input type="checkbox" checked="checked" disabled="disabled"/>
						<b>1. Tak</b>
					</div>
					<div>Występuje obowiązek, o którym mowa w art. 42 ust. 5 ustawy -
						<input type="checkbox" checked="checked" disabled="disabled"/>
						<xsl:if test="tns:P_42_5 = '1'">
							<b>1. Tak</b>
						</xsl:if>
						<xsl:if test="tns:P_42_5 = '2'">
							<b>2. Nie</b>
						</xsl:if>
					</div>
					<br/>
					<table class="break-word">
						<tr>
							<td class="niewypelniane">Data dopuszczenia nowego środka transportu do użytku</td>
							<td class="niewypelniane">Numer wiersza faktury, w którym wykazano dostawę nowego środka transportu</td>
							<td class="niewypelniane">Marka nowego środka transportu</td>
							<td class="niewypelniane">Model nowego środka transportu</td>
							<td class="niewypelniane">Kolor nowego środka transportu</td>
							<td class="niewypelniane">Numer rejestracyjny nowego środka transportu</td>
							<td class="niewypelniane">Rok produkcji nowego środka transportu</td>
							<td class="niewypelniane">Przebieg (dotyczy pojazdu lądowego)</td>
							<td class="niewypelniane">VIN lub numer nadwozia lub numer podwozia lub numer ramy (dotyczy pojazdu lądowego)</td>
							<td class="niewypelniane">Typ nowego środka transportu (dotyczy pojazdu lądowego)</td>
							<td class="niewypelniane">Liczba godzin roboczych (dotyczy jednostek pływających)</td>
							<td class="niewypelniane">Numer kadłuba (dotyczy jednostek pływających)</td>
							<td class="niewypelniane">Liczba godzin roboczych (dotyczy statków powietrznych)</td>
							<td class="niewypelniane">Numer fabryczny (dotyczy statków powietrznych)</td>
						</tr>
						<xsl:for-each select="tns:NowySrodekTransportu">
							<tr>
								<td class="srodek" width="auto">
									<xsl:value-of select="tns:P_22A"/>
								</td>
								<td class="srodek" width="auto">
									<xsl:value-of select="tns:P_NrWierszaNST"/>
								</td>
								<td class="srodek" width="auto">
									<xsl:value-of select="tns:P_22BMK"/>
								</td>
								<td class="srodek" width="auto">
									<xsl:value-of select="tns:P_22BMD"/>
								</td>
								<td class="wypelniane" width="auto">
									<xsl:value-of select="tns:P_22BK"/>
								</td>
								<td class="wypelniane" width="auto">
									<xsl:value-of select="tns:P_22BNR"/>
								</td>
								<td class="wypelniane" width="auto">
									<xsl:value-of select="tns:P_22BRP"/>
								</td>
								<td class="wypelniane" width="auto">
									<xsl:value-of select="tns:P_22B"/>
								</td>
								<td class="wypelniane" width="auto">
									<xsl:if test="tns:P_22B1">
										<xsl:value-of select="tns:P_22B1"/>
									</xsl:if>
									<xsl:if test="tns:P_22B2">
										<xsl:value-of select="tns:P_22B2"/>
									</xsl:if>
									<xsl:if test="tns:P_22B3">
										<xsl:value-of select="tns:P_22B3"/>
									</xsl:if>
									<xsl:if test="tns:P_22B4">
										<xsl:value-of select="tns:P_22B4"/>
									</xsl:if>
								</td>
								<td class="wypelniane" width="auto">
									<xsl:value-of select="tns:P_22BT"/>
								</td>
								<td class="wypelniane" width="auto">
									<xsl:value-of select="tns:P_22C"/>
								</td>
								<td class="wypelniane" width="auto">
									<xsl:value-of select="tns:P_22C1"/>
								</td>
								<td class="wypelniane" width="auto">
									<xsl:value-of select="tns:P_22D"/>
								</td>
								<td class="wypelniane" width="auto">
									<xsl:value-of select="tns:P_22D1"/>
								</td>
							</tr>
						</xsl:for-each>
					</table>
				</xsl:for-each>
			</xsl:if>
			<xsl:if test="tns:NoweSrodkiTransportu/tns:P_22N = '1'">
				<div>Brak wewnątrzwspólnotowej dostawy nowych środków transportu -
						<input type="checkbox" checked="checked" disabled="disabled"/>
					<b>1. Tak</b>
				</div>
			</xsl:if>
			<br/>
			<br/>
			<div>VAT: Faktura WE uproszczona na mocy art. 135-138 ustawy o ptu. Podatek z tytułu dokonanej dostawy zostanie rozliczony przez ostatniego w kolejności podatnika podatku od wartości dodanej: 
				<xsl:choose>
					<xsl:when test="tns:P_23 = '1'">
						<b>
							<input type="checkbox" checked="checked" disabled="disabled"/>
							<xsl:text>1. Tak</xsl:text>
						</b>
					</xsl:when>
					<xsl:when test="tns:P_23 = '2'">
						<b>
							<input type="checkbox" checked="checked" disabled="disabled"/>
							<xsl:text>2. Nie</xsl:text>
						</b>
					</xsl:when>
				</xsl:choose>
			</div>
			<br/>
			<xsl:for-each select="tns:PMarzy">
				<xsl:choose>
					<xsl:when test="tns:P_PMarzy = '1'">
						<div>Wystąpienie procedur marży, o których mowa w art. 119 lub art. 120 ustawy:  
						<b>
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<xsl:text>1. Tak</xsl:text>
							</b>
						</div>
					</xsl:when>
					<xsl:when test="tns:P_PMarzyN = '1'">
						<div>Brak wystąpienia procedur marży, o których mowa w art. 119 lub art. 120 ustawy:
						<b>
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<xsl:text>1. Tak</xsl:text>
							</b>
						</div>
					</xsl:when>
				</xsl:choose>
				<br/>
				<xsl:if test="tns:P_PMarzy = '1'">
					<table class="normalna">
						<tr>
							<td class="niewypelniane" width="25%">Procedura marży dla biur podróży</td>
							<td class="niewypelniane" width="25%">Procedura marży - towary używane</td>
							<td class="niewypelniane" width="25%">Procedura marży - dzieła sztuki</td>
							<td class="niewypelniane" width="25%">Procedura marży - przedmioty kolekcjonerskie i antyki</td>
						</tr>
						<tr>
							<td class="wypelniane, srodek" width="25%">
								<xsl:if test="tns:P_PMarzy_2 = '1'">
									<input type="checkbox" checked="checked" disabled="disabled"/>
									<b>
										<xsl:text>1. Tak</xsl:text>
									</b>
								</xsl:if>
							</td>
							<td class="wypelniane, srodek" width="25%">
								<xsl:if test="tns:P_PMarzy_3_1 = '1'">
									<input type="checkbox" checked="checked" disabled="disabled"/>
									<b>
										<xsl:text>1. Tak</xsl:text>
									</b>
								</xsl:if>
							</td>
							<td class="wypelniane, srodek" width="25%">
								<xsl:if test="tns:P_PMarzy_3_2 = '1'">
									<input type="checkbox" checked="checked" disabled="disabled"/>
									<b>
										<xsl:text>1. Tak</xsl:text>
									</b>
								</xsl:if>
							</td>
							<td class="wypelniane, srodek" width="25%">
								<xsl:if test="tns:P_PMarzy_3_3 = '1'">
									<input type="checkbox" checked="checked" disabled="disabled"/>
									<b>
										<xsl:text>1. Tak</xsl:text>
									</b>
								</xsl:if>
							</td>
						</tr>
					</table>
				</xsl:if>
			</xsl:for-each>
			<br/>
		</xsl:for-each>
	</xsl:template>
	<xsl:template name="WarunkiTransakcji">
		<xsl:if test="tns:Fa/tns:WarunkiTransakcji">
			<xsl:for-each select="tns:Fa/tns:WarunkiTransakcji">
				<b>Warunki transakcji</b>
				<br/>
				<br/>
				<xsl:if test="tns:Umowy">
					<table>
						<tr>
							<td class="niewypelniane">Umowy</td>
						</tr>
					</table>
					<table class="break-word">
						<tr>
							<td class="niewypelniane" width="20%">Data umowy</td>
							<td class="niewypelniane" width="80%">Numer umowy</td>
						</tr>
						<xsl:for-each select="tns:Umowy">
							<tr>
								<td class="srodek" width="20%">
									<xsl:if test="tns:DataUmowy">
										<xsl:value-of select="tns:DataUmowy"/>
										<br/>
									</xsl:if>
								</td>
								<td class="wypelniane" width="80%">
									<xsl:if test="tns:NrUmowy">
										<xsl:value-of select="tns:NrUmowy"/>
										<br/>
									</xsl:if>
								</td>
							</tr>
						</xsl:for-each>
					</table>
				</xsl:if>
				<br/>
				<xsl:if test="tns:Zamowienia">
					<table>
						<tr>
							<td class="niewypelniane">Zamówienia</td>
						</tr>
					</table>
					<table class="break-word">
						<tr>
							<td class="niewypelniane" width="20%">Data zamówienia</td>
							<td class="niewypelniane" width="80%">Numer zamówienia</td>
						</tr>
						<xsl:for-each select="tns:Zamowienia">
							<tr>
								<td class="srodek" width="20%">
									<xsl:if test="tns:DataZamowienia">
										<xsl:value-of select="tns:DataZamowienia"/>
										<br/>
									</xsl:if>
								</td>
								<td class="wypelniane" width="80%">
									<xsl:if test="tns:NrZamowienia">
										<xsl:value-of select="tns:NrZamowienia"/>
										<br/>
									</xsl:if>
								</td>
							</tr>
						</xsl:for-each>
					</table>
				</xsl:if>
				<br/>
				<xsl:if test="tns:NrPartiiTowaru">
					<table class="break-word" width="100%">
						<tr>
							<td class="niewypelniane" width="20%">Numer partii towaru</td>
							<td class="wypelniane" width="80%">
								<xsl:for-each select="tns:NrPartiiTowaru">
									<xsl:number value="position()" format="1. "/>
									<xsl:value-of select="."/>
									<br/>
								</xsl:for-each>
							</td>
						</tr>
					</table>
					<br/>
				</xsl:if>
				<xsl:if test="tns:WarunkiDostawy">
					<table class="break-word" width="100%">
						<tr>
							<td class="niewypelniane" width="20%">Warunki dostawy towarów - w przypadku istnienia pomiędzy stronami transakcji, umowy określającej warunki dostawy tzw. Incoterms</td>
							<td class="wypelniane" width="80%">
								<xsl:value-of select="tns:WarunkiDostawy"/>
							</td>
						</tr>
					</table>
					<br/>
				</xsl:if>
				<xsl:if test="tns:KursUmowny|tns:WalutaUmowna">
					<table width="100%">
						<tr>
							<td class="niewypelniane" width="50%">Kurs umowny - w przypadkach, gdy na fakturze znajduje się informacja o kursie, po którym zostały przeliczone kwoty wykazane na fakturze w złotych. Nie dotyczy przypadków, o których mowa w dziale VI ustawy</td>
							<td class="niewypelniane" width="50%">Waluta umowna - kod waluty (ISO-4217) w przypadkach gdy na fakturze znajduje się informacja o kursie, po którym zostały przeliczone kwoty wykazane na fakturze w złotych. Nie dotyczy przypadków, o których mowa w dziale VI ustawy</td>
						</tr>
						<tr>
							<td class="wypelniane, prawa" width="50%">
								<xsl:value-of select="tns:KursUmowny"/>
							</td>
							<td class="wypelniane" width="50%">
								<xsl:value-of select="tns:WalutaUmowna"/>
							</td>
						</tr>
					</table>
					<br/>
				</xsl:if>
				<xsl:if test="tns:Transport">
					<xsl:for-each select="tns:Transport">
						<table width="100%">
							<tr>
								<td class="niewypelniane" colspan="2">Transport <xsl:number value="position()" format="(1) "/>
								</td>
							</tr>
						</table>
						<xsl:if test="tns:RodzajTransportu">
							<table width="100%">
								<tr>
									<td class="niewypelniane" width="30%">Rodzaj zastosowanego transportu w przypadku dokonanej dostawy towarów</td>
									<td class="wypelniane" width="70%">
										<xsl:choose>
											<xsl:when test="tns:RodzajTransportu = '1'">
												<xsl:text>Transport morski</xsl:text>
											</xsl:when>
											<xsl:when test="tns:RodzajTransportu = '2'">
												<xsl:text>Transport kolejowy</xsl:text>
											</xsl:when>
											<xsl:when test="tns:RodzajTransportu = '3'">
												<xsl:text>Transport drogowy</xsl:text>
											</xsl:when>
											<xsl:when test="tns:RodzajTransportu = '4'">
												<xsl:text>Transport lotniczy</xsl:text>
											</xsl:when>
											<xsl:when test="tns:RodzajTransportu = '5'">
												<xsl:text>Przesyłka pocztowa</xsl:text>
											</xsl:when>
											<xsl:when test="tns:RodzajTransportu = '7'">
												<xsl:text>Stałe instalacje przesyłowe</xsl:text>
											</xsl:when>
											<xsl:when test="tns:RodzajTransportu = '8'">
												<xsl:text>Żegluga śródlądowa</xsl:text>
											</xsl:when>
										</xsl:choose>
									</td>
								</tr>
							</table>
						</xsl:if>
						<xsl:if test="tns:TransportInny">
							<table width="100%">
								<tr>
									<td class="niewypelniane">Inny rodzaj transportu</td>
									<td class="niewypelniane">Opis innego rodzaju transportu</td>
								</tr>
								<tr>
									<td class="wypelniane">
										<xsl:if test="tns:TransportInny ='1'">
											<input type="checkbox" checked="checked" disabled="disabled"/>
											<b>
												<xsl:text>1. Tak</xsl:text>
											</b>
										</xsl:if>
									</td>
									<td class="wypelniane">
										<xsl:value-of select="tns:OpisInnegoTransportu"/>
									</td>
								</tr>
							</table>
						</xsl:if>
						<xsl:for-each select="tns:Przewoznik/tns:DaneIdentyfikacyjne">
							<table class="break-word">
								<tr>
									<td class="niewypelniane" colspan="2">Dane identyfikacyjne przewoźnika</td>
								</tr>
								<tr>
									<td class="niewypelniane" width="20%" rowspan="4">Dane identyfikacyjne przewoźnika</td>
									<td class="wypelniane" width="80%">
										<xsl:if test="tns:NIP">
											<xsl:text>NIP: </xsl:text>
											<xsl:value-of select="tns:NIP"/>
										</xsl:if>
										<xsl:if test="tns:KodUE|tns:NrVatUE">
											<xsl:text>Kod (prefiks) nabywcy VAT UE: </xsl:text>
											<xsl:value-of select="tns:KodUE"/>
											<xsl:text> </xsl:text>
											<xsl:value-of select="tns:NrVatUE"/>
										</xsl:if>
										<xsl:if test="tns:NrID">
											<xsl:text>Identyfikator podatkowy inny: </xsl:text>
											<xsl:value-of select="tns:KodKraju"/>
											<xsl:text> </xsl:text>
											<xsl:value-of select="tns:NrID"/>
										</xsl:if>
										<xsl:if test="tns:BrakID = '1'">
											<xsl:text>Podmiot nie posiada identyfikatora podatkowego: </xsl:text>
											<input type="checkbox" checked="checked" disabled="disabled"/>
											<b>
												<xsl:text>1. Tak</xsl:text>
											</b>
										</xsl:if>
									</td>
								</tr>
							</table>
							<table class="break-word">
								<xsl:if test="tns:Nazwa">
									<tr>
										<td class="niewypelniane" width="20%" rowspan="4">Imię i nazwisko lub nazwa</td>
										<td class="wypelniane" width="80%">
											<xsl:value-of select="tns:Nazwa"/>
										</td>
									</tr>
								</xsl:if>
							</table>
						</xsl:for-each>
						<xsl:for-each select="tns:Przewoznik/tns:AdresPrzewoznika">
							<table class="break-word">
								<tr>
									<td class="niewypelniane">Adres przewoźnika</td>
								</tr>
							</table>
							<table class="break-word">
								<tr>
									<td class="niewypelniane" width="10%">Kod kraju</td>
									<td class="niewypelniane" width="80%">Adres</td>
									<td class="niewypelniane" width="10%">GLN</td>
								</tr>
								<tr>
									<td class="srodek" style="width:10%">
										<xsl:apply-templates select="tns:KodKraju"/>
									</td>
									<td class="lewa" style="width:80%">
										<xsl:apply-templates select="tns:AdresL1"/>
										<xsl:if test="tns:AdresL2">
											<xsl:text> </xsl:text>
											<xsl:apply-templates select="tns:AdresL2"/>
										</xsl:if>
									</td>
									<td class="srodek" style="width:10%">
										<xsl:if test="tns:GLN">
											<xsl:value-of select="tns:GLN"/>
										</xsl:if>
									</td>
								</tr>
							</table>
							<br/>
						</xsl:for-each>
						<xsl:if test="tns:NrZleceniaTransportu">
							<table class="break-word" width="100%">
								<tr>
									<td class="niewypelniane" width="20%">Numer zlecenia transportu:</td>
									<td class="wypelniane" width="80%">
										<xsl:value-of select="tns:NrZleceniaTransportu"/>
									</td>
								</tr>
							</table>
						</xsl:if>
						<table class="break-word">
							<xsl:if test="tns:OpisLadunku">
								<tr>
									<td class="niewypelniane" width="20%">Opis ładunku</td>
									<td class="wypelniane" width="80%">
										<xsl:choose>
											<xsl:when test="tns:OpisLadunku = '1'">
												<xsl:text>Bańka</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '2'">
												<xsl:text>Beczka</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '3'">
												<xsl:text>Butla</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '4'">
												<xsl:text>Karton</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '5'">
												<xsl:text>Kanister</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '6'">
												<xsl:text>Klatka</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '7'">
												<xsl:text>Kontener</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '8'">
												<xsl:text>Kosz/koszyk</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '9'">
												<xsl:text>Łubianka</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '10'">
												<xsl:text>Opakowanie zbiorcze</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '11'">
												<xsl:text>Paczka</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '12'">
												<xsl:text>Pakiet</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '13'">
												<xsl:text>Paleta</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '14'">
												<xsl:text>Pojemnik</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '15'">
												<xsl:text>Pojemnik do ładunków masowych stałych</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '16'">
												<xsl:text>Pojemnik do ładunków masowych w postaci płynnej</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '17'">
												<xsl:text>Pudełko</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '18'">
												<xsl:text>Puszka</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '19'">
												<xsl:text>Skrzynia</xsl:text>
											</xsl:when>
											<xsl:when test="tns:OpisLadunku = '20'">
												<xsl:text>Worek</xsl:text>
											</xsl:when>
										</xsl:choose>
									</td>
								</tr>
							</xsl:if>
							<xsl:if test="tns:LadunekInny = '1'">
								<tr>
									<td class="niewypelniane" width="20%">Znacznik innego ładunku:</td>
									<td class="wypelniane" width="80%">
										<input type="checkbox" checked="checked" disabled="disabled"/>
										<b>
											<xsl:text>1. Tak</xsl:text>
										</b>
									</td>
								</tr>
								<tr>
									<td class="niewypelniane" width="20%">Opis innego ładunku, w tym ładunek mieszany</td>
									<td class="wypelniane" width="80%">
										<xsl:value-of select="tns:OpisInnegoLadunku"/>
									</td>
								</tr>
							</xsl:if>
							<xsl:if test="tns:JednostkaOpakowania">
								<tr>
									<td class="niewypelniane" width="20%">Jednostka opakowania</td>
									<td class="wypelniane" width="80%">
										<xsl:value-of select="tns:JednostkaOpakowania"/>
									</td>
								</tr>
							</xsl:if>
						</table>
						<br/>
						<table class="break-word">
							<tr>
								<td class="niewypelniane">Data i godzina rozpoczęcia transportu</td>
								<td class="niewypelniane">Data i godzina zakończenia transportu</td>
								<td class="niewypelniane">Adres miejsca wysyłki</td>
								<td class="niewypelniane">Adres pośredni wysyłki</td>
								<td class="niewypelniane">Adres miejsca docelowego, do którego został zlecony transport</td>
							</tr>
							<tr>
								<td class="srodek" width="auto">
									<xsl:if test="tns:DataGodzRozpTransportu">
										<xsl:value-of select="tns:DataGodzRozpTransportu"/>
									</xsl:if>
								</td>
								<td class="srodek" width="auto">
									<xsl:if test="tns:DataGodzZakTransportu">
										<xsl:value-of select="tns:DataGodzZakTransportu"/>
									</xsl:if>
								</td>
									<td class="lewa" width="auto">
										<xsl:for-each select="tns:WysylkaZ">
											<xsl:text>Kod kraju: </xsl:text>
											<xsl:apply-templates select="tns:KodKraju"/>
											<xsl:text>; </xsl:text>
											<br/>
											<xsl:text>Adres: </xsl:text>
											<xsl:apply-templates select="tns:AdresL1"/>
											<xsl:if test="not(tns:AdresL2)">
												<xsl:text>; </xsl:text>
											</xsl:if>
											<xsl:if test="tns:AdresL2">
												<xsl:text> </xsl:text>
												<xsl:apply-templates select="tns:AdresL2"/>
												<xsl:text>; </xsl:text>
											</xsl:if>
											<xsl:if test="tns:GLN">
												<br/>
												<xsl:text>GLN: </xsl:text>
												<xsl:value-of select="tns:GLN"/>
												<xsl:text>; </xsl:text>
											</xsl:if>
										</xsl:for-each>
									</td>
									<td class="wypelniane" width="auto">
										<xsl:for-each select="tns:WysylkaPrzez">
											<xsl:text>Kod kraju</xsl:text>
											<xsl:number value="position()" format=" (1) "/>:
											<xsl:apply-templates select="tns:KodKraju"/>
											<xsl:text>; </xsl:text>
											<br/>
											<xsl:text>Adres: </xsl:text>
											<xsl:apply-templates select="tns:AdresL1"/>
											<xsl:if test="not(tns:AdresL2)">
												<xsl:text>; </xsl:text>
											</xsl:if>
											<xsl:if test="tns:AdresL2">
												<xsl:text> </xsl:text>
												<xsl:apply-templates select="tns:AdresL2"/>
												<xsl:text>; </xsl:text>
											</xsl:if>
											<xsl:if test="tns:GLN">
												<br/>
												<xsl:text>GLN: </xsl:text>
												<xsl:value-of select="tns:GLN"/>
												<xsl:text>; </xsl:text>
											</xsl:if>
										</xsl:for-each>
									</td>
									<td class="wypelniane" width="auto">
										<xsl:for-each select="tns:WysylkaDo">
											<xsl:text>Kod kraju: </xsl:text>
											<xsl:apply-templates select="tns:KodKraju"/>
											<xsl:text>; </xsl:text>
											<br/>
											<xsl:text>Adres: </xsl:text>
											<xsl:apply-templates select="tns:AdresL1"/>
											<xsl:if test="not(tns:AdresL2)">
												<xsl:text>; </xsl:text>
											</xsl:if>
											<xsl:if test="tns:AdresL2">
												<xsl:text> </xsl:text>
												<xsl:apply-templates select="tns:AdresL2"/>
												<xsl:text>; </xsl:text>
											</xsl:if>
											<xsl:if test="tns:GLN">
												<br/>
												<xsl:text>GLN: </xsl:text>
												<xsl:value-of select="tns:GLN"/>
												<xsl:text>; </xsl:text>
											</xsl:if>
										</xsl:for-each>
									</td>
							</tr>
						</table>
						<br/>
					</xsl:for-each>
				</xsl:if>
				<xsl:if test="tns:PodmiotPosredniczacy = '1'">
					<div>Dostawa dokonana przez podmiot, o którym mowa w art. 22 ust. 2d ustawy (pole dotyczy przypadku, w którym podmiot uczestniczy w transakcji łańcuchowej innej niż procedura trójstronna uproszczona, o której mowa w art. 135 ust. 1 pkt 4 ustawy): 
					<input type="checkbox" checked="checked" disabled="disabled"/>
						<b>1. Tak</b>
					</div>
				</xsl:if>
			</xsl:for-each>
		</xsl:if>
		<br/>
	</xsl:template>
	<xsl:template name="Zamowienie">
		<xsl:if test="tns:Fa/tns:Zamowienie">
			<b>Zamówienie</b>
			<br/>
			<br/>
			<xsl:for-each select="tns:Fa/tns:Zamowienie">
				<br/>
				<div>Wartość zamówienia lub umowy z uwzględnieniem kwoty podatku: 
					<b>
						<xsl:value-of select="tns:WartoscZamowienia"/>
					</b>
				</div>
				<br/>
				<b>Szczegółowe pozycje zamówienia lub umowy w walucie, w której wystawiono fakturę zaliczkową</b>
				<br/>
				<br/>
				<br/>
				<table class="white-space">
					<tr>
						<td class="niewypelniane">Numer wiersza zamówienia lub umowy</td>
						<td class="niewypelniane">Uniwersalny unikalny numer wiersza zamówienia lub umowy</td>
						<td class="niewypelniane">Nazwa (rodzaj) towaru lub usługi</td>
						<td class="niewypelniane">Indeks</td>
						<td class="niewypelniane">Jednostka miary zamówionego towaru lub zakres usługi</td>
						<td class="niewypelniane">Ilość zamówionego towaru lub zakres usługi</td>
						<td class="niewypelniane">Cena jednostkowa netto</td>
						<td class="niewypelniane">Wartość sprzedaży netto zamówionego towaru lub zakres usługi</td>
						<td class="niewypelniane">Kwota VAT od zamówionego towaru lub usługi</td>
						<td class="niewypelniane">Stawka podatku</td>
						<td class="niewypelniane">Stawka podatku od wartości dodanej</td>
						<td class="niewypelniane">Klasyfikacja</td>
						<td class="niewypelniane">Kwota podatku akcyzowego zawarta w cenie towaru</td>
						<td class="niewypelniane">Oznaczenie dotyczące dostawy towarów i świadczenia usług lub procedury</td>
						<td class="niewypelniane">Znacznik dla towaru lub usługi z załącznika nr 15 do ustawy</td>
						<td class="niewypelniane">Znacznik stanu przed korektą</td>
					</tr>
					<xsl:for-each select="tns:ZamowienieWiersz">
						<tr>
							<td class="srodek" width="auto">
								<xsl:value-of select="tns:NrWierszaZam"/>
							</td>
							<td class="srodek" width="auto">
								<xsl:value-of select="tns:UU_IDZ"/>
							</td>
							<td class="lewa" width="auto">
								<xsl:value-of select="tns:P_7Z"/>
							</td>
							<td class="srodek" width="auto">
								<xsl:value-of select="tns:IndeksZ"/>
							</td>
							<td class="srodek" width="auto">
								<xsl:value-of select="tns:P_8AZ"/>
							</td>
							<td class="prawa" width="auto">
								<xsl:value-of select="tns:P_8BZ"/>
							</td>
							<td class="prawa" width="auto">
								<xsl:value-of select="tns:P_9AZ"/>
							</td>
							<td class="prawa" width="auto">
								<xsl:value-of select="tns:P_11NettoZ"/>
							</td>
							<td class="prawa" width="auto">
								<xsl:value-of select="tns:P_11VatZ"/>
							</td>
							<td class="srodek" width="auto">
								<xsl:choose>
									<xsl:when test="tns:P_12Z = '23'">
										<xsl:text>23%</xsl:text>
									</xsl:when>
									<xsl:when test="tns:P_12Z = '22'">
										<xsl:text>22%</xsl:text>
									</xsl:when>
									<xsl:when test="tns:P_12Z = '8'">
										<xsl:text>8%</xsl:text>
									</xsl:when>
									<xsl:when test="tns:P_12Z = '7'">
										<xsl:text>7%</xsl:text>
									</xsl:when>
									<xsl:when test="tns:P_12Z = '5'">
										<xsl:text>5%</xsl:text>
									</xsl:when>
									<xsl:when test="tns:P_12Z = '4'">
										<xsl:text>4%</xsl:text>
									</xsl:when>
									<xsl:when test="tns:P_12Z = '3'">
										<xsl:text>3%</xsl:text>
									</xsl:when>
									<xsl:when test="tns:P_12Z = '0'">
										<xsl:text>0%</xsl:text>
									</xsl:when>
									<xsl:when test="tns:P_12Z = 'zw'">
										<xsl:text>zw</xsl:text>
									</xsl:when>
									<xsl:when test="tns:P_12Z = 'oo'">
										<xsl:text>oo</xsl:text>
									</xsl:when>
									<xsl:when test="tns:P_12Z = 'np'">
										<xsl:text>np</xsl:text>
									</xsl:when>
								</xsl:choose>
							</td>
							<td class="srodek" width="auto">
								<xsl:if test="tns:P_12Z_XII">
									<xsl:value-of select="tns:P_12Z_XII"/>
									<xsl:text>%</xsl:text>
								</xsl:if>
							</td>
							<td class="lewa" width="auto">
								<xsl:if test="tns:GTINZ">
									GTIN: 
									<xsl:value-of select="tns:GTINZ"/>;
								</xsl:if>
								<xsl:if test="tns:PKWiUZ">
									<xsl:if test="tns:GTINZ">
										<br/>
									</xsl:if>
									PKWiU: 
									<xsl:value-of select="tns:PKWiUZ"/>;
								</xsl:if>
								<xsl:if test="tns:CNZ">
									<xsl:if test="tns:GTINZ|tns:PKWiUZ">
										<br/>
									</xsl:if>
									CN: 
									<xsl:value-of select="tns:CNZ"/>;
								</xsl:if>
								<xsl:if test="tns:PKOBZ">
									<xsl:if test="tns:GTINZ|tns:PKWiUZ|tns:CNZ">
										<br/>
									</xsl:if>
									PKOB: 
									<xsl:value-of select="tns:PKOBZ"/>;
								</xsl:if>
							</td>
							<td class="prawa" width="auto">
								<xsl:value-of select="tns:KwotaAkcyzyZ"/>
							</td>
							<td class="srodek" width="auto">
								<xsl:if test="tns:GTUZ">
									<xsl:value-of select="tns:GTUZ"/>
								</xsl:if>
								<xsl:if test="tns:ProceduraZ">
									<xsl:if test="tns:GTUZ">
										<br/>
									</xsl:if>
									<xsl:value-of select="tns:ProceduraZ"/>
								</xsl:if>
							</td>
							<td class="srodek">
								<xsl:if test="tns:P_12Z_Zal_15 = '1'">
									<input type="checkbox" checked="checked" disabled="disabled"/>
									<b>
										<xsl:text>1. Tak</xsl:text>
									</b>
								</xsl:if>
							</td>
							<td class="srodek">
								<xsl:if test="tns:StanPrzedZ = '1'">
									<input type="checkbox" checked="checked" disabled="disabled"/>
									<b>
										<xsl:text>1. Tak</xsl:text>
									</b>
								</xsl:if>
							</td>
						</tr>
					</xsl:for-each>
				</table>
			</xsl:for-each>
			<br/>
		</xsl:if>
	</xsl:template>
	<xsl:template name="PrzyczynaKorekty">
    <xsl:if test="tns:Fa/tns:PrzyczynaKorekty or tns:Fa/tns:TypKorekty or tns:Fa/tns:DaneFaKorygowanej or tns:Fa/tns:OkresFaKorygowanej or tns:Fa/tns:NrFaKorygowany">
        <div class="ksef-section no-border">
            <div class="ksef-two-col">
                <div class="ksef-col">
                    <h2 class="ksef-section-title">Dane faktury korygowanej</h2>
                    <xsl:if test="tns:Fa/tns:PrzyczynaKorekty">
                        <div class="ksef-line">Przyczyna korekty dla faktur korygujących: <span class="ksef-bold"><xsl:value-of select="tns:Fa/tns:PrzyczynaKorekty"/></span></div>
                    </xsl:if>
                    <xsl:if test="tns:Fa/tns:TypKorekty">
                        <div class="ksef-line">Typ skutku korekty: <span class="ksef-bold"><xsl:choose><xsl:when test="tns:Fa/tns:TypKorekty = '1'">korekta w dacie ujęcia faktury pierwotnej</xsl:when><xsl:when test="tns:Fa/tns:TypKorekty = '2'">korekta w dacie wystawienia faktury korygującej</xsl:when><xsl:when test="tns:Fa/tns:TypKorekty = '3'">korekta w innej dacie</xsl:when><xsl:otherwise><xsl:value-of select="tns:Fa/tns:TypKorekty"/></xsl:otherwise></xsl:choose></span></div>
                    </xsl:if>
                    <xsl:if test="tns:Fa/tns:OkresFaKorygowanej">
                        <div class="ksef-line">Okres faktury korygowanej: <span class="ksef-bold"><xsl:value-of select="tns:Fa/tns:OkresFaKorygowanej"/></span></div>
                    </xsl:if>
                    <xsl:if test="tns:Fa/tns:NrFaKorygowany">
                        <div class="ksef-line">Poprawny numer faktury korygowanej: <span class="ksef-bold"><xsl:value-of select="tns:Fa/tns:NrFaKorygowany"/></span></div>
                    </xsl:if>
                </div>
                <div class="ksef-col">
                    <h2 class="ksef-section-title">Dane identyfikacyjne faktury korygowanej</h2>
                    <xsl:for-each select="tns:Fa/tns:DaneFaKorygowanej">
                        <xsl:if test="position() &gt; 1"><div class="ksef-block-gap"/></xsl:if>
                        <xsl:if test="tns:DataWystFaKorygowanej">
                            <div class="ksef-line">Data wystawienia faktury, której dotyczy faktura korygująca: <span class="ksef-bold"><xsl:value-of select="tns:DataWystFaKorygowanej"/></span></div>
                        </xsl:if>
                        <xsl:if test="tns:NrFaKorygowanej">
                            <div class="ksef-line">Numer faktury korygowanej: <span class="ksef-bold"><xsl:value-of select="tns:NrFaKorygowanej"/></span></div>
                        </xsl:if>
                        <xsl:if test="tns:NrKSeFFaKorygowanej">
                            <div class="ksef-line">Numer KSeF faktury korygowanej: <span class="ksef-bold"><xsl:value-of select="tns:NrKSeFFaKorygowanej"/></span></div>
                        </xsl:if>
                    </xsl:for-each>
                </div>
            </div>
        </div>
    </xsl:if>
</xsl:template>
<xsl:template name="ZaliczkaCzesciowa">
		<xsl:if test="tns:Fa/tns:ZaliczkaCzesciowa">
			<table>
				<b>Zaliczka Częściowa</b>
				<br/>
			</table>
			<table class="break-word" width="60%">
				<tr>
					<td class="niewypelniane" colspan="3" width="60%">Dane dla przypadków faktur dokumentujących otrzymanie więcej niż jednej zaliczki oraz faktur rozliczeniowych dokumentujących jednocześnie otrzymanie części zapłaty przed dokonaniem czynności. W przypadku faktur rozliczeniowych różnica kwoty należności ogółem i sumy kwot wykazanych płatności stanowi kwotę pozostałą do zapłaty</td>
				</tr>
				<tr>
					<td class="niewypelniane" width="20%">Data otrzymania płatności, o której mowa w art. 106b ust. 1 pkt 4 ustawy</td>
					<td class="niewypelniane" width="20%">Kwota płatności, o której mowa w art. 106b ust. 1 pkt 4 ustawy, składająca się na kwotę ogółem. W przypadku faktur korygujących - korekta kwoty wynikającej z faktury korygowanej</td>
					<td class="niewypelniane" width="20%">Kurs waluty stosowany do wyliczenia kwoty podatku w przypadkach, o których mowa w dziale VI ustawy</td>
					<td>
						<table width="10%">
							<tbody>
								<tr>
									<td/>
								</tr>
							</tbody>
						</table>
					</td>
				</tr>
				<xsl:for-each select="tns:Fa/tns:ZaliczkaCzesciowa">
					<tr>
						<td class="prawa" width="20%">
							<xsl:value-of select="tns:P_6Z"/>
						</td>
						<td class="prawa" width="20%">
							<xsl:value-of select="tns:P_15Z"/>
						</td>
						<td class="prawa" width="20%">
							<xsl:value-of select="tns:KursWalutyZW"/>
						</td>
					</tr>
				</xsl:for-each>
			</table>
			<br/>
		</xsl:if>
	</xsl:template>
	<xsl:template name="DodatkowyOpis">
		<xsl:if test="tns:Fa/tns:DodatkowyOpis">
			<table>
				<b>Dodatkowy opis</b>
				<br/>
			</table>
			<br/>
			<table class="break-word" width="100%">
				<tr>
					<td class="niewypelniane" colspan="3">Pola przeznaczone dla wykazywania dodatkowych danych na fakturze, w tym wymaganych przepisami prawa, dla których nie przewidziano innych pól/elementów</td>
				</tr>
				<tr>
					<td class="niewypelniane" width="20%">Numer wiersza faktury lub zamówienia, jeśli informacja odnosi się wyłącznie do danej pozycji faktury</td>
					<td class="niewypelniane" width="20%">Klucz</td>
					<td class="niewypelniane" width="20%">Wartość</td>
				</tr>
				<xsl:for-each select="tns:Fa/tns:DodatkowyOpis">
					<tr>
						<td class="lewa" width="20%">
							<xsl:value-of select="tns:NrWiersza"/>
						</td>
						<td class="lewa" width="20%">
							<xsl:value-of select="tns:Klucz"/>
						</td>
						<td class="lewa" width="20%">
							<xsl:value-of select="tns:Wartosc"/>
						</td>
					</tr>
				</xsl:for-each>
			</table>
			<br/>
		</xsl:if>
		<br/>
		<xsl:if test="tns:Fa/tns:FakturaZaliczkowa">
			<table>
				<b>Faktury zaliczkowe</b>
				<br/>
			</table>
			<br/>
			<table class="break-word" width="100%">
				<tr>
					<td class="niewypelniane" colspan="3">Numery faktur zaliczkowych lub ich numery KSeF, jeśli zostały wystawione z użyciem KSeF</td>
				</tr>
				<tr>
					<td class="niewypelniane" width="4%">Znacznik faktury zaliczkowej wystawionej poza KSeF</td>
					<td class="niewypelniane" width="48%">Numer faktury zaliczkowej wystawionej poza KSeF</td>
					<td class="niewypelniane" width="48%">Numer faktury zaliczkowej wystawionej w KsEF</td>
				</tr>
				<xsl:for-each select="tns:Fa/tns:FakturaZaliczkowa">
					<tr>
						<xsl:if test="tns:NrKSeFZN = '1'">
							<td class="srodek" width="4%">
								<input type="checkbox" checked="checked" disabled="disabled"/>
								<b>
									<xsl:text>1. Tak</xsl:text>
								</b>
							</td>
							<td class="prawa" width="48%">
								<xsl:value-of select="tns:NrFaZaliczkowej"/>
							</td>
							<td class="niewypelniane" width="48%"/>
						</xsl:if>
						<xsl:if test="tns:NrKSeFFaZaliczkowej">
							<td class="niewypelniane" width="4%"/>
							<td class="niewypelniane" width="48%"/>
							<td class="prawa" width="48%">
								<xsl:value-of select="tns:NrKSeFFaZaliczkowej"/>
							</td>
						</xsl:if>
					</tr>
				</xsl:for-each>
			</table>
			<br/>
		</xsl:if>
		<br/>
		<xsl:if test="tns:Fa/tns:ZwrotAkcyzy = '1'">
			<div>
				Zwrot akcyzy: 
				<b>
					<input type="checkbox" checked="checked" disabled="disabled"/>
						1. Tak
				</b>
			</div>
			<br/>
		</xsl:if>
	</xsl:template>
	<xsl:template name="WZ">
		<xsl:if test="tns:Fa/tns:WZ">
			<table>
				<tr>
					<td>
						<b>Numery dokumentów magazynowych WZ (wydanie na zewnątrz) związane z fakturą</b>
					</td>
				</tr>
			</table>
			<br/>
			<table class="break-word">
				<tr>
					<td class="niewypelniane" width="5%">Lp.</td>
					<td class="niewypelniane" width="95%">Numer WZ</td>
				</tr>
				<xsl:for-each select="tns:Fa/tns:WZ">
					<tr>
						<td class="niewypelniane" width="5%">
							<xsl:number value="position()" format="1. "/>
						</td>
						<td class="wypelniane" width="95%">
							<xsl:value-of select="."/>
						</td>
					</tr>
				</xsl:for-each>
			</table>
		</xsl:if>
		<br/>
	</xsl:template>
	<xsl:template name="Stopka">
		<xsl:if test="tns:Stopka">
			<div>
				<b>Pozostałe dane na fakturze</b>
			</div>
			<br/>
			<xsl:for-each select="tns:Stopka/tns:Informacje">
				<table class="break-word">
					<tr>
						<td>
							<xsl:number value="position()" format="1. "/>
							<xsl:value-of select="tns:StopkaFaktury"/>
							<xsl:text>;</xsl:text>
						</td>
					</tr>
				</table>
				<br/>
			</xsl:for-each>
			<div>
				<b>Numery podmiotu lub grupy podmiotów w innych rejestrach i bazach danych</b>
			</div>
			<br/>
			<xsl:for-each select="tns:Stopka/tns:Rejestry">
				<table class="break-word">
					<tr>
						<td class="niewypelniane" colspan="2">
							<xsl:number value="position()" format=" (1) "/>
							<xsl:value-of select="tns:PelnaNazwa"/>
						</td>
					</tr>
				</table>
				<table class="break-word">
					<tr>
						<td class="niewypelniane" width="10%">KRS</td>
						<td class="wypelniane" width="90%">
							<xsl:value-of select="tns:KRS"/>
						</td>
					</tr>
					<tr>
						<td class="niewypelniane" width="10%">REGON</td>
						<td class="wypelniane" width="90%">
							<xsl:value-of select="tns:REGON"/>
						</td>
					</tr>
					<tr>
						<td class="niewypelniane" width="10%">BDO</td>
						<td class="wypelniane" width="90%">
							<xsl:value-of select="tns:BDO"/>
						</td>
					</tr>
				</table>
				<br/>
			</xsl:for-each>
			<br/>
			<div align="center">
				<a href="https://www.gov.pl/web/kas/krajowy-system-e-faktur">
					<b>Krajowy System <font style="color:red">e</font>-Faktur</b>
				</a>
			</div>
			<br/>
			<br/>
		</xsl:if>
	</xsl:template>
	<xsl:template name="Zalacznik">
		<xsl:if test="tns:Zalacznik">
			<xsl:for-each select="tns:Zalacznik/tns:BlokDanych">
				<br/>
				<br/>
				<div>
					<b>Szczegółowe dane załącznika <xsl:number value="position()" format=" (1) "/></b>
				</div>
				<br/>
				<div>
					Nagłówek bloku danych: <b>
						<xsl:value-of select="tns:ZNaglowek"/>
					</b>
				</div>
				<br/>
				<table class="break-word" width="100%">
					<tr>
						<td class="niewypelniane" width="50%">Klucz</td>
						<td class="niewypelniane" width="50%">Wartość</td>
					</tr>
					<xsl:for-each select="tns:MetaDane">
						<tr>
							<td class="lewa" width="50%">
								<xsl:value-of select="tns:ZKlucz"/>
							</td>
							<td class="lewa" width="50%">
								<xsl:value-of select="tns:ZWartosc"/>
							</td>
						</tr>
					</xsl:for-each>
				</table>
				<br/>
				<xsl:for-each select="tns:Tekst/tns:Akapit">
					<div>
						 Opis <xsl:number value="position()" format=" (1) "/>: <xsl:value-of select="."/>
					</div>
				</xsl:for-each>
				<br/>
				<div>
					Tabela
				</div>
				<br/>
				<xsl:for-each select="tns:Tabela">
					<table class="break-word" width="100%">
						<xsl:if test="tns:Opis">
							<div>
								<b>
									<xsl:value-of select="tns:Opis"/>
								</b>
							</div>
							<br/>
						</xsl:if>
						<tr>
							<td class="niewypelniane" width="50%">Klucz</td>
							<td class="niewypelniane" width="50%">Wartość</td>
						</tr>
						<xsl:for-each select="tns:TMetaDane">
							<tr>
								<td class="lewa" width="50%">
									<xsl:value-of select="tns:TKlucz"/>
								</td>
								<td class="lewa" width="50%">
									<xsl:value-of select="tns:TWartosc"/>
								</td>
							</tr>
						</xsl:for-each>
					</table>
					<br/>
					<table class="break-word" width="100%">
						<tr>
							<xsl:for-each select="tns:TNaglowek/tns:Kol">
								<td class="niewypelniane" width="auto">
									<xsl:value-of select="tns:NKom"/>
								</td>
							</xsl:for-each>
						</tr>
						<xsl:for-each select="tns:Wiersz">
							<tr>
								<xsl:for-each select="tns:WKom">
									<td class="lewa" width="auto">
										<xsl:value-of select="."/>
									</td>
								</xsl:for-each>
							</tr>
						</xsl:for-each>
					</table>
					<br/>
					<table class="break-word" width="100%">
						<tr>
							<td class="niewypelniane" colspan="20">Podsumowania tabeli</td>
						</tr>
						<xsl:for-each select="tns:Suma">
							<tr>
								<xsl:for-each select="tns:SKom">
									<td class="lewa" width="auto">
										<xsl:value-of select="."/>
									</td>
								</xsl:for-each>
							</tr>
						</xsl:for-each>
					</table>
				</xsl:for-each>
			</xsl:for-each>
		</xsl:if>
	</xsl:template>
	<xsl:template name="NaglowekTytulowyZalacznik">
		<xsl:param name="naglowek"/>
		<xsl:param name="nazwa"/>
		<xsl:param name="podstawy-prawne"/>
		<xsl:param name="uzycie"/>
		<div>
			<xsl:choose>
				<xsl:when test="$uzycie = 'deklaracja'">
					<xsl:attribute name="class">tlo-formularza</xsl:attribute>
				</xsl:when>
				<xsl:when test="$uzycie = 'zalacznik'">
					<xsl:attribute name="class">tlo-zalacznika</xsl:attribute>
				</xsl:when>
			</xsl:choose>
			<xsl:if test="$nazwa">
				<h1 class="nazwa">
					<xsl:copy-of select="$nazwa"/>
				</h1>
			</xsl:if>
		</div>
		<xsl:if test="$podstawy-prawne">
			<div class="prawne">
				<xsl:copy-of select="$podstawy-prawne"/>
			</div>
		</xsl:if>
	</xsl:template>
</xsl:stylesheet>
