// GET /api/media?url=<link foto/video> -> proxy unduh media (anti CORS untuk Clean Story HD)
function isPrivateHost(host) {
  if (/^(localhost|.*\.local|.*\.internal)$/i.test(host)) return true;
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 169 && b === 254) || a >= 224;
}
module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method !== "GET") return res.status(405).json({ error: "Pakai GET ?url=" });
  try {
    const raw = String(req.query.url || "").trim();
    if (!raw) return res.status(400).json({ error: "url wajib diisi" });
    let u;
    try { u = new URL(raw); } catch { return res.status(400).json({ error: "Link tidak valid" }); }
    if (!/^https?:$/.test(u.protocol)) return res.status(400).json({ error: "Link harus http/https" });
    if (isPrivateHost(u.hostname.toLowerCase())) return res.status(400).json({ error: "Host lokal tidak bisa diakses" });
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 25000);
    let upstream;
    try {
      upstream = await fetch(u.href, {
        signal: ctrl.signal,
        redirect: "follow",
        headers: { "User-Agent": "Mozilla/5.0 (compatible; KRYZEN-AI/1.0)" },
      });
    } finally { clearTimeout(t); }
    if (!upstream.ok) return res.status(502).json({ error: "Link tidak bisa diakses (HTTP " + upstream.status + ")" });
    let type = upstream.headers.get("content-type") || "";
    if (String(req.query.mode||"")==="web") {
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.length > 8*1024*1024) return res.status(413).json({error:"File terlalu besar"});
      res.setHeader("Content-Type", type || "application/octet-stream");
      return res.status(200).send(buf);
    }
    if (!/^(image|video)\//i.test(type)) {
      // Halaman unduhan (mis. tmpfiles.org): cari link file aslinya di dalam halaman
      const html = await upstream.text().catch(() => "");
      const candidates = [
        ...html.matchAll(/href="(https:\/\/tmpfiles\.org\/dl\/[^"]+)"/gi),
        ...html.matchAll(/property="og:(?:image|video)"[^>]*content="([^"]+)"/gi),
        ...html.matchAll(/href="([^"]+\.(?:jpe?g|png|webp|mp4|webm)(?:\?[^"]*)?)"/gi),
      ].map((m) => m[1].replace(/&amp;/g, "&"));
      let found = null;
      for (const cand of candidates) {
        try {
          const abs = new URL(cand, u.href);
          if (isPrivateHost(abs.hostname.toLowerCase())) continue;
          const r2 = await fetch(abs.href, {
            redirect: "follow",
            headers: { "User-Agent": "Mozilla/5.0 (compatible; KRYZEN-AI/1.0)", Referer: u.href },
          });
          const t2 = r2.headers.get("content-type") || "";
          if (r2.ok && /^(image|video)\//i.test(t2)) { found = r2; type = t2; break; }
        } catch (e) { /* coba kandidat berikutnya */ }
      }
      if (!found) {
        return res.status(415).json({ error: "Link ini bukan file foto/video langsung (tipe: " + (type || "tidak diketahui") + "). Pakai link file .jpg/.png/.mp4 ya." });
      }
      upstream = found;
    }
    const len = Number(upstream.headers.get("content-length") || 0);
    if (len > 60 * 1024 * 1024) return res.status(413).json({ error: "File terlalu besar (maks 60 MB)" });
    const buf = Buffer.from(await upstream.arrayBuffer());
    if (buf.length > 60 * 1024 * 1024) return res.status(413).json({ error: "File terlalu besar (maks 60 MB)" });
    res.setHeader("Content-Type", type);
    res.setHeader("Content-Length", buf.length);
    res.setHeader("Cache-Control", "public, max-age=300");
    return res.status(200).send(buf);
  } catch (err) {
    return res.status(502).json({ error: "Gagal mengambil media dari link itu, coba link lain ya" });
  }
};
