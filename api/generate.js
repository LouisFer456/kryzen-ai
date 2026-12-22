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
      // 1) Terjemahkan prompt persis ke Inggris via Groq (model gambar
      //    jauh lebih patuh prompt Inggris). Subjek/aksi/warna/teks
      //    dipertahankan apa adanya, tidak ditambah-tambahi.
      let promptEn = prompt;
      const groqKey = process.env.GROQ_API_KEY || "";
      if (groqKey) {
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 15000);
          const gr = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            signal: ctrl.signal,
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${groqKey}` },
            body: JSON.stringify({
              model: process.env.AI_MODEL || "openai/gpt-oss-20b",
              temperature: 0.2,
              messages: [
                { role: "system", content: "You translate Indonesian image prompts into English for an image generation model. Preserve EXACTLY every subject, action, object, color, number, name, and any text in quotes. Do not invent new subjects or change the scene. You may only add generic visual quality words at the end (detailed, sharp focus, high quality). Output ONLY the translated prompt, one paragraph." },
                { role: "user", content: prompt },
              ],
            }),
          });
          clearTimeout(timer);
          const gd = await gr.json().catch(() => ({}));
          const translated = gd.choices && gd.choices[0] && gd.choices[0].message
            ? String(gd.choices[0].message.content || "").trim() : "";
          if (translated.length > 3) promptEn = translated;
        } catch { /* pakai prompt asli */ }
      }
      const styleEn = {
        "Sinematik": "cinematic lighting, film still",
        "Anime": "anime style, vibrant, clean line art",
        "Fotorealistik": "photorealistic, ultra detailed, natural lighting",
        "Cyberpunk Neon": "cyberpunk neon glow, futuristic",
        "Cat Air": "watercolor painting, soft brush strokes",
        "3D Render": "3D render, octane render, soft studio lighting",
      }[style] || style;
      const fullPrompt = `${promptEn}, ${styleEn}, detailed, sharp focus, high quality`;
      // 2) Generate gambar AI gratis (Pollinations, model sana), retry 3x.
      const dims = { square: [1024, 1024], landscape: [1280, 853], portrait: [853, 1280] };
      const [w, h] = dims[body.orientation] || dims.square;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(fullPrompt)}?width=${w}&height=${h}&nologo=true&model=sana&seed=${Math.floor(Math.random() * 1e9)}`;
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 60000);
          const imgRes = await fetch(url, { signal: ctrl.signal });
          clearTimeout(timer);
          const ctype = imgRes.headers.get("content-type") || "";
          if (imgRes.ok && ctype.startsWith("image/")) {
            const buf = Buffer.from(await imgRes.arrayBuffer());
            if (buf.length > 5000) {
              return res.status(200).json({
                image: `data:${ctype.split(";")[0]};base64,${buf.toString("base64")}`,
                provider: "pollinations-sana",
                promptUsed: fullPrompt,
              });
            }
          }
          if (imgRes.status === 429) await new Promise((r) => setTimeout(r, 2500));
        } catch { await new Promise((r) => setTimeout(r, 1200)); }
      }
      return res.status(200).json({ demo: true, provider: "demo", promptUsed: fullPrompt });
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
