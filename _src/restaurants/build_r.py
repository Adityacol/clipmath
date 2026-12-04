#!/usr/bin/env python3
"""Restaurant/cafe concept previews -> ./sites/<slug>/index.html. Data in data.py (DATA list).
Hosted hidden at adityacol.github.io/clipmath/r/<slug>/ (noindex)."""
import html, os, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from data import DATA
e = html.escape

def page(d):
    t = d["theme"]
    tel = (d.get("phone") or "").replace(" ", "")
    sms = d.get("sms", tel)
    mail = d.get("email", "")
    via = f"Opens an email to {mail} with your details filled in." if mail else f"Opens a text to {d.get('phone','')} with your details filled in."
    go = f"'mailto:{mail}?subject='+encodeURIComponent('Table booking request')+'&body='+encodeURIComponent(m)" if mail else f"'sms:{sms}?&body='+encodeURIComponent(m)"
    callbox = (f'<h3>Prefer to call?</h3><p>We pick up during opening hours.</p><p><a href="tel:{tel}"><b>{e(d["phone"])}</b></a></p>' if tel else f'<h3>Drop in</h3><p>Walk-ins always welcome. For groups, send a request and we\'ll get back to you.</p><p><a href="mailto:{e(mail)}">{e(mail)}</a></p>')
    callbtn = f'<a class="btn gh" href="tel:{tel}">Call</a>' if tel else f'<a class="btn gh" href="mailto:{e(mail)}">Email</a>' 
    menu = "".join(
        f'<div class="mg"><h3>{e(g)}</h3><ul>' +
        "".join(f'<li><div><span class="n">{e(n)}</span>' + (f'<span class="ds">{e(ds)}</span>' if ds else "") +
                f'</div><span class="p">{e(p)}</span></li>' for n, ds, p in items) + "</ul></div>"
        for g, items in d["menu"])
    hrs = "".join(f"<tr><td>{dd}</td><td>{e(h)}</td></tr>" for dd, h in d["hours"])
    revs = "".join(f'<figure class="rev"><div class="st">★★★★★</div><blockquote>“{e(x)}”</blockquote><figcaption>{e(a)}</figcaption></figure>' for a, x in d.get("reviews", []))
    hl = "".join(f'<div class="hl"><b>{e(a)}</b><span>{e(b)}</span></div>' for a, b in d["highlights"])
    maps = "https://www.google.com/maps/search/?api=1&query=" + urllib.parse.quote(d["name"] + ", " + d["address"])
    social = " · ".join(f'<a href="{e(u)}" target="_blank" rel="noopener">{e(l)}</a>' for l, u in d.get("social", []))
    hero_img = f'<div class="himg" style="background-image:url(\'{e(d["hero"])}\')"></div>' if d.get("hero") else f'<div class="himg ph"><span>{e(d["emoji"])}</span></div>'
    revsec = f'<section id="reviews"><div class="w"><h2>What people say</h2><div class="revs">{revs}</div></div></section>' if revs else ""
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(d['name'])} · {e(d['area'])}</title>
<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family={t['fonts']}&display=swap" rel="stylesheet">
<style>
:root{{--bg:{t['bg']};--fg:{t['fg']};--mu:{t['muted']};--card:{t['card']};--ac:{t['accent']};--afg:{t['afg']};--hd:{t['head']};--bd:{t['body']}}}
*{{box-sizing:border-box;margin:0;padding:0}}html{{scroll-behavior:smooth}}
body{{background:var(--bg);color:var(--fg);font-family:var(--bd);line-height:1.6;-webkit-font-smoothing:antialiased}}
a{{color:inherit}}.w{{max-width:1100px;margin:0 auto;padding:0 20px}}
.concept{{background:var(--fg);color:var(--bg);font-size:12.5px;text-align:center;padding:7px 16px}}
nav{{position:sticky;top:0;z-index:10;background:color-mix(in srgb,var(--bg) 90%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid color-mix(in srgb,var(--fg) 10%,transparent)}}
nav .w{{display:flex;align-items:center;justify-content:space-between;height:62px;gap:16px}}
.logo{{font-family:var(--hd);font-size:23px;text-decoration:none;font-weight:600}}
.lk{{display:flex;gap:22px;font-size:14px}}.lk a{{text-decoration:none;color:var(--mu)}}.lk a:hover{{color:var(--fg)}}
.btn{{display:inline-block;background:var(--ac);color:var(--afg);text-decoration:none;font-weight:600;padding:12px 22px;border-radius:999px;font-size:15px;border:0;cursor:pointer;font-family:inherit;transition:transform .15s}}
.btn:hover{{transform:translateY(-2px)}}.btn.gh{{background:transparent;color:var(--fg);border:1px solid color-mix(in srgb,var(--fg) 25%,transparent)}}
.hero{{display:grid;grid-template-columns:1.1fr 1fr;gap:44px;align-items:center;padding:60px 20px 70px}}
.eb{{color:var(--ac);font-weight:600;font-size:13px;letter-spacing:.12em;text-transform:uppercase;margin-bottom:14px}}
h1{{font-family:var(--hd);font-weight:600;font-size:clamp(40px,6.2vw,76px);line-height:1;margin-bottom:18px}}
.sub{{color:var(--mu);font-size:18px;max-width:30em;margin-bottom:26px}}
.cta{{display:flex;gap:12px;flex-wrap:wrap}}
.open{{margin-top:22px;font-size:14px;color:var(--mu)}}.open b{{color:var(--fg)}}
.himg{{aspect-ratio:4/5;border-radius:28px;background:var(--card) center/cover}}
.himg.ph{{display:grid;place-items:center;background:radial-gradient(circle at 30% 20%,color-mix(in srgb,var(--ac) 35%,var(--card)),var(--card) 70%)}}.himg.ph span{{font-size:120px}}
.hls{{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;padding-bottom:70px}}
.hl{{background:var(--card);border-radius:18px;padding:22px}}.hl b{{display:block;font-family:var(--hd);font-size:20px;margin-bottom:4px}}.hl span{{color:var(--mu);font-size:15px}}
section{{padding:76px 0;border-top:1px solid color-mix(in srgb,var(--fg) 8%,transparent)}}
h2{{font-family:var(--hd);font-weight:600;font-size:clamp(30px,4vw,46px);line-height:1.1;margin-bottom:10px}}
.ld{{color:var(--mu);margin-bottom:36px;max-width:38em}}
.menu{{columns:2 340px;column-gap:24px}}
.mg{{break-inside:avoid;background:var(--card);border-radius:20px;padding:26px;margin-bottom:24px}}
.mg h3{{font-family:var(--hd);font-size:22px;margin-bottom:10px;font-weight:600;color:var(--ac)}}
.mg li{{list-style:none;display:flex;justify-content:space-between;gap:18px;padding:11px 0;border-bottom:1px dashed color-mix(in srgb,var(--fg) 15%,transparent)}}.mg li:last-child{{border:0}}
.mg .n{{font-weight:600;display:block}}.mg .ds{{display:block;color:var(--mu);font-size:14px}}.mg .p{{font-weight:600;white-space:nowrap}}
.revs{{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;margin-top:28px}}
.rev{{background:var(--card);border-radius:20px;padding:24px;display:flex;flex-direction:column;gap:10px}}.st{{color:var(--ac);letter-spacing:2px}}.rev figcaption{{color:var(--mu);font-size:14px;margin-top:auto}}
.book{{display:grid;grid-template-columns:1fr 1fr;gap:24px}}
.box{{background:var(--card);border-radius:20px;padding:28px}}.box h3{{font-family:var(--hd);font-size:22px;margin-bottom:14px;font-weight:600}}
form{{display:grid;grid-template-columns:1fr 1fr;gap:12px}}
label{{font-size:13px;color:var(--mu);display:flex;flex-direction:column;gap:4px}}label.f{{grid-column:1/-1}}
input,select{{font:inherit;padding:11px 12px;border-radius:12px;border:1px solid color-mix(in srgb,var(--fg) 18%,transparent);background:var(--bg);color:var(--fg)}}
form .btn{{grid-column:1/-1;margin-top:6px}}.note{{font-size:13px;color:var(--mu);grid-column:1/-1}}
table{{width:100%;border-collapse:collapse}}td{{padding:8px 0;border-bottom:1px dashed color-mix(in srgb,var(--fg) 14%,transparent)}}td:last-child{{text-align:right}}
.box p{{margin-bottom:10px}}
footer{{padding:30px 0 48px;color:var(--mu);font-size:13px;text-align:center;border-top:1px solid color-mix(in srgb,var(--fg) 8%,transparent)}}
.mbar{{display:none}}
@media(max-width:820px){{.lk{{display:none}}.hero,.book{{grid-template-columns:1fr}}.hero{{padding:22px 20px 44px;gap:26px}}.himg{{aspect-ratio:4/3;order:-1}}
.hls,.revs{{grid-template-columns:1fr}}section{{padding:54px 0}}form{{grid-template-columns:1fr}}
.mbar{{display:flex;position:fixed;bottom:0;left:0;right:0;gap:10px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:var(--bg);border-top:1px solid color-mix(in srgb,var(--fg) 12%,transparent);z-index:20}}.mbar a{{flex:1;text-align:center}}footer{{padding-bottom:100px}}}}
</style></head><body>
<div class="concept">Concept preview made for {e(d['name'])}. Not an official site.</div>
<nav><div class="w"><a class="logo" href="#top">{e(d['name'])}</a><div class="lk"><a href="#menu">Menu</a><a href="#book">Book</a><a href="#visit">Hours & location</a></div>
<a class="btn" href="#book">Book a table</a></div></nav>
<main id="top">
<div class="w hero"><div><div class="eb">{e(d['tag'])}</div><h1>{d['headline']}</h1><p class="sub">{e(d['sub'])}</p>
<div class="cta"><a class="btn" href="#menu">See the menu</a><a class="btn gh" href="#book">Book a table</a></div>
<p class="open" id="openNow"></p></div>{hero_img}</div>
<div class="w hls">{hl}</div>
<section id="menu"><div class="w"><h2>Menu</h2><p class="ld">{e(d['menu_note'])}</p><div class="menu">{menu}</div></div></section>
{revsec}
<section id="book"><div class="w"><h2>Book a table</h2><p class="ld">Send a booking request and we'll confirm. Big group or a party? Just say so in the note.</p>
<div class="book"><div class="box"><form id="bf">
<label>Name<input name="n" required></label><label>Guests<select name="g">{''.join(f'<option>{i}</option>' for i in range(1,13))}</select></label>
<label>Date<input type="date" name="d" required></label><label>Time<input type="time" name="t" required></label>
<label class="f">Note (optional)<input name="x" placeholder="Birthday, high chair, dietary needs..."></label>
<button class="btn" type="submit">Send booking request</button><p class="note">{e(via)}</p></form></div>
<div class="box">{callbox}<p class="note" style="margin-top:14px">{e(d.get('book_note',''))}</p></div></div></div></section>
<section id="visit"><div class="w"><h2>Hours & location</h2><p class="ld">{e(d['address'])}</p>
<div class="book"><div class="box"><h3>Opening hours</h3><table>{hrs}</table></div>
<div class="box"><h3>Find us</h3><p>{e(d['address'])}</p><p>{e(d.get('parking',''))}</p><p>{f'<a href="tel:{tel}">{e(d["phone"])}</a>' if tel else ''}</p><p>{social}</p>
<div class="cta" style="margin-top:16px"><a class="btn" href="{e(maps)}" target="_blank" rel="noopener">Get directions</a>{callbtn}</div></div></div></div></section>
</main>
<footer><div class="w">© {e(d['name'])} · Concept preview. Menu, hours and details are from public listings and may be out of date.</div></footer>
<div class="mbar"><a class="btn" href="#book">Book</a>{callbtn}</div>
<script>
document.getElementById('bf').addEventListener('submit',function(ev){{ev.preventDefault();var f=ev.target;
var m='Hi, booking request from the website: '+f.n.value+', '+f.g.value+' people, '+f.d.value+' at '+f.t.value+(f.x.value?'. Note: '+f.x.value:'');
location.href={go};}});
(function(){{var H={d['hours_js']};var n=new Date(new Date().toLocaleString('en-US',{{timeZone:'{d['tz']}'}}));var h=H[n.getDay()];var el=document.getElementById('openNow');
if(!h){{el.innerHTML='<b>Closed today</b>';return}}var m=n.getHours()*60+n.getMinutes();var f=function(x){{return x>=1440?'midnight':Math.floor(x/60)+':'+String(x%60).padStart(2,'0')}};
el.innerHTML=(m>=h[0]&&m<h[1])?'<b>Open now</b> until '+f(h[1]):'<b>Closed now</b> · today '+f(h[0])+' to '+f(h[1]);}})();
</script></body></html>"""

if __name__ == "__main__":
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sites")
    for d in DATA:
        p = os.path.join(out, d["slug"]); os.makedirs(p, exist_ok=True)
        open(os.path.join(p, "index.html"), "w").write(page(d))
    open(os.path.join(out, "index.html"), "w").write("<!doctype html><meta name=robots content=noindex><title>Previews</title><p>Nothing here.</p>")
    print("built", len(DATA))
