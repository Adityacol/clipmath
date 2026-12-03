# Hacker News Scraper: Who's Hiring jobs, freelancer leads and HN search

Turn the monthly **"Ask HN: Who is hiring?"** thread into a clean job list with **company, role, location, remote/hybrid, salary, visa, employment type and contact emails** already split out. Also pulls **"Freelancer? Seeking freelancer?"** posts (client leads and freelancers), **"Who wants to be hired?"** candidates, and runs keyword searches over all HN stories and comments.

Uses the official HN Algolia API. No login, no proxies, nothing gets blocked.

## Why people use it
- **Job seekers**: filter hundreds of HN jobs by keyword, remote and location in seconds
- **Recruiters**: get the "Who wants to be hired" candidate list with technologies, location and email
- **Freelancers and agencies**: find companies posting "SEEKING FREELANCER" every month
- **Founders and marketers**: monitor mentions of your product, competitors or keywords on HN
- **Job boards**: feed fresh startup jobs into your site every month

## Input example
```json
{ "mode": "whoIsHiring", "months": 1, "keywords": ["python", "rust"], "remoteOnly": true, "location": "Europe" }
```

## Output example (job)
```json
{
  "type": "job", "company": "WireScreen",
  "role": "Senior Software Engineer (Backend) & Senior Machine Learning Engineer",
  "location": "NYC - hybrid", "remote": "hybrid", "employmentType": "full-time",
  "salary": "$180k-$225k", "visa": null, "emails": ["jobs@example.com"],
  "urls": ["https://example.com/careers"],
  "headline": "WireScreen (Series A) | Senior Software Engineer ... | NYC - hybrid | Full-time",
  "url": "https://news.ycombinator.com/item?id=...", "author": "...", "createdAt": "2026-12-01T16:02:11Z",
  "thread": "Ask HN: Who is hiring? (December 2026)", "text": "full post text"
}
```
`remote` is `true`, `false` or `"hybrid"`. Fields are parsed from the post's first line, which most posters format as `Company | Role | Location | Type`. The full text is always included.

## Modes
| Mode | What you get |
|---|---|
| Who is hiring | Structured job posts from the latest N monthly threads |
| Seeking freelancer | Posts tagged `freelancer` (seeking work) or `client` (seeking a freelancer) |
| Who wants to be hired | Candidates with location, remote, technologies, email |
| Search stories / comments | Any keyword, with date and minimum-points filters, newest or most relevant first |

## Pricing
Pay per result: **$2.00 per 1,000 results**. A full month of "Who is hiring?" (200 to 400 posts) costs well under $1.

## Notes
- Keyword search returns up to 1,000 hits per keyword (an Algolia API limit). Add a `since` date or more specific keywords for more.
- Only public HN data is used. Please respect the posters' contact preferences.
