import { Actor, log } from 'apify';

const API = 'https://hn.algolia.com/api/v1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
    for (let i = 0; i < 5; i++) {
        try {
            const res = await fetch(url, { headers: { 'user-agent': 'apify-hn-jobs/1.0' } });
            if (res.ok) return await res.json();
            if (res.status < 500 && res.status !== 429) throw new Error(`HTTP ${res.status} ${url}`);
        } catch (e) { if (i === 4) throw e; }
        await sleep(1000 * 2 ** i);
    }
    throw new Error(`Failed ${url}`);
}

const ENT = { '&#x27;': "'", '&quot;': '"', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&#x2F;': '/', '&nbsp;': ' ' };
function htmlToText(html = '') {
    return html.replace(/<p>/g, '\n\n').replace(/<br\s*\/?>/g, '\n')
        .replace(/<a [^>]*href="([^"]+)"[^>]*>[^<]*<\/a>/g, (_, h) => h.replace(/&#x2F;/g, '/').replace(/&amp;/g, '&'))
        .replace(/<[^>]+>/g, '').replace(/&#x27;|&quot;|&amp;|&lt;|&gt;|&#x2F;|&nbsp;/g, (m) => ENT[m]).trim();
}

const THREAD = {
    whoIsHiring: 'Ask HN: Who is hiring?',
    seekingFreelancer: 'Ask HN: Freelancer? Seeking freelancer?',
    whoWantsToBeHired: 'Ask HN: Who wants to be hired?',
};

function parseJob(text) {
    const first = text.split('\n')[0];
    const parts = first.split(/\s*[|•·]\s*/).map((s) => s.trim()).filter(Boolean);
    const lower = text.toLowerCase();
    const salaryRe = /[$€£]\s?\d{2,3}(?:[.,]\d+)?\s?[kK](?:\s?(?:-|–|—|to)\s?[$€£]?\s?\d{2,3}(?:[.,]\d+)?\s?[kK])?|[$€£]\s?\d{2,3},\d{3}(?:\s?(?:-|–|—|to)\s?[$€£]?\s?\d{2,3},\d{3})?|\d{2,3}\s?[kK]\s?(?:-|–)\s?\d{2,3}\s?[kK]\s?(?:USD|EUR|GBP|CAD)?|[$€£]\s?\d{2,3}(?:\s?(?:-|–)\s?[$€£]?\d{2,3})?\s?\/\s?h(?:ou)?r/;
    const salary = (text.match(salaryRe) || [null])[0];
    const emails = [...new Set((text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []).map((e) => e.replace(/\.$/, '')))];
    const urls = [...new Set(text.match(/https?:\/\/[^\s)\]]+/g) || [])];
    const roleRe = /engineer|developer|designer|manager|scientist|\blead\b|head of|director|analyst|founding|intern|devops|\bsre\b|architect|researcher|product|marketing|sales|recruit|roles?\b|positions?\b|cto|vp\b/i;
    const locRe = /remote|onsite|on-site|in-office|hybrid|\b(?:USA?|UK|EU|Europe|EMEA|APAC|NYC|SF|Bay Area|London|Berlin|Toronto|Paris|Amsterdam|Canada|India|Singapore|Worldwide|Global)\b/i;
    const rolePart = parts.slice(1).find((p) => roleRe.test(p)) || null;
    const locParts = parts.slice(1).filter((p) => p !== rolePart && (locRe.test(p) || /,\s?[A-Z]{2}\b/.test(p)) && p.length < 120);
    const typeMatch = first.match(/full[- ]?time|part[- ]?time|contract(?:or)?|freelance|internship/i);
    let remote = false;
    if (/\bremote\b/i.test(first)) remote = /hybrid/i.test(first) && !/remote\s*\(|fully remote|remote ok|or remote/i.test(first) ? 'hybrid' : true;
    else if (/hybrid/i.test(first)) remote = 'hybrid';
    if (/no remote|not remote|onsite only/i.test(lower)) remote = false;
    return {
        company: parts.length > 1 ? parts[0].replace(/\(.*?\)/, '').trim() : null,
        role: rolePart, location: locParts.join(' | ') || null, remote,
        employmentType: typeMatch ? typeMatch[0].toLowerCase().replace(' ', '-') : null,
        visa: /\bvisa\b/i.test(text) ? !/no visa|cannot sponsor|can't sponsor|unable to sponsor/i.test(text) : null,
        salary, emails, urls, headline: first.slice(0, 300),
    };
}

await Actor.init();
const input = (await Actor.getInput()) || {};
const { mode = 'whoIsHiring', months = 1, keywords = [], remoteOnly = false, location, maxItems = 500, since, minPoints, sortByDate = true } = input;
const kw = keywords.map((k) => k.toLowerCase().trim()).filter(Boolean);
let count = 0; let stop = false;
async function save(item) {
    const res = await Actor.pushData(item, 'result'); count++;
    if (res?.eventChargeLimitReached || count >= maxItems) stop = true;
}

if (THREAD[mode]) {
    const r = await get(`${API}/search_by_date?tags=story,author_whoishiring&hitsPerPage=60`);
    const threads = r.hits.filter((h) => h.title?.startsWith(THREAD[mode])).slice(0, months);
    if (!threads.length) throw new Error('Could not find the monthly thread.');
    for (const t of threads) {
        if (stop) break;
        log.info(`Reading "${t.title}"`);
        const item = await get(`${API}/items/${t.objectID}`);
        for (const c of item.children || []) {
            if (stop) break;
            if (!c.text || !c.author) continue;
            const text = htmlToText(c.text);
            const lower = text.toLowerCase();
            if (kw.length && !kw.some((k) => lower.includes(k))) continue;
            const base = { thread: t.title, url: `https://news.ycombinator.com/item?id=${c.id}`, id: c.id, author: c.author, createdAt: c.created_at, text };
            if (mode === 'whoIsHiring') {
                const job = parseJob(text);
                if (remoteOnly && job.remote === false) continue;
                if (location && !lower.includes(location.toLowerCase())) continue;
                await save({ type: 'job', ...job, ...base });
            } else {
                const kind = mode === 'seekingFreelancer' ? (/^\s*seeking work/i.test(text) ? 'freelancer' : /^\s*seeking freelancer/i.test(text) ? 'client' : 'other') : 'candidate';
                const p = parseJob(text);
                if (remoteOnly && !/remote/i.test(text)) continue;
                if (location && !lower.includes(location.toLowerCase())) continue;
                await save({ type: kind, location: (text.match(/location:\s*([^\n]+)/i) || [])[1] || null, remote: /remote:\s*yes|\bremote\b/i.test(text), technologies: (text.match(/technologies:\s*([^\n]+)/i) || [])[1] || null, emails: p.emails, urls: p.urls, headline: p.headline, ...base });
            }
        }
    }
} else {
    const tag = mode === 'searchStories' ? 'story' : 'comment';
    const ep = sortByDate ? 'search_by_date' : 'search';
    const numeric = [];
    if (since) numeric.push(`created_at_i>=${Math.floor(new Date(since).getTime() / 1000)}`);
    if (minPoints) numeric.push(`points>=${minPoints}`);
    for (const q of kw.length ? kw : ['']) {
        let page = 0; let fromQ = 0;
        while (!stop) {
            const qs = new URLSearchParams({ query: q, tags: tag, hitsPerPage: '100', page: String(page) });
            if (numeric.length) qs.set('numericFilters', numeric.join(','));
            const r = await get(`${API}/${ep}?${qs}`);
            for (const h of r.hits) {
                if (stop) break;
                await save({
                    type: tag, query: q, id: h.objectID, title: h.title || null, url: h.url || null,
                    hnUrl: `https://news.ycombinator.com/item?id=${h.objectID}`, author: h.author, points: h.points ?? null,
                    numComments: h.num_comments ?? null, createdAt: h.created_at,
                    text: h.story_text || h.comment_text ? htmlToText(h.story_text || h.comment_text) : null,
                    storyId: h.story_id ?? null, storyTitle: h.story_title ?? null,
                });
                fromQ++;
            }
            page++;
            if (page >= r.nbPages || !r.hits.length) break;
        }
        log.info(`"${q}": ${fromQ} results`);
    }
}
log.info(`Done, ${count} results.`);
await Actor.exit();
