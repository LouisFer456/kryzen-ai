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


async function tgSend(token, chatId, text, keyboard) {
  const body = { chat_id: chatId, text: String(text).slice(0, 4000) };
  if (keyboard) body.reply_markup = { inline_keyboard: keyboard };
  await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }).catch(() => {});
}
const TG_WEB = "https://kryzen-ai.vercel.app";
const TG_MAIN = [
  [{ text: "🤖 Chat AI", callback_data: "chat" }, { text: "🖼 Studio Foto", url: TG_WEB + "/#studio" }],
  [{ text: "🔍 IG Stalk", callback_data: "ig" }, { text: "🎵 TT Stalk", callback_data: "tt" }],
  [{ text: "✍️ Tools AI", callback_data: "tools" }, { text: "📰 Berita", callback_data: "berita" }],
  [{ text: "🪙 Emas & Crypto", callback_data: "emas" }, { text: "📱 Cek Provider", callback_data: "provider" }],
  [{ text: "⬇️ Downloader", url: TG_WEB + "/#downloader" }, { text: "🎧 Musik", url: TG_WEB + "/#musik" }],
  [{ text: "🎌 Nonton Anime", url: TG_WEB + "/#anime" }, { text: "🎬 Netflix", url: TG_WEB + "/#netflix" }],
  [{ text: "🎮 Game Mini", url: TG_WEB + "/#game" }, { text: "👑 Premium", callback_data: "premium" }],
  [{ text: "🌐 Buka Website KRYZEN AI", url: TG_WEB }],
];
const TG_BACK = [[{ text: "⬅️ Menu Utama", callback_data: "menu" }]];
async function telegramWebhook(req, res) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return res.status(200).json({ ok: false, error: "TELEGRAM_BOT_TOKEN belum dipasang" });
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const cb = body.callback_query;
  if (cb && cb.message) {
    const chatId = cb.message.chat.id;
    const data = cb.data || "";
    fetch("https://api.telegram.org/bot" + token + "/answerCallbackQuery", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callback_query_id: cb.id }),
    }).catch(() => {});
    if (data === "menu") {
      await tgSend(token, chatId, "👑 KRYZEN AI Premium Bot\nby @kryzensz/LouisOffc\n\nPilih fitur di bawah ini:", TG_MAIN);
    } else if (data === "chat") {
      await tgSend(token, chatId, "🤖 Mode Chat AI aktif.\n\nKetik pesan apa saja, AI KRYZEN akan menjawab langsung di sini. Buat foto juga bisa: ketik \"buatkan foto kucing astronot\".", TG_BACK);
    } else if (data === "ig" || data === "tt") {
      await tgSend(token, chatId, (data === "ig" ? "🔍 IG Stalk" : "🎵 TT Stalk") + "\n\nKetik perintahnya:\n/" + data + " username\n\nContoh: /" + data + " instagram", TG_BACK);
    } else if (data === "provider") {
      await tgSend(token, chatId, "📱 Cek Provider Nomor\n\nKetik:\n/provider 081234567890", TG_BACK);
    } else if (data === "tools") {
      await tgSend(token, chatId, "✍️ Tools AI\n\nKetik salah satu:\n/caption pantai sore\n/hashtag kopi\n/pantun cinta\n/quote semangat\n/username budi gaming\n/bio barista", TG_BACK);
    } else if (data === "premium") {
      await tgSend(token, chatId, "👑 KRYZEN AI PREMIUM\n\nSemua fitur bot dan website saat ini GRATIS untuk semua pengguna.\n\nFitur premium bot:\n• Menu tombol lengkap\n• Chat AI tanpa batas menu\n• IG/TT Stalk, Berita, Emas & Crypto langsung di Telegram\n• Akses semua 30+ fitur website\n\nWebsite: " + TG_WEB, TG_BACK);
    } else if (data === "berita") {
      try {
        const d = await (await fetch(TG_WEB + "/api/berita?source=detik")).json();
        const items = (d.items || d.results || []).slice(0, 5);
        const text = items.length
          ? "📰 Berita Terkini (Detik)\n\n" + items.map((x, i) => (i + 1) + ". " + x.title + "\n" + (x.link || "")).join("\n\n")
          : "Berita lagi tidak bisa dimuat, coba lagi ya.";
        await tgSend(token, chatId, text, TG_BACK);
      } catch (e) { await tgSend(token, chatId, "Berita lagi tidak bisa dimuat.", TG_BACK); }
    } else if (data === "emas") {
      try {
        const c = await (await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=idr&include_24hr_change=true")).json();
        const g = await (await fetch("https://api.gold-api.com/price/XAU")).json();
        const rp = n => "Rp" + Math.round(n).toLocaleString("id-ID");
        await tgSend(token, chatId,
          "🪙 Harga Live\n\nEmas per gram: " + rp(g.price * c.tether.idr / 31.1035) +
          "\nBitcoin: " + rp(c.bitcoin.idr) + " (" + c.bitcoin.idr_24h_change.toFixed(2) + "%)" +
          "\nEthereum: " + rp(c.ethereum.idr) + " (" + c.ethereum.idr_24h_change.toFixed(2) + "%)" +
          "\nUSDT: " + rp(c.tether.idr), TG_BACK);
      } catch (e) { await tgSend(token, chatId, "Harga lagi tidak bisa dimuat.", TG_BACK); }
    }
    return res.status(200).json({ ok: true });
  }
  const msg = body.message || body.edited_message;
  if (!msg || !msg.chat) return res.status(200).json({ ok: true });
  const chatId = msg.chat.id;
  const text = String(msg.text || "").trim();
  const name = (msg.from && msg.from.first_name) || "Cok";
  if (/^\/(start|menu|help)/i.test(text)) {
    await tgSend(token, chatId,
      "👑 Halo " + name + ", selamat datang di KRYZEN AI Premium Bot!\nby @kryzensz/LouisOffc\n\nSemua fitur website ada di tombol bawah ini. Ketik pesan apa saja buat ngobrol dengan AI.",
      TG_MAIN);
    return res.status(200).json({ ok: true });
  }
  const cmd = text.match(/^\/(ig|tt|provider|caption|hashtag|pantun|quote|username|bio)\s+(.+)/i);
  if (cmd) {
    const kind = cmd[1].toLowerCase(), arg = cmd[2].trim();
    try {
      if (kind === "ig" || kind === "tt") {
        const d = await (await fetch(TG_WEB + "/api/stalk", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ platform: kind, username: arg.replace(/^@/, "") }),
        })).json();
        const p = d.profile || d;
        await tgSend(token, chatId, p && p.username
          ? (kind === "ig" ? "🔍 IG" : "🎵 TT") + " @" + p.username + "\n" + (p.fullName || p.name || "") +
            "\nFollowers: " + (p.followers ?? "-") + "\nFollowing: " + (p.following ?? "-") +
            (p.bio ? "\nBio: " + p.bio : "")
          : "Profil tidak ditemukan atau dibatasi platform.", TG_BACK);
      } else if (kind === "provider") {
        const num = arg.replace(/\D/g, "").replace(/^62/, "0");
        const prefix = num.slice(0, 4);
        const map = { "0811":"Telkomsel","0812":"Telkomsel","0813":"Telkomsel","0821":"Telkomsel","0822":"Telkomsel","0823":"Telkomsel","0851":"Telkomsel","0852":"Telkomsel","0853":"Telkomsel",
          "0814":"Indosat","0815":"Indosat","0816":"Indosat","0855":"Indosat","0856":"Indosat","0857":"Indosat","0858":"Indosat",
          "0817":"XL","0818":"XL","0819":"XL","0859":"XL","0877":"XL","0878":"XL","0831":"AXIS","0832":"AXIS","0833":"AXIS","0838":"AXIS",
          "0895":"Tri","0896":"Tri","0897":"Tri","0898":"Tri","0899":"Tri","0881":"Smartfren","0882":"Smartfren","0883":"Smartfren","0884":"Smartfren","0885":"Smartfren","0886":"Smartfren","0887":"Smartfren","0888":"Smartfren","0889":"Smartfren" };
        await tgSend(token, chatId, "📱 Nomor " + num + "\nProvider awal: " + (map[prefix] || "Tidak dikenali") +
          "\nCatatan: bisa berbeda kalau nomor pernah pindah provider.", TG_BACK);
      } else {
        const d = await (await fetch(TG_WEB + "/api/tools?type=" + kind + "&input=" + encodeURIComponent(arg))).json();
        await tgSend(token, chatId, "✍️ Hasil " + kind + ":\n\n" + (d.results || []).join("\n\n"), TG_BACK);
      }
    } catch (e) {
      await tgSend(token, chatId, "Maaf, fitur lagi tidak bisa dihubungi. Coba lagi ya.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  if (/^\/web/i.test(text)) {
    await tgSend(token, chatId, "🌐 Website KRYZEN AI: " + TG_WEB, TG_MAIN);
    return res.status(200).json({ ok: true });
  }
  if (text) {
    try {
      const r = await fetch(TG_WEB + "/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "Umum", messages: [{ role: "user", content: text.slice(0, 2000) }] }),
      });
      const d = await r.json();
      await tgSend(token, chatId, d.reply || "Maaf, AI lagi sibuk. Coba lagi ya.", TG_BACK);
    } catch (e) {
      await tgSend(token, chatId, "Maaf, AI lagi tidak bisa dihubungi. Coba lagi ya.", TG_BACK);
    }
  }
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
      body: JSON.stringify({ url: "https://kryzen-ai.vercel.app/api/tools?telegram=1", allowed_updates: ["message", "callback_query"] }),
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
