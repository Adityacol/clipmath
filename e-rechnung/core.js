/* Rechnungsbrücke core: invoice model -> EN 16931 CII XML (XRechnung 3.0 / ZUGFeRD EN16931),
   validation, PDF text import heuristics. Works in the browser (window.RB) and in Node (module.exports). */
(function (root) {
  'use strict';

  // ---------- helpers ----------
  const r2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const f2 = n => r2(n).toFixed(2);
  const fq = n => { const s = String(Math.round(Number(n) * 10000) / 10000); return s; };
  const fp = n => { // price: up to 4 decimals, at least 2
    const v = Math.round(Number(n) * 10000) / 10000; let s = v.toFixed(4);
    s = s.replace(/0{1,2}$/, ''); return s;
  };
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const d102 = iso => String(iso || '').replace(/-/g, '');
  const trim = s => String(s == null ? '' : s).trim();

  // German number "1.234,56" or "1234.56" -> 1234.56
  function parseNum(s) {
    if (typeof s === 'number') return s;
    s = trim(s).replace(/\s|€|EUR/g, '');
    if (!s) return NaN;
    if (/,\d{1,4}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    return Number(s);
  }

  // ---------- tax categories ----------
  const TAX = {
    S19: { code: 'S', rate: 19, label: '19 % USt' },
    S7: { code: 'S', rate: 7, label: '7 % USt' },
    Z0: { code: 'Z', rate: 0, label: '0 % (Nullsatz, z. B. Photovoltaik § 12 Abs. 3 UStG)' },
    E19: { code: 'E', rate: 0, label: 'Kleinunternehmer (§ 19 UStG)', reason: 'Umsatzsteuerbefreit als Kleinunternehmer gemäß § 19 UStG' },
    AE: { code: 'AE', rate: 0, label: 'Reverse Charge (§ 13b UStG)', reason: 'Steuerschuldnerschaft des Leistungsempfängers (Reverse Charge)', vatex: 'VATEX-EU-AE' },
    K: { code: 'K', rate: 0, label: 'Innergemeinschaftliche Lieferung (§ 4 Nr. 1b UStG)', reason: 'Steuerfreie innergemeinschaftliche Lieferung', vatex: 'VATEX-EU-IC' },
    G: { code: 'G', rate: 0, label: 'Ausfuhrlieferung (Drittland)', reason: 'Steuerfreie Ausfuhrlieferung', vatex: 'VATEX-EU-G' }
  };

  const UNITS = [
    ['C62', 'Stück'], ['HUR', 'Stunde'], ['DAY', 'Tag'], ['MON', 'Monat'], ['LS', 'Pauschale'],
    ['KGM', 'kg'], ['MTR', 'Meter'], ['MTK', 'm²'], ['LTR', 'Liter'], ['KMT', 'km'], ['SET', 'Set'], ['MIN', 'Minute'], ['WEE', 'Woche'], ['ANN', 'Jahr']
  ];

  // ---------- totals ----------
  function lineNet(l) { return r2(parseNum(l.qty) * parseNum(l.price)); }

  function compute(inv) {
    const lines = (inv.lines || []).filter(l => trim(l.name) || parseNum(l.price));
    const groups = {};
    let lineTotal = 0;
    lines.forEach(l => {
      const net = lineNet(l); lineTotal = r2(lineTotal + net);
      const t = TAX[l.tax] || TAX.S19;
      const key = t.code + '|' + t.rate + '|' + (t.reason || '');
      if (!groups[key]) groups[key] = { code: t.code, rate: t.rate, reason: t.reason || '', vatex: t.vatex || '', basis: 0 };
      groups[key].basis = r2(groups[key].basis + net);
    });
    const breakdown = Object.values(groups).map(g => Object.assign(g, { tax: r2(g.basis * g.rate / 100) }));
    const taxTotal = r2(breakdown.reduce((a, g) => a + g.tax, 0));
    const grand = r2(lineTotal + taxTotal);
    const prepaid = r2(parseNum(inv.prepaid) || 0);
    return { lines, breakdown, lineTotal, taxTotal, grand, prepaid, due: r2(grand - prepaid) };
  }

  // ---------- XML ----------
  function party(p, role, opts) {
    const x = [];
    x.push(`<ram:${role}>`);
    if (trim(p.id)) x.push(`<ram:ID>${esc(p.id)}</ram:ID>`);
    x.push(`<ram:Name>${esc(p.name)}</ram:Name>`);
    if (trim(p.legalId)) x.push(`<ram:SpecifiedLegalOrganization><ram:ID>${esc(p.legalId)}</ram:ID></ram:SpecifiedLegalOrganization>`);
    if (opts.contact && (trim(p.contact) || trim(p.phone) || trim(p.email))) {
      x.push('<ram:DefinedTradeContact>');
      if (trim(p.contact)) x.push(`<ram:PersonName>${esc(p.contact)}</ram:PersonName>`);
      if (trim(p.phone)) x.push(`<ram:TelephoneUniversalCommunication><ram:CompleteNumber>${esc(p.phone)}</ram:CompleteNumber></ram:TelephoneUniversalCommunication>`);
      if (trim(p.email)) x.push(`<ram:EmailURIUniversalCommunication><ram:URIID>${esc(p.email)}</ram:URIID></ram:EmailURIUniversalCommunication>`);
      x.push('</ram:DefinedTradeContact>');
    }
    x.push('<ram:PostalTradeAddress>');
    if (trim(p.zip)) x.push(`<ram:PostcodeCode>${esc(p.zip)}</ram:PostcodeCode>`);
    if (trim(p.street)) x.push(`<ram:LineOne>${esc(p.street)}</ram:LineOne>`);
    if (trim(p.street2)) x.push(`<ram:LineTwo>${esc(p.street2)}</ram:LineTwo>`);
    if (trim(p.city)) x.push(`<ram:CityName>${esc(p.city)}</ram:CityName>`);
    x.push(`<ram:CountryID>${esc((trim(p.country) || 'DE').toUpperCase())}</ram:CountryID>`);
    x.push('</ram:PostalTradeAddress>');
    const ea = trim(p.eaddr) || trim(p.email);
    if (ea) x.push(`<ram:URIUniversalCommunication><ram:URIID schemeID="${!ea.includes('@') && /^\d{2,12}(-[0-9A-Za-z]{1,30})?-\d{2}$/.test(ea) ? '0204' : 'EM'}">${esc(ea)}</ram:URIID></ram:URIUniversalCommunication>`);
    if (trim(p.vatId)) x.push(`<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${esc(p.vatId.replace(/\s/g, ''))}</ram:ID></ram:SpecifiedTaxRegistration>`);
    if (opts.taxNo && trim(p.taxNo)) x.push(`<ram:SpecifiedTaxRegistration><ram:ID schemeID="FC">${esc(p.taxNo)}</ram:ID></ram:SpecifiedTaxRegistration>`);
    x.push(`</ram:${role}>`);
    return x.join('');
  }

  // profile: 'xrechnung' | 'en16931'
  function toCII(inv, profile) {
    const c = compute(inv);
    const s = inv.seller || {}, b = inv.buyer || {};
    const cur = inv.currency || 'EUR';
    const guideline = profile === 'xrechnung'
      ? 'urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0'
      : 'urn:cen.eu:en16931:2017';
    const x = [];
    x.push('<?xml version="1.0" encoding="UTF-8"?>');
    x.push('<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:qdt="urn:un:unece:uncefact:data:standard:QualifiedDataType:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">');
    x.push('<rsm:ExchangedDocumentContext>');
    if (profile === 'xrechnung') x.push('<ram:BusinessProcessSpecifiedDocumentContextParameter><ram:ID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</ram:ID></ram:BusinessProcessSpecifiedDocumentContextParameter>');
    x.push(`<ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>${guideline}</ram:ID></ram:GuidelineSpecifiedDocumentContextParameter>`);
    x.push('</rsm:ExchangedDocumentContext>');
    x.push('<rsm:ExchangedDocument>');
    x.push(`<ram:ID>${esc(inv.number)}</ram:ID>`);
    x.push(`<ram:TypeCode>${esc(inv.type || '380')}</ram:TypeCode>`);
    x.push(`<ram:IssueDateTime><udt:DateTimeString format="102">${d102(inv.date)}</udt:DateTimeString></ram:IssueDateTime>`);
    if (trim(inv.note)) x.push(`<ram:IncludedNote><ram:Content>${esc(inv.note)}</ram:Content></ram:IncludedNote>`);
    x.push('</rsm:ExchangedDocument>');
    x.push('<rsm:SupplyChainTradeTransaction>');
    c.lines.forEach((l, i) => {
      const t = TAX[l.tax] || TAX.S19;
      x.push('<ram:IncludedSupplyChainTradeLineItem>');
      x.push(`<ram:AssociatedDocumentLineDocument><ram:LineID>${i + 1}</ram:LineID></ram:AssociatedDocumentLineDocument>`);
      x.push('<ram:SpecifiedTradeProduct>');
      if (trim(l.sku)) x.push(`<ram:SellerAssignedID>${esc(l.sku)}</ram:SellerAssignedID>`);
      x.push(`<ram:Name>${esc(trim(l.name) || 'Leistung')}</ram:Name>`);
      if (trim(l.desc)) x.push(`<ram:Description>${esc(l.desc)}</ram:Description>`);
      x.push('</ram:SpecifiedTradeProduct>');
      x.push(`<ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>${fp(parseNum(l.price))}</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement>`);
      x.push(`<ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="${esc(l.unit || 'C62')}">${fq(parseNum(l.qty))}</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>`);
      x.push('<ram:SpecifiedLineTradeSettlement>');
      x.push(`<ram:ApplicableTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>${t.code}</ram:CategoryCode><ram:RateApplicablePercent>${t.rate}</ram:RateApplicablePercent></ram:ApplicableTradeTax>`);
      x.push(`<ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>${f2(lineNet(l))}</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation>`);
      x.push('</ram:SpecifiedLineTradeSettlement>');
      x.push('</ram:IncludedSupplyChainTradeLineItem>');
    });
    x.push('<ram:ApplicableHeaderTradeAgreement>');
    const bref = trim(inv.buyerRef) || (profile === 'xrechnung' ? (trim(inv.orderRef) || trim(b.id) || 'keine Angabe') : '');
    if (bref) x.push(`<ram:BuyerReference>${esc(bref)}</ram:BuyerReference>`);
    // BR-CO-26: seller needs BT-29, BT-30 or BT-31. Without VAT ID / register no., use the tax number as seller identifier.
    const sId = trim(s.id) || (!trim(s.vatId) && !trim(s.legalId) ? trim(s.taxNo) : '');
    x.push(party(Object.assign({}, s, { id: sId }), 'SellerTradeParty', { contact: true, taxNo: true }));
    x.push(party(b, 'BuyerTradeParty', { contact: false, taxNo: false }));
    if (trim(inv.orderRef)) x.push(`<ram:BuyerOrderReferencedDocument><ram:IssuerAssignedID>${esc(inv.orderRef)}</ram:IssuerAssignedID></ram:BuyerOrderReferencedDocument>`);
    if (trim(inv.contractRef)) x.push(`<ram:ContractReferencedDocument><ram:IssuerAssignedID>${esc(inv.contractRef)}</ram:IssuerAssignedID></ram:ContractReferencedDocument>`);
    x.push('</ram:ApplicableHeaderTradeAgreement>');
    x.push('<ram:ApplicableHeaderTradeDelivery>');
    const needShipTo = c.breakdown.some(g => g.code === 'K' || g.code === 'G');
    if (needShipTo) x.push(`<ram:ShipToTradeParty><ram:PostalTradeAddress>${trim(b.zip) ? `<ram:PostcodeCode>${esc(b.zip)}</ram:PostcodeCode>` : ''}${trim(b.street) ? `<ram:LineOne>${esc(b.street)}</ram:LineOne>` : ''}${trim(b.city) ? `<ram:CityName>${esc(b.city)}</ram:CityName>` : ''}<ram:CountryID>${esc((trim(b.country) || 'DE').toUpperCase())}</ram:CountryID></ram:PostalTradeAddress></ram:ShipToTradeParty>`);
    if (trim(inv.deliveryDate) && !(trim(inv.periodStart) && trim(inv.periodEnd))) x.push(`<ram:ActualDeliverySupplyChainEvent><ram:OccurrenceDateTime><udt:DateTimeString format="102">${d102(inv.deliveryDate)}</udt:DateTimeString></ram:OccurrenceDateTime></ram:ActualDeliverySupplyChainEvent>`);
    x.push('</ram:ApplicableHeaderTradeDelivery>');
    x.push('<ram:ApplicableHeaderTradeSettlement>');
    x.push(`<ram:PaymentReference>${esc(trim(inv.paymentRef) || inv.number)}</ram:PaymentReference>`);
    x.push(`<ram:InvoiceCurrencyCode>${esc(cur)}</ram:InvoiceCurrencyCode>`);
    if (trim(s.iban)) {
      x.push('<ram:SpecifiedTradeSettlementPaymentMeans><ram:TypeCode>58</ram:TypeCode>');
      x.push(`<ram:PayeePartyCreditorFinancialAccount><ram:IBANID>${esc(s.iban.replace(/\s/g, '').toUpperCase())}</ram:IBANID>${trim(s.accountName) ? `<ram:AccountName>${esc(s.accountName)}</ram:AccountName>` : ''}</ram:PayeePartyCreditorFinancialAccount>`);
      if (trim(s.bic)) x.push(`<ram:PayeeSpecifiedCreditorFinancialInstitution><ram:BICID>${esc(s.bic.replace(/\s/g, '').toUpperCase())}</ram:BICID></ram:PayeeSpecifiedCreditorFinancialInstitution>`);
      x.push('</ram:SpecifiedTradeSettlementPaymentMeans>');
    } else {
      x.push('<ram:SpecifiedTradeSettlementPaymentMeans><ram:TypeCode>1</ram:TypeCode></ram:SpecifiedTradeSettlementPaymentMeans>');
    }
    c.breakdown.forEach(g => {
      x.push('<ram:ApplicableTradeTax>');
      x.push(`<ram:CalculatedAmount>${f2(g.tax)}</ram:CalculatedAmount><ram:TypeCode>VAT</ram:TypeCode>`);
      if (g.reason) x.push(`<ram:ExemptionReason>${esc(g.reason)}</ram:ExemptionReason>`);
      x.push(`<ram:BasisAmount>${f2(g.basis)}</ram:BasisAmount><ram:CategoryCode>${g.code}</ram:CategoryCode>`);
      if (g.vatex) x.push(`<ram:ExemptionReasonCode>${g.vatex}</ram:ExemptionReasonCode>`);
      x.push(`<ram:RateApplicablePercent>${g.rate}</ram:RateApplicablePercent>`);
      x.push('</ram:ApplicableTradeTax>');
    });
    if (trim(inv.periodStart) && trim(inv.periodEnd)) x.push(`<ram:BillingSpecifiedPeriod><ram:StartDateTime><udt:DateTimeString format="102">${d102(inv.periodStart)}</udt:DateTimeString></ram:StartDateTime><ram:EndDateTime><udt:DateTimeString format="102">${d102(inv.periodEnd)}</udt:DateTimeString></ram:EndDateTime></ram:BillingSpecifiedPeriod>`);
    if (trim(inv.terms) || trim(inv.dueDate)) {
      x.push('<ram:SpecifiedTradePaymentTerms>');
      if (trim(inv.terms)) x.push(`<ram:Description>${esc(inv.terms)}</ram:Description>`);
      if (trim(inv.dueDate)) x.push(`<ram:DueDateDateTime><udt:DateTimeString format="102">${d102(inv.dueDate)}</udt:DateTimeString></ram:DueDateDateTime>`);
      x.push('</ram:SpecifiedTradePaymentTerms>');
    }
    x.push('<ram:SpecifiedTradeSettlementHeaderMonetarySummation>');
    x.push(`<ram:LineTotalAmount>${f2(c.lineTotal)}</ram:LineTotalAmount>`);
    x.push('<ram:ChargeTotalAmount>0.00</ram:ChargeTotalAmount><ram:AllowanceTotalAmount>0.00</ram:AllowanceTotalAmount>');
    x.push(`<ram:TaxBasisTotalAmount>${f2(c.lineTotal)}</ram:TaxBasisTotalAmount>`);
    x.push(`<ram:TaxTotalAmount currencyID="${esc(cur)}">${f2(c.taxTotal)}</ram:TaxTotalAmount>`);
    x.push(`<ram:GrandTotalAmount>${f2(c.grand)}</ram:GrandTotalAmount>`);
    x.push(`<ram:TotalPrepaidAmount>${f2(c.prepaid)}</ram:TotalPrepaidAmount>`);
    x.push(`<ram:DuePayableAmount>${f2(c.due)}</ram:DuePayableAmount>`);
    x.push('</ram:SpecifiedTradeSettlementHeaderMonetarySummation>');
    if (trim(inv.precedingRef)) x.push(`<ram:InvoiceReferencedDocument><ram:IssuerAssignedID>${esc(inv.precedingRef)}</ram:IssuerAssignedID></ram:InvoiceReferencedDocument>`);
    x.push('</ram:ApplicableHeaderTradeSettlement>');
    x.push('</rsm:SupplyChainTradeTransaction>');
    x.push('</rsm:CrossIndustryInvoice>');
    return x.join('\n');
  }

  // ---------- validation (EN 16931 + XRechnung 3.0 business rules we can check client-side) ----------
  const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(trim(s));
  const isEmail = s => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trim(s));
  function ibanOk(iban) {
    const s = String(iban || '').replace(/\s/g, '').toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
    const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, ch => String(ch.charCodeAt(0) - 55));
    let m = 0; for (const d of r) m = (m * 10 + Number(d)) % 97; return m === 1;
  }

  function validate(inv, profile) {
    const E = [], W = [];
    const err = (f, m) => E.push({ field: f, msg: m });
    const warn = (f, m) => W.push({ field: f, msg: m });
    const s = inv.seller || {}, b = inv.buyer || {};
    const c = compute(inv);
    const xr = profile === 'xrechnung';
    if (!trim(inv.number)) err('number', 'Rechnungsnummer fehlt.');
    if (!isDate(inv.date)) err('date', 'Rechnungsdatum fehlt.');
    if (!trim(s.name)) err('seller.name', 'Name Ihres Unternehmens fehlt.');
    if (!trim(b.name)) err('buyer.name', 'Name des Kunden fehlt.');
    ['seller', 'buyer'].forEach(k => {
      const p = inv[k] || {}; const who = k === 'seller' ? 'Ihre' : 'Kunden-';
      if (!/^[A-Za-z]{2}$/.test(trim(p.country) || 'DE')) err(k + '.country', `Ländercode (${who}Adresse) muss zweistellig sein, z. B. DE.`);
      if (xr || k === 'seller') {
        if (!trim(p.city)) err(k + '.city', `Ort fehlt (${k === 'seller' ? 'Ihre Adresse' : 'Kundenadresse'}).`);
        if (!trim(p.zip)) err(k + '.zip', `PLZ fehlt (${k === 'seller' ? 'Ihre Adresse' : 'Kundenadresse'}).`);
      }
      if (!trim(p.street)) warn(k + '.street', `Straße fehlt (${k === 'seller' ? 'Ihre Adresse' : 'Kundenadresse'}).`);
    });
    if (!c.lines.length) err('lines', 'Mindestens eine Rechnungsposition ist nötig.');
    c.lines.forEach((l, i) => {
      if (!trim(l.name)) err('lines', `Position ${i + 1}: Bezeichnung fehlt.`);
      if (!isFinite(parseNum(l.qty))) err('lines', `Position ${i + 1}: Menge ist keine Zahl.`);
      if (!isFinite(parseNum(l.price))) err('lines', `Position ${i + 1}: Preis ist keine Zahl.`);
      else if (parseNum(l.price) < 0) err('lines', `Position ${i + 1}: Der Nettopreis darf nicht negativ sein. Für Gutschriften bitte negative Menge verwenden.`);
    });
    const codes = new Set(c.breakdown.map(g => g.code));
    const hasTaxId = trim(s.vatId) || trim(s.taxNo);
    if (codes.size && !hasTaxId && [...codes].some(x => x !== 'O')) err('seller.vatId', 'USt-IdNr. oder Steuernummer Ihres Unternehmens fehlt (Pflichtangabe nach § 14 UStG).');
    if ((codes.has('AE') || codes.has('K')) && !trim(s.vatId)) err('seller.vatId', 'Für Reverse Charge / innergemeinschaftliche Lieferung ist Ihre USt-IdNr. nötig.');
    if ((codes.has('AE') || codes.has('K')) && !trim(b.vatId)) err('buyer.vatId', 'Für Reverse Charge / innergemeinschaftliche Lieferung ist die USt-IdNr. des Kunden nötig.');
    if (codes.has('G') && !trim(s.vatId)) err('seller.vatId', 'Für Ausfuhrlieferungen ist Ihre USt-IdNr. nötig.');
    if (codes.has('K') && !(isDate(inv.deliveryDate) || (isDate(inv.periodStart) && isDate(inv.periodEnd)))) err('deliveryDate', 'Bei innergemeinschaftlicher Lieferung ist das Lieferdatum Pflicht.');
    if (codes.has('E') && codes.size > 1) warn('lines', 'Kleinunternehmer-Rechnungen sollten keine Positionen mit Umsatzsteuer enthalten.');
    if (trim(s.vatId) && !/^[A-Z]{2}[0-9A-Z+*.]{2,13}$/.test(s.vatId.replace(/\s/g, '').toUpperCase())) err('seller.vatId', 'USt-IdNr. hat ein ungültiges Format (z. B. DE123456789).');
    if (trim(b.vatId) && !/^[A-Z]{2}[0-9A-Z+*.]{2,13}$/.test(b.vatId.replace(/\s/g, '').toUpperCase())) err('buyer.vatId', 'USt-IdNr. des Kunden hat ein ungültiges Format.');
    if (!isDate(inv.deliveryDate) && !(isDate(inv.periodStart) && isDate(inv.periodEnd))) warn('deliveryDate', 'Leistungs- bzw. Lieferdatum fehlt. Nach § 14 UStG muss es auf der Rechnung stehen (es darf dem Rechnungsdatum entsprechen).');
    if (c.due > 0 && !isDate(inv.dueDate) && !trim(inv.terms)) err('dueDate', 'Fälligkeitsdatum oder Zahlungsbedingungen angeben.');
    if (trim(s.iban) && !ibanOk(s.iban)) err('seller.iban', 'IBAN ist ungültig (Prüfziffer passt nicht).');
    if (xr) {
      if (!trim(s.iban)) err('seller.iban', 'XRechnung verlangt Zahlungsangaben: bitte IBAN eintragen.');
      if (!trim(s.contact)) err('seller.contact', 'XRechnung verlangt einen Ansprechpartner (Name).');
      if (!trim(s.phone) || (s.phone.match(/\d/g) || []).length < 3) err('seller.phone', 'XRechnung verlangt eine Telefonnummer (mind. 3 Ziffern).');
      if (!isEmail(s.email)) err('seller.email', 'XRechnung verlangt eine gültige E-Mail-Adresse des Ansprechpartners.');
      if (!(trim(b.eaddr) || isEmail(b.email))) err('buyer.eaddr', 'XRechnung verlangt eine elektronische Adresse des Kunden (E-Mail oder Leitweg-ID-Postfach).');
      if (!trim(inv.buyerRef)) warn('buyerRef', 'Käuferreferenz / Leitweg-ID ist leer. Für Behörden ist die Leitweg-ID Pflicht; bei Firmen setzen wir die Bestellnummer oder „keine Angabe“ ein.');
    }
    if (trim(b.email) && !isEmail(b.email)) err('buyer.email', 'E-Mail des Kunden ist ungültig.');
    if (trim(s.email) && !isEmail(s.email)) err('seller.email', 'Ihre E-Mail-Adresse ist ungültig.');
    if (isDate(inv.dueDate) && isDate(inv.date) && inv.dueDate < inv.date) warn('dueDate', 'Fälligkeitsdatum liegt vor dem Rechnungsdatum.');
    return { errors: E, warnings: W, totals: c };
  }

  // ---------- PDF text import heuristics (German invoices) ----------
  const reDate = /(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{2,4})/;
  function toIso(m) {
    if (!m) return '';
    let [, d, mo, y] = m; if (y.length === 2) y = '20' + y;
    return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  const AMT = '(-?\\d{1,3}(?:\\.\\d{3})*,\\d{2}|-?\\d+,\\d{2}|-?\\d{1,3}(?:,\\d{3})*\\.\\d{2})';

  function findAfter(text, labels, valueRe) {
    for (const lab of labels) {
      const re = new RegExp(lab + '[^\\S\\n]*[:.#]?[^\\S\\n]*' + valueRe, 'i');
      const m = text.match(re); if (m) return m;
    }
    return null;
  }

  function parseText(lines) {
    // lines: array of strings in reading order
    const text = lines.join('\n');
    const inv = { seller: {}, buyer: {}, lines: [] };
    const found = [];
    let m;
    m = findAfter(text, ['Rechnungs-?\\s?(?:nummer|nr\\.?)', 'Rechnung\\s?Nr\\.?', 'Re\\.?-?\\s?Nr\\.?', 'Invoice\\s?(?:No\\.?|number|#)', 'Belegnummer'], '([A-Za-z0-9][A-Za-z0-9\\-\\/_.]{1,30})');
    if (m) { inv.number = m[1].replace(/[.]$/, ''); found.push('Rechnungsnummer'); }
    m = findAfter(text, ['Rechnungsdatum', 'Datum', 'Invoice date', 'Date'], '(\\d{1,2}\\.\\s?\\d{1,2}\\.\\s?\\d{2,4})');
    if (m) { inv.date = toIso(m[1].match(reDate)); found.push('Rechnungsdatum'); }
    else { const d = text.match(reDate); if (d) inv.date = toIso(d); }
    m = findAfter(text, ['Leistungsdatum', 'Lieferdatum', 'Leistungszeitraum', 'Liefer-?\\s?/\\s?Leistungsdatum'], '(\\d{1,2}\\.\\s?\\d{1,2}\\.\\s?\\d{2,4})');
    if (m) { inv.deliveryDate = toIso(m[1].match(reDate)); found.push('Leistungsdatum'); }
    m = findAfter(text, ['(?:zahlbar|fällig)\\s?(?:bis|am)', 'Fälligkeit(?:sdatum)?', 'Zahlungsziel'], '(\\d{1,2}\\.\\s?\\d{1,2}\\.\\s?\\d{2,4})');
    if (m) { inv.dueDate = toIso(m[1].match(reDate)); found.push('Fälligkeit'); }
    m = text.match(/(?:zahlbar|Zahlungsziel)[^\n]{0,30}?(\d{1,3})\s*Tage/i);
    if (m) inv.terms = `Zahlbar innerhalb von ${m[1]} Tagen ohne Abzug.`;
    m = findAfter(text, ['Bestell-?\\s?(?:nummer|nr\\.?)', 'Ihre Bestellung', 'Auftrags-?\\s?(?:nummer|nr\\.?)', 'PO'], '([A-Za-z0-9][A-Za-z0-9\\-\\/_.]{1,30})');
    if (m) inv.orderRef = m[1];
    m = text.match(/Leitweg-?ID[^\S\n]*[:.]?[^\S\n]*([0-9]{2,12}(?:-[0-9A-Z]{1,30})?-[0-9]{2})/i);
    if (m) { inv.buyerRef = m[1]; found.push('Leitweg-ID'); }
    m = findAfter(text, ['Kunden-?\\s?(?:nummer|nr\\.?)'], '([A-Za-z0-9][A-Za-z0-9\\-\\/_.]{1,20})');
    if (m) inv.buyer.id = m[1];

    const vatRe = /(?:^|[^A-Z0-9])((?:DE\s?\d{3}\s?\d{3}\s?\d{3}|ATU\s?\d{8}|(?:FR|NL|BE|LU|IT|ES|PL|CZ|DK|SE|FI|IE|PT)\s?[0-9A-Z]{8,12}|CHE[-\s]?\d{3}\.?\d{3}\.?\d{3}))(?![0-9])/;
    lines.forEach(l => {
      // look at each column segment separately
      String(l).split(/\s{3,}/).forEach(seg => {
        if (/IBAN|BIC|Konto/i.test(seg)) return;
        const vm = seg.match(vatRe); if (!vm) return;
        const v = vm[1].replace(/[\s.-]/g, '');
        if (/Kunde|Ihre|Empfänger|Käufer|Leistungsempfänger/i.test(l)) { if (!inv.buyer.vatId) inv.buyer.vatId = v; }
        else if (!inv.seller.vatId) inv.seller.vatId = v;
      });
    });
    if (inv.seller.vatId === inv.buyer.vatId) delete inv.seller.vatId;
    if (inv.seller.vatId) found.push('USt-IdNr.');
    m = text.match(/(?:Steuer-?\s?(?:nummer|nr\.?)|St\.?-?\s?Nr\.?)[^\S\n]*[:.]?[^\S\n]*(\d{2,3}\/?\s?\d{3}\/?\s?\d{4,5}|\d{10,13})/i);
    if (m) { inv.seller.taxNo = m[1].trim(); found.push('Steuernummer'); }
    m = text.match(/\b([A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?)\b/);
    if (m && ibanOk(m[1])) { inv.seller.iban = m[1].replace(/\s/g, ''); found.push('IBAN'); }
    m = text.match(/(?:BIC|SWIFT)[^\S\n]*[:.]?[^\S\n]*([A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?)\b/);
    if (m) inv.seller.bic = m[1];
    const emails = [...new Set((text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []))];
    if (emails[0]) { inv.seller.email = emails[0]; found.push('E-Mail'); }
    m = text.match(/(?:Tel(?:efon)?\.?|Fon|Phone)[^\S\n]*[:.]?[^\S\n]*(\+?[\d][\d\s\/\-()]{5,20}\d)/i);
    if (m) inv.seller.phone = m[1].trim();

    // Absenderzeile: "Firma · Straße 1 · 12345 Ort"
    const L = lines.left || lines.map(l => String(l).split(/\s{3,}/)[0]);
    const left = l => trim(typeof l === 'number' ? L[l] : String(l).split(/\s{3,}/)[0]);
    const senderIdx = lines.findIndex(l => /[·•|–]/.test(l) && /\b\d{5}\s+\p{L}/u.test(l) && l.length < 140);
    if (senderIdx >= 0) {
      const parts = left(senderIdx).split(/\s*[·•|–]\s*/).map(trim).filter(Boolean);
      const zi = parts.findIndex(p => /^\d{5}\s+\S/.test(p));
      if (zi >= 0) {
        const zc = parts[zi].match(/^(\d{5})\s+(.+)$/); inv.seller.zip = zc[1]; inv.seller.city = zc[2];
        if (zi >= 1) inv.seller.street = parts[zi - 1];
        if (zi >= 2) inv.seller.name = parts.slice(0, zi - 1).join(' ');
        found.push('Absender');
      }
      // recipient block: following lines until a "12345 City" line
      for (let i = senderIdx + 1; i < Math.min(lines.length, senderIdx + 8); i++) {
        const zc = left(i).match(/^(?:D-)?(\d{5})\s+(\p{L}[\p{L}\s.\-()]+)$/u);
        if (zc) {
          inv.buyer.zip = zc[1]; inv.buyer.city = trim(zc[2]);
          const block = L.slice(senderIdx + 1, i).map(trim).filter(l => l && !/^(Herrn?|Frau|Firma)$/i.test(l));
          if (block.length) inv.buyer.street = block[block.length - 1];
          if (block.length > 1) inv.buyer.name = block.slice(0, block.length - 1).join(', ');
          found.push('Empfänger');
          break;
        }
      }
    }
    if (!inv.seller.name) {
      const gm = text.match(/^(.{2,60}\b(?:GmbH(?: & Co\. KG)?|UG(?: \(haftungsbeschränkt\))?|AG|KG|OHG|e\.K\.|GbR|e\.V\.))\b/m);
      if (gm) inv.seller.name = trim(gm[1]);
    }

    // tax hints
    let defaultTax = 'S19';
    if (/§\s?19\s?(?:Abs\.\s?1\s)?UStG|Kleinunternehmer/i.test(text)) defaultTax = 'E19';
    else if (/Steuerschuldnerschaft des Leistungsempfängers|Reverse[\s-]Charge|§\s?13b/i.test(text)) defaultTax = 'AE';
    else if (/innergemeinschaftliche Lieferung/i.test(text)) defaultTax = 'K';
    else if (/\b7\s?%\s*(?:MwSt|USt|Umsatzsteuer|Mehrwertsteuer)/i.test(text) && !/\b19\s?%/.test(text)) defaultTax = 'S7';

    // totals
    const amt = s => parseNum(s);
    m = text.match(new RegExp('(?:Netto(?:betrag|summe)?|Zwischensumme|Summe\\s?netto|Gesamt\\s?netto|Nettosumme)[^\\d\\n-]{0,25}' + AMT, 'i'));
    const net = m ? amt(m[1]) : NaN;
    m = text.match(new RegExp('(?:Gesamtbetrag|Rechnungsbetrag|Endbetrag|Gesamtsumme|Bruttobetrag|Summe\\s?brutto|Gesamt\\s?brutto|zu zahlen(?:der Betrag)?|Total)[^\\d\\n-]{0,25}' + AMT, 'i'));
    const gross = m ? amt(m[1]) : NaN;
    if (isFinite(gross)) found.push('Gesamtbetrag');

    // line items: "... qty [unit] price total" at end of line
    const units = { 'stk': 'C62', 'stück': 'C62', 'st': 'C62', 'x': 'C62', 'std': 'HUR', 'stunden': 'HUR', 'stunde': 'HUR', 'h': 'HUR', 'tag': 'DAY', 'tage': 'DAY', 'pauschal': 'LS', 'pauschale': 'LS', 'psch': 'LS', 'kg': 'KGM', 'm': 'MTR', 'm²': 'MTK', 'qm': 'MTK', 'l': 'LTR', 'km': 'KMT', 'monat': 'MON', 'monate': 'MON' };
    const lineRe = new RegExp('^(?:(\\d{1,3})[.)]?\\s+)?(.{3,}?)\\s+(-?\\d+(?:[.,]\\d+)?)\\s*(Stk\\.?|Stück|St\\.?|x|Std\\.?|Stunden?|h|Tage?|Pauschale|pauschal|Psch\\.?|kg|m²|qm|m|l|km|Monate?)?\\s+' + AMT + '\\s*(?:€|EUR)?\\s+(?:\\d{1,2}\\s?%\\s+)?' + AMT + '\\s*(?:€|EUR)?$', 'i');
    const skip = /summe|gesamt|netto|brutto|mwst|ust|umsatzsteuer|übertrag|rabatt|skonto|total/i;
    lines.forEach(l => {
      const t = trim(l); if (skip.test(t)) return;
      const lm = t.match(lineRe);
      if (!lm) return;
      const qty = parseNum(lm[3]), price = amt(lm[5]), tot = amt(lm[6]);
      if (!isFinite(qty) || !isFinite(price) || !isFinite(tot)) return;
      if (Math.abs(r2(qty * price) - tot) > 0.05 * Math.max(1, Math.abs(tot))) return;
      const u = (lm[4] || '').toLowerCase().replace(/\.$/, '');
      let lt = defaultTax;
      if (defaultTax === 'S19' || defaultTax === 'S7') { const rm = t.match(/\b(19|7)\s?%/); if (rm) lt = rm[1] === '7' ? 'S7' : 'S19'; }
      const nm = trim(lm[2]).replace(/\(?\s*(?:19|7)\s?%\s*(?:USt|MwSt)?\s*\)?/i, '').replace(/\s{2,}/g, ' ').trim();
      inv.lines.push({ tax: lt, name: nm, qty: String(qty).replace('.', ','), unit: units[u] || (u ? 'C62' : (/(std|stunde)/i.test(lm[2]) ? 'HUR' : 'C62')), price: price.toFixed(2).replace('.', ',') });
    });
    const linesSum = r2(inv.lines.reduce((a, l) => a + parseNum(l.qty) * parseNum(l.price), 0));
    let netGuess = isFinite(net) ? net : NaN;
    if (!isFinite(netGuess) && isFinite(gross)) netGuess = defaultTax === 'S19' ? r2(gross / 1.19) : defaultTax === 'S7' ? r2(gross / 1.07) : gross;
    if (inv.lines.length) found.push(inv.lines.length + ' Positionen');
    if ((!inv.lines.length || (isFinite(netGuess) && Math.abs(linesSum - netGuess) > 0.02)) && isFinite(netGuess)) {
      inv.lines = [{ name: 'Leistungen laut Rechnung' + (inv.number ? ' ' + inv.number : ''), qty: '1', unit: 'LS', price: netGuess.toFixed(2).replace('.', ','), tax: defaultTax }];
      inv._linesFallback = true;
    }
    inv._defaultTax = defaultTax;
    inv._expectedGross = isFinite(gross) ? gross : null;
    inv._found = found;
    return inv;
  }

  // pdf.js textContent items (per page) -> reading-order lines. items: [{str, transform:[a,b,c,d,x,y], width}]
  function linesFromItems(pages) {
    const out = [];
    const leftCol = [];
    pages.forEach(pg => {
      const items = Array.isArray(pg) ? pg : pg.items;
      const mid = (Array.isArray(pg) ? 595 : (pg.width || 595)) * 0.5;
      const rows = [];
      items.filter(it => it.str && it.str.trim()).forEach(it => {
        const x = it.transform[4], y = it.transform[5], h = Math.abs(it.transform[3]) || 10;
        let row = rows.find(r => Math.abs(r.y - y) < Math.max(2, h * 0.4));
        if (!row) { row = { y, h, items: [] }; rows.push(row); }
        row.items.push({ x, w: it.width || 0, s: it.str, h });
      });
      rows.sort((a, b) => b.y - a.y);
      rows.forEach(r => {
        r.items.sort((a, b) => a.x - b.x);
        let line = '', end = null;
        r.items.forEach(it => {
          if (end !== null) { const gap = it.x - end; line += gap > it.h * 1.2 ? '   ' : (gap > it.h * 0.15 && !/\s$/.test(line) && !/^\s/.test(it.s) ? ' ' : ''); }
          line += it.s; end = it.x + it.w;
        });
        out.push(line.replace(/\s+$/, ''));
        leftCol.push(r.items.filter(it => it.x < mid).map(it => it.s).join(' ').replace(/\s+/g, ' ').trim());
      });
    });
    out.left = leftCol;
    return out;
  }

  const api = { linesFromItems, TAX, UNITS, compute, toCII, validate, parseText, parseNum, ibanOk, r2, f2, esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RB = api;
})(typeof window !== 'undefined' ? window : this);
