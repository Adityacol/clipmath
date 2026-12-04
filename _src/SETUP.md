# Northcut free tools site: what's built and what you need to do

## What's built (in tools-site/site/)
12 free calculators for video editors and creators, plus home, about, contact, privacy, terms:
file size, bitrate for a size limit, aspect ratio, timecode add/subtract, frames to time, script length (words to minutes),
editing price quote, freelance hourly rate, YouTube earnings (RPM), engagement rate, SRT subtitle shifter, social video sizes.

SEO: unique title + description per page, canonical URLs, FAQ + WebApplication + breadcrumb schema (FAQ dropdowns can show in Google),
sitemap.xml, robots.txt, internal links between tools, fast pages (no frameworks), mobile-first, dark mode.
Money: 2 ad slots per tool page (switch on by setting ADSENSE_CLIENT and rebuilding), ads.txt generated automatically,
and a box on every page linking to your Gumroad store (launchmotion.gumroad.com).
Privacy policy already has the AdSense cookie wording Google asks for.

Rebuild after changes: `python3 build.py` (env vars: BASE_URL, ADSENSE_CLIENT, GA_ID, CONTACT_EMAIL).

## Steps only you can do
1. **Create an empty public GitHub repo called `clipmath`** (github.com/new, public, no README). Tell me when it exists and I push it and turn on GitHub Pages. It'll be live at https://adityacol.github.io/clipmath/ (free).
2. **Google Search Console** (free): search.google.com/search-console → add the URL prefix property → I'll add the verification tag → submit sitemap.xml. This is what gets Google to index the pages.
3. **Ads**, two routes:
   - **AdSense (best pay)**: Google won't approve a github.io address, you need your own domain. A .com is about ₹800-1,000/yr, a .in or .site is often under ₹200 the first year (Cloudflare Registrar / Namecheap / Hostinger). Point it at GitHub Pages (I'll do the DNS + CNAME steps with you). Then apply at adsense.google.com with your PAN/address; approval takes days to weeks and usually wants some traffic + content first.
   - **Free, no domain**: Adsterra or Monetag accept subdomains like github.io. Lower pay and pushier ads, OK to start. Send me the code they give you and I'll drop it into the slots.
4. **Contact email**: give me an email to show on the contact page (privacy policies need one). A new free Gmail is fine.

## Honest expectations
SEO sites are slow. Google usually takes 1-3 months to start sending real traffic to a new site, and tool-site ad income is roughly $2-10 per 1,000 visitors. This is a long-term side income, not part of the December target. The fastest money from it is the Gumroad box, since editors who use these tools are exactly your buyers.

## Free ways to get it traffic faster
- Answer questions on r/VideoEditing, r/editors, r/NewTubers with a tool link only when it actually answers the question (Reddit bans link-dropping).
- One short screen recording per tool ("how big will my 4K export be?") as a Reel/Short with the link in bio.
- Add 2-3 new tools a week; more pages = more search entry points. Ideas queued: render time estimator, storage for a shoot (card size calculator), LUFS loudness targets per platform, caption safe-zone overlay, thumbnail text checker.
- Pin each tool on Pinterest (creator niche does well there and it's free).
