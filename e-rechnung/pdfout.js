/* Rechnungsbrücke PDF output: clean invoice layout + ZUGFeRD / Factur-X embedding (PDF/A-3 metadata).
   Needs PDFLib + fontkit (browser globals, or passed in for Node tests). */
(function (root) {
  'use strict';

  function xmpEsc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function xmp({ title, author, producer, created, modified }) {
    const iso = d => d.toISOString().replace(/\.\d{3}Z$/, 'Z');
    return `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>3</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description>
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:format>application/pdf</dc:format><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${xmpEsc(title)}</rdf:li></rdf:Alt></dc:title><dc:creator><rdf:Seq><rdf:li>${xmpEsc(author)}</rdf:li></rdf:Seq></dc:creator></rdf:Description>
<rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/"><pdf:Producer>${xmpEsc(producer)}</pdf:Producer></rdf:Description>
<rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/"><xmp:CreatorTool>${xmpEsc(producer)}</xmp:CreatorTool><xmp:CreateDate>${iso(created)}</xmp:CreateDate><xmp:ModifyDate>${iso(modified)}</xmp:ModifyDate></rdf:Description>
<rdf:Description rdf:about="" xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/" xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#" xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#">
<pdfaExtension:schemas><rdf:Bag><rdf:li rdf:parseType="Resource">
<pdfaSchema:schema>Factur-X PDFA Extension Schema</pdfaSchema:schema>
<pdfaSchema:namespaceURI>urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#</pdfaSchema:namespaceURI>
<pdfaSchema:prefix>fx</pdfaSchema:prefix>
<pdfaSchema:property><rdf:Seq>
<rdf:li rdf:parseType="Resource"><pdfaProperty:name>DocumentFileName</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>name of the embedded XML invoice file</pdfaProperty:description></rdf:li>
<rdf:li rdf:parseType="Resource"><pdfaProperty:name>DocumentType</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>INVOICE</pdfaProperty:description></rdf:li>
<rdf:li rdf:parseType="Resource"><pdfaProperty:name>Version</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The actual version of the Factur-X XML schema</pdfaProperty:description></rdf:li>
<rdf:li rdf:parseType="Resource"><pdfaProperty:name>ConformanceLevel</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>The conformance level of the embedded Factur-X data</pdfaProperty:description></rdf:li>
</rdf:Seq></pdfaSchema:property>
</rdf:li></rdf:Bag></pdfaExtension:schemas>
</rdf:Description>
<rdf:Description rdf:about="" xmlns:fx="urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#"><fx:DocumentType>INVOICE</fx:DocumentType><fx:DocumentFileName>factur-x.xml</fx:DocumentFileName><fx:Version>1.0</fx:Version><fx:ConformanceLevel>EN 16931</fx:ConformanceLevel></rdf:Description>
</rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
  }

  const de = n => Number(n).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const deq = n => Number(n).toLocaleString('de-DE', { maximumFractionDigits: 4 });
  const ddmmyyyy = iso => iso ? iso.split('-').reverse().join('.') : '';

  async function drawInvoice(doc, inv, RB, fonts) {
    const { rgb } = root.PDFLib;
    const W = 595.28, H = 841.89, M = 56;
    let page = doc.addPage([W, H]);
    const reg = fonts.reg, bold = fonts.bold;
    const ink = rgb(0.09, 0.11, 0.13), mute = rgb(0.4, 0.43, 0.46), line = rgb(0.85, 0.86, 0.88), acc = rgb(0.12, 0.3, 0.55);
    const c = RB.compute(inv);
    const s = inv.seller || {}, b = inv.buyer || {};
    const unitName = code => (RB.UNITS.find(u => u[0] === code) || [code, code])[1];
    const txt = (p, t, x, y, o = {}) => p.drawText(String(t == null ? '' : t), { x, y, size: o.size || 9.5, font: o.font || reg, color: o.color || ink });
    const right = (p, t, xr, y, o = {}) => { const f = o.font || reg, sz = o.size || 9.5; txt(p, t, xr - f.widthOfTextAtSize(String(t), sz), y, o); };
    function wrap(t, f, sz, maxW) {
      const words = String(t || '').split(/\s+/); const out = []; let cur = '';
      words.forEach(w => { const tryS = cur ? cur + ' ' + w : w; if (f.widthOfTextAtSize(tryS, sz) > maxW && cur) { out.push(cur); cur = w; } else cur = tryS; });
      if (cur) out.push(cur); return out.length ? out : [''];
    }
    // header
    txt(page, s.name, M, H - M, { font: bold, size: 15 });
    let y = H - M - 16;
    [s.street, [s.zip, s.city].filter(Boolean).join(' '), s.phone && 'Tel. ' + s.phone, s.email].filter(Boolean).forEach(l => { txt(page, l, M, y, { color: mute, size: 9 }); y -= 12; });
    // sender line + recipient
    let ry = H - 175;
    txt(page, [s.name, s.street, [s.zip, s.city].filter(Boolean).join(' ')].filter(Boolean).join(' · '), M, ry + 16, { size: 7, color: mute });
    [b.name, b.street, b.street2, [b.zip, b.city].filter(Boolean).join(' '), (b.country && b.country.toUpperCase() !== 'DE') ? b.country.toUpperCase() : ''].filter(Boolean).forEach(l => { txt(page, l, M, ry, { size: 10.5 }); ry -= 14; });
    // meta box
    const meta = [['Rechnungsnr.', inv.number], ['Rechnungsdatum', ddmmyyyy(inv.date)]];
    if (inv.periodStart && inv.periodEnd) meta.push(['Leistungszeitraum', ddmmyyyy(inv.periodStart) + ' – ' + ddmmyyyy(inv.periodEnd)]);
    else if (inv.deliveryDate) meta.push(['Leistungsdatum', ddmmyyyy(inv.deliveryDate)]);
    if (b.id) meta.push(['Kundennr.', b.id]);
    if (inv.orderRef) meta.push(['Bestellnr.', inv.orderRef]);
    if (inv.buyerRef) meta.push(['Leitweg-ID / Ref.', inv.buyerRef]);
    if (b.vatId) meta.push(['USt-IdNr. Kunde', b.vatId]);
    let my = H - 160;
    meta.forEach(([k, v]) => { txt(page, k, 350, my, { color: mute, size: 9 }); right(page, v, W - M, my, { size: 9 }); my -= 13; });
    // title
    y = Math.min(ry, my) - 34;
    txt(page, inv.type === '381' ? 'Gutschrift' : 'Rechnung', M, y, { font: bold, size: 18, color: acc });
    y -= 18;
    if (inv.note) { wrap(inv.note, reg, 9.5, W - 2 * M).forEach(l => { txt(page, l, M, y); y -= 12; }); y -= 4; }
    // table
    const cols = { pos: M, name: M + 24, qty: 360, price: 450, total: W - M };
    const head = (p, yy) => {
      p.drawRectangle({ x: M, y: yy - 5, width: W - 2 * M, height: 18, color: rgb(0.95, 0.96, 0.97) });
      txt(p, 'Pos.', cols.pos + 2, yy, { font: bold, size: 8.5 }); txt(p, 'Bezeichnung', cols.name, yy, { font: bold, size: 8.5 });
      right(p, 'Menge', cols.qty, yy, { font: bold, size: 8.5 }); right(p, 'Einzelpreis', cols.price, yy, { font: bold, size: 8.5 }); right(p, 'Gesamt (netto)', cols.total, yy, { font: bold, size: 8.5 });
      return yy - 20;
    };
    y = head(page, y);
    const multiTax = new Set(c.lines.map(l => l.tax)).size > 1;
    c.lines.forEach((l, i) => {
      const t = RB.TAX[l.tax] || RB.TAX.S19;
      const nameLines = wrap(l.name + (multiTax ? `  (${t.code === 'S' ? t.rate + ' %' : t.label})` : ''), reg, 9.5, cols.qty - cols.name - 70);
      const descLines = l.desc ? wrap(l.desc, reg, 8.5, cols.qty - cols.name - 70) : [];
      const need = 12 * nameLines.length + 11 * descLines.length + 8;
      if (y - need < 120) { page = doc.addPage([W, H]); y = head(page, H - M); }
      txt(page, String(i + 1), cols.pos + 2, y);
      nameLines.forEach((nl, k) => txt(page, nl, cols.name, y - 12 * k));
      descLines.forEach((dl, k) => txt(page, dl, cols.name, y - 12 * nameLines.length - 11 * k, { size: 8.5, color: mute }));
      right(page, deq(RB.parseNum(l.qty)) + ' ' + unitName(l.unit || 'C62'), cols.qty, y);
      right(page, de(RB.parseNum(l.price)) + ' €', cols.price, y);
      right(page, de(RB.r2(RB.parseNum(l.qty) * RB.parseNum(l.price))) + ' €', cols.total, y);
      y -= need;
      page.drawLine({ start: { x: M, y: y + 10 }, end: { x: W - M, y: y + 10 }, thickness: 0.5, color: line });
      y -= 4;
    });
    // totals
    if (y < 200) { page = doc.addPage([W, H]); y = H - M; }
    y -= 8;
    const tl = [['Summe netto', de(c.lineTotal) + ' €']];
    c.breakdown.forEach(g => tl.push([g.code === 'S' ? `zzgl. ${g.rate} % USt auf ${de(g.basis)} €` : (g.code === 'Z' ? 'USt 0 %' : 'USt'), de(g.tax) + ' €']));
    tl.forEach(([k, v]) => { txt(page, k, 330, y, { color: mute }); right(page, v, W - M, y); y -= 14; });
    page.drawLine({ start: { x: 330, y: y + 8 }, end: { x: W - M, y: y + 8 }, thickness: 0.8, color: ink });
    y -= 4;
    txt(page, 'Gesamtbetrag', 330, y, { font: bold, size: 11 }); right(page, de(c.grand) + ' €', W - M, y, { font: bold, size: 11 });
    y -= 16;
    if (c.prepaid) { txt(page, 'bereits gezahlt', 330, y, { color: mute }); right(page, '-' + de(c.prepaid) + ' €', W - M, y); y -= 14; txt(page, 'Offener Betrag', 330, y, { font: bold }); right(page, de(c.due) + ' €', W - M, y, { font: bold }); y -= 16; }
    y -= 10;
    c.breakdown.filter(g => g.reason).forEach(g => { wrap(g.reason, reg, 9, W - 2 * M).forEach(l => { txt(page, l, M, y, { size: 9 }); y -= 12; }); });
    const pay = [];
    if (inv.terms) pay.push(inv.terms);
    if (inv.dueDate) pay.push(`Bitte überweisen Sie ${de(c.due)} € bis zum ${ddmmyyyy(inv.dueDate)}${s.iban ? '' : '.'}`);
    if (s.iban) pay.push(`${inv.dueDate ? 'auf' : 'Bankverbindung:'} IBAN ${s.iban.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim()}${s.bic ? ', BIC ' + s.bic : ''}. Verwendungszweck: ${inv.paymentRef || inv.number}`);
    pay.forEach(p => { wrap(p, reg, 9, W - 2 * M).forEach(l => { txt(page, l, M, y, { size: 9 }); y -= 12; }); });
    // footer on every page
    const pages = doc.getPages();
    pages.forEach((p, i) => {
      const f = [s.name, s.vatId ? 'USt-IdNr. ' + s.vatId : '', s.taxNo ? 'St.-Nr. ' + s.taxNo : '', s.legalId || ''].filter(Boolean).join(' · ');
      p.drawLine({ start: { x: M, y: 58 }, end: { x: W - M, y: 58 }, thickness: 0.5, color: line });
      wrap(f, reg, 7.5, W - 2 * M - 60).forEach((l, k) => txt(p, l, M, 46 - 10 * k, { size: 7.5, color: mute }));
      right(p, `Seite ${i + 1} von ${pages.length}`, W - M, 46, { size: 7.5, color: mute });
    });
  }

  // base: 'generate' or ArrayBuffer of an existing PDF to keep as the visual
  async function buildZugferd(inv, xml, opts) {
    const { PDFDocument, PDFName, PDFHexString, PDFString, AFRelationship } = root.PDFLib;
    const RB = opts.RB;
    const now = new Date();
    let doc;
    if (opts.basePdf) {
      const src = await PDFDocument.load(opts.basePdf, { ignoreEncryption: false });
      doc = await PDFDocument.create();
      const pages = await doc.copyPages(src, src.getPageIndices());
      pages.forEach(p => doc.addPage(p));
    } else {
      doc = await PDFDocument.create();
      doc.registerFontkit(root.fontkit);
      const reg = await doc.embedFont(opts.fontRegular, { subset: false });
      const bold = await doc.embedFont(opts.fontBold, { subset: false });
      await drawInvoice(doc, inv, RB, { reg, bold });
    }
    const title = `Rechnung ${inv.number}`;
    const author = (inv.seller && inv.seller.name) || '';
    const producer = 'Rechnungsbrücke';
    doc.setTitle(title, { showInWindowTitleBar: true });
    doc.setAuthor(author); doc.setSubject('E-Rechnung (ZUGFeRD / Factur-X EN 16931)');
    doc.setProducer(producer); doc.setCreator(producer);
    doc.setCreationDate(now); doc.setModificationDate(now);
    doc.setLanguage('de-DE');
    await doc.attach(new TextEncoder().encode(xml), 'factur-x.xml', {
      mimeType: 'text/xml', description: 'Factur-X / ZUGFeRD Rechnungsdaten', creationDate: now, modificationDate: now, afRelationship: AFRelationship.Alternative
    });
    // XMP metadata
    const meta = doc.context.stream(new TextEncoder().encode(xmp({ title, author, producer, created: now, modified: now })), { Type: 'Metadata', Subtype: 'XML' });
    doc.catalog.set(PDFName.of('Metadata'), doc.context.register(meta));
    // Output intent with sRGB profile
    if (opts.icc) {
      const icc = doc.context.stream(opts.icc, { N: 3 });
      const iccRef = doc.context.register(icc);
      const oi = doc.context.obj({ Type: 'OutputIntent', S: 'GTS_PDFA1', OutputConditionIdentifier: PDFString.of('sRGB IEC61966-2.1'), Info: PDFString.of('sRGB IEC61966-2.1'), DestOutputProfile: iccRef });
      doc.catalog.set(PDFName.of('OutputIntents'), doc.context.obj([doc.context.register(oi)]));
    }
    doc.catalog.set(PDFName.of('MarkInfo'), doc.context.obj({ Marked: true }));
    // document ID
    const idBytes = new Uint8Array(16); (root.crypto || globalThis.crypto).getRandomValues(idBytes);
    const hex = [...idBytes].map(b => b.toString(16).padStart(2, '0')).join('');
    doc.context.trailerInfo.ID = doc.context.obj([PDFHexString.of(hex), PDFHexString.of(hex)]);
    return doc.save({ useObjectStreams: false, updateFieldAppearances: false });
  }

  async function buildPreviewPdf(inv, opts) {
    const { PDFDocument } = root.PDFLib;
    const doc = await PDFDocument.create();
    doc.registerFontkit(root.fontkit);
    const reg = await doc.embedFont(opts.fontRegular, { subset: false });
    const bold = await doc.embedFont(opts.fontBold, { subset: false });
    await drawInvoice(doc, inv, opts.RB, { reg, bold });
    return doc.save();
  }

  const api = { buildZugferd, buildPreviewPdf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RBPDF = api;
})(typeof window !== 'undefined' ? window : globalThis);
