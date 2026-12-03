import { Actor, log } from 'apify';

const APIS = ['https://api.bsky.app/xrpc/', 'https://public.api.bsky.app/xrpc/'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function xrpc(method, params) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    let lastErr;
    for (let attempt = 0; attempt < 5; attempt++) {
        for (const base of APIS) {
            try {
                const res = await fetch(`${base}${method}?${qs}`, { headers: { 'user-agent': 'apify-bluesky-search/1.0' } });
                if (res.status === 429 || res.status >= 500) { lastErr = new Error(`HTTP ${res.status}`); continue; }
                const body = await res.json();
                if (!res.ok) { lastErr = new Error(`${res.status} ${body.message || body.error}`); if (res.status === 400) throw lastErr; continue; }
                return body;
            } catch (e) { lastErr = e; if (String(e.message).startsWith('400')) throw e; }
        }
        await sleep(1000 * 2 ** attempt);
    }
    throw lastErr;
}

const postUrl = (p) => `https://bsky.app/profile/${p.author.handle}/post/${p.uri.split('/').pop()}`;

function mapPost(p, query) {
    const r = p.record || {};
    const embed = p.embed || {};
    const images = (embed.images || embed.media?.images || []).map((i) => i.fullsize);
    const ext = embed.external || embed.media?.external;
    return {
        type: 'post', query, url: postUrl(p), uri: p.uri, text: r.text,
        createdAt: r.createdAt, langs: r.langs,
        authorHandle: p.author.handle, authorName: p.author.displayName, authorDid: p.author.did, authorAvatar: p.author.avatar,
        likeCount: p.likeCount, repostCount: p.repostCount, replyCount: p.replyCount, quoteCount: p.quoteCount,
        isReply: Boolean(r.reply), replyTo: r.reply?.parent?.uri ?? null,
        hashtags: (r.facets || []).flatMap((f) => f.features).filter((f) => f.tag).map((f) => f.tag),
        links: (r.facets || []).flatMap((f) => f.features).filter((f) => f.uri).map((f) => f.uri),
        mentions: (r.facets || []).flatMap((f) => f.features).filter((f) => f.did).map((f) => f.did),
        images, externalLink: ext ? { url: ext.uri, title: ext.title, description: ext.description } : null,
    };
}

function mapUser(a, query) {
    return {
        type: 'user', query, url: `https://bsky.app/profile/${a.handle}`, handle: a.handle, displayName: a.displayName,
        did: a.did, description: a.description, avatar: a.avatar, followersCount: a.followersCount,
        followsCount: a.followsCount, postsCount: a.postsCount, createdAt: a.createdAt, indexedAt: a.indexedAt,
    };
}

const toIso = (d, end) => (d ? new Date(d.length <= 10 ? `${d}T00:00:00Z` : d).toISOString() : undefined);
const cleanHandle = (s) => s.trim().replace(/^https?:\/\/bsky\.app\/profile\//, '').replace(/\/.*$/, '').replace(/^@/, '');

await Actor.init();
const input = (await Actor.getInput()) || {};
const { mode = 'posts', queries = [], maxItems = 100, sort = 'latest', since, until, lang, author, includeReplies = false } = input;
if (!queries.length) throw new Error('Add at least one search term or handle.');

let stop = false;
async function save(item) {
    const res = await Actor.pushData(item, 'result');
    if (res?.eventChargeLimitReached) { log.info('Max charge reached, stopping.'); stop = true; }
}

for (const raw of queries) {
    if (stop) break;
    const q = raw.trim();
    let cursor; let count = 0;
    const profile = mode === 'users' ? null : (mode === 'authorFeed' ? await xrpc('app.bsky.actor.getProfile', { actor: cleanHandle(q) }).catch((e) => { log.warning(`Profile ${q}: ${e.message}`); return null; }) : null);
    if (mode === 'authorFeed' && !profile) continue;
    if (profile) await save({ ...mapUser(profile, q), type: 'profile' });
    while (!stop && count < maxItems) {
        const limit = Math.min(100, maxItems - count);
        let items = []; let next;
        if (mode === 'posts') {
            const r = await xrpc('app.bsky.feed.searchPosts', { q, limit, cursor, sort, since: toIso(since), until: toIso(until), lang, author: author ? cleanHandle(author) : undefined });
            items = (r.posts || []).map((p) => mapPost(p, q)); next = r.cursor;
        } else if (mode === 'users') {
            const r = await xrpc('app.bsky.actor.searchActors', { q, limit, cursor });
            items = (r.actors || []).map((a) => mapUser(a, q)); next = r.cursor;
        } else {
            const r = await xrpc('app.bsky.feed.getAuthorFeed', { actor: profile.did, limit, cursor, filter: includeReplies ? 'posts_with_replies' : 'posts_no_replies' });
            items = (r.feed || []).map((f) => ({ ...mapPost(f.post, q), isRepost: f.reason?.$type?.includes('Repost') || false }));
            if (since || until) items = items.filter((i) => (!since || i.createdAt >= toIso(since)) && (!until || i.createdAt < toIso(until)));
            next = r.cursor;
        }
        for (const it of items) { if (stop || count >= maxItems) break; await save(it); count++; }
        log.info(`"${q}": ${count} results`);
        if (!next || !items.length) break;
        cursor = next;
    }
}
await Actor.exit();
