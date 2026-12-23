#!/usr/bin/env python3
"""Builds the Northcut static site into ./site. Edit CONFIG then run: python3 build.py"""
import json, os, html, datetime

CONFIG = {
    "name": "Northcut",
    "tagline": "Free calculators for video editors and creators",
    "base_url": os.environ.get("BASE_URL", "https://adityacol.github.io/clipmath"),
    "adsense_client": os.environ.get("ADSENSE_CLIENT", ""),   # e.g. ca-pub-1234567890123456 (leave empty until approved)
    "ga_id": os.environ.get("GA_ID", ""),                     # optional Google Analytics 4 id
    "store_url": "https://launchmotion.gumroad.com",
    "contact_email": os.environ.get("CONTACT_EMAIL", ""),
    "amazon_tag": os.environ.get("AMAZON_TAG", ""),           # Amazon Associates tracking id, e.g. clipmath-20 (empty = plain links)
}
TODAY = datetime.date.today().isoformat()
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "site")

CSS = """
:root{--bg:#fafaf7;--card:#fff;--ink:#16181d;--mute:#5b6270;--line:#e4e4de;--acc:#e8572a;--acc2:#1f6feb}
@media (prefers-color-scheme:dark){:root{--bg:#111316;--card:#191c21;--ink:#eceef2;--mute:#9aa1ad;--line:#2a2e35;--acc:#ff7a4d;--acc2:#58a6ff}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
a{color:var(--acc2)}header,footer{border-bottom:1px solid var(--line)}footer{border-top:1px solid var(--line);border-bottom:0;margin-top:48px;color:var(--mute);font-size:14px}
.wrap{max-width:860px;margin:0 auto;padding:0 16px}.bar{display:flex;align-items:center;justify-content:space-between;height:60px}
.logo{font-weight:800;font-size:20px;color:var(--ink);text-decoration:none}.logo span{color:var(--acc)}
nav a{margin-left:16px;color:var(--mute);text-decoration:none;font-size:15px}
h1{font-size:clamp(26px,5vw,36px);line-height:1.2;margin:28px 0 8px}h2{margin-top:36px;font-size:22px}
.lead{color:var(--mute);font-size:18px;margin:0 0 20px}
.tool{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px;margin:16px 0}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
label{display:block;font-size:14px;color:var(--mute);margin-bottom:4px}
input,select,textarea{width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);font:inherit}
textarea{min-height:160px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:14px}
button{background:var(--acc);color:#fff;border:0;border-radius:10px;padding:11px 18px;font:inherit;font-weight:600;cursor:pointer;margin-top:12px}
button.sec{background:transparent;color:var(--ink);border:1px solid var(--line)}
.out{margin-top:16px;padding:16px;border-radius:12px;background:var(--bg);border:1px dashed var(--line);font-size:18px}
.out b{font-size:26px;color:var(--acc)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin:20px 0}
.card{display:block;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;text-decoration:none;color:var(--ink)}
.card:hover{border-color:var(--acc)}.card h3{margin:0 0 4px;font-size:17px}.card p{margin:0;color:var(--mute);font-size:14px}
.ad{margin:24px 0;min-height:100px;display:flex;align-items:center;justify-content:center}
.ad.empty{border:1px dashed var(--line);border-radius:12px;color:var(--mute);font-size:12px}
.promo{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--acc);border-radius:12px;padding:16px;margin:28px 0}
.promo p{margin:4px 0}details{border-bottom:1px solid var(--line);padding:10px 0}summary{cursor:pointer;font-weight:600}
table{display:block;max-width:100%;overflow-x:auto;border-collapse:collapse;font-size:15px}th,td{text-align:left;padding:8px;border-bottom:1px solid var(--line)}
.crumbs{font-size:14px;color:var(--mute);margin-top:16px}.crumbs a{color:var(--mute)}
"""

def ad_slot(slot_name):
    if CONFIG["adsense_client"]:
        return (f'<div class="ad"><ins class="adsbygoogle" style="display:block;width:100%" data-ad-client="{CONFIG["adsense_client"]}" '
                f'data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({{}});</script></div>')
    return f'<!-- ad slot: {slot_name} -->'

def promo(kind):
    s = CONFIG["store_url"]
    if kind == "biz":
        return f'''<div class="promo"><p><b>Freelance editor?</b> Get the contract, revision policy and quote templates that stop scope creep, plus a client and invoice tracker.</p>
<p><a href="{s}" rel="noopener" target="_blank">See the templates on Gumroad →</a></p></div>'''
    return f'''<div class="promo"><p><b>Need launch videos faster?</b> Ready-made motion templates and editor workflow packs from $9.99.</p>
<p><a href="{s}" rel="noopener" target="_blank">Browse the store →</a></p></div>'''

def page(path, title, desc, body, schema=None, crumbs=None):
    url = CONFIG["base_url"].rstrip("/") + "/" + path.replace("index.html", "")
    head_extra = ""
    if CONFIG["adsense_client"]:
        head_extra += f'<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client={CONFIG["adsense_client"]}" crossorigin="anonymous"></script>\n'
    if CONFIG["ga_id"]:
        head_extra += f'<script async src="https://www.googletagmanager.com/gtag/js?id={CONFIG["ga_id"]}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments)}}gtag("js",new Date());gtag("config","{CONFIG["ga_id"]}");</script>\n'
    schemas = schema or []
    if crumbs:
        schemas = schemas + [{"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": CONFIG["base_url"] + "/"},
            {"@type": "ListItem", "position": 2, "name": crumbs, "item": url}]}]
    sch = "".join(f'<script type="application/ld+json">{json.dumps(s)}</script>' for s in schemas)
    depth = path.count("/")
    root = "../" * depth if depth else "./"
    crumb_html = f'<div class="crumbs"><a href="{root}">Home</a> › {html.escape(crumbs)}</div>' if crumbs else ""
    doc = f'''<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)}</title><meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{url}"><meta name="robots" content="index,follow"><meta name="google-site-verification" content="5Rrgk1FXsKtMBaziN7wGIIT_TaT6aooLo5CkNRYBJQ0">
<meta property="og:title" content="{html.escape(title)}"><meta property="og:description" content="{html.escape(desc)}">
<meta property="og:type" content="website"><meta property="og:url" content="{url}"><meta name="twitter:card" content="summary">
<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 rx=%2220%22 fill=%22%23e8572a%22/><text x=%2250%22 y=%2268%22 font-size=%2256%22 text-anchor=%22middle%22 fill=%22white%22 font-family=%22Arial%22 font-weight=%22bold%22>N</text></svg>">
<style>{CSS}</style>
{head_extra}{sch}</head><body>
<header><div class="wrap bar"><a class="logo" href="{root}">North<span>cut</span></a>
<nav><a href="{root}#tools">Tools</a><a href="{root}about/">About</a><a href="{root}northcut/">Studio</a></nav></div></header>
<main class="wrap">{crumb_html}{body}</main>
<footer><div class="wrap" style="padding:20px 16px">
<p>{CONFIG["name"]}: {CONFIG["tagline"]}. Everything runs in your browser, nothing is uploaded.</p>
<p><a href="{root}about/">About</a> · <a href="{root}privacy/">Privacy policy</a> · <a href="{root}terms/">Terms</a> · <a href="{root}contact/">Contact</a></p>
<p>© {datetime.date.today().year} {CONFIG["name"]} · <a href="https://adityacol.github.io/clipmath/northcut/">Northcut Studio</a> makes launch videos and websites</p></div></footer></body></html>'''
    full = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, "w").write(doc)
    return url

# ---------------- Tools ----------------
# each: slug, title (SEO), h1, short, desc, ui (html), js, about (html paragraphs), faq [(q,a)], promo kind, related slugs
TOOLS = []
def tool(**k): TOOLS.append(k)

tool(slug="video-file-size-calculator", short="Video file size",
 title="Video File Size Calculator (Bitrate × Duration) | Northcut",
 h1="Video File Size Calculator",
 desc="Work out how big a video file will be from its bitrate and length. Supports Mbps, kbps, audio bitrate and hours/minutes/seconds.",
 ui='''<div class="row"><div><label>Video bitrate</label><input id="vb" type="number" value="10" step="any"></div>
<div><label>Unit</label><select id="vu"><option value="1000">Mbps</option><option value="1">kbps</option></select></div>
<div><label>Audio bitrate (kbps)</label><input id="ab" type="number" value="320"></div></div>
<div class="row" style="margin-top:12px"><div><label>Hours</label><input id="h" type="number" value="0"></div>
<div><label>Minutes</label><input id="m" type="number" value="10"></div><div><label>Seconds</label><input id="s" type="number" value="0"></div></div>
<button onclick="calc()">Calculate size</button><div class="out" id="out"></div>''',
 js='''function calc(){const kb=(+vb.value*+vu.value)+(+ab.value);const sec=(+h.value)*3600+(+m.value)*60+(+s.value);
const bytes=kb*1000*sec/8;const mb=bytes/1e6,gb=bytes/1e9;
out.innerHTML=`Estimated file size: <b>${gb>=1?gb.toFixed(2)+' GB':mb.toFixed(1)+' MB'}</b><br><small>${mb.toFixed(1)} MB · ${(bytes/1048576).toFixed(1)} MiB · total bitrate ${(kb/1000).toFixed(2)} Mbps</small>`}calc();''',
 about='''<p>File size is simply <b>bitrate × duration</b>. A 10 Mbps video with 320 kbps audio that runs 10 minutes is about 774 MB. Divide bits by 8 to get bytes, which is what your drive and upload forms show.</p>
<p>Use this before you export to check a file will fit an upload limit (WhatsApp, email, a client's Drive) or to plan storage for a shoot. Real files can be a little smaller with variable bitrate (VBR) encoding, because quiet or static scenes use fewer bits.</p>
<h2>Typical bitrates</h2><table><tr><th>Use</th><th>Resolution</th><th>Bitrate</th></tr>
<tr><td>Instagram / TikTok upload</td><td>1080×1920</td><td>8–15 Mbps</td></tr><tr><td>YouTube 1080p</td><td>1920×1080</td><td>8–12 Mbps</td></tr>
<tr><td>YouTube 4K</td><td>3840×2160</td><td>35–45 Mbps</td></tr><tr><td>Client review link</td><td>1080p</td><td>4–6 Mbps</td></tr></table>''',
 faq=[("How do I calculate video file size?","Multiply the total bitrate (video + audio) in bits per second by the length in seconds, then divide by 8 to get bytes. Divide by 1,000,000 for MB."),
      ("Why is my exported file a different size?","Most exports use variable bitrate, so the encoder spends fewer bits on simple scenes. The calculator gives the size at the average bitrate."),
      ("What is the difference between MB and MiB?","MB is 1,000,000 bytes, MiB is 1,048,576 bytes. Windows shows MiB but labels it MB, so files look about 5% smaller there.")],
 promo="video", related=["bitrate-calculator","aspect-ratio-calculator","social-video-specs"])

tool(slug="bitrate-calculator", short="Bitrate for a target size",
 title="Bitrate Calculator: Fit a Video Under a File Size Limit | Northcut",
 h1="Bitrate Calculator for a Target File Size",
 desc="Find the video bitrate you need to export a video under a size limit like 25 MB, 100 MB or 2 GB. Includes audio and a safety margin.",
 ui='''<div class="row"><div><label>Target size</label><input id="ts" type="number" value="100" step="any"></div>
<div><label>Unit</label><select id="tu"><option value="1">MB</option><option value="1000">GB</option></select></div>
<div><label>Audio bitrate (kbps)</label><input id="ab" type="number" value="128"></div></div>
<div class="row" style="margin-top:12px"><div><label>Minutes</label><input id="m" type="number" value="3"></div><div><label>Seconds</label><input id="s" type="number" value="0"></div>
<div><label>Safety margin %</label><input id="sm" type="number" value="5"></div></div>
<button onclick="calc()">Get bitrate</button><div class="out" id="out"></div>''',
 js='''function calc(){const mb=+ts.value*+tu.value*(1-(+sm.value)/100);const sec=(+m.value)*60+(+s.value);if(!sec){out.textContent='Enter a duration';return}
const totalKbps=mb*8000/sec;const v=totalKbps-(+ab.value);
out.innerHTML=v<=0?'That size is too small for this length, even for the audio. Lower the audio bitrate or shorten the video.':`Set video bitrate to <b>${v>=1000?(v/1000).toFixed(2)+' Mbps':Math.floor(v)+' kbps'}</b><br><small>Total ${(totalKbps/1000).toFixed(2)} Mbps incl. ${ab.value} kbps audio. Use constant bitrate (CBR) or 2-pass to stay under the limit.</small>`}calc();''',
 about='''<p>When a platform caps uploads (Discord 10 MB or 25 MB, email around 25 MB, WhatsApp 100 MB), the question is: what bitrate do I export at? Bitrate = size in bits ÷ duration in seconds. Subtract your audio bitrate and you have the video bitrate.</p>
<p>The safety margin covers container overhead (MP4 headers, metadata) and encoders that overshoot. 3–5% is usually enough. In Premiere, Resolve or HandBrake set the result as the target bitrate and choose 2-pass encoding for the best quality at that size.</p>''',
 faq=[("What bitrate do I need for a 25 MB video?","Divide 200,000 kilobits (25 MB × 8,000) by the length in seconds. For a 60-second clip that is about 3,300 kbps total, so roughly 3,170 kbps video with 128 kbps audio, before a safety margin."),
      ("Will a lower bitrate look bad?","Below about 2.5 Mbps, 1080p footage with lots of motion gets blocky. Drop the resolution to 720p if the bitrate you need is very low."),
      ("Should I use CBR or VBR?","For a hard size limit, use CBR or 2-pass VBR. 1-pass VBR can overshoot the target.")],
 promo="video", related=["video-file-size-calculator","social-video-specs","timecode-calculator"])

tool(slug="aspect-ratio-calculator", short="Aspect ratio & resize",
 title="Aspect Ratio Calculator: 16:9, 9:16, 4:5, 1:1 Resize | Northcut",
 h1="Aspect Ratio Calculator",
 desc="Find the aspect ratio of any resolution, or resize width and height while keeping the ratio. Presets for 16:9, 9:16 Reels, 4:5 and 1:1.",
 ui='''<div class="row"><div><label>Preset</label><select id="pr" onchange="preset()"><option value="">Custom</option><option>16:9</option><option>9:16</option><option>4:5</option><option>1:1</option><option>4:3</option><option>21:9</option><option>2.39:1</option></select></div>
<div><label>Ratio W</label><input id="rw" type="number" value="16" step="any" oninput="fromW()"></div><div><label>Ratio H</label><input id="rh" type="number" value="9" step="any" oninput="fromW()"></div></div>
<div class="row" style="margin-top:12px"><div><label>Width (px)</label><input id="w" type="number" value="1920" oninput="fromW()"></div><div><label>Height (px)</label><input id="hh" type="number" value="1080" oninput="fromH()"></div></div>
<button class="sec" onclick="detect()">Detect ratio from width × height</button><div class="out" id="out"></div>''',
 js='''function g(a,b){return b?g(b,a%b):a}function show(){const W=+w.value,H=+hh.value;const d=g(W,H)||1;out.innerHTML=`<b>${W} × ${H}</b><br><small>Ratio ${W/d}:${H/d} · ${(W/H).toFixed(4)} · ${W%2||H%2?'Odd number: many codecs need even dimensions':'Even dimensions, codec-safe'}</small>`}
function preset(){if(!pr.value)return;const p=pr.value.split(':');rw.value=p[0];rh.value=p[1];fromW()}
function fromW(){hh.value=Math.round(+w.value*+rh.value/+rw.value);show()}function fromH(){w.value=Math.round(+hh.value*+rw.value/+rh.value);show()}
function detect(){const d=g(+w.value,+hh.value);rw.value=+w.value/d;rh.value=+hh.value/d;pr.value='';show()}show();''',
 about='''<p>Aspect ratio is width divided by height. To resize without stretching, keep the ratio fixed: new height = new width × ratio H ÷ ratio W.</p>
<h2>Common ratios for video</h2><table><tr><th>Ratio</th><th>Used for</th><th>Common size</th></tr>
<tr><td>16:9</td><td>YouTube, TV, landscape</td><td>1920×1080, 3840×2160</td></tr><tr><td>9:16</td><td>Reels, TikTok, Shorts, Stories</td><td>1080×1920</td></tr>
<tr><td>4:5</td><td>Instagram feed portrait</td><td>1080×1350</td></tr><tr><td>1:1</td><td>Square feed posts, ads</td><td>1080×1080</td></tr>
<tr><td>2.39:1</td><td>Cinematic widescreen</td><td>1920×804</td></tr></table>''',
 faq=[("What size is 9:16?","1080 × 1920 pixels is the standard 9:16 size for Reels, TikTok and YouTube Shorts. 720 × 1280 also works for smaller files."),
      ("How do I find the aspect ratio of a resolution?","Divide width and height by their greatest common divisor. 1920 and 1080 share 120, which gives 16:9."),
      ("Why does my encoder reject my size?","H.264 and H.265 usually need even width and height. Round to the nearest even number.")],
 promo="video", related=["social-video-specs","video-file-size-calculator","frame-rate-converter"])

tool(slug="timecode-calculator", short="Timecode add / subtract",
 title="Timecode Calculator: Add & Subtract SMPTE Timecode | Northcut",
 h1="Timecode Calculator",
 desc="Add or subtract timecodes (HH:MM:SS:FF) at 23.976, 24, 25, 29.97, 30, 50 or 60 fps. Get total frames and duration.",
 ui='''<div class="row"><div><label>Timecode A</label><input id="a" value="00:01:30:12"></div><div><label>Operation</label><select id="op"><option value="1">+ add</option><option value="-1">− subtract</option></select></div>
<div><label>Timecode B</label><input id="b" value="00:00:45:20"></div><div><label>Frame rate</label><select id="fps"><option>23.976</option><option selected>24</option><option>25</option><option>29.97</option><option>30</option><option>50</option><option>59.94</option><option>60</option></select></div></div>
<button onclick="calc()">Calculate</button><div class="out" id="out"></div>''',
 js='''function base(){return Math.round(+fps.value)}function toF(t){const p=t.trim().split(/[:;.]/).map(Number);while(p.length<4)p.unshift(0);const [H,M,S,F]=p;return ((H*60+M)*60+S)*base()+F}
function toTC(f){const n=base(),neg=f<0;f=Math.abs(f);const F=f%n,s=Math.floor(f/n);const pad=x=>String(x).padStart(2,'0');return (neg?'-':'')+[Math.floor(s/3600),Math.floor(s/60)%60,s%60,F].map(pad).join(':')}
function calc(){const r=toF(a.value)+(+op.value)*toF(b.value);out.innerHTML=`<b>${toTC(r)}</b><br><small>${r} frames · ${(r/+fps.value).toFixed(3)} seconds of real time at ${fps.value} fps (non-drop-frame)</small>`}calc();''',
 about='''<p>Timecode counts hours, minutes, seconds and frames (HH:MM:SS:FF). To add or subtract, the calculator converts both to a frame count at your frame rate, does the maths, and converts back.</p>
<p>For 23.976, 29.97 and 59.94 fps the timecode counts as if it were 24, 30 or 60 fps (non-drop-frame), which is how most editors label it. Real time runs about 0.1% slower, which the seconds figure shows.</p>''',
 faq=[("How do I add two timecodes?","Convert each to total frames (hours×3600 + minutes×60 + seconds, times fps, plus frames), add them, and convert back by dividing by the frame rate."),
      ("What is drop-frame timecode?","At 29.97 fps, drop-frame skips frame numbers 00 and 01 every minute except each tenth minute, so timecode matches clock time. This tool uses non-drop-frame."),
      ("Can I paste timecode with semicolons?","Yes. Colons, semicolons and dots all work as separators.")],
 promo="biz", related=["frame-rate-converter","script-to-video-length","video-file-size-calculator"])

tool(slug="frame-rate-converter", short="Frames ↔ time & fps",
 title="Frames to Seconds Converter & Frame Rate Calculator | Northcut",
 h1="Frames to Time Converter",
 desc="Convert a frame count to seconds and timecode, or seconds to frames, at any frame rate. See how a clip's length changes when you conform 24 to 25 fps.",
 ui='''<div class="row"><div><label>Frames</label><input id="fr" type="number" value="240" oninput="f2s()"></div><div><label>Seconds</label><input id="sec" type="number" step="any" oninput="s2f()"></div>
<div><label>Frame rate</label><select id="fps" onchange="f2s()"><option>23.976</option><option selected>24</option><option>25</option><option>29.97</option><option>30</option><option>50</option><option>60</option><option>120</option></select></div></div>
<div class="row" style="margin-top:12px"><div><label>Conform to fps (slow-mo / speed-up)</label><select id="to" onchange="f2s()"><option>24</option><option selected>25</option><option>30</option><option>60</option></select></div></div>
<div class="out" id="out"></div>''',
 js='''function show(){const f=+fr.value,r=+fps.value,t=+to.value;out.innerHTML=`<b>${(f/r).toFixed(3)} s</b> at ${r} fps<br><small>Played at ${t} fps it lasts ${(f/t).toFixed(3)} s (speed ${(t/r*100).toFixed(1)}%). ${r>t?'Shooting at '+r+' and playing at '+t+' gives smooth slow motion.':''}</small>`}
function f2s(){sec.value=(+fr.value/+fps.value).toFixed(3);show()}function s2f(){fr.value=Math.round(+sec.value*+fps.value);show()}f2s();''',
 about='''<p>Seconds = frames ÷ frame rate. 240 frames at 24 fps is exactly 10 seconds. Going the other way, frames = seconds × frame rate.</p>
<p>The conform option shows what happens when footage is interpreted at a different rate: 60 fps footage played at 24 fps runs at 40% speed, which is how slow motion is made. 24 to 25 fps (PAL speed-up) makes a film 4% shorter.</p>''',
 faq=[("How many frames are in a second?","As many as the frame rate: 24 at 24 fps, 30 at 30 fps, 60 at 60 fps."),
      ("How do I make slow motion?","Shoot at a high frame rate like 60 or 120 fps and interpret the clip at 24 or 30 fps in your editor. 120 played at 24 is 5x slower."),
      ("Why is 23.976 used instead of 24?","It comes from NTSC television. Most cameras call it 24p, and it plays at 0.1% slower than true 24.")],
 promo="video", related=["timecode-calculator","aspect-ratio-calculator","bitrate-calculator"])

tool(slug="script-to-video-length", short="Script length → video time",
 title="Words to Minutes: Script to Video Length Calculator | Northcut",
 h1="Script to Video Length Calculator",
 desc="Paste a script or enter a word count to see how long the voiceover will run. Pick slow, normal or fast speaking pace. Great for ads, Reels and YouTube.",
 ui='''<label>Paste your script (or just type a word count below)</label><textarea id="t" oninput="count()" placeholder="Paste script here..."></textarea>
<div class="row" style="margin-top:12px"><div><label>Words</label><input id="w" type="number" value="150" oninput="calc()"></div>
<div><label>Pace</label><select id="p" onchange="calc()"><option value="110">Slow / explainer (110 wpm)</option><option value="150" selected>Normal (150 wpm)</option><option value="180">Fast / ad read (180 wpm)</option><option value="210">Very fast / TikTok (210 wpm)</option></select></div></div>
<div class="out" id="out"></div>''',
 js='''function count(){const n=t.value.trim()?t.value.trim().split(/\\s+/).length:0;w.value=n;calc()}
function calc(){const s=Math.round(+w.value/+p.value*60);out.innerHTML=`About <b>${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}</b> (${s} seconds)<br><small>For a 15s ad aim for ~${Math.round(+p.value/4)} words, 30s ~${Math.round(+p.value/2)}, 60s ~${p.value}.</small>`}calc();''',
 about='''<p>Most people speak at 130–160 words per minute. Ad voiceovers and TikTok narration often run 180–210 wpm, while tutorials and explainers are slower, around 110–130 wpm.</p>
<p>Use this before recording so your script fits the slot: 15, 30 or 60 seconds for ads and Reels, 8–12 minutes for YouTube. Leave 1–2 seconds at the end for the logo or call to action.</p>''',
 faq=[("How many words is a 60-second script?","About 150 words at a normal pace, 130 for a calm explainer, and up to 180 for an energetic ad read."),
      ("How many words for a 30-second ad?","Around 70–80 words. Fewer words with clear pauses usually perform better than a rushed read."),
      ("How long is a 1,000-word script?","About 6.5 to 7 minutes at a normal pace.")],
 promo="video", related=["timecode-calculator","youtube-earnings-calculator","video-editing-rate-calculator"])

tool(slug="video-editing-rate-calculator", short="Editing price quote",
 title="Video Editing Rate Calculator: How Much to Charge | Northcut",
 h1="Video Editing Rate Calculator",
 desc="Work out what to charge for a video editing project. Enter your hourly rate, footage length, finished length, revisions and extras for a fair quote.",
 ui='''<div class="row"><div><label>Your hourly rate</label><input id="hr" type="number" value="30"></div><div><label>Currency</label><select id="cur"><option>$</option><option>€</option><option>£</option><option>₹</option></select></div>
<div><label>Finished video length (min)</label><input id="fl" type="number" value="3" step="any"></div></div>
<div class="row" style="margin-top:12px"><div><label>Type of edit</label><select id="ty"><option value="1">Simple cut (talking head)</option><option value="2" selected>Standard (b-roll, music, captions)</option><option value="3.5">Advanced (motion graphics, sound design)</option><option value="5">Heavy motion design / ads</option></select></div>
<div><label>Revision rounds included</label><input id="rv" type="number" value="2"></div><div><label>Rush delivery</label><select id="ru"><option value="1">No</option><option value="1.25">Yes (+25%)</option><option value="1.5">Next day (+50%)</option></select></div></div>
<button onclick="calc()">Get quote</button><div class="out" id="out"></div>''',
 js='''function calc(){const hrs=(1+ +fl.value*+ty.value)+(+rv.value*0.75);const tot=hrs*+hr.value*+ru.value;const c=cur.value;
out.innerHTML=`Suggested price: <b>${c}${Math.round(tot)}</b><br><small>~${hrs.toFixed(1)} hours of work. Quote a range of ${c}${Math.round(tot*0.9)}–${c}${Math.round(tot*1.2)} and ask for 50% up front.</small>`}calc();''',
 about='''<p>Editing time grows with finished length and complexity, not with how much raw footage there is. A rough rule from working editors: 1 hour of setup, then 1 hour per finished minute for a simple cut, 2 hours for standard edits with b-roll and captions, and 3–5 hours for motion graphics.</p>
<p>Each revision round adds about 45 minutes. Charge more for rush jobs, and put revision limits in writing so extra rounds get billed.</p>''',
 faq=[("How much should I charge for video editing?","Beginners often charge $20–40 per hour, experienced editors $50–100+. Per project, a 60-second social ad commonly sells for $100–500 depending on complexity."),
      ("Should I charge per hour or per project?","Per project is easier for clients to approve. Use an hourly estimate like this one to set the project price."),
      ("How many revisions should I include?","Two rounds is standard. Bill further rounds at your hourly rate.")],
 promo="biz", related=["freelance-hourly-rate-calculator","script-to-video-length","youtube-earnings-calculator"])

tool(slug="freelance-hourly-rate-calculator", short="Freelance hourly rate",
 title="Freelance Hourly Rate Calculator for Creatives | Northcut",
 h1="Freelance Hourly Rate Calculator",
 desc="Find the hourly rate you need as a freelance editor, designer or creator, from your income goal, expenses, taxes and billable hours.",
 ui='''<div class="row"><div><label>Yearly take-home goal</label><input id="g" type="number" value="40000"></div><div><label>Yearly business costs (software, gear)</label><input id="c" type="number" value="3000"></div>
<div><label>Tax rate %</label><input id="tx" type="number" value="25"></div></div>
<div class="row" style="margin-top:12px"><div><label>Weeks off per year</label><input id="wo" type="number" value="6"></div><div><label>Hours worked per week</label><input id="hw" type="number" value="40"></div>
<div><label>% of hours billable</label><input id="bp" type="number" value="60"></div></div>
<button onclick="calc()">Calculate rate</button><div class="out" id="out"></div>''',
 js='''function calc(){const gross=(+g.value)/(1-(+tx.value)/100)+(+c.value);const hrs=(52-+wo.value)*(+hw.value)*(+bp.value)/100;const r=gross/hrs;
out.innerHTML=`Minimum rate: <b>${r.toFixed(0)} / hour</b><br><small>You need ${Math.round(gross).toLocaleString()} in revenue across ${Math.round(hrs)} billable hours. Day rate (8h): ${Math.round(r*8)}.</small>`}calc();''',
 about='''<p>Freelancers can't bill every hour. Admin, pitching and revisions you can't charge for take 30–50% of the week. This calculator works backwards from the money you want to take home, adds taxes and costs, and divides by the hours you can actually bill.</p>''',
 faq=[("What percentage of time is billable for freelancers?","Most freelancers bill 50–70% of their working hours. New freelancers often bill less because they spend more time finding clients."),
      ("Should I show my hourly rate to clients?","Many freelancers quote per project instead, and use the hourly rate internally to price projects.")],
 promo="biz", related=["video-editing-rate-calculator","youtube-earnings-calculator","engagement-rate-calculator"])

tool(slug="youtube-earnings-calculator", short="YouTube earnings (RPM)",
 title="YouTube Earnings Calculator by Views and RPM | Northcut",
 h1="YouTube Earnings Calculator",
 desc="Estimate YouTube ad revenue from views and RPM, for long videos and Shorts. See daily, monthly and yearly income by niche.",
 ui='''<div class="row"><div><label>Views per day</label><input id="v" type="number" value="5000"></div>
<div><label>Niche (RPM)</label><select id="n" onchange="r.value=this.value;calc()"><option value="1.5">Gaming / entertainment (~$1.5)</option><option value="3" selected>General / vlogs (~$3)</option><option value="6">Education / how-to (~$6)</option><option value="10">Tech / software (~$10)</option><option value="15">Finance / business (~$15)</option><option value="0.06">Shorts (~$0.06)</option></select></div>
<div><label>RPM ($ per 1,000 views)</label><input id="r" type="number" value="3" step="any"></div></div>
<button onclick="calc()">Estimate</button><div class="out" id="out"></div>''',
 js='''function calc(){const d=+v.value/1000*+r.value;out.innerHTML=`Daily <b>$${d.toFixed(2)}</b><br><small>Monthly $${(d*30).toFixed(0)} · Yearly $${(d*365).toFixed(0)}. Estimate only, real RPM varies by country, season and audience.</small>`}calc();''',
 about='''<p>RPM (revenue per mille) is what a creator earns per 1,000 views after YouTube's cut. It is lower than CPM, which is what advertisers pay. Earnings = views ÷ 1,000 × RPM.</p>
<p>RPM depends heavily on niche and audience location. Finance and software channels with US viewers can earn $10–20+, while Shorts usually pay a few cents per 1,000 views. RPM also rises in Q4 (October to December) as advertisers spend more.</p>''',
 faq=[("How much does YouTube pay per 1,000 views?","Most channels earn an RPM of $1–10 per 1,000 views. Shorts typically earn $0.03–0.10."),
      ("What is the difference between RPM and CPM?","CPM is what advertisers pay per 1,000 ad impressions. RPM is what you actually receive per 1,000 views after YouTube's 45% share and views without ads."),
      ("How many views do I need to make $1,000 a month?","At a $3 RPM, about 333,000 views a month, or roughly 11,000 per day.")],
 promo="video", related=["engagement-rate-calculator","script-to-video-length","freelance-hourly-rate-calculator"])

tool(slug="engagement-rate-calculator", short="Engagement rate",
 title="Engagement Rate Calculator for Instagram & TikTok | Northcut",
 h1="Engagement Rate Calculator",
 desc="Calculate engagement rate for Instagram, TikTok or YouTube posts by followers or by views. See if your rate is low, average or high.",
 ui='''<div class="row"><div><label>Likes</label><input id="l" type="number" value="420"></div><div><label>Comments</label><input id="c" type="number" value="35"></div>
<div><label>Shares</label><input id="sh" type="number" value="20"></div><div><label>Saves</label><input id="sv" type="number" value="25"></div></div>
<div class="row" style="margin-top:12px"><div><label>Divide by</label><select id="by"><option value="f">Followers</option><option value="v">Views / reach</option></select></div><div><label>Followers or views</label><input id="d" type="number" value="10000"></div></div>
<button onclick="calc()">Calculate</button><div class="out" id="out"></div>''',
 js='''function calc(){const e=+l.value+ +c.value+ +sh.value+ +sv.value;const r=e/+d.value*100;const lvl=by.value=='f'?(r<1?'low':r<3.5?'average':r<6?'good':'excellent'):(r<3?'low':r<6?'average':r<10?'good':'excellent');
out.innerHTML=`Engagement rate: <b>${r.toFixed(2)}%</b><br><small>${e} engagements. That is ${lvl} for a rate by ${by.value=='f'?'followers':'views'}.</small>`}calc();''',
 about='''<p>Engagement rate = (likes + comments + shares + saves) ÷ followers × 100. Brands also use engagement by views (or reach), which is fairer for Reels and TikTok because many viewers don't follow you.</p>
<p>By followers, 1–3.5% is average on Instagram. Smaller accounts usually have higher rates. Use this when pitching brand deals: brands care more about engagement than follower count.</p>''',
 faq=[("What is a good engagement rate on Instagram?","By followers, 1–3.5% is average and above 3.5% is good. By reach or views, 3–6% is typical."),
      ("What is a good TikTok engagement rate?","By views, 4–8% is common and over 10% is strong."),
      ("Do saves and shares count?","Yes. Saves and shares are the strongest signals for the Instagram algorithm, so include them when you have the data.")],
 promo="video", related=["youtube-earnings-calculator","social-video-specs","script-to-video-length"])

tool(slug="srt-subtitle-shifter", short="SRT subtitle time shift",
 title="SRT Subtitle Shifter: Delay or Advance Captions Online | Northcut",
 h1="SRT Subtitle Time Shifter",
 desc="Fix out-of-sync subtitles. Paste an SRT file and shift every caption earlier or later by milliseconds. Free, runs in your browser.",
 ui='''<label>Paste SRT contents</label><textarea id="src">1
00:00:01,000 --> 00:00:03,200
Hey, welcome back to the channel.

2
00:00:03,400 --> 00:00:06,000
Today we're cutting a Reel in 5 minutes.</textarea>
<div class="row" style="margin-top:12px"><div><label>Shift by (seconds, negative = earlier)</label><input id="off" type="number" value="1.5" step="0.001"></div>
<div><label>&nbsp;</label><input type="file" id="file" accept=".srt,.txt"></div></div>
<button onclick="shift()">Shift subtitles</button> <button class="sec" onclick="dl()">Download .srt</button>
<label style="margin-top:12px">Result</label><textarea id="res"></textarea>''',
 js='''file.onchange=e=>{const f=e.target.files[0];if(f)f.text().then(t=>src.value=t)};
function ms(h,m,s,x){return ((+h*60+ +m)*60+ +s)*1000+ +x}function fmt(t){t=Math.max(0,t);const p=(n,l=2)=>String(n).padStart(l,'0');return `${p(Math.floor(t/3600000))}:${p(Math.floor(t/60000)%60)}:${p(Math.floor(t/1000)%60)},${p(t%1000,3)}`}
function shift(){const o=Math.round(+off.value*1000);res.value=src.value.replace(/(\\d{2}):(\\d{2}):(\\d{2})[,.](\\d{3})/g,(_,h,m,s,x)=>fmt(ms(h,m,s,x)+o))}
function dl(){if(!res.value)shift();const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([res.value],{type:'text/plain'}));a.download='shifted.srt';a.click()}shift();''',
 about='''<p>If captions appear too early or too late through the whole video, every timestamp needs the same offset. Enter a positive number to delay subtitles or a negative number to show them earlier. Times that would go below zero are clamped to 00:00:00,000.</p>
<p>Your file never leaves your browser. If the drift gets worse over the video, the frame rate is mismatched (for example 23.976 vs 25 fps); fix that in your editor instead.</p>''',
 faq=[("How do I fix subtitles that are out of sync?","Check how far off the first line is. Enter that many seconds as a positive number if captions show up before the speech, or a negative number if they show up late, then download the shifted file."),
      ("Does this upload my file?","No. All processing happens in your browser."),
      ("Does it work with VTT?","It shifts any timestamp in HH:MM:SS,mmm or HH:MM:SS.mmm form, but downloads as .srt. Rename to .vtt and keep the WEBVTT header if needed.")],
 promo="video", related=["timecode-calculator","script-to-video-length","frame-rate-converter"])

tool(slug="social-video-specs", short="Social video sizes 2027",
 title="Social Media Video Sizes & Specs Cheat Sheet (2027) | Northcut",
 h1="Social Media Video Size & Spec Finder",
 desc="Pick a platform and placement to get the right video size, aspect ratio, max length and file limits for Instagram, TikTok, YouTube, LinkedIn, X and Facebook.",
 ui='''<label>Platform and placement</label><select id="pf" onchange="show()"></select><div class="out" id="out"></div>''',
 js='''const S={"Instagram Reels":["1080×1920","9:16","Up to 3 min (ads: 60s recommended)","4 GB","Keep text out of the bottom 20% and top 14%"],
"Instagram feed (portrait)":["1080×1350","4:5","Up to 60 min","4 GB","4:5 takes the most screen space in the feed"],
"Instagram Stories":["1080×1920","9:16","60s per story","4 GB","Leave 250px clear at top and bottom"],
"TikTok":["1080×1920","9:16","Up to 10 min (60 min uploads)","287 MB mobile / 4 GB web","Right side has buttons, keep text centre-left"],
"YouTube (landscape)":["3840×2160 or 1920×1080","16:9","Up to 12h (verified)","256 GB","Upload 4K even for 1080p footage for a better bitrate"],
"YouTube Shorts":["1080×1920","9:16","Up to 3 min","Same as YouTube","Square or vertical only"],
"LinkedIn feed":["1920×1080 or 1080×1350","16:9, 1:1 or 4:5","Up to 15 min","5 GB","Most watch muted, burn in captions"],
"X / Twitter":["1920×1080 or 1080×1350","16:9 or 4:5","2:20 (longer with Premium)","512 MB","MP4 H.264 + AAC"],
"Facebook feed":["1080×1350","4:5","Up to 240 min","10 GB","4:5 for feed, 9:16 for Reels"]};
for(const k in S)pf.add(new Option(k,k));function show(){const v=S[pf.value];out.innerHTML=`<b>${v[0]}</b> · ${v[1]}<br><small>Length: ${v[2]}<br>Max file: ${v[3]}<br>Tip: ${v[4]}</small>`}show();''',
 about='''<p>Each platform crops and compresses differently, so exporting in the right size avoids black bars and blurry uploads. Vertical 9:16 at 1080×1920 works for Reels, TikTok, Shorts and Stories. For feeds, 4:5 portrait shows bigger than square or landscape.</p>
<p>Limits change often, so check the platform's help page before a big campaign. Export H.264 MP4 with AAC audio at 30 fps for the widest compatibility.</p>''',
 faq=[("What is the best video size for Instagram?","1080×1920 (9:16) for Reels and Stories, 1080×1350 (4:5) for feed posts."),
      ("What is the best export format for social media?","MP4 with H.264 video and AAC audio, at 30 fps and 8–15 Mbps for 1080p vertical video."),
      ("Can I post one video everywhere?","Yes, a 9:16 1080×1920 video works on Reels, TikTok, Shorts and Stories. Keep key text inside the centre safe area.")],
 promo="video", related=["aspect-ratio-calculator","bitrate-calculator","video-file-size-calculator"])

tool(slug="memory-card-recording-time", short="Card recording time",
 title="Memory Card Recording Time Calculator (Minutes per GB) | Northcut",
 h1="Memory Card Recording Time Calculator",
 desc="How many minutes of video fit on a 64 GB, 128 GB or 256 GB card? Enter the card size and camera bitrate, or plan storage for a multi-camera shoot.",
 ui='''<div class="row"><div><label>Card size (GB)</label><select id="cg"><option>32</option><option>64</option><option selected>128</option><option>256</option><option>512</option><option>1000</option><option>2000</option></select></div>
<div><label>Camera bitrate (Mbps)</label><input id="br" type="number" value="100" step="any"></div><div><label>Number of cameras</label><input id="cams" type="number" value="1"></div></div>
<div class="row" style="margin-top:12px"><div><label>Common codecs</label><select id="pre" onchange="if(this.value)br.value=this.value;calc()"><option value="">Pick a preset…</option><option value="50">4K H.265 long GOP (~50 Mbps)</option><option value="100">4K H.264 (~100 Mbps)</option><option value="150">4K 10-bit H.264 (~150 Mbps)</option><option value="400">4K All-Intra (~400 Mbps)</option><option value="700">ProRes 422 HQ 4K (~700 Mbps)</option><option value="176">ProRes 422 HQ 1080p (~176 Mbps)</option><option value="25">1080p phone (~25 Mbps)</option></select></div>
<div><label>Hours of shooting planned</label><input id="hrs" type="number" value="2" step="any"></div></div>
<button onclick="calc()">Calculate</button><div class="out" id="out"></div>''',
 js='''function calc(){const usable=+cg.value*1e9*0.93*8/1e6;const min=usable/(+br.value)/60;const need=(+br.value)*1e6/8*(+hrs.value)*3600*(+cams.value)/1e9;
out.innerHTML=`One card holds about <b>${Math.floor(min/60)}h ${Math.round(min%60)}m</b><br><small>${Math.round(min)} minutes at ${br.value} Mbps (7% kept for formatting). Your shoot needs ~${need.toFixed(0)} GB across ${cams.value} camera(s), so ${Math.ceil(need/(+cg.value*0.93))} card(s) of ${cg.value} GB, plus the same again for a backup drive.</small>`}calc();''',
 about='''<p>Recording time = usable card space ÷ bitrate. A 128 GB card at 100 Mbps holds roughly 2 hours 45 minutes. Cards lose a few percent to formatting, and many cameras stop a little early, so plan with some slack.</p>
<p>Your camera menu or manual lists the bitrate of each mode. All-Intra and ProRes look great but fill cards 4–8x faster than long-GOP H.264/H.265.</p>''',
 faq=[("How many hours of 4K fit on 128 GB?","At 100 Mbps about 2 h 45 min, at 50 Mbps H.265 about 5 h 30 min, and at 400 Mbps All-Intra about 40 minutes."),
      ("Why does my camera show less time than this?","Cameras reserve space and round down. Formatting also uses a few percent."),
      ("How much storage do I need for a wedding shoot?","Multiply bitrate by hours and cameras. Two cameras at 100 Mbps for 6 hours is about 540 GB, so bring at least that much again for backups.")],
 promo="video", related=["video-file-size-calculator","upload-time-calculator","bitrate-calculator"])

tool(slug="upload-time-calculator", short="Upload / download time",
 title="Upload Time Calculator: How Long to Upload a Video | Northcut",
 h1="Upload Time Calculator",
 desc="Estimate how long a video takes to upload or download from its file size and your internet speed in Mbps. Useful for client delivery and YouTube uploads.",
 ui='''<div class="row"><div><label>File size</label><input id="fs" type="number" value="4" step="any"></div><div><label>Unit</label><select id="fu"><option value="0.001">MB</option><option value="1" selected>GB</option></select></div>
<div><label>Internet speed (Mbps)</label><input id="sp" type="number" value="20" step="any"></div><div><label>Real-world efficiency %</label><input id="ef" type="number" value="85"></div></div>
<button onclick="calc()">Estimate</button><div class="out" id="out"></div>''',
 js='''function calc(){const bits=+fs.value*+fu.value*8e9;const s=bits/(+sp.value*1e6*(+ef.value)/100);const h=Math.floor(s/3600),m=Math.floor(s/60)%60,ss=Math.round(s%60);
out.innerHTML=`About <b>${h?h+'h ':''}${m}m ${ss}s</b><br><small>Use your upload speed for uploads. Home connections often upload 5–10x slower than they download.</small>`}calc();''',
 about='''<p>Internet speed is quoted in megabits per second (Mbps), while files are measured in megabytes (MB), and 1 byte = 8 bits. So a 4 GB file on a 20 Mbps connection takes 4 × 8,000 ÷ 20 = 1,600 seconds at full speed, which is about 27 minutes, and closer to 31 minutes in practice.</p>
<p>The efficiency setting covers protocol overhead and Wi-Fi losses. Use 85% for wired connections and 60–70% for busy Wi-Fi.</p>''',
 faq=[("How long does it take to upload 1 GB?","About 7 minutes at 20 Mbps, 3 minutes at 50 Mbps and under 1.5 minutes at 100 Mbps."),
      ("Why is my upload slower than my speed test?","Speed tests show peak speed. Uploads share the line with other devices, and the receiving server may limit speed too."),
      ("How do I send big video files to clients faster?","Export a smaller review copy at 4–6 Mbps, and send the master overnight or through a file transfer service that resumes failed uploads.")],
 promo="biz", related=["video-file-size-calculator","bitrate-calculator","memory-card-recording-time"])

tool(slug="shutter-speed-calculator", short="Shutter speed (180° rule)",
 title="180 Degree Shutter Rule Calculator: Shutter Speed for Any FPS | Northcut",
 h1="Shutter Speed Calculator (180° Rule)",
 desc="Get the right shutter speed for 24, 25, 30, 50, 60 or 120 fps using the 180-degree rule, or any shutter angle. Includes the closest setting your camera offers.",
 ui='''<div class="row"><div><label>Frame rate</label><select id="fps"><option>23.976</option><option selected>24</option><option>25</option><option>29.97</option><option>30</option><option>48</option><option>50</option><option>59.94</option><option>60</option><option>100</option><option>120</option><option>240</option></select></div>
<div><label>Shutter angle (°)</label><input id="ang" type="number" value="180"></div></div>
<button onclick="calc()">Calculate</button><div class="out" id="out"></div>''',
 js='''const STD=[25,30,50,60,100,120,125,160,200,250,320,400,500,640,800,1000,1250,1600,2000];
function calc(){const d=Math.round(+fps.value)*360/(+ang.value);const near=STD.reduce((a,b)=>Math.abs(b-d)<Math.abs(a-d)?b:a);
out.innerHTML=`Shutter speed: <b>1/${Math.round(d)}</b><br><small>Closest common camera setting: 1/${near}. ${+ang.value<180?'Narrower angles give crisper, choppier motion (action look).':+ang.value>180?'Wider angles add more motion blur.':'Natural, film-like motion blur.'}</small>`}calc();''',
 about='''<p>The 180-degree rule says shutter speed should be 1 ÷ (2 × frame rate). At 24 fps that is 1/48 s, which most cameras round to 1/50. This gives the motion blur audiences are used to from cinema.</p>
<p>Shutter angle = shutter speed × frame rate × 360. To keep the rule in bright daylight without overexposing, use ND filters rather than raising shutter speed. Under 50 Hz mains lighting (India, Europe, UK) use 1/50 or 1/100 to avoid flicker; under 60 Hz (US) use 1/60 or 1/120.</p>''',
 faq=[("What shutter speed for 24fps?","1/48, or 1/50 if your camera doesn't offer 1/48."),
      ("What shutter speed for 60fps?","1/120, or 1/125 on most cameras. If you plan to slow it down to 24 fps for slow motion, still use 1/120."),
      ("Why do my lights flicker on video?","Your shutter speed doesn't match the mains frequency. Use multiples of 50 in 50 Hz countries and multiples of 60 in 60 Hz countries.")],
 promo="video", related=["frame-rate-converter","memory-card-recording-time","timecode-calculator"])

tool(slug="video-speed-calculator", short="Clip speed / duration",
 title="Video Speed Calculator: Speed % to Fit a Duration | Northcut",
 h1="Video Speed Calculator",
 desc="Find the speed percentage that makes a clip fit an exact length, or the new duration at 50%, 200% or any speed. Works for Premiere, Resolve, CapCut and Final Cut.",
 ui='''<div class="row"><div><label>Clip length (seconds)</label><input id="cl" type="number" value="45" step="any"></div><div><label>Target length (seconds)</label><input id="tl" type="number" value="30" step="any"></div></div>
<button onclick="fit()">Get speed to fit</button>
<div class="row" style="margin-top:16px"><div><label>…or enter a speed %</label><input id="pc" type="number" value="200" step="any"></div></div>
<button class="sec" onclick="dur()">Get new length</button><div class="out" id="out"></div>''',
 js='''function fit(){const p=+cl.value/(+tl.value)*100;out.innerHTML=`Set speed to <b>${p.toFixed(2)}%</b><br><small>${p>100?'Speeding up':'Slowing down'} ${cl.value}s to ${tl.value}s. ${p<100?'For smooth slow motion, footage shot at '+Math.ceil(30*100/p)+' fps or more avoids frame blending.':''}</small>`}
function dur(){const n=+cl.value*100/(+pc.value);out.innerHTML=`New length: <b>${n.toFixed(2)} s</b><br><small>${cl.value}s clip at ${pc.value}% speed.</small>`}fit();''',
 about='''<p>Speed % = original length ÷ target length × 100. A 45-second clip has to run at 150% to fit a 30-second slot. New length = original length × 100 ÷ speed %.</p>
<p>Slowing footage below 100% only looks smooth if you shot at a higher frame rate. 60 fps footage on a 30 fps timeline can go down to 50% without frame blending.</p>''',
 faq=[("How do I make a clip exactly 15 seconds?","Divide the clip length by 15 and multiply by 100. That's the speed percentage to type into your editor's speed/duration box."),
      ("What does 200% speed mean?","The clip plays twice as fast and lasts half as long."),
      ("Why does my slow motion look choppy?","The footage doesn't have enough frames. Shoot at 60 or 120 fps, or use optical flow / frame interpolation in your editor.")],
 promo="video", related=["frame-rate-converter","timecode-calculator","script-to-video-length"])

tool(slug="loudness-targets", short="LUFS loudness targets",
 title="LUFS Loudness Targets for YouTube, Spotify, Podcasts & TV | Northcut",
 h1="Loudness (LUFS) Targets by Platform",
 desc="What LUFS should you mix to? Pick a platform for its integrated loudness and true-peak target: YouTube, Spotify, Apple, podcasts, Instagram, TikTok and broadcast TV.",
 ui='''<label>Platform</label><select id="pf" onchange="show()"></select>
<div class="row" style="margin-top:12px"><div><label>Your mix measures (LUFS, optional)</label><input id="me" type="number" step="0.1" placeholder="-18" oninput="show()"></div></div>
<div class="out" id="out"></div>''',
 js='''const L={"YouTube":[-14,-1,"Turns loud uploads down, never turns quiet ones up"],"Spotify":[-14,-1,"Loud setting uses -11, quiet -19"],"Apple Music":[-16,-1,"Sound Check normalises to about -16"],"Podcasts (Apple/Spotify)":[-16,-1,"-19 LUFS for mono podcasts"],"Instagram / TikTok / Reels":[-14,-1,"No official figure; -14 is the common working target"],"Broadcast TV, Europe (EBU R128)":[-23,-1,"Strict, measured over the whole programme"],"Broadcast TV, US (ATSC A/85)":[-24,-2,"Strict, measured over the whole programme"],"Netflix dialogue":[-27,-2,"Dialogue-gated measurement"]};
for(const k in L)pf.add(new Option(k,k));function show(){const v=L[pf.value];let d='';if(me.value!==''){const g=v[0]-(+me.value);d=`<br>Change your mix by <b style="font-size:20px">${g>0?'+':''}${g.toFixed(1)} dB</b>.`}
out.innerHTML=`Target: <b>${v[0]} LUFS</b> integrated, true peak ≤ ${v[1]} dBTP<br><small>${v[2]}</small>${d}`}show();''',
 about='''<p>LUFS (Loudness Units relative to Full Scale) measures how loud a mix sounds over time. Streaming platforms normalise everything to their own target, so mixing much louder than the target just gets turned down and loses punch.</p>
<p>Measure the integrated loudness of your full export with a loudness meter (Premiere's Loudness Radar, Resolve's Fairlight meters, or a free plugin like Youlean). Then raise or lower the master by the difference shown above and check the true peak stays under the limit.</p>''',
 faq=[("What LUFS should I use for YouTube?","-14 LUFS integrated with true peak at -1 dBTP. YouTube turns louder videos down but does not boost quieter ones."),
      ("What LUFS for podcasts?","-16 LUFS for stereo and -19 LUFS for mono is the common standard."),
      ("Is LUFS the same as dB?","1 LU equals 1 dB of change, but LUFS is weighted to how human hearing perceives loudness over time.")],
 promo="video", related=["social-video-specs","caption-speed-checker","script-to-video-length"])

tool(slug="caption-speed-checker", short="Caption reading speed",
 title="Subtitle Reading Speed Checker (Characters per Second) | Northcut",
 h1="Caption Reading Speed Checker",
 desc="Paste an SRT file to find captions that are too fast to read. Flags lines over your characters-per-second limit and lines longer than 42 characters.",
 ui='''<label>Paste SRT contents</label><textarea id="src">1
00:00:01,000 --> 00:00:02,000
This caption has far too many words to read in one second.

2
00:00:02,200 --> 00:00:05,000
This one is fine.</textarea>
<div class="row" style="margin-top:12px"><div><label>Max characters per second</label><select id="mx"><option value="15">15 (kids / easy)</option><option value="17" selected>17 (standard)</option><option value="20">20 (fast)</option></select></div>
<div><label>Max characters per line</label><input id="ml" type="number" value="42"></div><div><label>&nbsp;</label><input type="file" id="file" accept=".srt,.txt"></div></div>
<button onclick="check()">Check captions</button><div class="out" id="out"></div>''',
 js='''file.onchange=e=>{const f=e.target.files[0];if(f)f.text().then(t=>{src.value=t;check()})};
function t2s(t){const p=t.split(/[:,.]/).map(Number);return p[0]*3600+p[1]*60+p[2]+p[3]/1000}
function esc(s){return s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c])}
function check(){const blocks=src.value.trim().split(/\\r?\\n\\s*\\r?\\n/);let bad=[],n=0;for(const b of blocks){const L=b.split(/\\r?\\n/);const i=L.findIndex(x=>x.includes('-->'));if(i<0)continue;n++;
const [a,z]=L[i].split('-->').map(s=>t2s(s.trim()));const lines=L.slice(i+1).map(s=>s.replace(/<[^>]+>/g,''));const txt=lines.join(' ');const cps=txt.replace(/\\s/g,'').length/Math.max(z-a,0.001);
const long=lines.some(l=>l.length>+ml.value);if(cps>+mx.value||long)bad.push(`#${L[0]} · ${cps.toFixed(1)} cps${long?' · line too long':''}: “${esc(txt.slice(0,60))}”`)}
out.innerHTML=`<b>${bad.length}</b> of ${n} captions need fixing<br><small>${bad.join('<br>')||'All captions are readable.'}</small>`}check();''',
 about='''<p>Reading speed is the number of characters in a caption divided by how long it stays on screen. Viewers comfortably read about 15–17 characters per second, and streaming services cap adult content at around 17–20. Faster captions get skipped or force viewers to pause.</p>
<p>Fix fast captions by trimming filler words, splitting one caption into two, or extending its out-point into a pause. Keep each line under about 42 characters and use two lines at most.</p>''',
 faq=[("How many characters per second should subtitles have?","Around 15–17 for general audiences and 13–15 for children. 20 is the upper limit for fast adult content."),
      ("How long should a subtitle line be?","42 characters per line is the common standard, with a maximum of two lines."),
      ("Does this upload my subtitles?","No. Everything is checked in your browser.")],
 promo="video", related=["srt-subtitle-shifter","script-to-video-length","loudness-targets"])

# ---------------- Guides / comparisons ----------------
# AFF: set an affiliate URL here once approved; until then links go to the official site (no tracking).
AFF = {
 "DaVinci Resolve": "https://www.blackmagicdesign.com/products/davinciresolve",
 "CapCut": "https://www.capcut.com/",
 "Shotcut": "https://shotcut.org/",
 "Kdenlive": "https://kdenlive.org/",
 "Clipchamp": "https://clipchamp.com/",
 "Premiere Pro": "https://www.adobe.com/products/premiere.html",
 "YouTube Audio Library": "https://studio.youtube.com/",
 "Pixabay Music": "https://pixabay.com/music/",
 "Free Music Archive": "https://freemusicarchive.org/",
 "Uppbeat": "https://uppbeat.io/",
 "Epidemic Sound": "https://www.epidemicsound.com/",
 "Artlist": "https://artlist.io/",
}
AFF_LIVE = set()   # names whose AFF url is a real affiliate link (adds rel="sponsored")
def L(name):
    rel = "sponsored nofollow noopener" if name in AFF_LIVE else "noopener"
    return f'<a href="{AFF[name]}" rel="{rel}" target="_blank">{name}</a>'

GUIDES = []
def guide(**k): GUIDES.append(k)

guide(slug="best-free-video-editors", h1="Best Free Video Editors (No Watermark)",
 title="Best Free Video Editors With No Watermark (2027) | Northcut",
 desc="An editor's honest comparison of the best free video editing software: DaVinci Resolve, CapCut, Shotcut, Kdenlive and Clipchamp. Which one to pick for YouTube, Reels or client work.",
 body=lambda: f'''<p>Free editors have got good enough for paid client work. Here's how the main options compare from someone who edits for a living. Prices and features change, so check each site before you commit.</p>
<table><tr><th>Editor</th><th>Best for</th><th>Platforms</th><th>Catch</th></tr>
<tr><td>{L("DaVinci Resolve")}</td><td>Serious editing, colour grading, long-term skill</td><td>Windows, Mac, Linux</td><td>Needs a decent GPU; some features are in the paid Studio version</td></tr>
<tr><td>{L("CapCut")}</td><td>Fast Reels/TikTok edits, auto captions, templates</td><td>Phone, desktop, web</td><td>Some effects and exports sit behind Pro; check the terms for commercial use</td></tr>
<tr><td>{L("Shotcut")}</td><td>Lightweight machines, simple cuts</td><td>Windows, Mac, Linux</td><td>Interface feels dated; fewer effects</td></tr>
<tr><td>{L("Kdenlive")}</td><td>Open-source fans, multi-track edits</td><td>Windows, Mac, Linux</td><td>Can be less stable on big projects</td></tr>
<tr><td>{L("Clipchamp")}</td><td>Quick edits in the browser or Windows</td><td>Web, Windows</td><td>Best stock and features are in the paid plan</td></tr></table>
<h2>Which one should you pick?</h2>
<p><b>Starting out and want a career skill:</b> DaVinci Resolve. It's used in professional post-production, the free version has no watermark, and what you learn carries over to paid work.</p>
<p><b>Mostly vertical social videos:</b> CapCut is the fastest route from phone footage to a captioned Reel.</p>
<p><b>Old laptop:</b> Shotcut or Kdenlive run on modest hardware. Use proxy files for 4K footage.</p>
<h2>Free tools that help whichever editor you use</h2>
<p>Check your export size with the <a href="../video-file-size-calculator/">file size calculator</a>, fit upload limits with the <a href="../bitrate-calculator/">bitrate calculator</a>, and check caption timing with the <a href="../caption-speed-checker/">caption speed checker</a>.</p>''',
 promo="video")

guide(slug="premiere-pro-vs-davinci-resolve", h1="Premiere Pro vs DaVinci Resolve",
 title="Premiere Pro vs DaVinci Resolve: Which Should Editors Use? | Northcut",
 desc="Premiere Pro or DaVinci Resolve? Pricing model, performance, colour, audio, collaboration and what clients expect, compared by a working editor.",
 body=lambda: f'''<p>Both are professional editors used on real client work. The right pick depends on budget, your hardware, and who you work with.</p>
<table><tr><th></th><th>{L("Premiere Pro")}</th><th>{L("DaVinci Resolve")}</th></tr>
<tr><td>Price model</td><td>Monthly/annual Adobe subscription</td><td>Free version; one-time payment for Studio</td></tr>
<tr><td>Colour grading</td><td>Good (Lumetri)</td><td>Industry standard</td></tr>
<tr><td>Audio</td><td>Essential Sound + Audition round-trip</td><td>Fairlight built in</td></tr>
<tr><td>Motion graphics</td><td>Tight After Effects integration</td><td>Fusion built in</td></tr>
<tr><td>Team/agency use</td><td>Very common in agencies</td><td>Growing fast, strong in post houses</td></tr>
<tr><td>Hardware</td><td>Runs on most machines</td><td>Leans heavily on the GPU</td></tr></table>
<h2>Pick Premiere Pro if</h2><p>you already pay for Adobe apps, use After Effects a lot, or your clients and agencies send Premiere project files.</p>
<h2>Pick DaVinci Resolve if</h2><p>you want zero monthly cost, care about colour, or you're freelancing and choose your own tools. The free version covers most YouTube and social work.</p>
<h2>Either way</h2><p>Price your edits properly with the <a href="../video-editing-rate-calculator/">editing rate calculator</a> and work out your <a href="../freelance-hourly-rate-calculator/">freelance hourly rate</a>.</p>''',
 promo="biz")

guide(slug="free-music-for-youtube-videos", h1="Where to Get Free Music for YouTube Videos",
 title="Free Music for YouTube & Reels Without Copyright Claims | Northcut",
 desc="Safe places to get free and royalty-free background music for YouTube, Reels and client videos, and when a paid music subscription is worth it.",
 body=lambda: f'''<p>Using a popular song in your video usually ends in a copyright claim, a muted video or lost monetisation. These sources are built for creators. Always read each track's licence, especially for client and ad work.</p>
<table><tr><th>Source</th><th>Cost</th><th>Good for</th><th>Watch out for</th></tr>
<tr><td>{L("YouTube Audio Library")}</td><td>Free</td><td>YouTube uploads</td><td>Some tracks require credit; licence is aimed at YouTube use</td></tr>
<tr><td>{L("Pixabay Music")}</td><td>Free</td><td>General background music</td><td>Popular tracks are everywhere; Content ID claims can still happen</td></tr>
<tr><td>{L("Free Music Archive")}</td><td>Free</td><td>Indie and Creative Commons tracks</td><td>Licences vary per track; some forbid commercial use</td></tr>
<tr><td>{L("Uppbeat")}</td><td>Free tier + paid</td><td>Creators who want curated music</td><td>Free tier has limits and credit rules</td></tr>
<tr><td>{L("Epidemic Sound")}</td><td>Subscription</td><td>Regular creators and client work</td><td>Check which plan covers client/commercial use</td></tr>
<tr><td>{L("Artlist")}</td><td>Subscription</td><td>Music + SFX + footage in one place</td><td>Annual plans; check commercial tier</td></tr></table>
<h2>Free or paid?</h2><p>If you post weekly or edit for clients, a subscription is usually cheaper than the time spent hunting for safe tracks and fixing claims. For occasional personal videos, the free libraries are fine.</p>
<p>Once the music's in, mix to the right loudness with the <a href="../loudness-targets/">LUFS targets</a> page.</p>''',
 promo="video")

# Amazon links: search links (no invented product claims). Tag added only once AMAZON_TAG is set.
from urllib.parse import quote_plus
def AMZ(q, text=None):
    tag = CONFIG["amazon_tag"]
    url = "https://www.amazon.com/s?k=" + quote_plus(q) + (f"&tag={tag}" if tag else "")
    rel = "sponsored nofollow noopener" if tag else "nofollow noopener"
    return f'<a href="{url}" rel="{rel}" target="_blank">{html.escape(text or q)}</a>'

def GIFT(name, price, why, q):
    return f'<div class="card"><h3>{name}</h3><p><b>{price}</b> · {why}</p><p style="margin-top:8px">{AMZ(q, "See options on Amazon →")}</p></div>'

guide(slug="gifts-for-video-editors", h1="Gifts for Video Editors and YouTubers (2026)",
 title="20+ Gifts for Video Editors & YouTubers They'll Actually Use (2026) | Northcut",
 desc="Gift ideas for video editors, YouTubers and content creators picked by a working editor: from $10 stocking stuffers to the upgrades they keep putting off. Grouped by budget.",
 body=lambda: f'''<p class="tool" style="font-size:14px"><b>Disclosure:</b> some links on this page are affiliate links. If you buy through them we may earn a small commission at no extra cost to you.{" As an Amazon Associate Northcut earns from qualifying purchases." if CONFIG["amazon_tag"] else ""}</p>
<p>Buying for someone who edits videos or runs a channel is hard because the gear they talk about costs a fortune. The good news: most editors are short on the boring stuff (storage, cables, light, comfort), and that's where a gift really gets used. These are grouped by budget. Links open a search so you can pick the brand and price that suits you; check reviews and that it works with their computer and camera.</p>
<p><b>Shipping:</b> order by mid-December for Christmas delivery, and check the delivery date on the product page before you buy.</p>

<h2>Under $25: stocking stuffers</h2><div class="grid">
{GIFT("Fast microSD / SD card","$10-25","Every creator runs out of card space. Get V30 or faster for 4K.", "V30 SD card 128GB")}
{GIFT("USB-C SD card reader","$10-20","Offloading footage is half the job. A fast reader saves real time.", "USB-C SD card reader UHS-II")}
{GIFT("Clip-on lavalier mic","$15-25","Better audio does more for a video than a better camera.", "lavalier microphone for phone and camera")}
{GIFT("Phone tripod with remote","$15-25","For behind-the-scenes clips, Reels and talking-head shots.", "phone tripod with bluetooth remote")}
{GIFT("Cable organiser kit","$10-20","Editing desks are cable spaghetti. Clips, ties and sleeves fix it.", "desk cable management kit")}
{GIFT("Lens and screen cleaning kit","$8-15","Smudges show up in every shot and on every monitor.", "camera lens cleaning kit")}
{GIFT("Blue light / screen glasses","$15-25","For the 2 AM export sessions.", "blue light glasses")}
</div>

<h2>$25 to $75: the useful upgrades</h2><div class="grid">
{GIFT("Editing keyboard shortcut cover","$20-35","Printed shortcuts for Premiere, Resolve or Final Cut. Pick the one they use.", "keyboard cover premiere pro shortcuts")}
{GIFT("LED key light or ring light","$30-70","Even lighting makes cheap cameras look expensive.", "LED video light for youtube desk")}
{GIFT("Wireless mic set","$40-75","Two clip-on transmitters and a receiver for phone or camera. Huge upgrade for vlogs and interviews.", "wireless lavalier microphone dual")}
{GIFT("Portable SSD (1TB)","$60-90","Project files and footage that open fast and travel. The gift editors never buy themselves.", "portable SSD 1TB USB-C")}
{GIFT("Large desk mat","$20-35","Simple, used every day, makes the setup look tidy on camera.", "large desk mat")}
{GIFT("Monitor light bar","$30-60","Lights the desk without glare on the screen. Great for night edits.", "monitor light bar")}
{GIFT("Studio headphones","$50-100","Closed-back headphones for mixing dialogue and music accurately.", "closed back studio headphones")}
</div>

<h2>$75 to $200: things they'll be thrilled about</h2><div class="grid">
{GIFT("Editing controller / macro pad","$80-200","Physical buttons and dials for cutting and scrubbing. Speeds up long edits.", "video editing controller macro pad")}
{GIFT("USB microphone","$80-150","For voiceovers and podcasts. Plug in and record.", "USB microphone for podcast voiceover")}
{GIFT("Ergonomic mouse","$70-110","Hours of timeline dragging is rough on wrists.", "ergonomic mouse")}
{GIFT("Gimbal stabiliser","$80-150","Smooth walking shots from a phone or small camera.", "phone gimbal stabilizer")}
{GIFT("2TB external SSD or RAID drive","$120-200","Backups for client footage. Every editor has lost a drive once.", "external SSD 2TB")}
{GIFT("Softbox lighting kit","$70-150","Proper soft light for interviews and product shots.", "softbox lighting kit")}
</div>

<h2>Gifts that aren't gear</h2>
<p><b>A music or stock footage subscription.</b> Editors spend hours hunting for safe tracks. A year of {L("Epidemic Sound")}, {L("Artlist")} or {L("Uppbeat")} saves that time and avoids copyright claims. See <a href="../free-music-for-youtube-videos/">free vs paid music</a>.</p>
<p><b>Templates and presets.</b> Motion templates, LUT packs and transitions are cheap and used straight away. <a href="{CONFIG["store_url"]}" rel="noopener" target="_blank">Northcut's own template store</a> starts at $9.99.</p>
<p><b>Software licence.</b> If they use DaVinci Resolve's free version, the paid Studio upgrade is a one-off purchase they'll appreciate. Compare in <a href="../premiere-pro-vs-davinci-resolve/">Premiere Pro vs DaVinci Resolve</a>.</p>

<h2>How to pick without asking them</h2>
<p>Look at their desk or their videos. Bad audio? A mic. Dark or noisy footage? A light. Always deleting files? Storage. Camera or phone? Check the connection (USB-C, Lightning, 3.5mm) before buying anything that plugs in. When in doubt, storage and lighting are the safest bets.</p>
<p>Gift for yourself? Work out whether a new drive will hold your next shoot with the <a href="../memory-card-recording-time/">recording time calculator</a> and size your exports with the <a href="../video-file-size-calculator/">file size calculator</a>.</p>''',
 promo="video")

TOOLMAP = {t["slug"]: t for t in TOOLS}

def build():
    import shutil
    if os.path.exists(OUT): shutil.rmtree(OUT)
    urls = []
    for t in TOOLS:
        faq_html = "".join(f"<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>" for q, a in t["faq"])
        rel = "".join(f'<a class="card" href="../{r}/"><h3>{TOOLMAP[r]["h1"]}</h3><p>{TOOLMAP[r]["desc"][:90]}…</p></a>' for r in t["related"])
        body = f'''<h1>{t["h1"]}</h1><p class="lead">{t["desc"]}</p>
<section class="tool">{t["ui"]}</section><script>{t["js"]}</script>
{ad_slot("below-tool")}
<h2>How it works</h2>{t["about"]}
{promo(t["promo"])}
<h2>FAQ</h2>{faq_html}
{ad_slot("before-related")}
<h2>Related tools</h2><div class="grid">{rel}</div>'''
        schema = [
            {"@context": "https://schema.org", "@type": "WebApplication", "name": t["h1"], "description": t["desc"],
             "applicationCategory": "MultimediaApplication", "operatingSystem": "Any", "browserRequirements": "Requires JavaScript",
             "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}},
            {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
                {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in t["faq"]]}]
        urls.append(page(f'{t["slug"]}/index.html', t["title"], t["desc"], body, schema, crumbs=t["h1"]))

    for g in GUIDES:
        gb = f'<h1>{g["h1"]}</h1><p class="lead">{g["desc"]}</p>{ad_slot("guide-top")}{g["body"]()}{promo(g["promo"])}<p><small>Links on this page go to the official sites. Some may become affiliate links, which earn us a commission at no cost to you.</small></p>{ad_slot("guide-bottom")}'
        urls.append(page(f'{g["slug"]}/index.html', g["title"], g["desc"], gb,
            [{"@context":"https://schema.org","@type":"Article","headline":g["h1"],"description":g["desc"],"datePublished":TODAY,"dateModified":TODAY,"author":{"@type":"Organization","name":CONFIG["name"]}}], crumbs=g["h1"]))
    gcards = "".join(f'<a class="card" href="{g["slug"]}/"><h3>{g["h1"]}</h3><p>{g["desc"][:110]}…</p></a>' for g in GUIDES)
    cards = "".join(f'<a class="card" href="{t["slug"]}/"><h3>{t["h1"]}</h3><p>{t["desc"][:110]}…</p></a>' for t in TOOLS)
    home = f'''<h1>Free calculators for video editors and creators</h1>
<p class="lead">File sizes, bitrates, timecode, aspect ratios, script length, pricing and more. No sign-up, nothing uploaded, works on your phone.</p>
<a class="card" href="personalized-santa-video/" style="display:block;margin:18px 0;border:2px solid var(--ink)"><h3>New: Nice List Video, a free personalized video from Santa</h3><p>Your child&#39;s name on Santa&#39;s Nice List, their good deeds, their wish and an APPROVED stamp, in a 40-second video. Free, in your browser.</p></a><a class="card" href="gifts-for-video-editors/" style="display:block;margin:18px 0;border:2px solid var(--acc)"><h3>Holiday gift guide: gifts for video editors and YouTubers</h3><p>20+ gift ideas from $10 stocking stuffers to the upgrades they keep putting off, picked by a working editor.</p></a><a class="card" href="launch-video-playbook/" style="display:block;margin:18px 0;border:2px solid var(--ink)"><h3>New guide: how to make a SaaS launch video</h3><p>The 45-second structure with timings, 5 hook formulas and a pre-send checklist for 30-60s launch videos.</p></a><a class="card" href="wedding-invitation-video-maker/" style="display:block;margin:18px 0;border:2px solid var(--ink)"><h3>New: Invite Reel, wedding invite and New Year greeting videos</h3><p>Make a wedding video invitation, save the date or a New Year 2027 greeting for your business. Hindi or English, your photo and song, ready for WhatsApp.</p></a><a class="card" href="address-labels/" style="display:block;margin:18px 0;border:2px solid var(--ink)"><h3>New: LabelSheet, address labels from a spreadsheet</h3><p>Paste your holiday card list from Excel, Google Sheets or Numbers and download print-ready Avery 5160 or A4 label sheets. No mail merge.</p></a><a class="card" href="year-reel/" style="display:block;margin:18px 0;border:2px solid var(--ink)"><h3>New: Year Reel, a free year in review video maker</h3><p>Type your 2026 numbers, pick a style and download a recap video for Reels, TikTok, Shorts and LinkedIn. Runs in your browser.</p></a><div class="grid" id="tools">{cards}</div>{ad_slot("home")}<h2>Guides</h2><div class="grid">{gcards}</div>{promo("video")}<div class="promo" style="background:#0D0E22;color:#F1EADF;border:1px solid #4A2C63;border-left:4px solid #FFB55E"><p><b>Pixel Notes, free every Tuesday.</b> One small useful thing a week for students and anyone figuring out their 20s: study systems, free tools and money basics.</p>
<p><a style="color:#FFB55E" href="pixel-notes/">See the notes and subscribe →</a></p></div>'''
    urls.insert(0, page("index.html", f'{CONFIG["name"]}: {CONFIG["tagline"]}', "Free online calculators for video editors, motion designers and content creators: file size, bitrate, timecode, aspect ratio, script length, editing rates and more.", home,
        [{"@context": "https://schema.org", "@type": "WebSite", "name": CONFIG["name"], "url": CONFIG["base_url"] + "/"}]))

    static = {
     "about": ("About", f'''<h1>About {CONFIG["name"]}</h1><p>{CONFIG["name"]} is a set of small, fast calculators built by a working freelance video editor and motion designer. They answer the questions that come up on every project: will this file fit, what bitrate do I export at, how long will this script run, and what should I charge.</p>
<p>Every tool runs in your browser. Nothing you type or upload is sent to a server.</p><p>Spotted a mistake or want a new tool? <a href="../contact/">Get in touch</a>.</p>'''),
     "contact": ("Contact", f'''<h1>Contact</h1><p>Video or website project? Use the <a href="../northcut/#contact">Northcut Studio form</a>, we reply within 24 hours.</p><p>Questions, bug reports or tool ideas: {('email <a href="mailto:'+CONFIG["contact_email"]+'">'+CONFIG["contact_email"]+'</a>') if CONFIG["contact_email"] else 'open a request on <a href="https://github.com/Adityacol/clipmath/issues">GitHub</a>'}.</p>'''),
     "privacy": ("Privacy policy", f'''<h1>Privacy policy</h1><p>Last updated {TODAY}.</p>
<p>The calculators on {CONFIG["name"]} run entirely in your browser. We do not collect, store or send what you type into them.</p>
<h2>Advertising and cookies</h2><p>We may show ads from Google AdSense and other ad partners. Third-party vendors, including Google, use cookies to serve ads based on your previous visits to this and other websites. Google's use of advertising cookies enables it and its partners to serve ads based on your visits to this site and/or other sites on the Internet. You can opt out of personalised advertising at <a href="https://www.google.com/settings/ads" rel="nofollow">Google Ads Settings</a> or <a href="https://www.aboutads.info/choices/" rel="nofollow">aboutads.info</a>.</p>
<p>Where required (for example in the EEA, UK and Switzerland) we ask for your consent before personalised ads are shown, using a Google-certified consent tool.</p>
<h2>Analytics</h2><p>We may use Google Analytics to count visits and see which tools are used. This uses cookies and collects anonymous usage data.</p>
<h2>Affiliate and product links</h2><p>Some links point to our own products or partner products. We may earn a commission if you buy, at no extra cost to you.</p>
<h2>Contact</h2><p>Questions about this policy: see the <a href="../contact/">contact page</a>.</p>'''),
     "terms": ("Terms of use", f'''<h1>Terms of use</h1><p>The tools on {CONFIG["name"]} are free and provided as is. Results are estimates; check important numbers (file limits, prices, taxes) before relying on them. We are not liable for decisions made from these results. Platform specs change; always confirm with the platform.</p>'''),
    }
    for slug, (t, b) in static.items():
        urls.append(page(f"{slug}/index.html", f'{t} | {CONFIG["name"]}', f'{t} for {CONFIG["name"]}.', b))

    urls.append(f"{CONFIG['base_url']}/year-reel/")  # hand-built app, not generated
    urls.append(f"{CONFIG['base_url']}/address-labels/")  # hand-built app, not generated
    urls.append(f"{CONFIG['base_url']}/project-report/")  # hand-built app, not generated
    urls.append(f"{CONFIG['base_url']}/wedding-invitation-video-maker/")  # built by _src/invite-reel/build.py
    urls.append(f"{CONFIG['base_url']}/new-year-greeting-video-maker/")
    urls.append(f"{CONFIG['base_url']}/personalized-santa-video/")  # built by _src/santa/build.py
    urls.append(f"{CONFIG['base_url']}/launch-video-playbook/")  # hand-built guide, not generated
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{u}</loc><lastmod>{TODAY}</lastmod></url>\n" for u in urls) + "</urlset>\n"
    open(os.path.join(OUT, "sitemap.xml"), "w").write(sm)
    open(os.path.join(OUT, "robots.txt"), "w").write(f"User-agent: *\nAllow: /\nSitemap: {CONFIG['base_url']}/sitemap.xml\n")
    pub = CONFIG["adsense_client"].replace("ca-", "")
    open(os.path.join(OUT, "ads.txt"), "w").write(f"google.com, {pub}, DIRECT, f08c47fec0942fa0\n" if pub else "# add your ad network line here after approval\n")
    open(os.path.join(OUT, ".nojekyll"), "w").write("")
    open(os.path.join(OUT, "404.html"), "w").write(f'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Not found</title><p style="font-family:system-ui;padding:40px">Page not found. <a href="{CONFIG["base_url"]}/">Go to all tools</a></p>')
    print(f"built {len(urls)} pages into {OUT}")

if __name__ == "__main__":
    build()
