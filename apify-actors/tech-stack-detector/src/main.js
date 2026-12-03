import { Actor, log } from 'apify';
import { SIGS } from './signatures.js';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const SOCIAL = { instagram: /instagram\.com\/[\w.]+/i, facebook: /facebook\.com\/[\w.-]+/i, linkedin: /linkedin\.com\/(?:company|in)\/[\w-]+/i, x: /(?:twitter|x)\.com\/\w+/i, tiktok: /tiktok\.com\/@[\w.]+/i, youtube: /youtube\.com\/(?:@|c\/|channel\/|user\/)[\w-]+/i, pinterest: /pinterest\.[a-z.]+\/[\w-]+/i };
const BAD_EMAIL = /\.(png|jpe?g|gif|svg|webp|css|js)$|example\.|sentry|wixpress|@2x|domain\.com|email\.com|yourname|u003e/i;

function normalize(u) {
    u = u.trim(); if (!u) return null;
    if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
    try { return new URL(u).toString(); } catch { return null; }
}

async function fetchPage(url, timeoutSecs) {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), timeoutSecs * 1000);
    try {
        const res = await fetch(url, { redirect: 'follow', signal: ctrl.signal, headers: { 'user-agent': UA, accept: 'text/html,*/*', 'accept-language': 'en-US,en;q=0.9' } });
        const reader = res.body?.getReader(); let html = ''; const dec = new TextDecoder(); let bytes = 0;
        if (reader) { while (true) { const { done, value } = await reader.read(); if (done) break; bytes += value.length; html += dec.decode(value, { stream: true }); if (bytes > 3_000_000) { ctrl.abort(); break; } } }
        return { status: res.status, finalUrl: res.url, headers: Object.fromEntries(res.headers), html };
    } finally { clearTimeout(t); }
}

function detect(html, headers) {
    const generator = (html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']generator["']/i) || [])[1] || '';
    const found = [];
    for (const [name, category, s] of SIGS) {
        let hit = false;
        if (s.html && s.html.test(html)) hit = true;
        if (!hit && s.meta && s.meta.test(generator)) hit = true;
        if (!hit && s.header) { const v = headers[s.header[0]]; if (v && s.header[1].test(v)) hit = true; }
        if (hit) found.push({ name, category });
    }
    return { found, generator };
}

function contacts(html) {
    const emails = [...new Set([...(html.match(/mailto:([^"'?>\s]+)/gi) || []).map((m) => decodeURIComponent(m.slice(7))), ...(html.match(/\b[\w.+-]+@[\w-]+\.[a-z]{2,}(?:\.[a-z]{2,})?\b/gi) || [])].map((e) => e.toLowerCase()).filter((e) => !BAD_EMAIL.test(e)))].slice(0, 15);
    const socials = {};
    for (const [k, re] of Object.entries(SOCIAL)) { const m = html.match(new RegExp(`https?://(?:www\\.)?${re.source}`, 'i')); if (m && !/sharer|share\?|intent\/|plugins|\/tr\b|dialog/.test(m[0])) socials[k] = m[0]; }
    const phone = (html.match(/tel:([+\d\s().-]{7,20})/i) || [])[1]?.trim() || null;
    return { emails, socials, phone };
}

await Actor.init();
const input = (await Actor.getInput()) || {};
const { urls = [], onlyMatching = [], extractContacts = true, checkContactPage = false, concurrency = 20, timeoutSecs = 15 } = input;
const want = onlyMatching.map((s) => s.toLowerCase().trim()).filter(Boolean);
const queue = [...new Set(urls.map(normalize).filter(Boolean))];
log.info(`Checking ${queue.length} websites`);
let done = 0; let stop = false;

async function worker() {
    while (queue.length && !stop) {
        const url = queue.shift();
        const domain = new URL(url).hostname.replace(/^www\./, '');
        let page;
        try { page = await fetchPage(url, timeoutSecs); } catch (e) {
            try { page = await fetchPage(url.replace('https://', 'http://'), timeoutSecs); } catch {
                if (!want.length) await Actor.pushData({ domain, url, status: 'error', error: e.name === 'AbortError' ? 'timeout' : e.message, technologies: [], technologyNames: [] });
                continue;
            }
        }
        const { found, generator } = detect(page.html, page.headers);
        const names = found.map((f) => f.name);
        if (want.length && !names.some((n) => want.some((w) => n.toLowerCase().includes(w)))) { done++; continue; }
        let c = extractContacts ? contacts(page.html) : {};
        if (extractContacts && checkContactPage && !c.emails?.length) {
            try { const cp = await fetchPage(new URL('/contact', page.finalUrl).toString(), timeoutSecs); if (cp.status < 400) { const c2 = contacts(cp.html); c = { emails: c2.emails, socials: { ...c2.socials, ...c.socials }, phone: c.phone || c2.phone }; } } catch { /* ignore */ }
        }
        const byCat = (cat) => found.filter((f) => f.category === cat).map((f) => f.name);
        const item = {
            domain, url, finalUrl: page.finalUrl, status: page.status,
            title: (page.html.match(/<title[^>]*>([^<]{0,300})/i) || [])[1]?.trim() || null,
            description: (page.html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{0,500})/i) || [])[1] || null,
            language: (page.html.match(/<html[^>]+lang=["']([\w-]+)/i) || [])[1] || null,
            generator: generator || null,
            cms: byCat('CMS')[0] || null, ecommerce: byCat('Ecommerce')[0] || null,
            technologyNames: names, technologies: found, technologyCount: found.length,
            ...(extractContacts ? c : {}),
            checkedAt: new Date().toISOString(),
        };
        const res = await Actor.pushData(item, 'website');
        if (res?.eventChargeLimitReached) stop = true;
        done++; if (done % 100 === 0) log.info(`${done} done`);
    }
}
await Promise.all(Array.from({ length: Math.min(concurrency, queue.length || 1) }, worker));
log.info(`Finished. ${done} websites processed.`);
await Actor.exit();
