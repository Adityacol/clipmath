#!/usr/bin/env python3
"""App Store screenshot redesign sample: python3 build.py copymethat.json -> ../../appstore/<slug>/index.html
Frames are live HTML at App Store 6.9" ratio (1290x2796), using the app's own current screenshots (hotlinked)."""
import json, sys, html, os
E = html.escape

def big(u, size='1290x2796bb.png'):
    # ask the store CDN for a sharper version of the same screenshot
    return u.rsplit('/', 1)[0] + '/' + size

def chips(f):
    return ''.join(f'<div class="chip" style="{c.get("style","")}">{E(c["text"])}</div>' for c in f.get('chips', []))

def covers(f):
    return ''.join(f'<div class="cover" style="{c["style"]}">{E(c.get("text",""))}</div>' for c in f.get('covers', []))

def phone(f, b):
    return f'''<div class="frame" style="--hl:{f.get('hl', b['accent'])};background:{f.get('bg', b['bg'])};color:{f.get('ink', b['ink'])}">
  <div class="hd"><div class="h">{f['title']}</div><div class="sub">{E(f.get('sub',''))}</div></div>
  <div class="phone {f.get('tilt','')}" style="aspect-ratio:{b.get('ratio','1242/2208')};{f.get('pstyle','')}"><div class="scr" style="background-image:url({big(f['screen'])});background-position:{f.get('pos','top center')}">{covers(f)}</div></div>
  {chips(f)}
</div>'''

def features(f, b):
    items = ''.join(f'<div class="fi"><span class="dot" style="background:{b["accent"]}"></span><div><b>{E(t)}</b><span>{E(d)}</span></div></div>' for t, d in f['items'])
    return f'''<div class="frame" style="background:{f.get('bg', b['accent'])};color:{f.get('ink', '#fff')}">
  <div class="hd"><div class="h">{f['title']}</div></div>
  <div class="flist" style="color:{b['ink']}">{items}</div>
  <div class="badge"><img src="{b['icon']}" alt=""><div><b>{E(b['name'])}</b><span>{E(f.get('foot',''))}</span></div></div>
</div>'''

KINDS = dict(phone=phone, features=features)

def build(path):
    d = json.load(open(path))
    b = d['brand']
    before = ''.join(f'<img loading="lazy" src="{u}" alt="current screenshot {i+1}">' for i, u in enumerate(d['before']))
    after = ''.join(f'<figure>{KINDS[f["kind"]](f, b)}<figcaption>{E(f["why"])}</figcaption></figure>' for f in d['frames'])
    notes = ''.join(f'<li>{E(n)}</li>' for n in d['notes'])
    css = open(os.path.join(os.path.dirname(__file__), 'page.css')).read().replace('HFONT', b['hfont'])
    out = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>{E(b['name'])} App Store screenshots</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?{b['gfonts']}&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>{css}</style></head><body>
<header><p class="eyebrow">screenshot redesign · spec for {E(b['name'])}</p><h1>{E(d['headline'])}</h1><p>{E(d['intro'])}</p></header>
<section><h2>Now on the App Store</h2><div class="before">{before}</div></section>
<section><h2>Redesigned set</h2><div class="after">{after}</div></section>
<section class="notes"><h2>What changed</h2><ul>{notes}</ul></section>
<footer><p>{d['footer']}</p></footer>
</body></html>'''
    od = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'appstore', d['slug'])
    os.makedirs(od, exist_ok=True)
    open(os.path.join(od, 'index.html'), 'w').write(out)
    print('wrote', os.path.normpath(od))

if __name__ == '__main__':
    for p in sys.argv[1:]: build(p)
