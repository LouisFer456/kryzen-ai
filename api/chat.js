// KRYZEN AI — Chat AI API
// POST /api/chat  { mode: "Umum"|"Kreatif"|"Coding"|"Bisnis", messages: [{role, content}] }
// -> { reply, provider: "api" | "demo" }
//
// Mode AI penuh: pasang AI_API_KEY (atau OPENAI_API_KEY) di Environment
// Variables Vercel. Opsional: AI_API_BASE_URL (default https://api.openai.com/v1)
// dan AI_MODEL (default gpt-4o-mini). Endpoint harus kompatibel OpenAI
// (/chat/completions). Tanpa API key, API tetap menjawab dalam mode demo
// agar website tidak pernah error.

const SYSTEM_PROMPTS = {
  Umum: "Kamu adalah KRYZEN AI, asisten AI premium yang ramah dan membantu. Jawab dalam Bahasa Indonesia yang natural, jelas, dan ringkas kecuali diminta detail.",
  Kreatif: "Kamu adalah KRYZEN AI dalam mode Kreatif: bantu brainstorming ide konten, cerita, caption, nama brand, dan konsep visual. Jawab dalam Bahasa Indonesia, penuh ide segar dan contoh konkret.",
  Coding: "Kamu adalah KRYZEN AI dalam mode Coding: bantu menulis, menjelaskan, dan memperbaiki kode. Beri contoh kode yang benar dan penjelasan singkat. Jawab dalam Bahasa Indonesia.",
  Bisnis: "Kamu adalah KRYZEN AI dalam mode Bisnis: bantu strategi pemasaran, penjualan, dan operasional usaha kecil. Beri langkah praktis yang bisa langsung dieksekusi. Jawab dalam Bahasa Indonesia.",
};

function demoReply(messages) {
  const last = [...messages].reverse().find((m) => m.role === "user");
  const q = (last && last.content ? String(last.content) : "").trim();
  const s = q.toLowerCase();
  if (/halo|hai|hello/.test(s))
    return "Halo! Aku KRYZEN AI ✨ Mau kubantu apa — ide konten, coding, bisnis, atau edit foto?";
  if (/foto|edit|filter/.test(s))
    return "Untuk edit foto: buka tab 🎨 Studio Foto, unggah fotomu, coba filter Sinematik/HDR, atur slider penyesuaian, lalu unduh HD PNG. Ada juga Analisis Foto untuk saran edit otomatis!";
  if (/gambar|generate/.test(s))
    return "Buka tab ✨ Buat Gambar AI, tulis deskripsi sedetail mungkin (subjek + suasana + gaya), pilih orientasi, lalu tekan Buat Gambar.";
  if (/terima kasih|makasih/.test(s)) return "Sama-sama! Senang bisa membantu 💜";
  return (
    `Pertanyaan bagus tentang “${q.slice(0, 90)}”! Saat ini API berjalan dalam mode demo. ` +
    "Pasang AI_API_KEY di Environment Variables Vercel (panduan lengkap ada di README repo) " +
    "supaya aku menjawab dengan model AI penuh. Sementara itu, fitur Studio Foto, Buat Gambar, " +
    "dan Galeri tetap berfungsi 100%."
  );
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Gunakan metode POST" });
  }
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const mode = SYSTEM_PROMPTS[body.mode] ? body.mode : "Umum";
    const messages = Array.isArray(body.messages)
      ? body.messages
          .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
          .slice(-12)
      : [];
    if (!messages.length) {
      return res.status(400).json({ error: "messages wajib diisi" });
    }

    const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "";
    if (!apiKey) {
      return res.status(200).json({ reply: demoReply(messages), provider: "demo" });
    }

    const base = (process.env.AI_API_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
    const model = process.env.AI_MODEL || "gpt-4o-mini";
    const upstream = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: SYSTEM_PROMPTS[mode] }, ...messages],
        temperature: 0.8,
      }),
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      // Jangan tampilkan error mentah ke pengguna; tetap beri jawaban demo.
      return res.status(200).json({
        reply:
          demoReply(messages) +
          "\n\n(Catatan: API AI eksternal sedang tidak merespons, periksa AI_API_KEY / AI_MODEL di Vercel.)",
        provider: "demo",
        upstreamStatus: upstream.status,
      });
    }
    const reply =
      data.choices && data.choices[0] && data.choices[0].message
        ? data.choices[0].message.content
        : demoReply(messages);
    return res.status(200).json({ reply, provider: "api", model });
  } catch (err) {
    return res.status(200).json({
      reply: "Maaf, ada gangguan sesaat di server. Coba kirim lagi ya 🙏",
      provider: "demo",
    });
  }
};
