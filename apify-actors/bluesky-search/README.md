# Bluesky Search Scraper: posts, users and profile feeds

Search Bluesky the way you search X. Get posts for any keyword, phrase or #hashtag, find accounts by topic, or download every post from a list of profiles. It uses Bluesky's own public API, so **no login, no cookies, no proxies, and no blocked runs**.

## What you can do
- **Search posts** by keyword, exact phrase or hashtag, newest first or top posts
- Filter by **date range**, **language** and **author**
- **Search users** by topic or name (bio, follower counts, post counts)
- **Pull profile feeds**: all posts from any handle or profile URL, with or without replies
- Export to JSON, CSV, Excel, or send straight to Google Sheets, Make, Zapier, n8n or your AI agent (MCP)

## Use cases
- Brand and competitor monitoring now that a big part of tech, media and politics moved to Bluesky
- Social listening and sentiment research
- Finding creators, journalists and founders to reach out to
- Datasets for research and AI training

## Input example
```json
{ "mode": "posts", "queries": ["#buildinpublic", "\"product hunt\""], "maxItems": 500, "sort": "latest", "since": "2026-11-01", "lang": "en" }
```

## Output example (post)
```json
{
  "type": "post", "query": "#buildinpublic",
  "url": "https://bsky.app/profile/example.bsky.social/post/3m...",
  "text": "Shipped v2 today...", "createdAt": "2026-12-02T10:14:00.000Z",
  "authorHandle": "example.bsky.social", "authorName": "Example",
  "likeCount": 42, "repostCount": 5, "replyCount": 3, "quoteCount": 1,
  "hashtags": ["buildinpublic"], "links": ["https://example.com"], "images": [], "isReply": false
}
```
User results include handle, display name, bio, followers, following, post count and profile URL.

## Pricing
Pay per result: **$1.00 per 1,000 results**. No start fee. Set a max charge per run and the actor stops when it's reached.

## Notes
- Data comes from Bluesky's public AppView API and covers public posts only.
- Search depth is limited by what Bluesky's search returns for a query (usually thousands of posts). Use several narrower terms or date ranges for big pulls.
- Questions or a missing field? Open an issue on the Issues tab.
