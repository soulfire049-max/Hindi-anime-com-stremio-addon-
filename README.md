# Hindi Anime Stremio Catalog Add-on

A Node.js Stremio addon starter that exposes a searchable catalog and metadata from the public HTML pages of `https://hindi-anime.com`.

## Important limitations
- This is a **catalog/metadata integration**, not a video-stream extractor.
- It does not bypass logins, DRM, paywalls, anti-bot controls, or site restrictions.
- Episode entries are metadata only. Stream results are empty unless you configure direct URLs that you own or are licensed to distribute.
- The website's HTML selectors may need adjustment. Check the site's terms and obtain permission before operating a live integration.

## Run locally
Requires Node.js 18+.

```bash
npm install
npm start
```

The Stremio addon manifest is served at:

`http://localhost:7000/manifest.json`

Health endpoint:

`http://localhost:7001/health`

In Stremio, use **Add-ons → Community Add-ons → paste the manifest URL**. For Stremio on another device, `localhost` will not work; deploy the server to a reachable HTTPS host and use that URL.

## Optional authorized streams
Set `AUTHORIZED_STREAM_URLS` to comma-separated `hindi-anime:<encoded-page-url>=<direct-authorized-media-url>` entries. Only use direct URLs you own or are explicitly licensed to distribute. Never place private credentials in this variable.

## Adapt the site parser
The selectors in `site.js` are generic. Inspect the site's public markup and update `parseCards`, `getAnimeById`, and `getEpisodes` if its page structure differs.
