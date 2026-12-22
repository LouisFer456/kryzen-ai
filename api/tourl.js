// KRYZEN AI — ToURL: unggah file -> dapat link publik
// POST /api/tourl { name, type, dataBase64 } -> { ok, url, directUrl, host }
module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Gunakan metode POST" });
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const name = String(body.name || "kryzen-file").replace(/[^\w.\- ]/g, "").slice(0, 80) || "kryzen-file";
    const type = String(body.type || "application/octet-stream");
    const b64 = String(body.dataBase64 || "").replace(/^data:[^,]+,/, "");
    if (!b64) return res.status(400).json({ error: "File kosong" });
    const buf = Buffer.from(b64, "base64");
    if (buf.length > 3.5 * 1024 * 1024)
      return res.status(413).json({ error: "File terlalu besar (maks ±3,5 MB lewat jalur ini). Kompres dulu ya." });

    // 1) Catbox (permanen)
    try {
      const form = new FormData();
      form.append("reqtype", "fileupload");
      form.append("fileToUpload", new Blob([buf], { type }), name);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000);
      const r = await fetch("https://catbox.moe/user/api.php", {
        method: "POST", body: form, signal: ctrl.signal,
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36" },
      });
      clearTimeout(timer);
      const text = (await r.text().catch(() => "")).trim();
      if (r.ok && /^https?:\/\/files\.catbox\.moe\//.test(text))
        return res.status(200).json({ ok: true, url: text, directUrl: text, host: "Catbox (permanen)", size: buf.length });
    } catch {}

    // 2) tmpfiles.org (sementara, ±60 menit–beberapa hari)
    try {
      const form = new FormData();
      form.append("file", new Blob([buf], { type }), name);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000);
      const r = await fetch("https://tmpfiles.org/api/v1/upload", { method: "POST", body: form, signal: ctrl.signal });
      clearTimeout(timer);
      const d = await r.json().catch(() => ({}));
      const pageUrl = d && d.data && d.data.url;
      if (r.ok && pageUrl) {
        const directUrl = pageUrl.replace("tmpfiles.org/", "tmpfiles.org/dl/");
        return res.status(200).json({ ok: true, url: pageUrl, directUrl, host: "tmpfiles (sementara)", size: buf.length });
      }
    } catch {}

    return res.status(200).json({ ok: false, error: "Server upload sedang sibuk, coba lagi sebentar ya" });
  } catch {
    return res.status(200).json({ ok: false, error: "Gagal mengunggah file" });
  }
};
