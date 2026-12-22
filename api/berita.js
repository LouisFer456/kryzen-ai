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
module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  const key = String(req.query.source || "detik").toLowerCase();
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
