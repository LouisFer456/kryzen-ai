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


const TG_WEB = "https://kryzen-ai.vercel.app";
async function tgCall(token, method, body) {
  const r = await fetch("https://api.telegram.org/bot" + token + "/" + method, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }).catch(() => null);
  return r ? r.json().catch(() => ({})) : {};
}
function tgSend(token, chatId, text, keyboard) {
  const body = { chat_id: chatId, text: String(text).slice(0, 4000), parse_mode: "HTML" };
  if (keyboard) body.reply_markup = { inline_keyboard: keyboard };
  return tgCall(token, "sendMessage", body);
}
function tgEdit(token, chatId, messageId, text, keyboard) {
  const body = { chat_id: chatId, message_id: messageId, text: String(text).slice(0, 4000), parse_mode: "HTML" };
  if (keyboard) body.reply_markup = { inline_keyboard: keyboard };
  return tgCall(token, "editMessageText", body);
}
const tgEsc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const TG_MAIN = [
  [{ text: "🤖 Chat AI", callback_data: "chat" }, { text: "🎧 Musik", callback_data: "musik" }],
  [{ text: "🔍 IG Stalk", callback_data: "ig" }, { text: "🎵 TT Stalk", callback_data: "tt" }],
  [{ text: "✍️ Tools AI", callback_data: "tools" }, { text: "📰 Berita", callback_data: "berita" }],
  [{ text: "🪙 Emas & Crypto", callback_data: "emas" }, { text: "📱 Cek Provider", callback_data: "provider" }],
  [{ text: "🖼 Studio Foto", url: TG_WEB + "/#studio" }, { text: "⬇️ Downloader", url: TG_WEB + "/#downloader" }],
  [{ text: "🎌 Nonton Anime", url: TG_WEB + "/#anime" }, { text: "🎬 Netflix", url: TG_WEB + "/#netflix" }],
  [{ text: "🎮 Game Mini", url: TG_WEB + "/#game" }, { text: "👑 Premium", callback_data: "premium" }],
  [{ text: "🌐 Buka Website KRYZEN AI", url: TG_WEB }],
];
const TG_BACK = [[{ text: "⬅️ Kembali", callback_data: "menu" }]];
const TG_HOME_TEXT =
  "👑 <b>KRYZEN AI</b> <i>Premium Bot</i>\n" +
  "by <b>@kryzensz/LouisOffc</b>\n\n" +
  "<blockquote>✨ Semua fitur website ada di tombol bawah ini.\n" +
  "💬 Ketik pesan apa saja buat ngobrol dengan AI.\n" +
  "🎧 Cari lagu: <code>/musik judul lagu</code></blockquote>\n" +
  "🌐 <a href=\"" + TG_WEB + "\">kryzen-ai.vercel.app</a>";
async function tgMusic(token, chatId, query) {
  const loading = await tgSend(token, chatId, "⏳ <b>Mencari lagu…</b>\n<i>" + tgEsc(query) + "</i>");
  const loadId = loading.result && loading.result.message_id;
  try {
    const d = await (await fetch("https://itunes.apple.com/search?term=" + encodeURIComponent(query) + "&media=music&limit=5&country=ID")).json();
    const tracks = (d.results || []).filter(x => x.previewUrl);
    if (!tracks.length) {
      if (loadId) await tgEdit(token, chatId, loadId, "🎧 Lagu tidak ditemukan. Coba judul atau nama artis lain.", TG_BACK);
      return;
    }
    const t = tracks[0];
    const cover = (t.artworkUrl100 || "").replace("100x100", "600x600");
    const dur = Math.floor((t.trackTimeMillis || 0) / 1000);
    const durText = Math.floor(dur / 60) + ":" + String(dur % 60).padStart(2, "0");
    const caption =
      "🎧 <b>" + tgEsc(t.trackName) + "</b>\n\n" +
      "<blockquote>🎤 Artis: <b>" + tgEsc(t.artistName) + "</b>\n" +
      "💿 Album: " + tgEsc(t.collectionName || "-") + "\n" +
      "⏱ Durasi: " + durText + "\n" +
      "🎵 Genre: " + tgEsc(t.primaryGenreName || "-") + "</blockquote>\n" +
      "✨ <i>Preview resmi 30 detik · lagu full di Spotify</i>\n" +
      "👑 <b>KRYZEN AI</b> by @kryzensz/LouisOffc";
    const kb = [
      [{ text: "🟢 Spotify", url: "https://open.spotify.com/search/" + encodeURIComponent(t.trackName + " " + t.artistName) },
       { text: "↗️ Bagikan", url: "https://t.me/share/url?url=" + encodeURIComponent(TG_WEB) + "&text=" + encodeURIComponent("Dengerin " + t.trackName + " di KRYZEN AI") }],
      [{ text: "🌐 Website KRYZEN AI", url: TG_WEB }],
      [{ text: "⬅️ Kembali", callback_data: "menu" }],
    ];
    if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });
    const richHtml =
      (cover ? '<img src="' + cover + '">' : "") +
      "<h3>🎧 " + tgEsc(t.trackName) + "</h3>" +
      "<table bordered><tr><th>Field</th><th>Value</th></tr>" +
      "<tr><td>Judul</td><td>" + tgEsc(t.trackName) + "</td></tr>" +
      "<tr><td>Artis</td><td>" + tgEsc(t.artistName) + "</td></tr>" +
      "<tr><td>Album</td><td>" + tgEsc(t.collectionName || "-") + "</td></tr>" +
      "<tr><td>Durasi</td><td>" + durText + "</td></tr>" +
      "<tr><td>Genre</td><td>" + tgEsc(t.primaryGenreName || "-") + "</td></tr></table>" +
      "<p>✨ <i>Preview resmi 30 detik · lagu full di Spotify</i></p>" +
      "<p>👑 <b>KRYZEN AI</b> by @kryzensz/LouisOffc</p>";
    const rich = await tgCall(token, "sendRichMessage", { chat_id: chatId, rich_message: { html: richHtml } });
    if (!rich.ok && cover) {
      await tgCall(token, "sendPhoto", { chat_id: chatId, photo: cover, caption, parse_mode: "HTML" });
    }
    try {
      const audioBuf = await (await fetch(t.previewUrl)).arrayBuffer();
      const form = new FormData();
      form.append("chat_id", String(chatId));
      form.append("title", t.trackName);
      form.append("performer", t.artistName);
      form.append("duration", "30");
      form.append("reply_markup", JSON.stringify({ inline_keyboard: kb }));
      const safe = (t.artistName + " - " + t.trackName).replace(/[\\/:*?"<>|]/g, "").slice(0, 80);
      form.append("audio", new Blob([audioBuf], { type: "audio/mp4" }), safe + ".m4a");
      if (t.artworkUrl100) {
        const thumb = await (await fetch(t.artworkUrl100)).arrayBuffer();
        form.append("thumbnail", new Blob([thumb], { type: "image/jpeg" }), "cover.jpg");
      }
      const r = await (await fetch("https://api.telegram.org/bot" + token + "/sendAudio", { method: "POST", body: form })).json();
      if (!r.ok) throw new Error("audio gagal");
    } catch (e) {
      await tgCall(token, "sendAudio", { chat_id: chatId, audio: t.previewUrl, title: t.trackName, performer: t.artistName, reply_markup: { inline_keyboard: kb } });
    }
  } catch (e) {
    if (loadId) await tgEdit(token, chatId, loadId, "🎧 Musik lagi tidak bisa dimuat. Coba lagi ya.", TG_BACK);
  }
}
async function telegramWebhook(req, res) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return res.status(200).json({ ok: false, error: "TELEGRAM_BOT_TOKEN belum dipasang" });
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const cb = body.callback_query;
  if (cb && cb.message) {
    const chatId = cb.message.chat.id, mid = cb.message.message_id, data = cb.data || "";
    tgCall(token, "answerCallbackQuery", { callback_query_id: cb.id });
    const pages = {
      menu: [TG_HOME_TEXT, TG_MAIN],
      chat: ["🤖 <b>Chat AI</b>\n\n<blockquote>Ketik pesan apa saja, AI KRYZEN menjawab langsung di sini.\n\nContoh: <i>buatkan pantun tentang kopi</i></blockquote>", TG_BACK],
      musik: ["🎧 <b>Musik KRYZEN AI</b>\n\n<blockquote>Ketik perintahnya:\n<code>/musik judul lagu</code>\n\nContoh: <code>/musik What If I Call</code>\n\nCover, info lagu, dan audio preview langsung dikirim ke sini.</blockquote>", TG_BACK],
      ig: ["🔍 <b>IG Stalk</b>\n\n<blockquote>Ketik: <code>/ig username</code>\nContoh: <code>/ig instagram</code></blockquote>", TG_BACK],
      tt: ["🎵 <b>TT Stalk</b>\n\n<blockquote>Ketik: <code>/tt username</code>\nContoh: <code>/tt tiktok</code></blockquote>", TG_BACK],
      provider: ["📱 <b>Cek Provider</b>\n\n<blockquote>Ketik: <code>/provider 081234567890</code></blockquote>", TG_BACK],
      tools: ["✍️ <b>Tools AI</b>\n\n<blockquote><code>/caption pantai sore</code>\n<code>/hashtag kopi</code>\n<code>/pantun cinta</code>\n<code>/quote semangat</code>\n<code>/username budi gaming</code>\n<code>/bio barista</code></blockquote>", TG_BACK],
      premium: ["👑 <b>KRYZEN AI PREMIUM</b>\n\n<blockquote>Semua fitur bot dan website <b>GRATIS</b> untuk semua pengguna.\n\n✨ Menu tombol lengkap\n🤖 Chat AI langsung\n🎧 Musik, Stalk, Berita, Emas & Crypto di Telegram\n🌐 30+ fitur di " + "</blockquote>\n🌐 <a href=\"" + TG_WEB + "\">kryzen-ai.vercel.app</a>", TG_BACK],
    };
    if (pages[data]) {
      if (cb.message.photo) {
        const body = { chat_id: chatId, message_id: mid, caption: pages[data][0].slice(0, 1000), parse_mode: "HTML", reply_markup: { inline_keyboard: pages[data][1] } };
        await tgCall(token, "editMessageCaption", body);
      } else {
        await tgEdit(token, chatId, mid, pages[data][0], pages[data][1]);
      }
    } else if (data === "berita" || data === "emas") {
      const editCb = async (txt, kb) => {
        if (cb.message.photo) {
          const body = { chat_id: chatId, message_id: mid, caption: txt.slice(0, 1000), parse_mode: "HTML" };
          if (kb) body.reply_markup = { inline_keyboard: kb };
          await tgCall(token, "editMessageCaption", body);
        } else await tgEdit(token, chatId, mid, txt, kb);
      };
      await editCb("⏳ <b>Memuat…</b>");
      try {
        if (data === "berita") {
          const d = await (await fetch(TG_WEB + "/api/berita?source=detik")).json();
          const items = (d.items || []).slice(0, 5);
          await editCb("📰 <b>Berita Terkini</b>\n\n<blockquote>" +
            items.map((x, i) => (i + 1) + ". <a href=\"" + tgEsc(x.link) + "\">" + tgEsc(x.title) + "</a>").join("\n\n") + "</blockquote>", TG_BACK);
        } else {
          const c = await (await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=idr&include_24hr_change=true")).json();
          const g = await (await fetch("https://api.gold-api.com/price/XAU")).json();
          const rp = n => "Rp" + Math.round(n).toLocaleString("id-ID");
          await editCb("🪙 <b>Harga Live</b>\n\n<blockquote>" +
            "🥇 Emas/gram: <b>" + rp(g.price * c.tether.idr / 31.1035) + "</b>\n" +
            "₿ Bitcoin: <b>" + rp(c.bitcoin.idr) + "</b> (" + c.bitcoin.idr_24h_change.toFixed(2) + "%)\n" +
            "Ξ Ethereum: <b>" + rp(c.ethereum.idr) + "</b> (" + c.ethereum.idr_24h_change.toFixed(2) + "%)\n" +
            "💵 USDT: <b>" + rp(c.tether.idr) + "</b></blockquote>", TG_BACK);
        }
      } catch (e) { await editCb("Lagi tidak bisa dimuat. Coba lagi ya.", TG_BACK); }
    }
    return res.status(200).json({ ok: true });
  }
  const msg = body.message || body.edited_message;
  if (!msg || !msg.chat) return res.status(200).json({ ok: true });
  const chatId = msg.chat.id;
  const text = String(msg.text || "").trim();
  const name = (msg.from && msg.from.first_name) || "Cok";
  if (/^\/(start|menu|help)/i.test(text)) {
    await tgCall(token, "sendPhoto", {
      chat_id: chatId, photo: TG_WEB + "/bot.jpg",
      caption: ("👋 Halo <b>" + tgEsc(name) + "</b>!\n\n" + TG_HOME_TEXT).slice(0, 1000),
      parse_mode: "HTML", reply_markup: { inline_keyboard: TG_MAIN },
    });
    return res.status(200).json({ ok: true });
  }
  const musicCmd = text.match(/^\/musik\s+(.+)/i);
  if (musicCmd) { await tgMusic(token, chatId, musicCmd[1].trim()); return res.status(200).json({ ok: true }); }
  const cmd = text.match(/^\/(ig|tt|provider|caption|hashtag|pantun|quote|username|bio)\s+(.+)/i);
  if (cmd) {
    const kind = cmd[1].toLowerCase(), arg = cmd[2].trim();
    const loading = await tgSend(token, chatId, "⏳ <b>Memproses…</b>");
    const loadId = loading.result && loading.result.message_id;
    const done = async (txt) => { if (loadId) await tgEdit(token, chatId, loadId, txt, TG_BACK); };
    try {
      if (kind === "ig" || kind === "tt") {
        const d = await (await fetch(TG_WEB + "/api/stalk", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ platform: kind, username: arg.replace(/^@/, "") }),
        })).json();
        const p = d.profile || d;
        await done(p && p.username
          ? (kind === "ig" ? "🔍 <b>IG Stalk</b>" : "🎵 <b>TT Stalk</b>") + "\n\n<blockquote>@" + tgEsc(p.username) +
            "\n" + tgEsc(p.fullName || p.name || "") + "\n👥 Followers: <b>" + (p.followers ?? "-") + "</b>" +
            "\n➡️ Following: <b>" + (p.following ?? "-") + "</b>" + (p.bio ? "\n📝 " + tgEsc(p.bio) : "") + "</blockquote>"
          : "Profil tidak ditemukan atau dibatasi platform.");
      } else if (kind === "provider") {
        const num = arg.replace(/\D/g, "").replace(/^62/, "0");
        const map = { "0811":"Telkomsel","0812":"Telkomsel","0813":"Telkomsel","0821":"Telkomsel","0822":"Telkomsel","0823":"Telkomsel","0851":"Telkomsel","0852":"Telkomsel","0853":"Telkomsel","0814":"Indosat","0815":"Indosat","0816":"Indosat","0855":"Indosat","0856":"Indosat","0857":"Indosat","0858":"Indosat","0817":"XL","0818":"XL","0819":"XL","0859":"XL","0877":"XL","0878":"XL","0831":"AXIS","0832":"AXIS","0833":"AXIS","0838":"AXIS","0895":"Tri","0896":"Tri","0897":"Tri","0898":"Tri","0899":"Tri","0881":"Smartfren","0882":"Smartfren","0883":"Smartfren","0884":"Smartfren","0885":"Smartfren","0886":"Smartfren","0887":"Smartfren","0888":"Smartfren","0889":"Smartfren" };
        await done("📱 <b>Cek Provider</b>\n\n<blockquote>Nomor: <code>" + num + "</code>\nProvider awal: <b>" + (map[num.slice(0, 4)] || "Tidak dikenali") + "</b>\n<i>Bisa berbeda kalau nomor pernah pindah provider.</i></blockquote>");
      } else {
        const d = await (await fetch(TG_WEB + "/api/tools?type=" + kind + "&input=" + encodeURIComponent(arg))).json();
        await done("✍️ <b>Hasil " + kind + "</b>\n\n<blockquote>" + tgEsc((d.results || []).join("\n\n")) + "</blockquote>");
      }
    } catch (e) { await done("Maaf, fitur lagi tidak bisa dihubungi. Coba lagi ya."); }
    return res.status(200).json({ ok: true });
  }
  if (/^\/web/i.test(text)) { await tgSend(token, chatId, TG_HOME_TEXT, TG_MAIN); return res.status(200).json({ ok: true }); }
  if (text) {
    const loading = await tgSend(token, chatId, "⏳ <b>KRYZEN AI lagi mikir…</b>");
    const loadId = loading.result && loading.result.message_id;
    try {
      const d = await (await fetch(TG_WEB + "/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "Umum", messages: [{ role: "user", content: text.slice(0, 2000) }] }),
      })).json();
      const reply = tgEsc(d.reply || "Maaf, AI lagi sibuk. Coba lagi ya.");
      if (loadId) await tgEdit(token, chatId, loadId, "🤖 <b>KRYZEN AI</b>\n\n<blockquote>" + reply + "</blockquote>", TG_BACK);
    } catch (e) {
      if (loadId) await tgEdit(token, chatId, loadId, "Maaf, AI lagi tidak bisa dihubungi. Coba lagi ya.", TG_BACK);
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
    await fetch("https://api.telegram.org/bot" + token + "/setMyCommands", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commands: [
        { command: "start", description: "👑 Menu utama KRYZEN AI" },
        { command: "menu", description: "✨ Semua fitur" },
        { command: "musik", description: "🎧 Cari lagu: /musik judul" },
        { command: "ig", description: "🔍 IG Stalk: /ig username" },
        { command: "tt", description: "🎵 TT Stalk: /tt username" },
        { command: "provider", description: "📱 Cek provider nomor" },
        { command: "web", description: "🌐 Website KRYZEN AI" },
      ] }),
    }).catch(() => {});
    await fetch("https://api.telegram.org/bot" + token + "/setChatMenuButton", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ menu_button: { type: "commands" } }),
    }).catch(() => {});
    let photoOk = false;
    try {
      const img = await (await fetch("https://kryzen-ai.vercel.app/bot.jpg")).arrayBuffer();
      const form = new FormData();
      form.append("photo", JSON.stringify({ type: "static", photo: "attach://pic" }));
      form.append("pic", new Blob([img], { type: "image/jpeg" }), "kryzen.jpg");
      const pr = await (await fetch("https://api.telegram.org/bot" + token + "/setMyProfilePhoto", { method: "POST", body: form })).json();
      photoOk = !!pr.ok;
    } catch (e) {}
    return res.status(200).json({ ok: !!wh.ok, bot: me.result && me.result.username, description: wh.description || "", photo: photoOk });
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
