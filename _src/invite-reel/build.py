#!/usr/bin/env python3
"""Builds the two Invite Reel pages from one template.

  python3 _src/invite-reel/build.py   (run from the repo root)

Outputs wedding-invitation-video-maker/index.html and new-year-greeting-video-maker/index.html.
"""
import json, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
BASE = "https://adityacol.github.io/clipmath"
PRODUCT_ID = ""  # set once the Gumroad product exists; empty hides the HD offer
BUY_URL = "https://launchmotion.gumroad.com/l/invitereel"
PRICE = "₹499"
PRICE_NUM = "499"
CURRENCY = "INR"
GSV = "5Rrgk1FXsKtMBaziN7wGIIT_TaT6aooLo5CkNRYBJQ0"

PAGES = {
    "wedding-invitation-video-maker": dict(
        mode="wedding",
        title="Wedding Invitation Video Maker, free for WhatsApp and Instagram",
        desc="Make an Indian wedding invitation video or save the date in 2 minutes. Names, haldi, mehendi, sangeet and wedding details, couple photo, Hindi or English, your own song. Free, no sign up, no app.",
        og="Wedding invite video in 2 minutes",
        h1="Your wedding invite, <em>as a video</em>. Ready for WhatsApp in 2 minutes.",
        lead="Type the names and functions, add a couple photo and your song, pick a style, and download a vertical video invite for WhatsApp and Instagram. Works in Hindi and English. Runs in your browser, no sign up, no app, nothing uploaded.",
        name="Invite Reel: wedding invitation video maker",
        other=("new-year-greeting-video-maker", "Need a New Year greeting video for your shop or business? Make one here."),
        body="""
<h2>How it works</h2>
<p><b>1.</b> Choose <b>Wedding invite</b> or <b>Save the date</b>. <b>2.</b> Type the bride's and groom's names, the families, and each function: haldi, mehendi, sangeet, wedding, reception, with date, time and venue. <b>3.</b> Add a couple photo and your own song if you like. <b>4.</b> Pick a style (Royal, Pastel floral, Temple gold, Midnight gold or Minimal), press play, then download. Send the MP4 straight on WhatsApp or post it as a Reel or Story.</p>

<h2>What goes in a wedding video invitation</h2>
<p>Most Indian video invites follow the same order, and this maker does it for you:</p>
<ul>
<li><b>An opening line</b>, such as ॥ श्री गणेशाय नमः ॥, "With the blessings of our elders" or a line from a prayer.</li>
<li><b>The couple's names</b> with the families: "Daughter of Mrs & Mr Sharma", "Son of Mrs & Mr Mehta".</li>
<li><b>One screen per function</b> with the date, time and venue, so guests can screenshot the one they need.</li>
<li><b>A closing line and RSVP</b>: "Your presence is our blessing", a contact number and your wedding hashtag.</li>
</ul>

<h2>Wedding invite video wording ideas</h2>
<h3>Opening lines</h3>
<p>॥ श्री गणेशाय नमः ॥ · With the blessings of our families · Two hearts, one journey · बड़ों के आशीर्वाद से · By the grace of God</p>
<h3>Closing lines</h3>
<p>Your presence is our blessing · We can't wait to celebrate with you · आपकी उपस्थिति प्रार्थनीय है · Join us as we begin forever · Come for the pheras, stay for the dance floor</p>
<h3>Hashtag ideas</h3>
<p>Mix the names: #RiyaWedsArjun, #ArRiya, #RiyaKiArjun, #MehtaSharmaShaadi. Keep it short so guests can type it.</p>

<h2>Save the date videos</h2>
<p>Switch to <b>Save the date</b> for a shorter teaser: names, the date in big type, the city and "Formal invitation to follow". Send it 2 to 3 months before the wedding so out-of-town guests can book travel.</p>

<h2 id="pricing">Pricing</h2>
{pricing}

<h2 id="faq">FAQ</h2>
<h3>Is it really free?</h3>
<p>Yes. Every style, format and function is free. The free video is 720p with a small "Made free with Invite Reel" tag at the bottom. HD removes the tag, exports 1080p and gives you each screen as an image too.</p>
<h3>Can I write the invite in Hindi?</h3>
<p>Yes. Type in Hindi (Devanagari) in any box and it shows in a matching font. You can mix Hindi and English, for example a Hindi opening line with English names.</p>
<h3>Can I add our own song?</h3>
<p>Yes. Choose "My own song" under Sound and pick an MP3 from your phone or computer. You can choose where the song starts. A soft built-in tune is used if you don't add one. For a video you post publicly, Instagram may mute well-known film songs, so the built-in tune or a royalty-free track is safer there.</p>
<h3>Does it work on my phone?</h3>
<p>Yes, in Chrome on Android and Safari on iPhone. Keep the screen on while the video records, it takes as long as the video (about 30 seconds). A laptop is a bit faster to type on.</p>
<h3>Will the video play on WhatsApp?</h3>
<p>Yes. You get an MP4 in Chrome, Edge and Safari, which WhatsApp, Instagram and Facebook all accept. Pick the 9:16 format for WhatsApp status and Reels, or 1:1 for a feed post.</p>
<h3>Are our names and photos uploaded anywhere?</h3>
<p>No. Everything happens inside your browser. Your text and photo are saved only on your own device so you can come back and edit.</p>
<h3>I paid for HD. Where is my key?</h3>
<p>It is on your Gumroad receipt email and in your Gumroad library. Paste it into the box under the preview.</p>
""",
    ),
    "new-year-greeting-video-maker": dict(
        mode="newyear",
        title="New Year 2027 Greeting Video Maker for businesses, free",
        desc="Make a Happy New Year 2027 video for your shop, clinic, gym or business in 2 minutes: countdown, fireworks, your logo, message and offer. For WhatsApp status, Instagram and Google Business. Free, no sign up.",
        og="New Year 2027 greeting video in 2 minutes",
        h1="Happy New Year <em>2027</em>, from your business. As a video in 2 minutes.",
        lead="Add your logo, a thank-you message and your New Year offer, and download a countdown video with fireworks for WhatsApp status, Instagram Reels and your Google Business profile. Runs in your browser, no sign up, nothing uploaded.",
        name="Invite Reel: New Year greeting video maker",
        other=("wedding-invitation-video-maker", "Making a wedding invite or save the date? Use the wedding video maker."),
        body="""
<h2>How it works</h2>
<p><b>1.</b> Type your business name and upload your logo. <b>2.</b> Write a short thank-you message and, if you have one, a New Year offer with its last date. <b>3.</b> Pick a style and format, press play, then download. The video opens with a 3-2-1 countdown and fireworks, then your greeting, message, offer and contact details.</p>

<h2>Who it's for</h2>
<p>Sweet shops, cafés, salons, clinics, gyms, coaching centres, CA and law firms, real estate agents, boutiques, and anyone who wants to wish customers on WhatsApp status, Instagram and Google Business without hiring a designer.</p>

<h2>New Year message ideas for customers</h2>
<ul>
<li>Thank you for making 2026 so special. Wishing you and your family a happy and healthy 2027.</li>
<li>Thank you for trusting us all year. Here's to a brighter 2027 together.</li>
<li>नया साल आपके लिए खुशियाँ और सफलता लाए। धन्यवाद, आपके साथ के लिए।</li>
<li>New year, same promise: fresh, honest and on time. Happy New Year!</li>
</ul>
<h3>Offer lines that work</h3>
<p>Flat 20% off till 7 January · Free delivery on New Year orders · Buy 2 get 1 on gift boxes · New batch starts 5 January, register now · Free first consultation in January</p>

<h2 id="pricing">Pricing</h2>
{pricing}

<h2 id="faq">FAQ</h2>
<h3>Is it really free?</h3>
<p>Yes. Every style and format is free. The free video is 720p with a small tag at the bottom. HD removes the tag, exports 1080p and gives you each screen as an image for posts and print.</p>
<h3>Can I write in Hindi?</h3>
<p>Yes. Type in Hindi (Devanagari) in any box and it shows in a matching font.</p>
<h3>Can I use my own music?</h3>
<p>Yes, choose "My own song" under Sound and pick an MP3. A soft built-in tune is used otherwise. Use music you have the right to use if you post it publicly.</p>
<h3>Can I make videos for my clients?</h3>
<p>Yes. HD is one payment and you can make as many videos as you like, for your own business or for clients.</p>
<h3>Is my logo uploaded anywhere?</h3>
<p>No. Everything happens in your browser and is saved only on your device.</p>
<h3>I paid for HD. Where is my key?</h3>
<p>It is on your Gumroad receipt email and in your Gumroad library. Paste it into the box under the preview.</p>
""",
    ),
}

PRICING_HD_CARD = f"""  <div class="card"><div>HD</div><div class="p">{PRICE} <span style="font-size:15px;font-weight:500;color:var(--mute)">once</span></div><ul><li>1080p, no tag</li><li>Unlimited videos: wedding, save the date and New Year</li><li>Every screen as an image too</li></ul><a class="btn alt" style="display:block;text-align:center;text-decoration:none" href="{BUY_URL}" target="_blank" rel="noopener">Get HD</a></div>"""
PRICING_NOTE = """<p class="note">Paid securely by card through Gumroad. You get a license key on the receipt, paste it under the preview and HD unlocks on that device.</p>"""
PRICING = f"""<div class="cards">
  <div class="card"><div>Free</div><div class="p">₹0</div><ul><li>All styles, formats and functions</li><li>720p MP4</li><li>Small "Made free with Invite Reel" tag</li></ul></div>
  <div class="card"><div>HD</div><div class="p">{PRICE} <span style="font-size:15px;font-weight:500;color:var(--mute)">once</span></div><ul><li>1080p, no tag</li><li>Unlimited videos: wedding, save the date and New Year</li><li>Every screen as an image too</li></ul><a class="btn alt" style="display:block;text-align:center;text-decoration:none" href="{BUY_URL}" target="_blank" rel="noopener">Get HD</a></div>
</div>
<p class="note">Paid securely by card through Gumroad. You get a license key on the receipt, paste it under the preview and HD unlocks on that device.</p>"""

FORM = """
<div class="panel">
  <div class="sec">
    <h3>1. What are you making</h3>
    <div class="pills" id="modes">
      {mode_pills}
    </div>
  </div>

  <div class="sec" data-show="wedding std">
    <h3>2. The couple</h3>
    <div class="grid2">
      <div><label for="bride">Bride's name</label><input id="bride" maxlength="24"></div>
      <div><label for="groom">Groom's name</label><input id="groom" maxlength="24"></div>
    </div>
    <div class="grid2" style="margin-top:10px" data-show="wedding">
      <div><label for="brideFam">Bride's family line</label><input id="brideFam" maxlength="48"></div>
      <div><label for="groomFam">Groom's family line</label><input id="groomFam" maxlength="48"></div>
    </div>
    <div style="margin-top:10px" data-show="wedding"><label for="opener">Opening line</label><input id="opener" maxlength="44" placeholder="॥ श्री गणेशाय नमः ॥"></div>
    <div style="margin-top:10px" data-show="wedding"><label for="together">Second line</label><input id="together" maxlength="44"></div>
    <div style="margin-top:10px"><label for="photo">Couple photo (optional)</label><input id="photo" type="file" accept="image/*"><button class="ghost hide" id="photoClear" style="margin-top:6px">Remove photo</button></div>
  </div>

  <div class="sec" data-show="wedding">
    <h3>3. Functions</h3>
    <div id="events"></div>
    <button class="ghost" id="addEv">+ Add a function</button>
  </div>

  <div class="sec" data-show="std">
    <h3>3. The date</h3>
    <div class="grid2">
      <div><label for="stdDate">Date</label><input id="stdDate" maxlength="22" placeholder="12 . 12 . 2026"></div>
      <div><label for="stdWhere">City or venue</label><input id="stdWhere" maxlength="40"></div>
    </div>
    <div style="margin-top:10px"><label for="stdNote">Closing line</label><input id="stdNote" maxlength="44"></div>
  </div>

  <div class="sec" data-show="wedding std">
    <h3>4. The ending</h3>
    <div data-show="wedding"><label for="closing">Closing line</label><input id="closing" maxlength="44"></div>
    <div class="grid2" style="margin-top:10px">
      <div data-show="wedding"><label for="rsvp">RSVP / contact</label><input id="rsvp" maxlength="50"></div>
      <div><label for="hashtag">Wedding hashtag</label><input id="hashtag" maxlength="30"></div>
    </div>
  </div>

  <div class="sec" data-show="newyear">
    <h3>2. Your business</h3>
    <div class="grid2">
      <div><label for="brand">Business name</label><input id="brand" maxlength="30"></div>
      <div><label for="year">Year</label><input id="year" maxlength="6"></div>
    </div>
    <div style="margin-top:10px"><label for="logo">Logo (optional, PNG works best)</label><input id="logo" type="file" accept="image/*"></div>
    <div style="margin-top:10px"><label for="greeting">Greeting</label><input id="greeting" maxlength="30"></div>
    <div style="margin-top:10px"><label for="message">Message to customers</label><textarea id="message" maxlength="160"></textarea></div>
  </div>
  <div class="sec" data-show="newyear">
    <h3>3. Offer and contact</h3>
    <div><label for="offer">New Year offer (leave empty to skip)</label><input id="offer" maxlength="60"></div>
    <div style="margin-top:10px"><label for="offerNote">Offer details</label><input id="offerNote" maxlength="60"></div>
    <div style="margin-top:10px"><label for="contact">Phone, handle or website</label><input id="contact" maxlength="44"></div>
  </div>

  <div class="sec">
    <h3>5. Style and sound</h3>
    <div class="themes" id="themes"></div>
    <div class="grid2" style="margin-top:12px">
      <div><label for="format">Format</label>
        <select id="format"><option value="story">9:16 WhatsApp status, Reels</option><option value="portrait">4:5 Instagram post</option><option value="square">1:1 WhatsApp, Facebook</option><option value="wide">16:9 YouTube, TV screen</option></select></div>
      <div><label for="music">Sound</label>
        <select id="music"><option value="bells">Soft built-in tune</option><option value="own">My own song (MP3)</option><option value="off">No sound</option></select></div>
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
      <div><b>Invite Reel HD</b><span class="badge">{PRICE} once</span></div>
      <p class="note" style="margin-top:4px">1080p with no tag, every screen as an image, and unlimited videos (wedding, save the date and New Year).</p>
      <div class="row"><a class="btn alt sm" id="buy" href="{BUY_URL}" target="_blank" rel="noopener" style="text-decoration:none;text-align:center;flex:0 0 auto">Get HD</a>
      <input id="key" placeholder="Paste your license key" autocomplete="off"><button class="btn sm" id="unlock">Unlock</button></div>
      <p class="note" id="keyMsg"></p>
    </div>
    <div class="pro hide" id="proOn">
      <div class="okmsg">HD unlocked. Thank you!</div>
      <button class="btn alt" id="stills" style="margin-top:10px">Download every screen as an image</button>
    </div>
  </div>
</div>
"""

EXTRA_CSS = """
.ev{border:1px solid var(--line);border-radius:12px;padding:12px;margin-bottom:10px}
.evh{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
.evh .x{width:32px;height:32px}
.sw{height:58px}
.sw em{position:absolute;left:8px;top:6px;font-style:normal;font-size:11px;font-weight:600;text-align:left;line-height:1.1;max-width:70%}
.hero h1 em{color:var(--acc)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .hero h1 em{color:var(--hi)}}
.other{display:block;margin:28px 0 0;padding:16px 18px;border:1px solid var(--line);border-radius:14px;background:var(--card);text-decoration:none}
@media (max-width:520px){.themes{grid-template-columns:repeat(3,1fr)!important}.grid2{grid-template-columns:1fr}}
"""

def build():
    css = (HERE / "base.css").read_text() + EXTRA_CSS
    js = (HERE / "app.js").read_text()
    for slug, p in PAGES.items():
        url = f"{BASE}/{slug}/"
        if p["mode"] == "newyear":
            pills = '<button class="pill" data-m="newyear">New Year greeting</button>'
        else:
            pills = ('<button class="pill" data-m="wedding">Wedding invite</button>'
                     '<button class="pill" data-m="std">Save the date</button>')
        ld = {"@context": "https://schema.org", "@type": "WebApplication", "name": p["name"], "url": url,
              "applicationCategory": "MultimediaApplication", "operatingSystem": "Any (browser)",
              "offers": [{"@type": "Offer", "price": "0", "priceCurrency": CURRENCY, "description": "Free 720p export with a small tag"},
                         {"@type": "Offer", "price": PRICE_NUM, "priceCurrency": CURRENCY, "description": "HD: 1080p, no tag, unlimited videos"}]}
        other_slug, other_txt = p["other"]
        html = f"""<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{p['title']}</title>
<meta name="description" content="{p['desc']}">
<link rel="canonical" href="{url}">
<meta name="robots" content="index,follow">
<meta name="google-site-verification" content="{GSV}">
<meta property="og:title" content="{p['og']}">
<meta property="og:description" content="{p['desc']}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{url}og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 rx=%2224%22 fill=%22%235a0f1e%22/><path d=%22M30 78V44a20 20 0 0 1 40 0v34%22 fill=%22none%22 stroke=%22%23e6b85c%22 stroke-width=%228%22/></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;800;900&family=Great+Vibes&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Cinzel:wght@600;700&family=Tiro+Devanagari+Hindi&display=swap" rel="stylesheet">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<style>
{css}
</style>
</head>
<body data-mode="{p['mode']}">
<header><div class="wrap bar">
<a class="logo" href="./" style="gap:8px"><svg width="26" height="26" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="24" fill="#5a0f1e"/><path d="M30 78V44a20 20 0 0 1 40 0v34" fill="none" stroke="#e6b85c" stroke-width="8"/></svg>Invite Reel</a>
<nav><a href="#pricing">Pricing</a><a href="#faq">FAQ</a><a href="../">More free tools</a></nav>
</div></header>
<main class="wrap">
<section class="hero">
<h1>{p['h1']}</h1>
<p>{p['lead']}</p>
</section>
<section class="app" id="app">
{FORM.replace('{mode_pills}', pills)}
{STAGE}
</section>
<section class="content">
{p['body'].replace('{pricing}', PRICING)}
<a class="other" href="../{other_slug}/">{other_txt} →</a>
</section>
</main>
<footer><div class="wrap">Invite Reel is part of <a href="../">ClipMath</a>, free tools for video makers. · <a href="../privacy/">Privacy</a> · <a href="../terms/">Terms</a></div></footer>
<script>window.IR_PRODUCT_ID={json.dumps(PRODUCT_ID)};</script>
<script>
{js}
</script>
</body>
</html>
"""
        if not PRODUCT_ID:
            html = html.replace(PRICING_HD_CARD, "").replace(PRICING_NOTE, "").replace('<a href="#pricing">Pricing</a>', "")
        out = ROOT / slug / "index.html"
        out.parent.mkdir(exist_ok=True)
        out.write_text(html)
        print("wrote", out.relative_to(ROOT), len(html))

if __name__ == "__main__":
    build()
