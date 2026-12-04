/* Rechnungsbrücke UI */
(function () {
  'use strict';
  const RB = window.RB, RBPDF = window.RBPDF;
  // Gumroad membership product (filled in once the product exists)
  const GUMROAD_PRODUCT_ID = 'l6h1Eco9_acotwAGq8oJrA==';
  const GUMROAD_URL = 'https://launchmotion.gumroad.com/l/rechnungsbruecke-pro';
  const FREE_PER_MONTH = 3;

  const $ = s => document.querySelector(s);
  const form = $('#form');
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };
  const toast = (t, ms) => { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), ms || 3200); };
  const today = () => new Date().toISOString().slice(0, 10);
  const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const de = n => Number(n || 0).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';

  let lines = [];
  let originalPdf = null;

  // ---------- form <-> object ----------
  function setPath(o, path, v) { const p = path.split('.'); let t = o; while (p.length > 1) { const k = p.shift(); t[k] = t[k] || {}; t = t[k]; } t[p[0]] = v; }
  function getPath(o, path) { return path.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o); }
  function readForm() {
    const inv = { seller: {}, buyer: {} };
    form.querySelectorAll('input[name],textarea[name],select[name]').forEach(el => { if (el.closest('#lines')) return; setPath(inv, el.name, el.value.trim()); });
    inv.lines = lines.map(l => Object.assign({}, l));
    return inv;
  }
  function fill(inv) {
    form.querySelectorAll('input[name],textarea[name],select[name]').forEach(el => {
      if (el.closest('#lines')) return;
      const v = getPath(inv, el.name);
      if (v !== undefined && v !== null) el.value = v;
    });
    if (inv.lines) { lines = inv.lines.map(l => Object.assign({ name: '', qty: '1', unit: 'C62', price: '', tax: 'S19' }, l)); renderLines(); }
    update();
  }

  // ---------- lines ----------
  const taxOptions = Object.entries(RB.TAX).map(([k, t]) => `<option value="${k}">${t.code === 'S' ? t.rate + ' %' : t.label.replace(/ \(.*\)$/, '')}</option>`).join('');
  const unitOptions = RB.UNITS.map(([c, n]) => `<option value="${c}">${n}</option>`).join('');
  function renderLines() {
    const tb = $('#lines tbody'); tb.innerHTML = '';
    if (!lines.length) lines.push({ name: '', qty: '1', unit: 'C62', price: '', tax: defaultTax() });
    lines.forEach((l, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td class="n"><input data-k="name" aria-label="Bezeichnung" placeholder="z. B. Beratung"></td>
        <td><input data-k="qty" inputmode="decimal" aria-label="Menge"></td>
        <td><select data-k="unit" aria-label="Einheit">${unitOptions}</select></td>
        <td><input data-k="price" inputmode="decimal" aria-label="Einzelpreis netto" placeholder="0,00"></td>
        <td class="t"><select data-k="tax" aria-label="Steuer">${taxOptions}</select></td>
        <td class="num" data-net></td>
        <td><button type="button" class="x" title="Position löschen" aria-label="Position löschen">×</button></td>`;
      tr.querySelectorAll('[data-k]').forEach(el => {
        el.value = l[el.dataset.k] == null ? '' : l[el.dataset.k];
        el.addEventListener('input', () => { l[el.dataset.k] = el.value; if (el.dataset.k === 'tax' && lines.length > 1 && i === 0) { } update(); });
        el.addEventListener('change', () => { l[el.dataset.k] = el.value; update(); });
      });
      tr.querySelector('.x').addEventListener('click', () => { lines.splice(i, 1); renderLines(); update(); });
      tb.appendChild(tr);
    });
    updateNets();
  }
  function updateNets() {
    document.querySelectorAll('#lines tbody tr').forEach((tr, i) => {
      const l = lines[i]; if (!l) return;
      const n = RB.parseNum(l.qty) * RB.parseNum(l.price);
      tr.querySelector('[data-net]').textContent = isFinite(n) && l.price !== '' ? de(RB.r2(n)) : '';
    });
  }
  function defaultTax() { return (lines[lines.length - 1] && lines[lines.length - 1].tax) || store.get('rb_tax', 'S19'); }
  $('#addLine').addEventListener('click', () => { lines.push({ name: '', qty: '1', unit: 'C62', price: '', tax: defaultTax() }); renderLines(); const ins = document.querySelectorAll('#lines tbody tr:last-child input'); if (ins[0]) ins[0].focus(); });

  // ---------- validation + totals ----------
  function fmt() { return (document.querySelector('input[name=fmt]:checked') || {}).value || 'zugferd'; }
  function profileFor(f) { return f === 'zugferd' ? 'en16931' : 'xrechnung'; }
  let last = null;
  function update() {
    updateNets();
    const inv = readForm();
    const v = RB.validate(inv, profileFor(fmt()));
    last = { inv, v };
    const t = v.totals;
    let h = `<tr><td>Summe netto</td><td>${de(t.lineTotal)}</td></tr>`;
    t.breakdown.forEach(g => { h += `<tr class="m"><td>${g.code === 'S' ? 'USt ' + g.rate + ' %' : (Object.values(RB.TAX).find(x => x.code === g.code) || {}).label || g.code}</td><td>${de(g.tax)}</td></tr>`; });
    h += `<tr class="g"><td>Gesamt</td><td>${de(t.grand)}</td></tr>`;
    if (t.prepaid) h += `<tr class="m"><td>Offen nach Anzahlung</td><td>${de(t.due)}</td></tr>`;
    if (imported && imported._expectedGross != null && Math.abs(imported._expectedGross - t.grand) > 0.01) h += `<tr class="m"><td colspan="2" style="color:var(--warn);text-align:left">Im PDF steht ${de(imported._expectedGross)}. Bitte Positionen prüfen.</td></tr>`;
    $('#totals').innerHTML = h;
    form.querySelectorAll('.bad').forEach(el => el.classList.remove('bad'));
    const touched = form.dataset.touched === '1';
    const ul = $('#checks'); ul.innerHTML = '';
    if (touched) {
      v.errors.forEach(e => { const el = form.querySelector(`[name="${e.field}"]`); if (el) el.classList.add('bad'); });
      v.errors.slice(0, 8).forEach(e => { const li = document.createElement('li'); li.className = 'e'; li.textContent = e.msg; li.onclick = () => focusField(e.field); ul.appendChild(li); });
      if (v.errors.length > 8) { const li = document.createElement('li'); li.className = 'e'; li.textContent = `… und ${v.errors.length - 8} weitere Punkte`; ul.appendChild(li); }
      v.warnings.slice(0, 3).forEach(e => { const li = document.createElement('li'); li.className = 'w'; li.textContent = e.msg; li.onclick = () => focusField(e.field); ul.appendChild(li); });
      if (!v.errors.length) { const li = document.createElement('li'); li.className = 'ok'; li.textContent = fmt() === 'zugferd' ? 'Alle Pflichtangaben für ZUGFeRD (EN 16931) vorhanden.' : 'Alle Pflichtangaben für XRechnung 3.0 vorhanden.'; ul.appendChild(li); }
    }
    $('#layoutOpt').style.display = originalPdf && fmt() !== 'xrechnung' ? '' : 'none';
    saveDraft();
  }
  function focusField(f) {
    const el = f === 'lines' ? document.querySelector('#lines input') : form.querySelector(`[name="${f}"]`);
    if (!el) return; const det = el.closest('details'); if (det) det.open = true;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => el.focus(), 300);
  }
  let draftT;
  function saveDraft() { clearTimeout(draftT); draftT = setTimeout(() => { const inv = readForm(); store.set('rb_draft', inv); store.set('rb_seller', inv.seller); }, 400); }
  form.addEventListener('input', () => { form.dataset.touched = '1'; update(); });
  document.querySelectorAll('input[name=fmt]').forEach(r => r.addEventListener('change', update));

  // customers datalist autofill
  function renderCustomers() {
    const cs = store.get('rb_customers', []);
    $('#customers').innerHTML = cs.map(c => `<option value="${RB.esc(c.name)}">`).join('');
  }
  form.querySelector('[name="buyer.name"]').addEventListener('change', e => {
    const c = store.get('rb_customers', []).find(x => x.name === e.target.value);
    if (c) { fill({ buyer: c }); toast('Kundendaten übernommen'); }
  });

  // ---------- PDF import ----------
  let pdfjsReady = null;
  function loadPdfjs() {
    if (pdfjsReady) return pdfjsReady;
    pdfjsReady = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = 'vendor/pdf.min.js';
      s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; res(window.pdfjsLib); };
      s.onerror = rej; document.head.appendChild(s);
    });
    return pdfjsReady;
  }
  let imported = null;
  async function importPdf(file) {
    const found = $('#found');
    found.className = 'found show'; found.textContent = 'PDF wird gelesen …';
    try {
      const buf = await file.arrayBuffer();
      originalPdf = buf.slice(0);
      const pdfjs = await loadPdfjs();
      const doc = await pdfjs.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
      const pages = [];
      for (let i = 1; i <= Math.min(doc.numPages, 10); i++) {
        const p = await doc.getPage(i); const vp = p.getViewport({ scale: 1 });
        pages.push({ items: (await p.getTextContent()).items, width: vp.width });
      }
      const ls = RB.linesFromItems(pages);
      if (ls.join('').replace(/\s/g, '').length < 40) {
        found.className = 'found show warn';
        found.textContent = 'In dieser PDF ist kaum Text enthalten (vermutlich ein Scan). Bitte füllen Sie die Felder von Hand aus.';
        originalPdf = null; update(); return;
      }
      const inv = RB.parseText(ls);
      imported = inv;
      // keep the stored seller profile, only fill what is empty, but prefer PDF values when the stored profile is empty
      const saved = store.get('rb_seller', {});
      const seller = Object.assign({}, inv.seller, Object.fromEntries(Object.entries(saved).filter(([, v]) => v)));
      form.querySelectorAll('input[name],textarea[name]').forEach(el => { if (!el.closest('#lines') && !el.name.startsWith('seller.')) el.value = /country$/.test(el.name) ? 'DE' : ''; });
      fill(Object.assign({}, inv, { seller }));
      if (!inv.dueDate && inv.date) { const m = (inv.terms || '').match(/(\d+) Tagen/); form.querySelector('[name=dueDate]').value = addDays(inv.date, m ? +m[1] : 14); if (!inv.terms) form.querySelector('[name=terms]').value = `Zahlbar innerhalb von ${m ? m[1] : 14} Tagen ohne Abzug.`; }
      form.dataset.touched = '1'; update();
      const n = inv._found.length;
      found.className = 'found show' + (n < 5 || inv._linesFallback ? ' warn' : '');
      found.textContent = n ? `Erkannt: ${inv._found.join(', ')}.` + (inv._linesFallback ? ' Die Positionen konnten wir nicht einzeln lesen und haben eine Sammelposition angelegt. Bitte prüfen.' : ' Bitte kurz prüfen und Fehlendes ergänzen.') : 'Wir konnten nur wenig erkennen. Bitte ergänzen Sie die Felder.';
    } catch (e) {
      console.error(e); originalPdf = null;
      found.className = 'found show warn';
      found.textContent = /password|encrypt/i.test(String(e && (e.name + e.message))) ? 'Diese PDF ist passwortgeschützt. Bitte eine ungeschützte Version verwenden.' : 'Die PDF konnte nicht gelesen werden. Bitte füllen Sie die Felder von Hand aus.';
    }
  }
  const drop = $('#drop'), fileIn = $('#file');
  drop.addEventListener('click', () => fileIn.click());
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileIn.click(); } });
  fileIn.addEventListener('change', () => { if (fileIn.files[0]) importPdf(fileIn.files[0]); fileIn.value = ''; });
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) importPdf(f); });
  window.addEventListener('dragover', e => e.preventDefault());
  window.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files[0]; if (f && /pdf/i.test(f.type + f.name)) importPdf(f); });

  $('#blank').addEventListener('click', () => { focusField('number'); });
  $('#sample').addEventListener('click', () => {
    originalPdf = null; imported = null;
    fill({
      number: 'RE-2026-0142', date: today(), deliveryDate: today(), dueDate: addDays(today(), 14), terms: 'Zahlbar innerhalb von 14 Tagen ohne Abzug.', buyerRef: '', orderRef: 'PO-7781', note: 'Vielen Dank für Ihren Auftrag.',
      seller: { name: 'Muster Haustechnik GmbH', street: 'Hauptstraße 12', zip: '10115', city: 'Berlin', country: 'DE', vatId: 'DE123456789', taxNo: '27/123/45678', contact: 'Anna Muster', phone: '+49 30 1234567', email: 'rechnung@muster-haustechnik.de', iban: 'DE89 3704 0044 0532 0130 00', bic: 'COBADEFFXXX', legalId: 'HRB 12345 B' },
      buyer: { name: 'Beispiel AG', id: 'K-1001', street: 'Ringstraße 5', zip: '80331', city: 'München', country: 'DE', email: 'eingang@beispiel.de', vatId: 'DE987654321' },
      lines: [{ name: 'Wartung Heizungsanlage', qty: '3,5', unit: 'HUR', price: '78,50', tax: 'S19' }, { name: 'Dichtungssatz und Filter', qty: '2', unit: 'C62', price: '12,90', tax: 'S19' }]
    });
    form.dataset.touched = '1'; update();
    $('#found').className = 'found show'; $('#found').textContent = 'Beispieldaten geladen. Ihre eigenen Firmendaten überschreiben Sie einfach.';
  });
  $('#reset').addEventListener('click', () => {
    const seller = readForm().seller;
    originalPdf = null; imported = null;
    form.reset();
    lines = [];
    fill({ seller, date: today(), number: nextNumber(), dueDate: addDays(today(), 14), terms: 'Zahlbar innerhalb von 14 Tagen ohne Abzug.', lines: [] });
    form.dataset.touched = '0'; update();
    $('#found').className = 'found';
    window.scrollTo({ top: $('#app').offsetTop - 10, behavior: 'smooth' });
  });

  function nextNumber() {
    const lastNo = store.get('rb_lastno', '');
    if (!lastNo) return '';
    const m = lastNo.match(/^(.*?)(\d+)(\D*)$/);
    if (!m) return '';
    return m[1] + String(Number(m[2]) + 1).padStart(m[2].length, '0') + m[3];
  }

  // ---------- quota + license ----------
  const monthKey = () => new Date().toISOString().slice(0, 7);
  function used() { const q = store.get('rb_quota', {}); return q.m === monthKey() ? q.n : 0; }
  function bump() { store.set('rb_quota', { m: monthKey(), n: used() + 1 }); }
  function isPro() { const k = store.get('rb_license', null); return !!(k && k.ok); }
  function renderQuota() {
    const pro = isPro();
    $('#proBadge').style.display = pro ? 'block' : 'none';
    $('#unlock').style.display = pro ? 'none' : '';
    $('#quota').textContent = pro ? '' : `${Math.max(0, FREE_PER_MONTH - used())} von ${FREE_PER_MONTH} kostenlosen E-Rechnungen diesen Monat übrig`;
  }
  async function verify(key, silent) {
    if (!GUMROAD_PRODUCT_ID) { if (!silent) $('#keyMsg').textContent = 'Pro startet in Kürze. Bitte versuchen Sie es später noch einmal.'; return false; }
    $('#keyMsg').textContent = silent ? '' : 'Prüfe Lizenz …';
    try {
      const r = await fetch('https://api.gumroad.com/v2/licenses/verify', { method: 'POST', body: new URLSearchParams({ product_id: GUMROAD_PRODUCT_ID, license_key: key, increment_uses_count: 'false' }) });
      const j = await r.json();
      const p = j.purchase || {};
      const active = j.success && !p.refunded && !p.chargebacked && !p.subscription_ended_at && !p.subscription_failed_at;
      if (active) { store.set('rb_license', { key, ok: true, t: Date.now() }); if (!silent) { $('#keyMsg').textContent = 'Pro ist aktiv. Danke!'; toast('Pro freigeschaltet'); } }
      else if (j.success) { store.set('rb_license', { key, ok: false, t: Date.now() }); $('#keyMsg').textContent = 'Dieses Abo ist beendet. Bitte erneuern Sie es bei Gumroad.'; }
      else if (!silent) $('#keyMsg').textContent = 'Der Schlüssel wurde nicht gefunden. Bitte prüfen Sie die Eingabe.';
      renderQuota(); return active;
    } catch (e) { if (!silent) $('#keyMsg').textContent = 'Keine Verbindung zu Gumroad. Bitte später erneut versuchen.'; return isPro(); }
  }
  $('#keyBtn').addEventListener('click', () => { const k = $('#key').value.trim(); if (k) verify(k, false); });
  (function recheck() { const l = store.get('rb_license', null); if (l && l.key && Date.now() - (l.t || 0) > 3 * 864e5) verify(l.key, true); })();
  if (GUMROAD_URL) { ['#buyMonthly', '#buyYearly'].forEach(s => { $(s).href = GUMROAD_URL + (s === '#buyYearly' ? '?recurrence=yearly' : ''); }); $('#buyBtn').href = GUMROAD_URL; $('#buyBtn').target = '_blank'; }
  else { ['#buyMonthly', '#buyYearly'].forEach(s => { $(s).textContent = 'Startet in Kürze'; $(s).removeAttribute('href'); $(s).setAttribute('aria-disabled', 'true'); }); }

  // ---------- output ----------
  let assets = null;
  async function getAssets() {
    if (assets) return assets;
    const get = async u => new Uint8Array(await (await fetch(u)).arrayBuffer());
    const [r, b, i] = await Promise.all([get('vendor/Roboto-Regular.ttf'), get('vendor/Roboto-Bold.ttf'), get('vendor/sRGB.icc')]);
    assets = { fontRegular: r, fontBold: b, icc: i }; return assets;
  }
  function save(data, name, type) {
    const blob = new Blob([data], { type }); const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const safe = s => String(s || 'Rechnung').replace(/[^\w.\-]+/g, '_').slice(0, 60);

  $('#download').addEventListener('click', async () => {
    form.dataset.touched = '1'; update();
    const f = fmt();
    const inv = readForm();
    const vx = RB.validate(inv, f === 'zugferd' ? 'en16931' : 'xrechnung');
    if (vx.errors.length) { toast('Bitte zuerst die rot markierten Angaben ergänzen.'); focusField(vx.errors[0].field); return; }
    if (!isPro() && used() >= FREE_PER_MONTH) {
      toast('Ihre 3 kostenlosen E-Rechnungen für diesen Monat sind aufgebraucht.', 4500);
      document.getElementById('preise').scrollIntoView({ behavior: 'smooth' }); return;
    }
    const btn = $('#download'); btn.disabled = true; btn.textContent = 'Wird erstellt …';
    try {
      const base = 'E-Rechnung_' + safe(inv.number);
      if (f === 'xrechnung' || f === 'both') save(RB.toCII(inv, 'xrechnung'), base + '_XRechnung.xml', 'application/xml');
      if (f === 'zugferd' || f === 'both') {
        const a = await getAssets();
        const useOrig = originalPdf && $('#keepLayout').checked;
        let bytes;
        try { bytes = await RBPDF.buildZugferd(inv, RB.toCII(inv, 'en16931'), Object.assign({ RB, basePdf: useOrig ? originalPdf.slice(0) : null }, a)); }
        catch (e) { console.warn('original layout failed, using generated layout', e); bytes = await RBPDF.buildZugferd(inv, RB.toCII(inv, 'en16931'), Object.assign({ RB }, a)); if (useOrig) toast('Ihr Original-PDF ließ sich nicht verwenden. Wir haben ein neues Layout erzeugt.', 5000); }
        save(bytes, base + '_ZUGFeRD.pdf', 'application/pdf');
      }
      if (!isPro()) bump();
      store.set('rb_lastno', inv.number);
      store.set('rb_seller', inv.seller);
      if (inv.buyer.name) { const cs = store.get('rb_customers', []).filter(c => c.name !== inv.buyer.name); cs.unshift(inv.buyer); store.set('rb_customers', cs.slice(0, 200)); renderCustomers(); }
      if (inv.lines[0]) store.set('rb_tax', inv.lines[0].tax);
      renderQuota();
      toast('E-Rechnung erstellt. Sie finden sie in Ihren Downloads.');
    } catch (e) { console.error(e); toast('Da ist etwas schiefgelaufen: ' + (e.message || e)); }
    finally { btn.disabled = false; btn.textContent = 'E-Rechnung erstellen'; }
  });

  $('#preview').addEventListener('click', async () => {
    const inv = readForm();
    try {
      const a = await getAssets();
      const bytes = await RBPDF.buildPreviewPdf(inv, Object.assign({ RB }, a));
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const w = window.open(url, '_blank'); if (!w) save(bytes, 'Vorschau.pdf', 'application/pdf');
    } catch (e) { console.error(e); toast('Vorschau nicht möglich: ' + (e.message || e)); }
  });

  // ---------- countdown ----------
  (function () {
    const d = Math.ceil((new Date('2027-01-01T00:00:00+01:00') - new Date()) / 864e5);
    if (d > 0) $('#countdown').textContent = `Noch ${d} Tage bis zum 1. Januar 2027.`;
  })();

  // ---------- init ----------
  const draft = store.get('rb_draft', null);
  if (draft && (draft.number || (draft.lines || []).some(l => l.name))) { fill(draft); }
  else fill({ seller: store.get('rb_seller', {}), date: today(), dueDate: addDays(today(), 14), terms: 'Zahlbar innerhalb von 14 Tagen ohne Abzug.', number: nextNumber(), lines: [] });
  form.dataset.touched = draft ? '1' : '0';
  renderCustomers(); renderQuota(); update();
})();
