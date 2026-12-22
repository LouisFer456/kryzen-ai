// KRYZEN AI — Buat Gambar AI API
// POST /api/generate { prompt, style, orientation }
// -> { image: "<data URL / URL>", provider: "api" }  atau  { demo: true, provider: "demo" }
//
// Mode AI penuh: pasang AI_API_KEY (atau OPENAI_API_KEY) di Environment
// Variables Vercel. Opsional: AI_API_BASE_URL, AI_IMAGE_MODEL
// (default gpt-image-1). Tanpa API key, frontend membuat karya prosedural
// dari deskripsi pengguna sehingga fitur tetap berfungsi tanpa error.

const SIZES = {
  square: "1024x1024",
  landscape: "1536x1024",
  portrait: "1024x1536",
};

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Gunakan metode POST" });
  }
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) return res.status(400).json({ error: "prompt wajib diisi" });
    const style = typeof body.style === "string" ? body.style : "Sinematik";
    const size = SIZES[body.orientation] || SIZES.square;

    const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "";
    if (!apiKey) {
      // Coba layanan gambar AI gratis tanpa key (Pollinations).
      // Kalau kena rate-limit / gagal, frontend memakai karya prosedural.
      try {
        const dims = { square: [1024, 1024], landscape: [1536, 1024], portrait: [1024, 1536] };
        const [w, h] = dims[body.orientation] || dims.square;
        const fullPrompt = `${prompt}, gaya ${style}, kualitas HD premium, detail tajam`;
        const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}?width=${w}&height=${h}&nologo=true&seed=${Math.floor(Math.random() * 1e9)}`;
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 45000);
        const imgRes = await fetch(url, { signal: ctrl.signal });
        clearTimeout(timer);
        const ctype = imgRes.headers.get("content-type") || "";
        if (imgRes.ok && ctype.startsWith("image/")) {
          const buf = Buffer.from(await imgRes.arrayBuffer());
          if (buf.length > 5000) {
            return res.status(200).json({
              image: `data:${ctype.split(";")[0]};base64,${buf.toString("base64")}`,
              provider: "pollinations-free",
            });
          }
        }
      } catch { /* lanjut ke mode demo prosedural */ }
      return res.status(200).json({ demo: true, provider: "demo" });
    }

    const base = (process.env.AI_API_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
    const model = process.env.AI_IMAGE_MODEL || "gpt-image-1";
    const upstream = await fetch(`${base}/images/generations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        prompt: `${prompt}. Gaya: ${style}. Kualitas HD premium, detail tajam, komposisi sinematik.`,
        size,
        n: 1,
      }),
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok || !data.data || !data.data[0]) {
      return res.status(200).json({
        demo: true,
        provider: "demo",
        upstreamStatus: upstream.status,
        note: "API gambar eksternal tidak merespons; frontend memakai karya prosedural.",
      });
    }
    const item = data.data[0];
    const image = item.b64_json ? `data:image/png;base64,${item.b64_json}` : item.url;
    return res.status(200).json({ image, provider: "api", model });
  } catch (err) {
    return res.status(200).json({ demo: true, provider: "demo" });
  }
};
