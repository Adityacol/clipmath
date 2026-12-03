# Website Tech Stack Detector: find out what any site is built with

Paste a list of websites and get back the **technologies each one uses**, grouped by category, plus **contact emails, phone and social links**. Like BuiltWith or Wappalyzer, but in bulk, for a fraction of a cent per site.

Detects **175+ technologies** including:
- **Ecommerce**: Shopify, WooCommerce, BigCommerce, Magento, Salesforce Commerce Cloud, Wix, Squarespace
- **CMS / site builders**: WordPress, Webflow, Framer, Wix, Squarespace, Ghost, HubSpot CMS, Drupal
- **Email & SMS**: Klaviyo, Mailchimp, Omnisend, Attentive, Postscript, ConvertKit, Beehiiv, ActiveCampaign
- **Analytics**: GA4, GTM, Segment, Mixpanel, Amplitude, PostHog, Hotjar, Clarity
- **Ad pixels**: Meta, TikTok, Google Ads, LinkedIn, Pinterest, Snap, Reddit, X
- **Payments**: Stripe, PayPal, Shop Pay, Klarna, Afterpay, Affirm, Paddle, Razorpay
- **Reviews, loyalty, upsell**: Yotpo, Judge.me, Okendo, Loox, Trustpilot, Smile.io, Rebuy
- **Chat & support**: Intercom, Drift, Zendesk, Gorgias, Tidio, Crisp
- **Frameworks, hosting & CDN**: Next.js, Nuxt, React, Vue, Cloudflare, Vercel, Netlify
- and many more (forms, scheduling, consent, video, A/B testing, auth, headless CMS)

## Use cases
- **Lead generation**: "Shopify stores that use Klaviyo but no reviews app", "WordPress sites with no analytics"
- **Agencies**: qualify prospects before outreach and personalize the pitch
- **SaaS sales**: find sites using a competitor's tool
- **Market research**: tech adoption across any list of domains

Use **Only keep sites using any of these** (e.g. `Shopify`) to filter. Sites that don't match are skipped and **not charged**.

## Input example
```json
{ "urls": ["allbirds.com", "gymshark.com", "notion.so"], "onlyMatching": ["Shopify"], "extractContacts": true }
```

## Output example
```json
{
  "domain": "allbirds.com", "status": 200, "title": "Allbirds ...",
  "cms": null, "ecommerce": "Shopify",
  "technologyNames": ["Shopify", "Klaviyo", "Google Tag Manager", "Meta Pixel", "Yotpo", "Cloudflare"],
  "technologies": [{ "name": "Shopify", "category": "Ecommerce" }],
  "emails": ["help@example.com"],
  "socials": { "instagram": "https://instagram.com/...", "tiktok": "https://tiktok.com/@..." },
  "phone": null, "language": "en"
}
```

## Pricing
**$2.00 per 1,000 websites** analyzed. No start fee. Failed or unreachable sites are free.

## Notes
- It reads the homepage HTML and response headers over plain HTTP (no browser), so it's fast: thousands of sites per minute.
- Tools that only load after user interaction or inside other scripts can be missed. Sites behind heavy bot protection may return an error row (free).
