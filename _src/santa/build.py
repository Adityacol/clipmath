#!/usr/bin/env python3
"""Builds the Nice List Video page (personalised message-from-Santa video maker).

  python3 _src/santa/build.py   (run from the repo root)

Outputs personalized-santa-video/index.html. Reuses the Invite Reel base CSS.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
BASE = "https://adityacol.github.io/clipmath"
SLUG = "personalized-santa-video"
PRODUCT_ID = "kAxGU_g-AqbIuuqRlFIUGw=="  # set once the Gumroad product exists; empty hides the HD offer
BUY_URL = "https://launchmotion.gumroad.com/l/nicelist"
PRICE = "$9"
PRICE_NUM = "9"
GSV = "5Rrgk1FXsKtMBaziN7wGIIT_TaT6aooLo5CkNRYBJQ0"

TITLE = "Free Personalized Santa Video for Kids, with your child's name"
DESC = ("Make a free personalised message-from-Santa video in 2 minutes. Your child's name is written in Santa's Nice List, "
        "the elves list their good deeds, their wish, an APPROVED stamp and Santa's sleigh. No sign up, no app, nothing uploaded.")

PRICING = f"""<div class="cards">
  <div class="card"><div>Free</div><div class="p">$0</div><ul><li>Every scene, style and format</li><li>720p MP4</li><li>Small "Made free at Northcut" tag</li></ul></div>
  <div class="card"><div>HD</div><div class="p">{PRICE} <span style="font-size:15px;font-weight:500;color:var(--mute)">once</span></div><ul><li>1080p, no tag</li><li>Printable Nice List certificate</li><li>Unlimited videos for all your kids, nieces and nephews</li></ul><a class="btn alt" style="display:block;text-align:center;text-decoration:none" href="{BUY_URL}" target="_blank" rel="noopener">Get HD</a></div>
</div>
<p class="note">Paid securely by card or PayPal through Gumroad. You get a license key on the receipt. Paste it under the preview and HD unlocks on that device.</p>"""
FREE_ONLY = """<p>It's free: every scene, style and format, as a 720p MP4 with a small "Made free at Northcut" tag at the bottom.</p>"""

BODY = """
<h2>How it works</h2>
<p><b>1.</b> Type your child's name, age and town. <b>2.</b> Add up to three good things they did this year, the gift on their wish list, and a short message from Santa. <b>3.</b> Add a photo if you like, pick a style, press play, then download. It takes about two minutes and the video is around 40 seconds.</p>

<h2>What's in the video</h2>
<ul>
<li><b>A special delivery from the North Pole</b>, sealed with Santa's wax seal, with your child's name written in gold.</li>
<li><b>Santa's Nice List book</b>, where a quill writes their name and ticks it.</li>
<li><b>A report from the elves</b> with the good things they did this year.</li>
<li><b>Their photo</b> as a polaroid from the elf photo department (optional).</li>
<li><b>Their wish</b> on a gift tag with their name.</li>
<li><b>Santa's final decision</b>: a big NICE LIST APPROVED stamp.</li>
<li><b>Santa's sleigh across the moon</b>, a message signed by Santa, and how many sleeps are left until Christmas.</li>
</ul>
<p>There's a gentle music box carol with sleigh bells, or you can add your own song. The video has no voice, so it works for any child's name in any spelling.</p>

<h2>Ideas for the good deeds</h2>
<p>Be specific. Kids light up when Santa knows the real details: <i>Helped Grandma carry the shopping</i> · <i>Was brave at the dentist</i> · <i>Learned to ride without stabilisers</i> · <i>Was kind to the new kid at school</i> · <i>Read a whole chapter book</i> · <i>Fed the dog every morning</i> · <i>Made Dad a birthday card</i>.</p>

<h2>Ideas for Santa's message</h2>
<ul>
<li>Keep being kind, and remember to go to sleep early on Christmas Eve!</li>
<li>Mrs Claus says your drawings are her favourite. Keep it up!</li>
<li>Rudolph asked if you could leave him a carrot this year.</li>
<li>Be gentle with your little sister, and I'll see you soon!</li>
</ul>

<h2 id="pricing">Pricing</h2>
{pricing}

<h2 id="faq">FAQ</h2>
<h3>Is it really free?</h3>
<p>Yes. Make as many as you like. The free video is 720p with a small tag at the bottom.{hd_faq}</p>
<h3>Does Santa say my child's name out loud?</h3>
<p>No, the name is written on screen (on the Nice List, the gift tag and the stamp) with music and sound effects. That way it works for every name and spelling, with no robotic voice.</p>
<h3>Does it work on my phone?</h3>
<p>Yes, in Chrome on Android and Safari on iPhone. Keep the screen on while it records: it takes as long as the video, about 40 seconds. You can then send it on WhatsApp or iMessage, play it on the TV, or post it.</p>
<h3>Which format should I pick?</h3>
<p>9:16 for phones and stories, 16:9 to play it on a TV or laptop, 1:1 or 4:5 for a feed post.</p>
<h3>Are my child's name and photo uploaded anywhere?</h3>
<p>No. Everything happens inside your browser. Their details and photo are saved only on your own device so you can come back and edit.</p>
<h3>Can I make one for each of my kids?</h3>
<p>Yes. Change the name and details and download again. There's no limit.</p>
<h3>I paid for HD. Where is my key?</h3>
<p>It's on your Gumroad receipt email and in your Gumroad library. Paste it into the box under the preview.</p>
"""

FORM = """
<div class="panel">
  <div class="sec">
    <h3>1. Your child</h3>
    <div class="grid3">
      <div><label for="name">First name</label><input id="name" maxlength="22" autocomplete="off"></div>
      <div><label for="age">Age</label><input id="age" maxlength="3" inputmode="numeric"></div>
      <div><label for="from">Town or city</label><input id="from" maxlength="26"></div>
    </div>
    <div style="margin-top:10px"><label for="photo">Photo (optional)</label><input id="photo" type="file" accept="image/*"><button class="ghost hide" id="photoClear" style="margin-top:6px">Remove photo</button></div>
  </div>
  <div class="sec">
    <h3>2. What the elves noticed</h3>
    <div><label for="deed0">Good deed 1</label><input id="deed0" maxlength="70"></div>
    <div style="margin-top:8px"><label for="deed1">Good deed 2</label><input id="deed1" maxlength="70"></div>
    <div style="margin-top:8px"><label for="deed2">Good deed 3</label><input id="deed2" maxlength="70"></div>
    <p class="note">Leave any of them empty to skip it.</p>
  </div>
  <div class="sec">
    <h3>3. The wish and the message</h3>
    <div><label for="wish">On their wish list (leave empty to skip)</label><input id="wish" maxlength="40"></div>
    <div style="margin-top:8px"><label for="wishNote">Line under the wish</label><input id="wishNote" maxlength="44"></div>
    <div style="margin-top:8px"><label for="message">Message from Santa</label><textarea id="message" maxlength="130"></textarea></div>
    <div class="grid2" style="margin-top:8px">
      <div><label for="signoff">Signed</label><input id="signoff" maxlength="24"></div>
      <div><label style="margin-top:28px;display:flex;gap:8px;align-items:center;color:var(--ink)"><input type="checkbox" id="sleeps" style="width:auto">Show sleeps until Christmas</label></div>
    </div>
  </div>
  <div class="sec">
    <h3>4. Style and sound</h3>
    <div class="themes" id="themes"></div>
    <div class="grid2" style="margin-top:12px">
      <div><label for="format">Format</label>
        <select id="format"><option value="story">9:16 phone, stories</option><option value="wide">16:9 TV, laptop</option><option value="portrait">4:5 feed post</option><option value="square">1:1 square</option></select></div>
      <div><label for="music">Sound</label>
        <select id="music"><option value="tune">Music box carol and sleigh bells</option><option value="own">My own song (MP3)</option><option value="off">No sound</option></select></div>
    </div>
    <div id="songRow" class="hide" style="margin-top:10px">
      <div class="grid2"><div><label for="song">Song file</label><input id="song" type="file" accept="audio/*"></div>
      <div><label for="songStart">Start song at (seconds)</label><input id="songStart" type="number" min="0" step="1" value="0"></div></div>
      <p class="note" id="songMsg">Your song stays on your device. Pick it again after reloading the page.</p>
    </div>
    <div style="margin-top:10px"><label for="pace">Pace</label>
      <select id="pace"><option value="1">Normal</option><option value="0.85">Faster</option><option value="1.2">Slower</option></select></div>
  </div>
</div>
"""

STAGE = f"""
<div class="stage">
  <div class="panel">
    <div class="screen" id="screen"><canvas id="cv" width="540" height="960" aria-label="Video preview"></canvas></div>
    <div class="ctrl">
      <button class="btn sm" id="play">Play</button>
      <input type="range" id="scrub" min="0" max="1000" value="0" aria-label="Seek">
      <span id="time" style="font-size:13px;color:var(--mute);min-width:42px;text-align:right">0:00</span>
    </div>
    <button class="btn" id="export">Download free video (720p)</button>
    <div id="exportProg" class="hide" style="margin-top:10px"><progress id="prog" max="1" value="0"></progress><p class="note" id="progTxt">Recording… keep this tab open and on screen.</p></div>
    <p class="note" id="fmtNote"></p>
    <div class="pro" id="proBox">
      <div><b>Nice List HD</b><span class="badge">{PRICE} once</span></div>
      <p class="note" style="margin-top:4px">1080p with no tag, a printable Nice List certificate, and unlimited videos.</p>
      <div class="row"><a class="btn alt sm" id="buy" href="{BUY_URL}" target="_blank" rel="noopener" style="text-decoration:none;text-align:center;flex:0 0 auto">Get HD</a>
      <input id="key" placeholder="Paste your license key" autocomplete="off"><button class="btn sm" id="unlock">Unlock</button></div>
      <p class="note" id="keyMsg"></p>
    </div>
    <div class="pro hide" id="proOn">
      <div class="okmsg">HD unlocked. Merry Christmas!</div>
      <button class="btn alt" id="cert" style="margin-top:10px">Download the Nice List certificate</button>
    </div>
  </div>
</div>
"""

EXTRA_CSS = """
:root{--acc:#7a1020;--hi:#f0c56a}
.sw{height:58px}
.sw em{position:absolute;left:8px;top:6px;font-style:normal;font-size:11px;font-weight:600;text-align:left;line-height:1.1;max-width:70%}
.themes{grid-template-columns:repeat(4,1fr)}
.hero h1 em{color:var(--acc)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .hero h1 em{color:var(--hi)}}
@media (max-width:520px){.themes{grid-template-columns:repeat(2,1fr)!important}.grid2,.grid3{grid-template-columns:1fr}}
"""

def build():
    css = (HERE.parent / "invite-reel" / "base.css").read_text() + EXTRA_CSS
    js = (HERE / "app.js").read_text()
    url = f"{BASE}/{SLUG}/"
    offers = [{"@type": "Offer", "price": "0", "priceCurrency": "USD", "description": "Free 720p video with a small tag"}]
    if PRODUCT_ID:
        offers.append({"@type": "Offer", "price": PRICE_NUM, "priceCurrency": "USD", "description": "HD: 1080p, no tag, certificate, unlimited videos"})
    ld = {"@context": "https://schema.org", "@type": "WebApplication", "name": "Nice List Video: personalized Santa video maker", "url": url,
          "applicationCategory": "MultimediaApplication", "operatingSystem": "Any (browser)", "offers": offers}
    body = BODY.replace("{pricing}", PRICING if PRODUCT_ID else FREE_ONLY).replace(
        "{hd_faq}", " HD removes the tag, exports 1080p and adds a printable Nice List certificate." if PRODUCT_ID else "")
    if not PRODUCT_ID:
        body = body.replace("""<h3>I paid for HD. Where is my key?</h3>
<p>It's on your Gumroad receipt email and in your Gumroad library. Paste it into the box under the preview.</p>
""", "")
    html = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{TITLE}</title>
<meta name="description" content="{DESC}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow">
<meta name="google-site-verification" content="{GSV}">
<meta property="og:title" content="A personalised video from Santa, free in 2 minutes">
<meta property="og:description" content="{DESC}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{url}og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 rx=%2224%22 fill=%22%237a1020%22/><path d=%22M50 18l9 20 22 2-17 14 5 22-19-12-19 12 5-22-17-14 22-2z%22 fill=%22%23f0c56a%22/></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;800;900&family=Great+Vibes&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600;1,700&family=Cinzel:wght@600;700&family=Instrument+Serif:ital@1&display=swap" rel="stylesheet">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<style>
{css}
</style>
</head>
<body>
<header><div class="wrap bar">
<a class="logo" href="./" style="gap:8px"><svg width="26" height="26" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="24" fill="#7a1020"/><path d="M50 18l9 20 22 2-17 14 5 22-19-12-19 12 5-22-17-14 22-2z" fill="#f0c56a"/></svg>Nice List Video</a>
<nav>{'<a href="#pricing">Pricing</a>' if PRODUCT_ID else ''}<a href="#faq">FAQ</a><a href="../">More free tools</a></nav>
</div></header>
<main class="wrap">
<section class="hero">
<h1>A video from Santa, <em>with their name on the Nice List.</em></h1>
<p>Type your child's name, a few good things they did this year and what they wished for. Download a magical 40-second video from the North Pole in 2 minutes. Free, no sign up, nothing uploaded.</p>
</section>
<section class="app" id="app">
{FORM}
{STAGE}
</section>
<section class="content">
{body}
</section>
</main>
<footer><div class="wrap">Nice List Video is part of <a href="../">Northcut</a>, free tools for video makers. · <a href="../privacy/">Privacy</a> · <a href="../terms/">Terms</a></div></footer>
<script>window.NL_PRODUCT_ID={json.dumps(PRODUCT_ID)};</script>
<script>
{js}
</script>
</body>
</html>
"""
    out = ROOT / SLUG / "index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(html)
    print("wrote", out.relative_to(ROOT), len(html))

if __name__ == "__main__":
    build()
