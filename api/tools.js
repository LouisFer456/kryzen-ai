// KRYZEN AI — Tools AI API
// GET  /api/tools?type=caption&input=pantai&mood=ceria
// POST /api/tools { type, input, mood }
// type: caption | hashtag | idea | pantun | username | bio | quote | judul
// -> { ok, type, results: [...] }
// Berfungsi penuh tanpa API key (template cerdas berbahasa Indonesia).

function pick(arr, n) {
  const copy = [...arr];
  const out = [];
  while (copy.length && out.length < n) {
    out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  }
  return out;
}
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const slug = (s) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s]/g, "").trim().replace(/\s+/g, "");

const TOOLS = {
  caption(input, mood) {
    const tema = input || "momen hari ini";
    const bank = [
      `${cap(tema)} — momen yang nggak akan terulang, jadi diabadikan sebaik mungkin ✨`,
      `Kadang yang sederhana justru paling berkesan. ${cap(tema)}, versi terbaiknya. 📸`,
      `Diedit dengan KRYZEN AI, ${tema} jadi sekelas studio.`,
      `Bukan soal tempatnya, tapi ceritanya. ${cap(tema)} selalu punya cerita.`,
      `Cahaya yang tepat, momen yang tepat. ${cap(tema)} ✨ #KryzenAI`,
      `Simpan dulu, kenang kemudian. ${cap(tema)} hari ini, nostalgia esok hari.`,
      mood === "lucu"
        ? `${cap(tema)}: 10% gaya, 90% filter KRYZEN AI 😎`
        : `${cap(tema)} dalam diam, bercerita banyak.`,
      `Versi HD dari ${tema}. Detail kecil, kesan besar. 🔥`,
    ];
    return pick(bank, 5);
  },
  hashtag(input) {
    const base = slug(input || "kryzen ai");
    const words = (input || "kryzen ai").toLowerCase().split(/\s+/).filter(Boolean);
    const tags = [
      `#${base}`, "#KryzenAI", "#FotoHD", "#EditFoto", "#AIPhoto",
      ...words.map((w) => `#${slug(w)}`),
      "#FYP", "#Viral", "#KontenKreator", "#FotografiIndonesia",
      "#BeforeAfter", "#FilterPremium", "#KreatorIndonesia",
    ];
    return [[...new Set(tags)].slice(0, 15).join(" ")];
  },
  idea(input) {
    const topik = input || "edit foto";
    return [
      `Before–after ${topik} dalam 15 detik — format paling banyak disimpan penonton.`,
      `Tebak hasil: tunjukkan proses ${topik}, penonton menebak hasil akhirnya di komentar.`,
      `1 bahan, 5 gaya: buat lima versi ${topik} dan minta penonton memilih favorit.`,
      `Tutorial 30 detik: cara ${topik} untuk pemula, tanpa ribet.`,
      `Kesalahan umum saat ${topik} — dan cara memperbaikinya.`,
      `Challenge penonton: kirim bahan ${topik} di komentar, kamu buatkan hasilnya.`,
    ];
  },
  pantun(input) {
    const tema = input || "KRYZEN AI";
    return [
      `Pergi ke pasar membeli pepaya,\npulangnya mampir membeli jamu.\n${cap(tema)} memang luar biasa,\nsemoga harimu selalu seru.`,
      `Burung merpati terbang ke awan,\nhinggap sebentar di pohon jati.\nKalau ${tema} jadi andalan,\nhasilnya pasti memikat hati.`,
      `Anak kecil bermain layangan,\nlayangannya putus ke seberang.\n${cap(tema)} jangan diragukan,\nsekali coba langsung sayang.`,
    ];
  },
  username(input) {
    const base = slug(input || "kryzen") || "kryzen";
    const suffix = ["ai", "official", "studio", "creative", "visual", "hd", "pro", "id", "daily", "works"];
    return pick(suffix, 6).map((s, i) =>
      i % 3 === 0 ? `${base}.${s}` : i % 3 === 1 ? `${base}_${s}` : `${s}${cap(base)}`
    );
  },
  bio(input) {
    const peran = input || "kreator visual";
    return [
      `${cap(peran)} ✨ | Edit foto HD & gambar AI | Dibuat dengan KRYZEN AI`,
      `Halo! Aku ${peran}. Suka berbagi karya, proses, dan cerita di baliknya 📸`,
      `${cap(peran)} berbasis di Indonesia 🇮🇩 | Kolaborasi? DM terbuka`,
      `Mengubah momen biasa jadi luar biasa — ${peran} × KRYZEN AI`,
    ];
  },
  quote(input) {
    const tema = input || "hidup";
    return [
      `“${cap(tema)} bukan soal seberapa cepat, tapi seberapa konsisten kamu melangkah.”`,
      `“Setiap hari adalah kesempatan baru untuk jadi versi terbaik dari dirimu.”`,
      `“Jangan tunggu sempurna untuk mulai. Mulai dulu, sempurnakan sambil jalan.”`,
      `“Foto terbaik bukan yang paling mahal kameranya, tapi yang paling jujur ceritanya.”`,
      `“Progres kecil setiap hari mengalahkan semangat besar yang sesekali.”`,
    ];
  },
  judul(input) {
    const topik = input || "edit foto jadi HD";
    return [
      `Cara ${cap(topik)} dalam 1 Menit (Tanpa Ribet!)`,
      `${cap(topik)}: Hasilnya Bikin Kaget 😱`,
      `Rahasia ${cap(topik)} yang Jarang Diketahui`,
      `Before vs After: ${cap(topik)} Versi Premium`,
      `5 Kesalahan Saat ${cap(topik)} — Nomor 3 Paling Sering!`,
      `Tutorial ${cap(topik)} untuk Pemula, Dijamin Bisa`,
    ];
  },
};


async function telegramWebhook(req, res) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return res.status(200).json({ ok: false, error: "TELEGRAM_BOT_TOKEN belum dipasang" });
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const msg = body.message || body.edited_message;
  if (!msg || !msg.chat) return res.status(200).json({ ok: true });
  const chatId = msg.chat.id;
  const text = String(msg.text || "").trim();
  const name = (msg.from && msg.from.first_name) || "Cok";
  let reply;
  const menu =
    "Fitur KRYZEN AI:\n" +
    "• Chat AI, Studio Foto, Hapus Background\n" +
    "• IG/TT Stalk, Get Contact, OSINT QRIS\n" +
    "• Downloader, ToURL, SS Web, Web to ZIP\n" +
    "• Musik, Nonton Anime, Netflix, Game Mini\n" +
    "• Berita, BMKG, Cek Resi, Cek Phishing\n" +
    "• Emas & Crypto, Pembuat CV, Kalkulator Cicilan\n\n" +
    "Buka: https://kryzen-ai.vercel.app";
  if (/^\/(start|menu|help)/i.test(text)) {
    reply = "Halo " + name + "! Selamat datang di bot resmi KRYZEN AI by @kryzensz/LouisOffc.\n\n" + menu +
      "\n\nKetik pesan apa saja buat ngobrol dengan AI, atau /menu buat lihat fitur.";
  } else if (/^\/web/i.test(text)) {
    reply = "Website KRYZEN AI: https://kryzen-ai.vercel.app";
  } else if (text) {
    try {
      const r = await fetch("https://kryzen-ai.vercel.app/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "Umum", messages: [{ role: "user", content: text.slice(0, 2000) }] }),
      });
      const d = await r.json();
      reply = d.reply || "Maaf, AI lagi sibuk. Coba lagi ya.";
    } catch (e) {
      reply = "Maaf, AI lagi tidak bisa dihubungi. Coba lagi ya.";
    }
  } else {
    reply = menu;
  }
  await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: String(reply).slice(0, 4000),
      reply_markup: { inline_keyboard: [[{ text: "Buka KRYZEN AI", url: "https://kryzen-ai.vercel.app" }]] },
    }),
  }).catch(() => {});
  return res.status(200).json({ ok: true });
}

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();

  const reqUrl = new URL(req.url, "https://kryzen-ai.vercel.app");
  if (reqUrl.searchParams.get("telegram") === "setup") {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) return res.status(200).json({ ok: false, error: "token belum dipasang" });
    const me = await (await fetch("https://api.telegram.org/bot" + token + "/getMe")).json().catch(() => ({}));
    if (!me.ok) return res.status(200).json({ ok: false, error: "token ditolak Telegram" });
    const wh = await (await fetch("https://api.telegram.org/bot" + token + "/setWebhook", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: "https://kryzen-ai.vercel.app/api/tools?telegram=1", allowed_updates: ["message"] }),
    })).json().catch(() => ({}));
    return res.status(200).json({ ok: !!wh.ok, bot: me.result && me.result.username, description: wh.description || "" });
  }
  if (reqUrl.searchParams.get("telegram") === "1") return telegramWebhook(req, res);

  let type, input, mood;
  if (req.method === "GET") {
    const url = new URL(req.url, "https://kryzen-ai.vercel.app");
    type = url.searchParams.get("type") || "caption";
    input = url.searchParams.get("input") || "";
    mood = url.searchParams.get("mood") || "";
  } else if (req.method === "POST") {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    type = body.type || "caption";
    input = typeof body.input === "string" ? body.input : "";
    mood = typeof body.mood === "string" ? body.mood : "";
  } else {
    return res.status(405).json({ ok: false, error: "Gunakan GET atau POST" });
  }

  const tool = TOOLS[type];
  if (!tool) {
    return res.status(400).json({
      ok: false,
      error: `type tidak dikenal: ${type}`,
      types: Object.keys(TOOLS),
    });
  }
  return res.status(200).json({
    ok: true,
    type,
    input: input.slice(0, 120),
    results: tool(input.trim().slice(0, 120), mood),
  });
};
