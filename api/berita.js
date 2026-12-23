// GET /api/berita?source=detik|cnn|antara — berita terkini dari RSS resmi portal berita
const SOURCES = {
  detik: { name: "Detik", url: "https://news.detik.com/berita/rss" },
  cnn: { name: "CNN Indonesia", url: "https://www.cnnindonesia.com/nasional/rss" },
  antara: { name: "ANTARA", url: "https://www.antaranews.com/rss/terkini.xml" },
  tempo: { name: "Tempo", url: "https://rss.tempo.co/nasional" },
};
function decode(s) {
  return String(s || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, " ")
    .trim();
}
function tag(block, name) {
  const m = block.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i"));
  return m ? decode(m[1]) : "";
}

async function animeHandler(req, res) {
  const q = String(req.query.q || "").trim();
  const query = q
    ? "query($s:String){Page(page:1,perPage:24){media(search:$s,type:ANIME,sort:POPULARITY_DESC,isAdult:false){id title{romaji english} coverImage{large} bannerImage averageScore episodes seasonYear status genres trailer{id site} description(asHtml:false) siteUrl externalLinks{site url type}}}}"
    : "query{Page(page:1,perPage:24){media(type:ANIME,sort:TRENDING_DESC,isAdult:false){id title{romaji english} coverImage{large} bannerImage averageScore episodes seasonYear status genres trailer{id site} description(asHtml:false) siteUrl externalLinks{site url type}}}}";
  const r = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json", "User-Agent": "KRYZEN-AI/1.0" },
    body: JSON.stringify({ query, variables: q ? { s: q } : {} }),
  });
  const d = await r.json().catch(() => null);
  if (!r.ok || !d || !d.data) throw new Error("anilist " + r.status);
  const items = (d.data.Page.media || []).map((m) => ({
    id: m.id,
    title: m.title.english || m.title.romaji,
    romaji: m.title.romaji,
    cover: m.coverImage && m.coverImage.large,
    banner: m.bannerImage || "",
    score: m.averageScore ? (m.averageScore / 10).toFixed(1) : "-",
    episodes: m.episodes || "?",
    year: m.seasonYear || "-",
    status: m.status || "",
    genres: m.genres || [],
    trailer: m.trailer && m.trailer.site === "youtube" ? m.trailer.id : "",
    synopsis: String(m.description || "").replace(/<[^>]+>/g, "").slice(0, 600),
    siteUrl: m.siteUrl,
    links: (m.externalLinks || []).filter((l) => l.type === "STREAMING").map((l) => ({ site: l.site, url: l.url })),
  }));
  return res.status(200).json({ ok: true, items });
}
module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  const key = String(req.query.source || "detik").toLowerCase();
  if (key === "anime") {
    try { return await animeHandler(req, res); }
    catch (e) { return res.status(502).json({ ok: false, error: "Katalog anime sedang tidak bisa diakses, coba lagi sebentar lagi." }); }
  }
  const src = SOURCES[key] || SOURCES.detik;
  try {
    const r = await fetch(src.url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; KRYZEN-AI/1.0)" } });
    if (!r.ok) throw new Error("rss " + r.status);
    const xml = await r.text();
    const items = [];
    const blocks = xml.split(/<item[\s>]/i).slice(1);
    for (const raw of blocks.slice(0, 24)) {
      const block = raw.split(/<\/item>/i)[0];
      const title = tag(block, "title");
      const link = tag(block, "link") || tag(block, "guid");
      if (!title || !link) continue;
      let image = "";
      const enc = block.match(/<enclosure[^>]*url="([^"]+)"/i) ||
        block.match(/<media:content[^>]*url="([^"]+)"/i) ||
        block.match(/<media:thumbnail[^>]*url="([^"]+)"/i) ||
        block.match(/<img[^>]*src="([^"]+)"/i);
      if (enc) image = enc[1].replace(/&amp;/g, "&");
      items.push({
        title, link, image,
        date: tag(block, "pubDate"),
        summary: tag(block, "description").slice(0, 220),
      });
    }
    if (!items.length) throw new Error("kosong");
    res.setHeader("Cache-Control", "public, max-age=300");
    return res.status(200).json({ ok: true, source: src.name, items });
  } catch (e) {
    return res.status(502).json({ error: "Berita dari " + src.name + " sedang tidak bisa diambil, coba sumber lain ya" });
  }
};
