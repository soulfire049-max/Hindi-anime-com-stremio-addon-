import { addonBuilder, serveHTTP } from "stremio-addon-sdk";
import express from "express";
import { fetchCatalog, searchCatalog, getAnimeById, getEpisodes } from "./site.js";

const manifest = {
  id: "community.hindi-anime.catalog",
  version: "1.0.0",
  name: "Hindi Anime Catalog",
  description: "Browse Hindi Anime catalog metadata. Playback is only provided when an authorized source is configured.",
  logo: "https://hindi-anime.com/favicon.ico",
  resources: ["catalog", "meta", "stream"],
  types: ["series", "movie"],
  idPrefixes: ["hindi-anime:"],
  catalogs: [
    { type: "series", id: "hindi-anime-series", name: "Hindi Anime", extra: [{ name: "search", isRequired: false }] },
    { type: "movie", id: "hindi-anime-movies", name: "Hindi Anime Movies", extra: [{ name: "search", isRequired: false }] }
  ]
};

const builder = new addonBuilder(manifest);

builder.defineCatalogHandler(async ({ type, extra }) => {
  const items = extra.search
    ? await searchCatalog(extra.search)
    : await fetchCatalog(type);
  return { metas: items.filter(x => type === "movie" ? x.type === "movie" : x.type !== "movie").map(toMetaPreview) };
});

builder.defineMetaHandler(async ({ type, id }) => {
  const item = await getAnimeById(id);
  if (!item) return { meta: null };
  const episodes = item.type === "series" ? await getEpisodes(item) : [];
  return { meta: { ...toMetaPreview(item), ...item, videos: episodes } };
});

// Deliberately no stream scraping. Add only direct playback URLs that you own
// or are explicitly licensed to distribute.
builder.defineStreamHandler(async ({ id }) => {
  const url = process.env.AUTHORIZED_STREAM_URLS?.split(",").find(x => x.startsWith(id + "="));
  if (!url) return { streams: [] };
  const [_, streamUrl] = url.split("=", 2);
  return { streams: [{ title: "Authorized source", url: streamUrl }] };
});

function toMetaPreview(item) {
  return {
    id: item.id,
    type: item.type || "series",
    name: item.name,
    poster: item.poster,
    posterShape: "poster",
    description: item.description || "",
    genres: item.genres || [],
    releaseInfo: item.releaseInfo || ""
  };
}

const addonInterface = builder.getInterface();
const app = express();
app.get("/health", (_req, res) => res.json({ ok: true, addon: manifest.name }));
serveHTTP(addonInterface, { port: Number(process.env.PORT || 7000), cache: 3600 });
app.listen(Number(process.env.PORT || 7000) + 1, () =>
  console.log(`Health endpoint: http://localhost:${Number(process.env.PORT || 7000) + 1}/health`)
);
