// KRYZEN AI — Downloader TikTok & Instagram
// POST /api/download { url } -> { platform, title, author, cover, media:[{type,label,url}] }
// GET  /api/download?proxy=<url>&name=<file> -> unduh file (stream)
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

function unescapeHtml(s) {
  return String(s || "")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#064;/g, "@")
    .replace(/\\u0026/g, "&").replace(/\\\//g, "/");
}

async function fetchText(url, ms, ua) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms || 20000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, redirect: "follow",
      headers: { "User-Agent": ua || UA, "Accept-Language": "id-ID,id;q=0.9,en;q=0.8" } });
    return { ok: r.ok, status: r.status, text: await r.text().catch(() => ""), url: r.url };
  } catch { return { ok: false, status: 0, text: "", url }; }
  finally { clearTimeout(timer); }
}

async function tiktok(url) {
  const api = "https://www.tikwm.com/api/?hd=1&url=" + encodeURIComponent(url);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const r = await fetch(api, { signal: ctrl.signal, headers: { "User-Agent": UA } });
    const d = await r.json().catch(() => ({}));
    clearTimeout(timer);
    if (d.code !== 0 || !d.data) return null;
    const v = d.data, media = [];
    if (v.hdplay) media.push({ type: "video", label: "Video HD tanpa watermark", url: v.hdplay });
    if (v.play) media.push({ type: "video", label: "Video tanpa watermark", url: v.play });
    if (v.wmplay) media.push({ type: "video", label: "Video dengan watermark", url: v.wmplay });
    if (Array.isArray(v.images)) v.images.forEach((img, i) =>
      media.push({ type: "image", label: "Foto " + (i + 1), url: img }));
    if (v.music) media.push({ type: "audio", label: "Audio / musik (MP3)", url: v.music });
    if (v.cover) media.push({ type: "image", label: "Cover / thumbnail", url: v.cover });
    return {
      platform: "TikTok",
      title: v.title || "Video TikTok",
      author: v.author ? "@" + (v.author.unique_id || v.author.nickname || "") : "",
      cover: v.cover || v.origin_cover || "",
      duration: v.duration || null,
      media,
    };
  } catch { clearTimeout(timer); return null; }
}

function metaContent(html, prop) {
  const re = new RegExp('property="' + prop + '" content="([^"]*)"');
  const m = html.match(re);
  return m ? unescapeHtml(m[1]) : "";
}

async function instagram(url) {
  const media = [];
  let title = "Postingan Instagram", cover = "";
  // 1) Halaman publik Instagram: og:image + pola video di HTML.
  //    Coba beberapa User-Agent; bot crawler biasanya dapat og tags.
  let page = await fetchText(url, 20000, "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)");
  if (!page.text.includes("og:image")) {
    const alt = await fetchText(url, 20000);
    if (alt.text.includes("og:image") || alt.text.length > page.text.length) page = alt;
  }
  if (!page.text.includes("og:image")) {
    const embed = await fetchText(url.replace(/\/?$/, "/embed/"), 20000, "Twitterbot/1.0");
    if (embed.text.includes("og:image")) page = embed;
  }
  if (page.text) {
    cover = metaContent(page.text, "og:image");
    title = metaContent(page.text, "og:title") || title;
    const patterns = [
      /"video_url":"([^"]+)"/g,
      /property="og:video(?::secure_url)?" content="([^"]+)"/g,
      /(https:\\?\/\\?\/[^"'\s]+\.mp4[^"'\s]*)/g,
    ];
    for (const re of patterns) {
      let m;
      while ((m = re.exec(page.text)) && media.length < 4) {
        const u = unescapeHtml(m[1]);
        if (u.startsWith("http") && !media.some((x) => x.url === u))
          media.push({ type: "video", label: "Video Instagram (MP4)", url: u });
      }
      if (media.length) break;
    }
    const disp = [...page.text.matchAll(/"display_url":"([^"]+)"/g)]
      .map((m) => unescapeHtml(m[1])).filter((u) => u.startsWith("http"));
    [...new Set(disp)].slice(0, 10).forEach((u, i) =>
      media.push({ type: "image", label: "Foto " + (i + 1), url: u }));
  }
  // 2) Mirror embed ddinstagram (sering memuat og:video)
  if (!media.some((x) => x.type === "video")) {
    try {
      const u = new URL(url);
      const mirror = "https://www.ddinstagram.com" + u.pathname;
      const mp = await fetchText(mirror, 20000);
      const vid = metaContent(mp.text, "og:video") || metaContent(mp.text, "og:video:secure_url");
      if (vid) media.unshift({ type: "video", label: "Video Instagram (MP4)", url: vid });
      if (!cover) cover = metaContent(mp.text, "og:image");
    } catch {}
  }
  if (cover && !media.some((x) => x.url === cover))
    media.push({ type: "image", label: "Thumbnail / cover", url: cover });
  if (!media.length) return null;
  return { platform: "Instagram", title, author: "", cover, media,
    note: media.some((x) => x.type === "video") ? "" :
      "Video tidak terdeteksi dari halaman publik (Instagram sering menyembunyikannya tanpa login). Thumbnail/foto tetap bisa diunduh. Pastikan akun & postingan publik." };
}

const PROXY_HOSTS = /(tiktokcdn|tiktok\.com|tikwm\.com|cdninstagram\.com|fbcdn\.net|instagram\.com)$/i;

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(204).end();

  // Proxy unduh file
  if (req.method === "GET" && req.query && req.query.proxy) {
    try {
      const target = new URL(String(req.query.proxy));
      if (!PROXY_HOSTS.test(target.hostname)) return res.status(400).json({ error: "Host tidak diizinkan" });
      const name = String(req.query.name || "kryzen-download").replace(/[^\w.\- ]/g, "").slice(0, 80) || "kryzen-download";
      const upstream = await fetch(target.toString(), { headers: { "User-Agent": UA, Referer: "https://www.tiktok.com/" } });
      if (!upstream.ok || !upstream.body) return res.status(502).json({ error: "Gagal mengambil file dari server asal" });
      res.setHeader("Content-Type", upstream.headers.get("content-type") || "application/octet-stream");
      res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
      const len = upstream.headers.get("content-length");
      if (len) res.setHeader("Content-Length", len);
      const reader = upstream.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
      return res.end();
    } catch { return res.status(502).json({ error: "Gagal mengunduh file" }); }
  }

  if (req.method !== "POST") return res.status(405).json({ error: "Gunakan metode POST" });
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const url = String(body.url || "").trim();
    if (!/^https?:\/\//i.test(url)) return res.status(400).json({ error: "Tempel link TikTok atau Instagram yang valid ya" });
    const host = new URL(url).hostname.toLowerCase();
    let result = null;
    if (host.includes("tiktok.com")) result = await tiktok(url);
    else if (host.includes("instagram.com")) result = await instagram(url);
    else return res.status(400).json({ error: "Link harus dari TikTok atau Instagram" });
    if (!result || !result.media.length)
      return res.status(200).json({ ok: false, error: "Konten tidak ditemukan. Pastikan link benar, akun publik, dan konten belum dihapus." });
    return res.status(200).json({ ok: true, ...result });
  } catch {
    return res.status(200).json({ ok: false, error: "Server downloader sedang sibuk, coba lagi sebentar ya" });
  }
};
