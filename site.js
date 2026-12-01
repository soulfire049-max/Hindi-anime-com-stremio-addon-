import * as cheerio from "cheerio";

const BASE = process.env.SITE_BASE_URL || "https://hindi-anime.com";
const HEADERS = { "user-agent": "HindiAnimeStremioCatalog/1.0 (metadata integration)" };

// This adapter intentionally reads only normal public HTML pages.
// Confirm the site's terms/permission before deploying a live integration.
async function getHtml(url) {
  const response = await fetch(url, { headers: HEADERS });
  if (!response.ok) throw new Error(`Site returned HTTP ${response.status}: ${url}`);
  return await response.text();
}

function parseCards(html) {
  const $ = cheerio.load(html);
  const found = [];
  // Generic WordPress / anime-card selectors. Adjust these selectors to the
  // site's current markup after checking its terms and HTML structure.
  const selectors = [
    "article", ".post", ".anime-card", ".bsx", ".film",
    ".post-item", ".items .item", ".listupd .bs"
  ];
  const nodes = $(selectors.join(",")).toArray();
  for (const node of nodes) {
    const el = $(node);
    const link = el.find("a[href]").first();
    const href = link.attr("href");
    const name = (el.find("h2,h3,.tt,.title,.post-title").first().text() || link.attr("title") || link.text()).trim();
    const poster = el.find("img").first().attr("data-src") || el.find("img").first().attr("src");
    if (!href || !name || !href.startsWith("http")) continue;
    const id = "hindi-anime:" + encodeURIComponent(href);
    if (found.some(x => x.id === id)) continue;
    found.push({ id, type: "series", name, poster: absolute(poster), websiteUrl: href, description: "" });
  }
  return found;
}

function absolute(url) {
  if (!url) return undefined;
  try { return new URL(url, BASE).href; } catch { return undefined; }
}

export async function fetchCatalog(_type = "series") {
  const html = await getHtml(BASE);
  return parseCards(html);
}

export async function searchCatalog(query) {
  const url = new URL("/", BASE);
  url.searchParams.set("s", query);
  return parseCards(await getHtml(url.href));
}

export async function getAnimeById(id) {
  let url;
  try { url = decodeURIComponent(id.replace(/^hindi-anime:/, "")); } catch { return null; }
  if (!url.startsWith(BASE)) return null;
  const $ = cheerio.load(await getHtml(url));
  const name = $("h1").first().text().trim() || $("title").text().trim();
  const poster = absolute($("meta[property='og:image']").attr("content") || $("article img").first().attr("src"));
  const description = $("meta[name='description']").attr("content") || $(".description,.entry-content").first().text().trim().slice(0, 1200);
  const videos = [];
  $("a[href]").each((_i, a) => {
    const href = $(a).attr("href");
    const text = $(a).text().trim();
    if (href && /episode|ep\\s*\\d+/i.test(text)) videos.push({ title: text, url: absolute(href) });
  });
  return { id, type: "series", name, poster, description, websiteUrl: url, videos: [] };
}

export async function getEpisodes(item) {
  // Episode links are metadata-only. They are not converted into media streams.
  const $ = cheerio.load(await getHtml(item.websiteUrl));
  const eps = [];
  $("a[href]").each((_i, a) => {
    const href = $(a).attr("href");
    const title = $(a).text().trim();
    if (href && /episode|ep\\s*\\d+/i.test(title)) {
      eps.push({
        id: `${item.id}:episode:${eps.length + 1}`,
        title,
        released: new Date().toISOString(),
        thumbnail: item.poster,
        overview: `Open the episode page on Hindi-Anime.com: ${absolute(href)}`
      });
    }
  });
  return eps;
}
