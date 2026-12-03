#!/usr/bin/env python3
"""Build a spec ad board page: python3 build.py golde.json  ->  ../../ads/<slug>/index.html
Ads are live HTML using the brand's own product photos (hotlinked from their store CDN)."""
import json, sys, html, os
E = html.escape

def img(u, w=1200):
    return f"{u}?width={w}" if "cdn.shopify.com" in u else u

def ad_quote(a, b):
    return f'''<div class="ad" style="background:{b['bg']};color:{b['ink']}">
  <div class="ph" style="inset:0 0 38% 0;background-image:url({img(a['photo'])});background-position:{a.get('pos','center')}"></div>
  <div class="band" style="background:{b['bg']}">
    <div class="stars" style="color:{b['ink']}">★★★★★</div>
    <div class="h q">“{E(a['quote'])}”</div>
    <div class="m">— {E(a['source'])}</div>
  </div>
  <div class="logo" style="color:{a.get('logo_ink', b['bg'])}">{E(b['name'])}</div>
</div>'''

def ad_versus(a, b):
    L, R = a['left'], a['right']
    rows = ''.join(f'<div class="vr"><span>{E(x)}</span><span>{E(y)}</span></div>' for x, y in a['rows'])
    return f'''<div class="ad" style="background:{b['bg']};color:{b['ink']}">
  <div class="h vt">{E(a['title'])}</div>
  <div class="vs">
    <div class="vc"><div class="ph2" style="background-image:url({img(L['photo'],700)});{L.get('style','')}"></div><div class="m vl">{E(L['label'])}</div></div>
    <div class="vc"><div class="ph2" style="background-image:url({img(R['photo'],700)})"></div><div class="m vl" style="background:{b['ink']};color:{b['bg']}">{E(R['label'])}</div></div>
  </div>
  <div class="vrows m">{rows}</div>
  <div class="logo sm" style="color:{b['ink']}">{E(b['name'])}</div>
</div>'''

def ad_hook(a, b):
    lines = ''.join(f'<div>{l}</div>' for l in a['lines'])  # lines may hold <em>
    return f'''<div class="ad" style="color:#fff">
  <div class="ph" style="inset:0;background-image:url({img(a['photo'])});background-position:{a.get('pos','center')}"></div>
  <div class="shade"></div>
  <div class="hook h">{lines}</div>
  <div class="cta m" style="background:{b['bg']};color:{b['ink']}">{E(a['cta'])}</div>
  <div class="logo" style="color:#fff">{E(b['name'])}</div>
</div>'''

def ad_callouts(a, b):
    pts = '<div class="fg">' + ''.join(f'<div class="co m" style="border-color:{b["ink"]}">{E(p)}</div>' for p in a['points']) + '</div>'
    return f'''<div class="ad" style="background:{a.get('bg', b['bg2'])};color:{b['ink']}">
  <div class="h ct">{a['title']}</div>
  <div class="ph" style="top:21%;left:6cqw;right:6cqw;height:42%;border-radius:2cqw;background-image:url({img(a['photo'])});background-position:{a.get('pos','center')}"></div>
  {pts}
  <div class="price m" style="background:{b['ink']};color:{b['bg']}">{E(a['price'])}</div>
</div>'''

def ad_notes(a, b):
    items = ''.join(f'<div class="ni">{E(x)}</div>' for x in a['items'])
    return f'''<div class="ad" style="color:#111">
  <div class="ph" style="inset:0;background-image:url({img(a['photo'])});background-position:{a.get('pos','center')}"></div>
  <div class="notes"><div class="nh">{E(a['title'])}</div>{items}</div>
  <div class="logo sm" style="color:#fff">{E(b['name'])}</div>
</div>'''

def ad_offer(a, b):
    return f'''<div class="ad" style="background:{b['accent']};color:{b['ink']}">
  <div class="ph" style="inset:6% 6% 30% 6%;border-radius:2cqw;background-image:url({img(a['photo'])});background-position:{a.get('pos','center')}"></div>
  <div class="tag m" style="background:{b['ink']};color:{b['bg']}">{E(a['tag'])}</div>
  <div class="of"><div class="h">{a['title']}</div><div class="m">{E(a['sub'])}</div></div>
</div>'''

KINDS = dict(quote=ad_quote, versus=ad_versus, hook=ad_hook, callouts=ad_callouts, notes=ad_notes, offer=ad_offer)

def story(s, b):
    shots = ''.join(f'<div class="ss" style="background-image:url({img(u,900)});animation-delay:{i*s["beat"]}s"></div>' for i, u in enumerate(s['photos']))
    words = ''.join(f'<div class="sw h" style="animation-delay:{i*s["beat"]+0.25}s">{w}</div>' for i, w in enumerate(s['lines']))
    total = s['beat'] * len(s['photos'])
    p = 100 / len(s['photos'])
    kf = (f"<style>@keyframes shot{{0%{{opacity:0;transform:scale(1.14)}}3%{{opacity:1}}{p:.2f}%{{opacity:1;transform:scale(1.02)}}{p+3:.2f}%{{opacity:0;transform:scale(1)}}100%{{opacity:0}}}}"
          f"@keyframes word{{0%{{opacity:0;transform:translateY(6cqw)}}2%{{opacity:1;transform:none}}{p-3:.2f}%{{opacity:1;transform:none}}{p:.2f}%{{opacity:0}}100%{{opacity:0}}}}</style>")
    return kf + f'''<div class="story" style="--t:{total}s;--n:{len(s['photos'])};color:#fff">
  {shots}<div class="shade"></div>{words}
  <div class="logo" style="color:#fff">{E(b['name'])}</div>
  <div class="scta m" style="background:{b['bg']};color:{b['ink']};animation-delay:{total-s['beat']}s">{E(s['cta'])}</div>
</div>'''

def build(path):
    d = json.load(open(path))
    b = d['brand']
    cards = ''
    for a in d['ads']:
        cards += f'''<figure class="card">{KINDS[a['kind']](a, b)}
<figcaption><b>{E(a['name'])}</b><span>{E(a['why'])}</span><p class="pt">Primary text: {E(a['text'])}</p></figcaption></figure>'''
    st = story(d['story'], b)
    css = open(os.path.join(os.path.dirname(__file__), 'board.css')).read()
    css = css.replace('HFONT', b['hfont']).replace('MFONT', b['mfont'])
    out = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>{E(b['name'])} ad ideas</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?{b['gfonts']}&family=Inter:wght@400;600&display=swap" rel="stylesheet">
<style>{css}</style></head><body>
<header><p class="eyebrow">spec work for {E(b['name'])}</p><h1>{E(d['headline'])}</h1>
<p>{E(d['intro'])}</p></header>
<main class="grid">{cards}</main>
<section class="storywrap"><div class="storybox">{st}</div><div class="storytext"><b>{E(d['story']['name'])}</b><p>{E(d['story']['why'])}</p></div></section>
<footer><p>{E(d['footer'])}</p></footer>
</body></html>'''
    slug = d['slug']
    od = os.path.join(os.path.dirname(__file__), '..', '..', 'ads', slug)
    os.makedirs(od, exist_ok=True)
    open(os.path.join(od, 'index.html'), 'w').write(out)
    print('wrote', os.path.normpath(od))

if __name__ == '__main__':
    for p in sys.argv[1:]: build(p)
