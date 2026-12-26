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
const tgRichHtml = text => String(text).slice(0, 12000).split(/\n{2,}/).map(part =>
  /^<(blockquote|h\d|table|img|audio|ul|ol)/.test(part.trim()) ? part.replace(/\n/g, "<br>") : "<p>" + part.replace(/\n/g, "<br>") + "</p>"
).join("");
async function tgSend(token, chatId, text, keyboard) {
  const body = { chat_id: chatId, rich_message: { html: tgRichHtml(text) } };
  if (keyboard) body.reply_markup = { inline_keyboard: keyboard };
  const r = await tgCall(token, "sendRichMessage", body);
  if (r.ok) return r;
  const fallback = { chat_id: chatId, text: String(text).slice(0, 4000), parse_mode: "HTML" };
  if (keyboard) fallback.reply_markup = { inline_keyboard: keyboard };
  return tgCall(token, "sendMessage", fallback);
}
async function tgEdit(token, chatId, messageId, text, keyboard) {
  const body = { chat_id: chatId, message_id: messageId, rich_message: { html: tgRichHtml(text) } };
  if (keyboard) body.reply_markup = { inline_keyboard: keyboard };
  const r = await tgCall(token, "editMessageText", body);
  if (r.ok) return r;
  const fallback = { chat_id: chatId, message_id: messageId, text: String(text).slice(0, 4000), parse_mode: "HTML" };
  if (keyboard) fallback.reply_markup = { inline_keyboard: keyboard };
  return tgCall(token, "editMessageText", fallback);
}
const tgEsc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const TG_MAIN = [
  [{ text: "⭐ PREMIUM FITURES ⭐", callback_data: "premiumfitures", style: "danger" }],
  [{ text: "🤖 Chat AI", callback_data: "chat", style: "primary" }, { text: "🎧 Musik", callback_data: "musik", style: "success" }],
  [{ text: "🔍 IG Stalk", callback_data: "ig", style: "danger" }, { text: "🎵 TT Stalk", callback_data: "tt", style: "primary" }],
  [{ text: "✍️ Tools AI", callback_data: "tools", style: "success" }, { text: "📰 Berita", callback_data: "berita", style: "danger" }],
  [{ text: "🪙 Emas & Crypto", callback_data: "emas", style: "primary" }, { text: "📱 Cek Provider", callback_data: "provider", style: "success" }],
  [{ text: "🖼 Studio Foto", url: TG_WEB + "/#studio", style: "danger" }, { text: "⬇️ Downloader", url: TG_WEB + "/#downloader", style: "primary" }],
  [{ text: "🎌 Nonton Anime", url: TG_WEB + "/#anime", style: "success" }, { text: "🎬 Netflix", url: TG_WEB + "/#netflix", style: "danger" }],
  [{ text: "🎮 Game Mini", url: TG_WEB + "/#game", style: "primary" }, { text: "🧰 Tools Bot", callback_data: "toolsbot", style: "danger" }],
  [{ text: "👑 Premium", callback_data: "premium", style: "success" }],
  [{ text: "🛍 Liat Jualan Kryzen", callback_data: "jualan", style: "danger" }, { text: "💳 Payment", callback_data: "payment", style: "success" }],
  [{ text: "🌐 Buka Website KRYZEN AI", url: TG_WEB, style: "primary" }],
];
const TG_BACK = [[{ text: "⬅️ Kembali ke Menu", callback_data: "menu", style: "primary" }]];
const TG_HOME_TEXT =
  "<h1>👑 KRYZEN AI</h1><p>━━━━━━━━━━━━━━━</p>" +
  "<p>✨ <i>Premium Bot</i> ✨<br>by <b>@kryzensz/LouisOffc</b></p>" +
  "<blockquote>🔥 <b>Bot serba bisa:</b> Chat AI, Musik, Stalk, Downloader, Tools, Premium Fitures — semua dalam satu tempat.</blockquote>" +
  "<hr>" +
  "<blockquote>✨ Semua fitur website ada di tombol bawah ini.<br>💬 Chat AI: ketik <code>/ai pertanyaanmu</code>.<br>🎧 Cari lagu: <code>/musik judul lagu</code></blockquote>" +
  "<table bordered><tr><th>Menu</th><th>Isi</th></tr>" +
  "<tr><td>🤖 Chat AI</td><td>Tanya apa saja</td></tr>" +
  "<tr><td>🎧 Musik</td><td>Cari & putar lagu</td></tr>" +
  "<tr><td>🔍 Stalk</td><td>IG & TikTok</td></tr>" +
  "<tr><td>📰 Berita</td><td>Berita terkini</td></tr>" +
  "<tr><td>🪙 Harga</td><td>Emas & Crypto live</td></tr>" +
  "<tr><td>⭐ Premium Fitures</td><td>Web to APK, OCR, Upscale</td></tr>" +
  "<tr><td>🧰 Tools Bot</td><td>30+ perintah berguna</td></tr></table>" +
  "<details><summary>✨ Cara pakai bot</summary><p>Tekan tombol menu, atau ketik perintah langsung seperti <code>/musik monokrom</code>, <code>/ig instagram</code>, <code>/provider 0812xxxx</code>.</p></details>" +
  "<footer>🌐 <a href=\"" + TG_WEB + "\">kryzen-ai.vercel.app</a></footer>";

async function tgLogGet() {
  try {
    const { get } = await import("@vercel/blob");
    const r = await get("kryzen-bot-log.json", { access: "private", storeId: process.env.BLOB_STORE_ID || "store_jUY3j7EXOi1YYLue" });
    if (!r || !r.stream) return { ownerChatId: null, users: {}, activity: [] };
    return JSON.parse(await new Response(r.stream).text());
  } catch (e) { return { ownerChatId: null, users: {}, activity: [] }; }
}
async function tgLogPut(db) {
  const { put } = await import("@vercel/blob");
  await put("kryzen-bot-log.json", JSON.stringify(db), {
    access: "private", storeId: process.env.BLOB_STORE_ID || "store_jUY3j7EXOi1YYLue",
    addRandomSuffix: false, allowOverwrite: true, contentType: "application/json",
  });
}
async function tgRecord(token, from, feature) {
  try {
    if (!from || !from.id) return;
    const db = await tgLogGet();
    const id = String(from.id);
    const now = new Date().toISOString();
    const isNew = !db.users[id];
    db.users[id] = {
      name: [from.first_name, from.last_name].filter(Boolean).join(" "),
      username: from.username || "",
      firstSeen: (db.users[id] && db.users[id].firstSeen) || now,
      lastSeen: now, lastFeature: feature,
      count: ((db.users[id] && db.users[id].count) || 0) + 1,
    };
    db.activity.unshift({ id, feature, at: now });
    db.activity = db.activity.slice(0, 200);
    await tgLogPut(db);
    if (db.ownerChatId && String(db.ownerChatId) !== id) {
      await tgSend(token, db.ownerChatId,
        "<h3>👀 Ada yang memakai bot</h3><hr><table bordered><tr><th>Info</th><th>Detail</th></tr>" +
        "<tr><td>Nama</td><td>" + tgEsc(db.users[id].name || "-") + "</td></tr>" +
        "<tr><td>Username</td><td>" + (db.users[id].username ? "@" + tgEsc(db.users[id].username) : "-") + "</td></tr>" +
        "<tr><td>Fitur</td><td>" + tgEsc(feature) + "</td></tr>" +
        "<tr><td>Status</td><td>" + (isNew ? "Pengguna baru" : "Sudah pernah memakai") + "</td></tr></table>");
    }
  } catch (e) {}
}

function tgZip(files) {
  const crcTable = [];
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; }
  const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunks = [], central = []; let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name), data = Buffer.isBuffer(f.data) ? f.data : Buffer.from(f.data), crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    chunks.push(local, name, data);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(data.length, 20); cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(name.length, 28); cen.writeUInt32LE(offset, 42);
    central.push(cen, name);
    offset += 30 + name.length + data.length;
  }
  const cenSize = central.reduce((a, b) => a + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cenSize, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, ...central, end]);
}
async function tgMusic(token, chatId, query) {
  const loading = await tgSend(token, chatId, "🎧 <b>Mencari lagu untukmu…</b>\n<i>" + tgEsc(query) + "</i>");
  const loadId = loading.result && loading.result.message_id;
  try {
    const d = await (await fetch("https://api.deezer.com/search?q=" + encodeURIComponent(query) + "&limit=5")).json();
    const t = (d.data || []).find(x => x.preview);
    if (!t) {
      if (loadId) await tgEdit(token, chatId, loadId, "🎧 Lagu tidak ditemukan. Coba judul atau nama artis lain.", TG_BACK);
      return;
    }
    const cover = (t.album && (t.album.cover_xl || t.album.cover_big)) || "";
    const durText = Math.floor(t.duration / 60) + ":" + String(t.duration % 60).padStart(2, "0");
    const kb = [
      [{ text: "🟢 Spotify", url: "https://open.spotify.com/search/" + encodeURIComponent(t.title + " " + t.artist.name), style: "success" },
       { text: "↗️ Bagikan", url: "https://t.me/share/url?url=" + encodeURIComponent(TG_WEB) + "&text=" + encodeURIComponent("Dengerin " + t.title + " di KRYZEN AI") }],
      [{ text: "🌐 Website KRYZEN AI", url: TG_WEB, style: "danger" }],
      [{ text: "⬅️ Kembali", callback_data: "menu" }],
    ];
    if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });
    const richHtml =
      (cover ? '<img src="tg://photo?id=cover">' : "") +
      '<audio src="tg://audio?id=song"></audio>' +
      "<h3>🎧 Musik KRYZEN AI</h3>" +
      "<blockquote><b>" + tgEsc(t.title) + "</b> — " + tgEsc(t.artist.name) + "</blockquote>" +
      "<table bordered><tr><th>Info Lagu</th><th>Detail</th></tr>" +
      "<tr><td>Judul</td><td>" + tgEsc(t.title) + "</td></tr>" +
      "<tr><td>Artis</td><td>" + tgEsc(t.artist.name) + "</td></tr>" +
      "<tr><td>Album</td><td>" + tgEsc((t.album && t.album.title) || "-") + "</td></tr>" +
      "<tr><td>Durasi</td><td>" + durText + "</td></tr>" +
      "<tr><td>Preview</td><td>MP3 · 30 detik</td></tr></table>" +
      "<p>👑 <b>KRYZEN AI</b> · Made by @kryzensz/LouisOffc</p>";
    let rich = { ok: false };
    try {
      const audioBuf = await (await fetch(t.preview)).arrayBuffer();
      const form = new FormData();
      form.append("chat_id", String(chatId));
      const media = [];
      if (cover) media.push({ id: "cover", media: { type: "photo", media: cover } });
      media.push({ id: "song", media: { type: "audio", media: "attach://songfile", title: t.title, performer: t.artist.name, duration: 30 } });
      form.append("rich_message", JSON.stringify({ html: richHtml, media }));
      form.append("reply_markup", JSON.stringify({ inline_keyboard: kb }));
      const safe = (t.artist.name + " - " + t.title).replace(/[\\/:*?"<>|]/g, "").slice(0, 80);
      form.append("songfile", new Blob([audioBuf], { type: "audio/mpeg" }), safe + ".mp3");
      rich = await (await fetch("https://api.telegram.org/bot" + token + "/sendRichMessage", { method: "POST", body: form })).json();
    } catch (e) {}
    if (!rich.ok) {
      if (cover) await tgCall(token, "sendPhoto", { chat_id: chatId, photo: cover });
      await tgCall(token, "sendAudio", { chat_id: chatId, audio: t.preview, title: t.title, performer: t.artist.name, duration: 30, reply_markup: { inline_keyboard: kb } });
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
    tgRecord(token, cb.from, "tombol " + data);
    const pages = {
      menu: ['<img src="' + TG_WEB + '/bot.jpg">\n' + TG_HOME_TEXT, TG_MAIN],
      chat: ["<h1>🤖 Chat AI KRYZEN</h1><hr><p>✨ <i>Tanya apa saja, dijawab langsung</i></p><blockquote>Ketik <code>/ai pertanyaanmu</code>, AI KRYZEN menjawab langsung di sini.</blockquote><details><summary>💡 Contoh pertanyaan</summary><p><i>buatkan pantun tentang kopi</i><br><i>jelaskan fotosintesis</i><br><i>buatkan caption pantai</i></p></details>", TG_BACK],
      musik: ["<h1>🎧 Musik KRYZEN AI</h1><hr><p>✨ <i>Cover, pemutar, dan info lagu dalam satu pesan</i></p><blockquote>Ketik: <code>/musik judul lagu</code></blockquote><table bordered><tr><th>Contoh</th><th>Hasil</th></tr><tr><td><code>/musik monokrom</code></td><td>Cover + pemutar + info lagu</td></tr></table>", TG_BACK],
      ig: ["<h1>🔍 IG Stalk</h1><hr><p>✨ <i>Lihat profil Instagram publik</i></p><blockquote>Ketik: <code>/ig username</code><br>Contoh: <code>/ig instagram</code></blockquote>", TG_BACK],
      tt: ["<h1>🎵 TT Stalk</h1><hr><p>✨ <i>Lihat profil TikTok publik</i></p><blockquote>Ketik: <code>/tt username</code><br>Contoh: <code>/tt tiktok</code></blockquote>", TG_BACK],
      provider: ["<h1>📱 Cek Provider</h1><hr><p>✨ <i>Provider awal dari awalan nomor</i></p><blockquote>Ketik: <code>/provider 081234567890</code></blockquote>", TG_BACK],
      tools: ["<h1>✍️ Tools AI</h1><hr><p>✨ <i>Caption, hashtag, pantun, quote, username, bio</i></p><table bordered><tr><th>Perintah</th><th>Fungsi</th></tr><tr><td><code>/caption pantai</code></td><td>Caption</td></tr><tr><td><code>/hashtag kopi</code></td><td>Hashtag</td></tr><tr><td><code>/pantun cinta</code></td><td>Pantun</td></tr><tr><td><code>/quote semangat</code></td><td>Quote</td></tr><tr><td><code>/username budi</code></td><td>Username</td></tr><tr><td><code>/bio barista</code></td><td>Bio</td></tr></table>", TG_BACK],
      toolsbot: ["<h1>🧰 Tools Bot</h1><hr><p>✨ <i>Perkakas kecil untuk kebutuhan sehari-hari</i></p><table bordered><tr><th>Perintah</th><th>Fungsi</th></tr>" +
        "<tr><td><code>/ss link</code></td><td>Screenshot website</td></tr>" +
        "<tr><td><code>/qr teks</code></td><td>Buat gambar QR</td></tr>" +
        "<tr><td><code>/translate en halo</code></td><td>Translate</td></tr>" +
        "<tr><td><code>/cuaca jakarta</code></td><td>Cuaca kota</td></tr>" +
        "<tr><td><code>/resi jne NOMOR</code></td><td>Cek resi paket</td></tr>" +
        "<tr><td><code>/dl linktiktok</code></td><td>Download TikTok</td></tr>" +
        "<tr><td><code>/sholat jakarta</code></td><td>Jadwal sholat</td></tr>" +
        "<tr><td><code>/kurs usd</code></td><td>Kurs mata uang ke Rupiah</td></tr>" +
        "<tr><td><code>/password</code></td><td>Password kuat acak</td></tr>" +
        "<tr><td><code>/hitung 12*8+5</code></td><td>Kalkulator</td></tr>" +
        "<tr><td><code>/req isi request</code></td><td>Request fitur ke admin</td></tr>" +
        "<tr><td><code>/broadcast isi pesan</code></td><td>Pengumuman ke semua pengguna (khusus owner)</td></tr>" +
        "<tr><td><code>/hd</code> + foto</td><td>Foto HD tanpa kompres</td></tr>" +
        "<tr><td><code>/bmi 70 170</code></td><td>Hitung BMI (kg cm)</td></tr>" +
        "<tr><td><code>/zakat 10000000</code></td><td>Zakat penghasilan 2,5%</td></tr>" +
        "<tr><td><code>/cicilan 10000000 12</code></td><td>Cicilan per bulan</td></tr>" +
        "<tr><td><code>/umur 2000-01-01</code></td><td>Hitung umur & zodiak</td></tr>" +
        "<tr><td><code>/stiker</code> + foto</td><td>Foto jadi stiker</td></tr>" +
        "<tr><td><code>/gempa</code></td><td>Gempa BMKG terbaru</td></tr>" +
        "<tr><td><code>/bola</code></td><td>Jadwal bola</td></tr>" +
        "<tr><td><code>/wallpaper anime</code></td><td>Wallpaper HD</td></tr>" +
        "<tr><td><code>/ping</code></td><td>Cek bot aktif</td></tr>" +
        "<tr><td><code>/id</code></td><td>Info akun Telegram kamu</td></tr>" +
        "<tr><td><code>/cekpolusi jakarta</code></td><td>Kualitas udara</td></tr>" +
        "<tr><td><code>/ceksuhu jakarta</code></td><td>Suhu kota</td></tr>" +
        "<tr><td><code>/cekplat B1234ABC</code></td><td>Wilayah plat nomor</td></tr>" +
        "<tr><td><code>/emas</code></td><td>Harga emas & crypto</td></tr>" +
        "<tr><td><code>/resep ayam</code></td><td>Cari resep masakan</td></tr>" +
        "<tr><td><code>/brat teks kamu</code></td><td>Stiker teks gaya brat</td></tr>" +
        "<tr><td><code>/suara halo semua</code></td><td>Teks jadi voice note</td></tr>" +
        "<tr><td><code>/spin andi,budi,citra</code></td><td>Undian acak</td></tr>" +
        "<tr><td><code>/tugas</code> + foto soal</td><td>Jawaban langkah demi langkah</td></tr>" +
        "</table>", TG_BACK],
      premiumfitures: ["<h1>⭐ Premium Fitures</h1><hr><p>✨ <i>Fitur langka dan berguna, khusus KRYZEN</i></p><table bordered><tr><th>Perintah</th><th>Fungsi</th></tr>" +
        "<tr><td><code>/webzip link</code></td><td>Website jadi file ZIP</td></tr>" +
        "<tr><td><code>/webtoapk link nama</code></td><td>Website jadi APK</td></tr>" +
        "<tr><td><code>/gps jakarta</code></td><td>Lokasi & koordinat</td></tr>" +
        "<tr><td><code>/cekphising link</code></td><td>Cek link phishing</td></tr>" +
        "<tr><td><code>/domain google.com</code></td><td>Cek info domain</td></tr>" +
        "<tr><td><code>/ocr</code> + foto</td><td>Baca teks dari foto</td></tr>" +
        "<tr><td><code>/removebg</code> + foto</td><td>Hapus background foto</td></tr>" +
        "<tr><td><code>/upscale</code> + foto</td><td>Foto jadi HD 2x</td></tr>" +
        "<tr><td><code>/lirik monokrom</code></td><td>Lirik lagu lengkap</td></tr>" +
        "<tr><td><code>/kisahnabi muhammad</code></td><td>Kisah para nabi</td></tr>" +
        "<tr><td><code>/deobf</code> + file/kode JS</td><td>Deobfuscator JavaScript</td></tr>" +
        "<tr><td><code>/cekfile</code> + file</td><td>Bongkar jenis asli file</td></tr>" +
        "<tr><td><code>/wm nama toko</code> + foto</td><td>Watermark foto jualan</td></tr>" +
        "<tr><td><code>/livephoto</code> + foto</td><td>Video jadi Live Photo</td></tr>" +
        "<tr><td><code>/osint</code> + foto QRIS</td><td>OSINT QRIS lengkap + Maps</td></tr></table>", TG_BACK],
      jualan: ["<h1>🛍 Jualan Kryzen</h1><hr><table bordered><tr><th>Produk</th><th>Harga</th></tr>" +
        "<tr><td>PT FUNCTION XTC</td><td><b>15K</b></td></tr>" +
        "<tr><td>SC X MOVA — Reseller</td><td><b>5K</b></td></tr>" +
        "<tr><td>SC X MOVA — Full Up</td><td><b>1,5K</b></td></tr>" +
        "<tr><td>APK BUGS VILLAIN CRASH — Full Up</td><td><b>25K</b></td></tr>" +
        "<tr><td>APK BUGS VILLAIN CRASH — 1 Hari</td><td><b>1K</b></td></tr>" +
        "<tr><td>APK BUGS VILLAIN CRASH — 7 Hari</td><td><b>5K</b></td></tr></table>" +
        "<p>Minat? Chat admin lewat <code>/req</code> atau WhatsApp developer.</p>", TG_BACK],
      payment: ['<img src="' + TG_WEB + '/qris.jpg">\n<h1>💳 Payment KRYZEN</h1><hr>' +
        "<blockquote>Scan QRIS di atas, atau transfer ke <b>DANA: 08990983660</b></blockquote>" +
        "<table bordered><tr><th>Langkah</th><th>Cara</th></tr>" +
        "<tr><td>1</td><td>Transfer sesuai harga produk</td></tr>" +
        "<tr><td>2</td><td>Kirim foto bukti transfer dengan caption <code>/pay</code></td></tr>" +
        "<tr><td>3</td><td>Admin menerima bukti dan memproses pesananmu</td></tr></table>", TG_BACK],
      premium: ["<h1>👑 KRYZEN AI PREMIUM</h1><hr><p>✨ <i>Semua fitur, tanpa bayar</i></p><blockquote>Semua fitur bot dan website <b>GRATIS</b> untuk semua pengguna.</blockquote><table bordered><tr><th>Fasilitas</th><th>Status</th></tr><tr><td>Menu tombol lengkap</td><td>✅</td></tr><tr><td>Chat AI langsung</td><td>✅</td></tr><tr><td>Musik & Stalk</td><td>✅</td></tr><tr><td>30+ fitur website</td><td>✅</td></tr></table><footer>🌐 <a href=\"" + TG_WEB + "\">kryzen-ai.vercel.app</a></footer>", TG_BACK],
    };
    if (pages[data]) {
      await tgEdit(token, chatId, mid, pages[data][0], pages[data][1]);
    } else if (data === "berita" || data === "emas") {
      const editCb = async (txt, kb) => { await tgEdit(token, chatId, mid, txt, kb); };
      await editCb("✨ <b>Memuat data terbaru…</b>");
      try {
        if (data === "berita") {
          const d = await (await fetch(TG_WEB + "/api/berita?source=detik")).json();
          const items = (d.items || []).slice(0, 5);
          await editCb("<h2>📰 Berita Terkini</h2><hr><table bordered><tr><th>No</th><th>Judul</th></tr>" +
            items.map((x, i) => "<tr><td>" + (i + 1) + "</td><td><a href=\"" + tgEsc(x.link) + "\">" + tgEsc(x.title) + "</a></td></tr>").join("") + "</table>", TG_BACK);
        } else {
          const c = await (await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=idr&include_24hr_change=true")).json();
          const g = await (await fetch("https://api.gold-api.com/price/XAU")).json();
          const rp = n => "Rp" + Math.round(n).toLocaleString("id-ID");
          await editCb("<h2>🪙 Harga Live</h2><hr><table bordered><tr><th>Aset</th><th>Harga</th><th>24 Jam</th></tr>" +
            "<tr><td>🥇 Emas/gram</td><td><b>" + rp(g.price * c.tether.idr / 31.1035) + "</b></td><td>-</td></tr>" +
            "<tr><td>₿ Bitcoin</td><td><b>" + rp(c.bitcoin.idr) + "</b></td><td>" + c.bitcoin.idr_24h_change.toFixed(2) + "%</td></tr>" +
            "<tr><td>Ξ Ethereum</td><td><b>" + rp(c.ethereum.idr) + "</b></td><td>" + c.ethereum.idr_24h_change.toFixed(2) + "%</td></tr>" +
            "<tr><td>💵 USDT</td><td><b>" + rp(c.tether.idr) + "</b></td><td>" + c.tether.idr_24h_change.toFixed(2) + "%</td></tr></table>", TG_BACK);
        }
      } catch (e) { await editCb("Lagi tidak bisa dimuat. Coba lagi ya.", TG_BACK); }
    }
    return res.status(200).json({ ok: true });
  }
  if (body.channel_post && body.channel_post.chat) {
    try {
      const db = await tgLogGet();
      db.channelId = body.channel_post.chat.id;
      db.channelTitle = body.channel_post.chat.title || "";
      await tgLogPut(db);
    } catch (e) {}
    return res.status(200).json({ ok: true });
  }
  const msg = body.message || body.edited_message;
  if (!msg || !msg.chat) return res.status(200).json({ ok: true });
  const chatId = msg.chat.id;
  const text = String(msg.text || msg.caption || "").trim();
  const name = (msg.from && msg.from.first_name) || "Cok";
  const aiCmd = text.match(/^\/ai(?:\s+([\s\S]+))?$/i);
  const aiText = aiCmd ? (aiCmd[1] || "").trim() : null;
  const setCh = text.match(/^\/setchannel\s+(\d+)\s+(@[\w]+|-?\d+)$/i);
  if (setCh) {
    if (setCh[1] !== (process.env.DEV_PANEL_PIN || "")) await tgSend(token, chatId, "PIN salah.", TG_BACK);
    else {
      const db = await tgLogGet(); db.channelId = setCh[2]; await tgLogPut(db);
      await tgSend(token, chatId, "<h2>📣 Channel terdaftar</h2><hr><blockquote>Channel: <b>" + tgEsc(setCh[2]) + "</b><br>Sekarang kirim <code>/sendtomych isi pesan</code> buat posting ke channel itu. Pastikan bot jadi admin channel.</blockquote>", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  const sendCh = text.match(/^\/sendtomych(?:\s+([\s\S]+))?$/i);
  if (sendCh) {
    const db = await tgLogGet();
    if (!db.ownerChatId || String(db.ownerChatId) !== String(chatId)) {
      await tgSend(token, chatId, "Perintah ini khusus owner. Daftar dulu pakai <code>/daftarowner PIN</code>.", TG_BACK);
    } else if (!db.channelId) {
      await tgSend(token, chatId, "Channel belum terdaftar. Ketik <code>/setchannel PIN @usernamechannel</code> dulu, dan jadikan bot admin di channel itu.", TG_BACK);
    } else if (sendCh[1]) {
      const r = await tgSend(token, db.channelId, sendCh[1]);
      await tgSend(token, chatId, r.ok ? "✅ Terkirim ke channel." : "❌ Gagal kirim. Pastikan bot admin channel dan username channel benar.", TG_BACK);
    } else if (msg.reply_to_message) {
      const r = await tgCall(token, "copyMessage", {
        chat_id: db.channelId, from_chat_id: chatId, message_id: msg.reply_to_message.message_id,
      });
      await tgSend(token, chatId, r.ok ? "✅ Pesan itu terkirim ke channel." : "❌ Gagal kirim. Pastikan bot admin channel dan username channel benar.", TG_BACK);
    } else {
      await tgSend(token, chatId, "Cara pakai: <code>/sendtomych isi pesan</code>, atau reply pesan bot lalu ketik <code>/sendtomych</code> buat meneruskan pesan itu ke channel.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  const ownerCmd = text.match(/^\/(daftarowner|pengguna)\s+(\d+)$/i);
  if (ownerCmd) {
    if (ownerCmd[2] !== (process.env.DEV_PANEL_PIN || "")) {
      await tgSend(token, chatId, "PIN salah.", TG_BACK);
    } else if (/daftarowner/i.test(ownerCmd[1])) {
      const db = await tgLogGet(); db.ownerChatId = chatId; await tgLogPut(db);
      await tgSend(token, chatId, "<h2>👑 Owner terdaftar</h2><hr><blockquote>Mulai sekarang, setiap ada yang memakai bot, kamu dapat notifikasi di sini. Ketik <code>/pengguna PIN</code> buat lihat daftar pengguna bot.</blockquote>", TG_BACK);
    } else {
      const db = await tgLogGet();
      const rows = Object.entries(db.users).sort((a, b) => String(b[1].lastSeen).localeCompare(String(a[1].lastSeen))).slice(0, 30)
        .map(([, u]) => "<tr><td>" + tgEsc(u.name || "-") + (u.username ? " @" + tgEsc(u.username) : "") + "</td><td>" + tgEsc(u.lastFeature || "-") + "</td><td>" + u.count + "x</td></tr>").join("");
      await tgSend(token, chatId, "<h2>👀 Pengguna Bot</h2><hr><p>Total pengguna: <b>" + Object.keys(db.users).length + "</b></p>" +
        (rows ? "<table bordered><tr><th>Pengguna</th><th>Terakhir</th><th>Pakai</th></tr>" + rows + "</table>" : "<blockquote>Belum ada yang memakai bot.</blockquote>"), TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  tgRecord(token, msg.from, text ? text.split(/\s+/)[0].slice(0, 40) : (msg.photo ? "kirim foto" : "pesan"));
  if (/^\/(start|menu|help)/i.test(text)) {
    await tgSend(token, chatId, '<img src="' + TG_WEB + '/bot.jpg">\n👋 Halo <b>' + tgEsc(name) + "</b>!\n\n" + TG_HOME_TEXT, TG_MAIN);
    return res.status(200).json({ ok: true });
  }




  if (msg.photo && /^\/pay/i.test(text)) {
    const from = msg.from || {};
    await tgCall(token, "sendPhoto", {
      chat_id: 8399873838, photo: msg.photo[msg.photo.length - 1].file_id,
      caption: "💳 Bukti transfer KRYZEN\nDari: " + [from.first_name, from.last_name].filter(Boolean).join(" ") +
        (from.username ? " @" + from.username : "") + "\nID: " + (from.id || "-") +
        (text.replace(/^\/pay/i, "").trim() ? "\nCatatan: " + text.replace(/^\/pay/i, "").trim() : ""),
    });
    await tgSend(token, chatId, "✅ Bukti transfer kamu sudah terkirim ke admin. Ditunggu prosesnya ya!", TG_BACK);
    return res.status(200).json({ ok: true });
  }
  if (text === "/pay") {
    await tgSend(token, chatId, "Kirim foto bukti transfer dengan caption <code>/pay</code> ya, nanti otomatis terkirim ke admin.", TG_BACK);
    return res.status(200).json({ ok: true });
  }
  const hdPhoto = (msg.photo && /^\/hd/i.test(text)) ? msg.photo : (text === "/hd" && msg.reply_to_message && msg.reply_to_message.photo);
  if (hdPhoto) {
    const loading = await tgSend(token, chatId, "✨ <b>Meng-HD-kan fotomu…</b>");
    const loadId = loading.result && loading.result.message_id;
    try {
      const fileId = hdPhoto[hdPhoto.length - 1].file_id;
      const info = await tgCall(token, "getFile", { file_id: fileId });
      const buf = Buffer.from(await (await fetch("https://api.telegram.org/file/bot" + token + "/" + info.result.file_path)).arrayBuffer());
      const form = new FormData();
      form.append("chat_id", String(chatId));
      form.append("caption", "🖼 Foto HD KRYZEN AI — ukuran penuh tanpa kompres Telegram");
      form.append("reply_markup", JSON.stringify({ inline_keyboard: TG_BACK }));
      form.append("document", new Blob([buf], { type: "image/jpeg" }), "kryzen-hd.jpg");
      await fetch("https://api.telegram.org/bot" + token + "/sendDocument", { method: "POST", body: form });
      if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });
    } catch (e) {
      if (loadId) await tgEdit(token, chatId, loadId, "Foto gagal diproses. Coba kirim lagi ya.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  const adultCmd = text.match(/^\/(bmi|zakat|cicilan|umur)\s+([\s\S]+)$/i);
  if (adultCmd) {
    const kind = adultCmd[1].toLowerCase(), arg = adultCmd[2].trim();
    let out = "";
    if (kind === "bmi") {
      const m = arg.match(/([\d.]+)\s+([\d.]+)/);
      if (m) { const bmi = Number(m[1]) / Math.pow(Number(m[2]) / 100, 2);
        out = "<h2>⚖️ BMI</h2><hr><blockquote>BMI kamu <b>" + bmi.toFixed(1) + "</b> — " + (bmi < 18.5 ? "kurang berat" : bmi < 25 ? "normal ✅" : bmi < 30 ? "kelebihan berat" : "obesitas") + "</blockquote>"; }
    } else if (kind === "zakat") {
      const n = Number(arg.replace(/\D/g, ""));
      if (n) out = "<h2>🕌 Zakat Penghasilan</h2><hr><blockquote>Dari Rp" + n.toLocaleString("id-ID") + ", zakat 2,5% = <b>Rp" + Math.round(n * 0.025).toLocaleString("id-ID") + "</b></blockquote>";
    } else if (kind === "cicilan") {
      const m = arg.match(/([\d.]+)\s+(\d+)(?:\s+([\d.]+))?/);
      if (m) { const pokok = Number(m[1]), tenor = Number(m[2]), bunga = Number(m[3] || 0) / 100 / 12;
        const per = bunga ? pokok * bunga / (1 - Math.pow(1 + bunga, -tenor)) : pokok / tenor;
        out = "<h2>💳 Cicilan</h2><hr><blockquote>Pinjaman Rp" + pokok.toLocaleString("id-ID") + " selama " + tenor + " bulan = <b>Rp" + Math.round(per).toLocaleString("id-ID") + "/bulan</b></blockquote>"; }
    } else if (kind === "umur") {
      const birth = new Date(arg);
      if (!isNaN(birth)) { const now = new Date(); let age = now.getFullYear() - birth.getFullYear();
        if (now < new Date(now.getFullYear(), birth.getMonth(), birth.getDate())) age--;
        const z = ["Capricorn","Aquarius","Pisces","Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius"];
        out = "<h2>🎂 Umur & Zodiak</h2><hr><blockquote>Umur <b>" + age + " tahun</b>, zodiak <b>" + z[birth.getMonth()] + "</b></blockquote>"; }
    }
    await tgSend(token, chatId, out || "Format belum benar. Lihat contoh di menu Tools Bot ya.", TG_BACK);
    return res.status(200).json({ ok: true });
  }

  if (msg.photo && /^\/stiker/i.test(text)) {
    try {
      const info = await tgCall(token, "getFile", { file_id: msg.photo[msg.photo.length - 1].file_id });
      const buf = Buffer.from(await (await fetch("https://api.telegram.org/file/bot" + token + "/" + info.result.file_path)).arrayBuffer());
      const sharp = (await import("sharp")).default;
      const webp = await sharp(buf).resize(512, 512, { fit: "inside" }).webp().toBuffer();
      const form = new FormData();
      form.append("chat_id", String(chatId));
      form.append("sticker", new Blob([webp], { type: "image/webp" }), "stiker.webp");
      const r = await (await fetch("https://api.telegram.org/bot" + token + "/sendSticker", { method: "POST", body: form })).json();
      if (!r.ok) throw new Error("stiker gagal");
    } catch (e) {
      await tgSend(token, chatId, "Stiker gagal dibuat. Coba foto lain ya.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  const infoCmd = text.match(/^\/(gempa|bola|wallpaper|domain)(?:\s+([\s\S]+))?$/i);
  if (infoCmd) {
    const kind = infoCmd[1].toLowerCase(), arg = (infoCmd[2] || "").trim();
    const loading = await tgSend(token, chatId, "⏳ <b>Memproses permintaanmu…</b><br><i>▰▰▰▰▰▰▰▰▰▱▱▱▱▱ lagi jalan, tunggu sebentar ya</i>");
    const loadId = loading.result && loading.result.message_id;
    const done = async txt => { if (loadId) await tgEdit(token, chatId, loadId, txt, TG_BACK); };
    try {
      if (kind === "gempa") {
        const d = await (await fetch("https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json")).json();
        const g = d.Infogempa.gempa;
        await done("<h2>🌋 Gempa BMKG Terbaru</h2><hr><table bordered><tr><th>Info</th><th>Detail</th></tr>" +
          "<tr><td>Waktu</td><td>" + tgEsc(g.Tanggal + " " + g.Jam) + "</td></tr>" +
          "<tr><td>Magnitudo</td><td><b>" + tgEsc(g.Magnitude) + "</b></td></tr>" +
          "<tr><td>Kedalaman</td><td>" + tgEsc(g.Kedalaman) + "</td></tr>" +
          "<tr><td>Wilayah</td><td>" + tgEsc(g.Wilayah) + "</td></tr>" +
          "<tr><td>Potensi</td><td>" + tgEsc(g.Potensi) + "</td></tr></table>");
      } else if (kind === "bola") {
        const d = await (await fetch("https://www.thesportsdb.com/api/v1/json/123/eventsnextleague.php?id=4328")).json();
        const rows = (d.events || []).slice(0, 8).map(e => "<tr><td>" + tgEsc(e.strEvent) + "</td><td>" + tgEsc(e.dateEvent) + "</td></tr>").join("");
        await done("<h2>⚽ Jadwal Bola</h2><hr>" + (rows ? "<table bordered><tr><th>Pertandingan</th><th>Tanggal</th></tr>" + rows + "</table>" : "<blockquote>Jadwal belum tersedia.</blockquote>"));
      } else if (kind === "wallpaper") {
        const q = arg || "anime";
        const d = await (await fetch("https://wallhaven.cc/api/v1/search?q=" + encodeURIComponent(q) + "&sorting=toplist&purity=100")).json();
        const w = (d.data || [])[Math.floor(Math.random() * Math.min(10, (d.data || []).length))];
        if (!w) await done("Wallpaper tidak ditemukan. Coba kata lain.");
        else {
          await tgCall(token, "sendPhoto", { chat_id: chatId, photo: w.path, caption: "🖼 Wallpaper " + q + " · " + w.resolution, reply_markup: { inline_keyboard: TG_BACK } });
          if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });
        }
      } else if (kind === "domain") {
        const dom = (arg || "").replace(/^https?:\/\//i, "").split("/")[0];
        let d = {};
        const parts = dom.split(".");
        const rootDom = parts.length > 2 ? parts.slice(-2).join(".") : dom;
        try { d = await (await fetch("https://rdap.org/domain/" + encodeURIComponent(rootDom), { redirect: "follow", headers: { Accept: "application/rdap+json" } })).json(); } catch (e) {}
        if (d.ldhName && rootDom !== dom) d.ldhName = dom + " (subdomain dari " + rootDom + ")";
        if (!d.ldhName) {
          const dns = await (await fetch("https://dns.google/resolve?name=" + encodeURIComponent(dom) + "&type=A")).json();
          d = { ldhName: dom, status: dns.Answer ? ["aktif (DNS ketemu)"] : ["tidak ketemu di DNS"], events: [] };
        }
        const ev = {};
        (d.events || []).forEach(e => ev[e.eventAction] = e.eventDate);
        await done("<h2>🌐 Info Domain</h2><hr><table bordered><tr><th>Info</th><th>Detail</th></tr>" +
          "<tr><td>Domain</td><td><b>" + tgEsc(d.ldhName || dom) + "</b></td></tr>" +
          "<tr><td>Status</td><td>" + tgEsc((d.status || []).join(", ") || "-") + "</td></tr>" +
          "<tr><td>Didaftarkan</td><td>" + tgEsc((ev.registration || "-").slice(0, 10)) + "</td></tr>" +
          "<tr><td>Kedaluwarsa</td><td>" + tgEsc((ev.expiration || "-").slice(0, 10)) + "</td></tr></table>");
      }
    } catch (e) { await done("Lagi tidak bisa diproses. Coba lagi ya."); }
    return res.status(200).json({ ok: true });
  }

  const bratCmd = text.match(/^\/brat\s+([\s\S]+)$/i);
  if (bratCmd) {
    try {
      const fs = await import("fs");
      const fontPath = "/tmp/brat.ttf";
      if (!fs.existsSync(fontPath)) {
        const fontBuf = Buffer.from(await (await fetch(TG_WEB + "/brat.ttf")).arrayBuffer());
        fs.writeFileSync(fontPath, fontBuf);
      }
      const sharp = (await import("sharp")).default;
      const txt = bratCmd[1].trim().slice(0, 120);
      const webp = await sharp({ create: { width: 512, height: 512, channels: 4, background: "#ffffff" } })
        .composite([{ input: { text: { text: txt, fontfile: fontPath, width: 460, height: 460, align: "centre", rgba: true } }, top: 26, left: 26 }])
        .webp().toBuffer();
      const form = new FormData();
      form.append("chat_id", String(chatId));
      form.append("sticker", new Blob([webp], { type: "image/webp" }), "brat.webp");
      const r = await (await fetch("https://api.telegram.org/bot" + token + "/sendSticker", { method: "POST", body: form })).json();
      if (!r.ok) throw new Error("brat gagal");
    } catch (e) {
      await tgSend(token, chatId, "Stiker brat gagal dibuat. Coba teks lain ya.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }

  const suaraCmd = text.match(/^\/suara\s+([\s\S]+)$/i);
  if (suaraCmd) {
    try {
      const tts = await fetch("https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=id&q=" + encodeURIComponent(suaraCmd[1].slice(0, 200)));
      if (!tts.ok) throw new Error("tts gagal");
      const buf = Buffer.from(await tts.arrayBuffer());
      const form = new FormData();
      form.append("chat_id", String(chatId));
      form.append("voice", new Blob([buf], { type: "audio/mpeg" }), "suara.mp3");
      form.append("caption", "🎙️ " + suaraCmd[1].slice(0, 200));
      const r = await (await fetch("https://api.telegram.org/bot" + token + "/sendVoice", { method: "POST", body: form })).json();
      if (!r.ok) throw new Error("voice gagal");
    } catch (e) { await tgSend(token, chatId, "Voice note gagal dibuat. Coba teks lebih pendek ya.", TG_BACK); }
    return res.status(200).json({ ok: true });
  }
  const spinCmd = text.match(/^\/spin\s+([\s\S]+)$/i);
  if (spinCmd) {
    const items = spinCmd[1].split(",").map(x => x.trim()).filter(Boolean);
    const win = items[Math.floor(Math.random() * items.length)];
    await tgSend(token, chatId, "<h2>🎡 Spin KRYZEN</h2><hr><blockquote>Pemenangnya: <b>" + tgEsc(win || "-") + "</b> 🎉</blockquote><p>Dari " + items.length + " pilihan.</p>", TG_BACK);
    return res.status(200).json({ ok: true });
  }






  if (/^\/cekbocor\s+(.+)/i.test(text)) {
    const pw = text.match(/^\/cekbocor\s+(.+)/i)[1].trim();
    const crypto = await import("crypto");
    const hash = crypto.createHash("sha1").update(pw).digest("hex").toUpperCase();
    const r = await (await fetch("https://api.pwnedpasswords.com/range/" + hash.slice(0, 5))).text();
    const line = r.split("\n").find(l => l.startsWith(hash.slice(5)));
    const count = line ? Number(line.split(":")[1]) : 0;
    await tgSend(token, chatId, count ? "⚠️ Password itu pernah bocor <b>" + count.toLocaleString("id-ID") + " kali</b> di database publik. Ganti ya." : "✅ Password itu tidak ditemukan di database kebocoran publik.", TG_BACK);
    return res.status(200).json({ ok: true });
  }
  if (msg.document && /^\/cekfile/i.test(text)) {
    const info = await tgCall(token, "getFile", { file_id: msg.document.file_id });
    const buf = Buffer.from(await (await fetch("https://api.telegram.org/file/bot" + token + "/" + info.result.file_path)).arrayBuffer());
    const crypto = await import("crypto");
    const sha = crypto.createHash("sha256").update(buf).digest("hex");
    let jenis = "tidak dikenal";
    if (buf[0] === 0x50 && buf[1] === 0x4b) jenis = "ZIP";
    else if (buf[0] === 0xff && buf[1] === 0xd8) jenis = "JPEG";
    else if (buf.slice(1, 4).toString() === "PNG") jenis = "PNG";
    else if (buf.slice(0, 4).toString() === "%PDF") jenis = "PDF";
    else if (buf.slice(4, 8).toString() === "ftyp") jenis = "MP4/video";
    else jenis = "teks/kode";
    let isi = "";
    if (jenis === "ZIP") {
      const names = [];
      let eocd = -1;
      for (let i = buf.length - 22; i >= 0; i--) { if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; } }
      if (eocd >= 0) {
        let cd = buf.readUInt32LE(eocd + 16);
        const count = buf.readUInt16LE(eocd + 10);
        for (let n = 0; n < count && cd + 46 <= buf.length; n++) {
          const nameLen = buf.readUInt16LE(cd + 28), extraLen = buf.readUInt16LE(cd + 30), commentLen = buf.readUInt16LE(cd + 32);
          names.push(buf.slice(cd + 46, cd + 46 + nameLen).toString());
          cd += 46 + nameLen + extraLen + commentLen;
        }
      }
      isi = "<br>Isi ZIP: " + tgEsc(names.join(", ") || "-");
    }
    await tgSend(token, chatId, "<h1>🔎 Cek File</h1><hr><blockquote>Nama: <b>" + tgEsc(msg.document.file_name || "-") + "</b><br>Jenis asli: <b>" + jenis + "</b><br>Ukuran: " + (buf.length / 1024).toFixed(1) + " KB" + isi + "<br>SHA-256: <code>" + sha.slice(0, 32) + "…</code></blockquote>", TG_BACK);
    return res.status(200).json({ ok: true });
  }
  if (msg.photo && /^\/wm\s*(.*)/i.test(text)) {
    const nama = (text.match(/^\/wm\s*(.*)/i)[1] || "KRYZEN AI").trim() || "KRYZEN AI";
    const info = await tgCall(token, "getFile", { file_id: msg.photo[msg.photo.length - 1].file_id });
    const buf = Buffer.from(await (await fetch("https://api.telegram.org/file/bot" + token + "/" + info.result.file_path)).arrayBuffer());
    const sharp = (await import("sharp")).default;
    const meta = await sharp(buf).metadata();
    const svg = '<svg width="' + meta.width + '" height="' + meta.height + '"><text x="50%" y="92%" font-size="' + Math.round(meta.width / 14) + '" fill="white" fill-opacity="0.85" stroke="black" stroke-opacity="0.4" text-anchor="middle" font-family="sans-serif" font-weight="bold">' + tgEsc(nama) + '</text></svg>';
    const out = await sharp(buf).composite([{ input: Buffer.from(svg) }]).jpeg({ quality: 92 }).toBuffer();
    const form = new FormData();
    form.append("chat_id", String(chatId));
    form.append("caption", "⭐ Watermark " + nama + " — KRYZEN AI");
    form.append("photo", new Blob([out], { type: "image/jpeg" }), "wm.jpg");
    await fetch("https://api.telegram.org/bot" + token + "/sendPhoto", { method: "POST", body: form });
    return res.status(200).json({ ok: true });
  }
  if (/^\/livephoto/i.test(text)) {
    const vid = msg.video || (msg.document && /video|mp4|mov/i.test(msg.document.mime_type || msg.document.file_name || "") ? msg.document : null);
    if (!vid) {
      await tgSend(token, chatId, "<h1>🎞 Live Photo</h1><hr><blockquote>Kirim <b>video pendek</b> dengan caption <code>/livephoto</code>, bot balas file Live Photo (.mov) siap unduh buat Android + iPhone.</blockquote>", TG_BACK);
      return res.status(200).json({ ok: true });
    }
    const loading = await tgSend(token, chatId, "🎞 <b>Membuat Live Photo…</b><br><i>▰▰▰▰▰▰▰▱▱▱ lagi jalan, tunggu sebentar ya</i>");
    const loadId = loading.result && loading.result.message_id;
    try {
      const info = await tgCall(token, "getFile", { file_id: vid.file_id });
      const buf = Buffer.from(await (await fetch("https://api.telegram.org/file/bot" + token + "/" + info.result.file_path)).arrayBuffer());
      const fs = await import("fs");
      fs.writeFileSync("/tmp/live-in.mp4", buf);
      const { execFileSync } = await import("child_process");
      const ffmpegPath = (await import("ffmpeg-static")).default;
      execFileSync(ffmpegPath, ["-y", "-i", "/tmp/live-in.mp4", "-t", "3", "-vf", "scale=720:-2", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "/tmp/live-out.mov"], { timeout: 55000 });
      const outBuf = fs.readFileSync("/tmp/live-out.mov");
      const form = new FormData();
      form.append("chat_id", String(chatId));
      form.append("caption", "✅ Foto Live siap!\n⏱ Klip: " + (vid.duration || 3) + ".0s • 💾 " + (buf.length / 1024).toFixed(1).replace(".", ",") + " KB • 📸 Android + iPhone\n✨ KRYZEN AI · Made by @kryzensz/LouisOffc");
      form.append("video", new Blob([outBuf], { type: "video/mp4" }), "Video.mp4");
      form.append("supports_streaming", "true");
      await fetch("https://api.telegram.org/bot" + token + "/sendVideo", { method: "POST", body: form });
      execFileSync(ffmpegPath, ["-y", "-i", "/tmp/live-out.mov", "-frames:v", "1", "/tmp/live-cover.jpg"], { timeout: 30000 });
      const coverBuf = fs.readFileSync("/tmp/live-cover.jpg");
      const form3 = new FormData();
      form3.append("chat_id", String(chatId));
      form3.append("photo", new Blob([coverBuf], { type: "image/jpeg" }), "Video.jpg");
      await fetch("https://api.telegram.org/bot" + token + "/sendPhoto", { method: "POST", body: form3 });
      const form2 = new FormData();
      form2.append("chat_id", String(chatId));
      form2.append("document", new Blob([outBuf], { type: "video/quicktime" }), "Video.mov");
      await fetch("https://api.telegram.org/bot" + token + "/sendDocument", { method: "POST", body: form2 });
      if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });
    } catch (e) {
      if (loadId) await tgEdit(token, chatId, loadId, "Gagal membuat Live Photo (" + tgEsc(String(e && e.message || e).slice(0,100)) + "). Coba video yang lebih pendek ya.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  if (/^\/deobf/i.test(text) || (msg.document && /^\/deobf/i.test(String(msg.caption || "")))) {
    const loading = await tgSend(token, chatId, "⭐ <b>Menganalisis kode…</b><br><i>▰▰▰▰▰▰▰▱▱▱ lagi jalan, tunggu sebentar ya</i>");
    const loadId = loading.result && loading.result.message_id;
    try {
      let codeText = text.replace(/^\/deobf\s*/i, "").trim();
      if (msg.document) {
        const info = await tgCall(token, "getFile", { file_id: msg.document.file_id });
        const fileBuf = Buffer.from(await (await fetch("https://api.telegram.org/file/bot" + token + "/" + info.result.file_path)).arrayBuffer());
        if (fileBuf[0] === 0x50 && fileBuf[1] === 0x4b) {
          const zlib = await import("zlib");
          const chunks = [];
          let eocd = -1;
          for (let i = fileBuf.length - 22; i >= 0; i--) { if (fileBuf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; } }
          if (eocd >= 0) {
            let cd = fileBuf.readUInt32LE(eocd + 16);
            const count = fileBuf.readUInt16LE(eocd + 10);
            for (let n = 0; n < count && cd + 46 <= fileBuf.length; n++) {
              const method = fileBuf.readUInt16LE(cd + 10);
              const compSize = fileBuf.readUInt32LE(cd + 20);
              const nameLen = fileBuf.readUInt16LE(cd + 28);
              const extraLen = fileBuf.readUInt16LE(cd + 30);
              const commentLen = fileBuf.readUInt16LE(cd + 32);
              const localOff = fileBuf.readUInt32LE(cd + 42);
              const name = fileBuf.slice(cd + 46, cd + 46 + nameLen).toString();
              if (/\.js$/i.test(name)) {
                const lNameLen = fileBuf.readUInt16LE(localOff + 26);
                const lExtraLen = fileBuf.readUInt16LE(localOff + 28);
                const dataStart = localOff + 30 + lNameLen + lExtraLen;
                const comp = fileBuf.slice(dataStart, dataStart + compSize);
                chunks.push(method === 8 ? zlib.inflateRawSync(comp).toString() : comp.toString());
              }
              cd += 46 + nameLen + extraLen + commentLen;
            }
          }
          codeText = chunks.join("\n\n");
        } else codeText = fileBuf.toString();
      }
      if (!codeText) throw new Error("kosong");
      const d = await (await fetch(TG_WEB + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: [{ role: "user", content: "Lakukan static analysis dan deobfuscation pada kode JavaScript berikut TANPA menjalankannya: pulihkan string yang di-encode (base64/hex/charCode), rapikan/beautify, sederhanakan ekspresi, ganti nama variabel acak jadi bermakna, dan jelaskan singkat fungsi kodenya. Balas dengan kode hasil deobfuscation lalu penjelasan singkat.\n\n" + codeText.slice(0, 3000) }] }) })).json();
      if (!d.reply) throw new Error("AI kosong " + JSON.stringify(d).slice(0,80));
      const form = new FormData();
      form.append("chat_id", String(chatId));
      form.append("caption", "⭐ Hasil Deobfuscation — KRYZEN AI");
      form.append("document", new Blob([d.reply], { type: "text/javascript" }), "deobfuscated.js");
      await fetch("https://api.telegram.org/bot" + token + "/sendDocument", { method: "POST", body: form });
      if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });
    } catch (e) {
      if (loadId) await tgEdit(token, chatId, loadId, "Gagal memproses file itu (" + tgEsc(String(e && e.message || e).slice(0, 120)) + "). Coba file yang lebih kecil ya.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  if (msg.photo && /^\/tugas/i.test(text)) {
    const loading = await tgSend(token, chatId, "📚 <b>Mengerjakan soalmu…</b><br><i>▰▰▰▰▰▰▱▱▱▱ lagi jalan, tunggu sebentar ya</i>");
    const loadId = loading.result && loading.result.message_id;
    try {
      const info = await tgCall(token, "getFile", { file_id: msg.photo[msg.photo.length - 1].file_id });
      const photoBuf = Buffer.from(await (await fetch("https://api.telegram.org/file/bot" + token + "/" + info.result.file_path)).arrayBuffer());
      const d = await (await fetch(TG_WEB + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: [{ role: "user", content: "Ini foto soal tugas. Jawab langkah demi langkah dengan jelas sampai jawaban akhir, dalam Bahasa Indonesia.", image: "data:image/jpeg;base64," + photoBuf.toString("base64") }] }) })).json();
      if (!d.reply) throw new Error("kosong");
      if (loadId) await tgEdit(token, chatId, loadId, "<h1>📚 Jawaban Tugas</h1><hr><blockquote>" + tgEsc(d.reply) + "</blockquote>", TG_BACK);
    } catch (e) {
      if (loadId) await tgEdit(token, chatId, loadId, "Soalnya belum kebaca. Kirim foto yang lebih jelas ya.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  if (/^\/osint/i.test(text)) {
    const member = await tgCall(token, "getChatMember", { chat_id: "@kryzeninfo", user_id: msg.from.id });
    const st = member.result && member.result.status;
    if (!["member", "administrator", "creator"].includes(st)) {
      await tgSend(token, chatId, "<h1>🔒 OSINT QRIS</h1><hr><blockquote>Fitur ini khusus member channel <b>@kryzeninfo</b>. Join dulu, lalu kirim lagi foto QRIS dengan caption <code>/osint</code>.</blockquote>", [[{ text: "📢 Join @kryzeninfo", url: "https://t.me/kryzeninfo", style: "success" }], ...TG_BACK]);
      return res.status(200).json({ ok: true });
    }
    if (!msg.photo) {
      await tgSend(token, chatId, "<h1>🔎 OSINT QRIS</h1><hr><blockquote>Kirim foto QRIS dengan caption <code>/osint</code>.</blockquote>", TG_BACK);
      return res.status(200).json({ ok: true });
    }
    const loading = await tgSend(token, chatId, "⭐ <b>Memproses OSINT QRIS…</b><br><i>▰▰▰▰▰▰▰▱▱▱ lagi jalan, tunggu sebentar ya</i>");
    const loadId = loading.result && loading.result.message_id;
    try {
      const info = await tgCall(token, "getFile", { file_id: msg.photo[msg.photo.length - 1].file_id });
      const photoBuf = Buffer.from(await (await fetch("https://api.telegram.org/file/bot" + token + "/" + info.result.file_path)).arrayBuffer());
      const form = new FormData();
      form.append("file", new Blob([photoBuf], { type: "image/jpeg" }), "qris.jpg");
      const dec = await (await fetch("https://api.qrserver.com/v1/read-qr-code/", { method: "POST", body: form })).json();
      const payload = dec[0] && dec[0].symbol && dec[0].symbol[0] && dec[0].symbol[0].data;
      if (!payload || !payload.startsWith("000201")) throw new Error("bukan qris");
      const tlv = (str) => { const o = {}; let i = 0; while (i + 4 <= str.length) { const tag = str.slice(i, i + 2), len = parseInt(str.slice(i + 2, i + 4), 10); if (isNaN(len) || i + 4 + len > str.length) break; o[tag] = str.slice(i + 4, i + 4 + len); i += 4 + len; } return o; };
      const t = tlv(payload);
      let gui = "-", acquirer = "-", mpan = "-", merchantId = "-";
      for (let tag = 26; tag <= 51; tag++) { const v = t[String(tag).padStart(2, "0")]; if (v) { const sub = tlv(v); gui = sub["00"] || gui; acquirer = sub["01"] || acquirer; mpan = sub["02"] || mpan; merchantId = sub["03"] || merchantId; if (gui !== "-") break; } }
      const merchant = t["59"] || "-", city = t["60"] || "-";
      const maps = "https://www.google.com/maps/search/" + encodeURIComponent(merchant + " " + (city !== "-" ? city : ""));
      const rows = [["Nama Merchant", merchant], ["Kota", city], ["Kode Pos", t["61"] || "-"], ["Negara", t["58"] === "ID" ? "Indonesia (ID)" : (t["58"] || "-")], ["Jenis QRIS", t["01"] === "12" ? "Dinamis (nominal terkunci)" : "Statis (bisa dipakai berulang)"], ["Nominal", t["54"] ? "Rp" + Number(t["54"]).toLocaleString("id-ID") : "Tidak terkunci"], ["Kategori Usaha (MCC)", t["52"] || "-"], ["Mata Uang", t["53"] === "360" ? "Rupiah (IDR)" : (t["53"] || "-")], ["Jaringan", gui], ["Acquirer / Penerbit", acquirer], ["MPAN", mpan], ["ID Merchant", merchantId], ["Tip", t["55"] ? "Ada kolom tip" : "Tidak ada tip"]];
      if (loadId) await tgEdit(token, chatId, loadId, "<h1>🔎 OSINT QRIS</h1><hr><table bordered><tr><th>Data</th><th>Isi</th></tr>" + rows.map((r) => "<tr><td>" + r[0] + "</td><td>" + tgEsc(r[1]) + "</td></tr>").join("") + "</table><blockquote>👑 KRYZEN AI · Made by @kryzensz/LouisOffc</blockquote>", [[{ text: "📍 Buka di Google Maps", url: maps, style: "success" }], ...TG_BACK]);
    } catch (e) {
      if (loadId) await tgEdit(token, chatId, loadId, "Foto itu bukan QRIS yang terbaca. Kirim foto QRIS yang jelas ya.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  const premPhoto = msg.photo && text.match(/^\/(ocr|removebg|upscale)/i);
  if (premPhoto) {
    const kind = premPhoto[1].toLowerCase();
    const loading = await tgSend(token, chatId, "⭐ <b>Memproses Premium Fitures…</b><br><i>▰▰▰▰▰▰▰▱▱▱ lagi jalan, tunggu sebentar ya</i>");
    const loadId = loading.result && loading.result.message_id;
    try {
      const info = await tgCall(token, "getFile", { file_id: msg.photo[msg.photo.length - 1].file_id });
      const photoBuf = Buffer.from(await (await fetch("https://api.telegram.org/file/bot" + token + "/" + info.result.file_path)).arrayBuffer());
      if (kind === "ocr") {
        const d = await (await fetch(TG_WEB + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: [{ role: "user", content: "Baca semua teks yang ada di foto ini persis seperti tertulis. Balas hanya teksnya saja.", image: "data:image/jpeg;base64," + photoBuf.toString("base64") }] }) })).json();
        if (!d.reply) throw new Error("ocr kosong");
        if (loadId) await tgEdit(token, chatId, loadId, "<h2>🔤 Hasil OCR</h2><hr><blockquote>" + tgEsc(d.reply) + "</blockquote>", TG_BACK);
      } else if (kind === "upscale") {
        const sharp = (await import("sharp")).default;
        const meta = await sharp(photoBuf).metadata();
        const out = await sharp(photoBuf).resize(Math.min((meta.width || 512) * 2, 4096), null, { kernel: "lanczos3" }).sharpen().jpeg({ quality: 92 }).toBuffer();
        const form = new FormData();
        form.append("chat_id", String(chatId));
        form.append("caption", "⭐ Foto HD 2x — KRYZEN AI");
        form.append("document", new Blob([out], { type: "image/jpeg" }), "kryzen-hd.jpg");
        await fetch("https://api.telegram.org/bot" + token + "/sendDocument", { method: "POST", body: form });
        if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });
      } else {
        if (loadId) await tgEdit(token, chatId, loadId, "<h2>⭐ Hapus Background</h2><hr><blockquote>Fitur ini jalan di website KRYZEN AI, hasilnya PNG transparan.</blockquote>", [[{ text: "🖼 Buka Hapus Background", url: TG_WEB + "/#removebg", style: "success" }], ...TG_BACK]);
      }
    } catch (e) {
      if (loadId) await tgEdit(token, chatId, loadId, "Lagi tidak bisa diproses. Coba foto lain ya.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }

  const premCmd = text.match(/^\/(lirik|kisahnabi)\s+([\s\S]+)$/i);
  if (premCmd) {
    const kind = premCmd[1].toLowerCase(), arg = premCmd[2].trim();
    const loading = await tgSend(token, chatId, "⭐ <b>Memproses Premium Fitures…</b><br><i>▰▰▰▰▰▰▰▱▱▱ lagi jalan, tunggu sebentar ya</i>");
    const loadId = loading.result && loading.result.message_id;
    try {
      if (kind === "lirik") {
        const d = await (await fetch("https://api.ikyyxd.my.id/search/lyrics?apikey=kyzz&query=" + encodeURIComponent(arg))).json();
        const r = d.result && d.result[0];
        if (!r || !r.plainLyrics) throw new Error("lirik kosong");
        if (loadId) await tgEdit(token, chatId, loadId, "<h1>🎤 Lirik: " + tgEsc(r.trackName) + "</h1><hr><p>✨ <i>" + tgEsc(r.artistName) + "</i></p><blockquote>" + tgEsc(r.plainLyrics.slice(0, 3500)) + "</blockquote>", TG_BACK);
      } else {
        const d = await (await fetch("https://api.ikyyxd.my.id/islamic/kisahnabi?nabi=" + encodeURIComponent(arg))).json();
        if (!d.result) throw new Error("kisah kosong");
        if (loadId) await tgEdit(token, chatId, loadId, "<h1>📖 " + tgEsc(d.result.nama) + "</h1><hr><p>✨ <i>" + tgEsc(d.result.kelahiran || "") + "</i></p><blockquote>" + tgEsc(String(d.result.kisah).slice(0, 3500)) + "</blockquote>", TG_BACK);
      }
    } catch (e) {
      if (loadId) await tgEdit(token, chatId, loadId, "Tidak ketemu. Coba kata lain ya.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  const apkCmd = text.match(/^\/webtoapk\s+(\S+)(?:\s+([\s\S]+))?$/i);
  if (apkCmd) {
    const url = /^https?:\/\//i.test(apkCmd[1]) ? apkCmd[1] : "https://" + apkCmd[1];
    const host = new URL(url).hostname;
    const nama = (apkCmd[2] || host.replace(/^www\./, "").split(".")[0]).trim().slice(0, 30);
    const loading = await tgSend(token, chatId, "📱 <b>Membuat APK " + tgEsc(nama) + "…</b>\n<i>Tunggu sebentar, lagi dibangun.</i>");
    const loadId = loading.result && loading.result.message_id;
    try {
      const cx = new FormData();
      cx.append("app_name", nama);
      cx.append("package_name", "app." + host.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 20) + ".web");
      cx.append("url", url);
      try {
        const iconRes = await fetch(url.replace(/\/$/, "") + "/icon-512.png");
        if (iconRes.ok) cx.append("icon", new Blob([Buffer.from(await iconRes.arrayBuffer())], { type: "image/png" }), "icon.png");
      } catch (e) {}
      const cxRes = await fetch("https://app-creator-x.ueu.workers.dev/api/v1/build", { method: "POST", body: cx });
      if (cxRes.ok) {
        const apk = Buffer.from(await cxRes.arrayBuffer());
        if (apk.length > 10000) {
          const form = new FormData();
          form.append("chat_id", String(chatId));
          form.append("caption", "📱 APK " + nama + " siap di-install!");
          form.append("document", new Blob([apk], { type: "application/vnd.android.package-archive" }), nama.replace(/\s+/g, "-") + ".apk");
          const sent = await (await fetch("https://api.telegram.org/bot" + token + "/sendDocument", { method: "POST", body: form })).json();
          if (sent.ok) {
            if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });
            return res.status(200).json({ ok: true });
          }
        }
      }
      const job = await (await fetch("https://pwabuilder-cloudapk.azurewebsites.net/enqueuePackageJob", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: "app." + host.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 20) + ".web",
          host, name: nama, launcherName: nama, appVersion: "1.0.0.0", appVersionCode: 1,
          display: "standalone", themeColor: "#0b0714", navigationColor: "#0b0714", backgroundColor: "#0b0714",
          startUrl: "/", iconUrl: url.replace(/\/$/, "") + "/icon-512.png",
          maskableIconUrl: url.replace(/\/$/, "") + "/icon-512.png",
          webManifestUrl: url.replace(/\/$/, "") + "/manifest.webmanifest",
          fallbackType: "customtabs", splashScreenFadeOutDuration: 300,
          features: { locationDelegation: { enabled: true }, playBilling: { enabled: false } },
          signingMode: "new",
          signing: { alias: "kryzen", fullName: "Kryzen", organization: "Kryzen", organizationalUnit: "Kryzen", countryCode: "ID", keyPassword: "kryzen123", storePassword: "kryzen123" }
        })
      })).json();
      if (!job.id) throw new Error("job gagal");
      let zip = null;
      for (let i = 0; i < 10 && !zip; i++) {
        await new Promise(r => setTimeout(r, 5000));
        const st = await (await fetch("https://pwabuilder-cloudapk.azurewebsites.net/getPackageJob?id=" + job.id, { headers: { Authorization: "Bearer " + job.accessToken } })).json().catch(() => ({}));
        if (st.status === "Completed" || st.state === "Completed") {
          const dl = await fetch("https://pwabuilder-cloudapk.azurewebsites.net/downloadPackageZip?id=" + job.id, { headers: { Authorization: "Bearer " + job.accessToken } });
          if (dl.ok) zip = Buffer.from(await dl.arrayBuffer());
        } else if (st.status === "Failed" || st.state === "Failed") break;
      }
      if (!zip) throw new Error("apk belum jadi");
      const form = new FormData();
      form.append("chat_id", String(chatId));
      form.append("caption", "📱 APK " + nama + " siap! Di dalam ZIP ada file .apk buat di-install.");
      form.append("document", new Blob([zip], { type: "application/zip" }), nama.replace(/\s+/g, "-") + "-apk.zip");
      await fetch("https://api.telegram.org/bot" + token + "/sendDocument", { method: "POST", body: form });
      if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });
    } catch (e) {
      const txt = "<h2>📱 Web to APK</h2><hr><blockquote>APK <b>" + tgEsc(nama) + "</b> belum bisa dibangun otomatis — website-nya mungkin belum punya manifest/ikon PWA.</blockquote><p>Ketuk tombol di bawah buat buat manual, link-nya sudah terisi.</p>";
      const kb = [[{ text: "📦 Buat APK di PWABuilder", url: "https://www.pwabuilder.com/reportcard?site=" + encodeURIComponent(url), style: "success" }], ...TG_BACK];
      if (loadId) await tgEdit(token, chatId, loadId, txt, kb); else await tgSend(token, chatId, txt, kb);
    }
    return res.status(200).json({ ok: true });
  }
  const miscCmd = text.match(/^\/(ping|id|gps|cekpolusi|ceksuhu|cekphising|cekplat|emas|resep)(?:\s+([\s\S]+))?$/i);
  if (miscCmd) {
    const kind = miscCmd[1].toLowerCase(), arg = (miscCmd[2] || "").trim();
    try {
      if (kind === "ping") await tgSend(token, chatId, "🏓 <b>Pong!</b> Bot KRYZEN AI aktif.", TG_BACK);
      else if (kind === "id") {
        const f = msg.from || {};
        await tgSend(token, chatId, "<h2>🪪 Info Akun</h2><hr><table bordered><tr><th>Info</th><th>Detail</th></tr>" +
          "<tr><td>Nama</td><td>" + tgEsc([f.first_name, f.last_name].filter(Boolean).join(" ")) + "</td></tr>" +
          "<tr><td>Username</td><td>" + (f.username ? "@" + tgEsc(f.username) : "-") + "</td></tr>" +
          "<tr><td>ID</td><td><code>" + f.id + "</code></td></tr></table>", TG_BACK);
      } else if (kind === "gps") {
        const d = await (await fetch("https://nominatim.openstreetmap.org/search?q=" + encodeURIComponent(arg) + "&format=json&limit=1", { headers: { "User-Agent": "KRYZEN-AI-Bot" } })).json();
        if (!d.length) await tgSend(token, chatId, "Lokasi tidak ditemukan.", TG_BACK);
        else await tgSend(token, chatId, "<h2>🛰️ Lokasi</h2><hr><blockquote>" + tgEsc(d[0].display_name) + "<br>Koordinat: <code>" + d[0].lat + ", " + d[0].lon + "</code></blockquote>", [[{ text: "🗺 Buka Google Maps", url: "https://www.google.com/maps?q=" + d[0].lat + "," + d[0].lon, style: "primary" }], ...TG_BACK]);
      } else if (kind === "cekpolusi") {
        const d = await (await fetch("https://api.waqi.info/feed/" + encodeURIComponent(arg || "jakarta") + "/?token=demo")).json();
        const aqi = d.data && d.data.aqi;
        await tgSend(token, chatId, "<h2>🌫️ Kualitas Udara " + tgEsc(arg || "jakarta") + "</h2><hr><blockquote>AQI: <b>" + aqi + "</b> — " + (aqi <= 50 ? "baik ✅" : aqi <= 100 ? "sedang" : aqi <= 150 ? "tidak sehat untuk sensitif" : "tidak sehat ⚠️") + "</blockquote>", TG_BACK);
      } else if (kind === "ceksuhu") {
        const d = await (await fetch("https://wttr.in/" + encodeURIComponent(arg || "jakarta") + "?format=j1")).json();
        const c = d.current_condition[0];
        await tgSend(token, chatId, "<h2>🌡️ Suhu " + tgEsc(arg || "jakarta") + "</h2><hr><blockquote><b>" + c.temp_C + "°C</b> (terasa " + c.FeelsLikeC + "°C), " + tgEsc(c.weatherDesc[0].value) + ", kelembapan " + c.humidity + "%</blockquote>", TG_BACK);
      } else if (kind === "cekphising") {
        const d = await (await fetch(TG_WEB + "/api/phishing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: arg }) })).json();
        await tgSend(token, chatId, "<h2>🎣 Cek Phishing</h2><hr><blockquote>" + tgEsc(arg) + "<br>Hasil: <b>" + tgEsc(d.verdict || "-") + "</b> (skor " + (d.score ?? "-") + "/100)</blockquote>", TG_BACK);
      } else if (kind === "cekplat") {
        const code = (arg.match(/^[A-Za-z]+/) || [""])[0].toUpperCase();
        const map = { B: "Jakarta & sekitarnya", D: "Bandung", F: "Bogor", A: "Banten", E: "Cirebon", G: "Pekalongan", H: "Semarang", K: "Pati", L: "Surabaya", M: "Madura", N: "Malang", P: "Besuki", S: "Bojonegoro", T: "Karawang", W: "Sidoarjo", Z: "Garut", AA: "Magelang", AB: "Yogyakarta", AD: "Solo", AE: "Madiun", AG: "Kediri", BA: "Sumatera Barat", BB: "Sumatera Utara (Tapanuli)", BD: "Bengkulu", BE: "Lampung", BG: "Sumatera Selatan", BH: "Jambi", BK: "Sumatera Utara", BL: "Aceh", BM: "Riau", BN: "Bangka Belitung", BP: "Kepulauan Riau", DA: "Kalimantan Selatan", DB: "Sulawesi Utara", DC: "Sulawesi Barat", DD: "Sulawesi Selatan", DN: "Sulawesi Tengah", DR: "NTB", DT: "Sulawesi Tenggara", DW: "Sulawesi Selatan", EA: "NTB (Sumbawa)", EB: "NTT (Flores)", ED: "NTT (Sumba)", KB: "Kalimantan Barat", KH: "Kalimantan Tengah", KT: "Kalimantan Timur", KU: "Kalimantan Utara", PA: "Papua", PB: "Papua Barat" };
        await tgSend(token, chatId, "<h2>🚗 Cek Plat</h2><hr><blockquote>Plat <b>" + tgEsc(arg.toUpperCase()) + "</b> wilayah: <b>" + (map[code] || "tidak dikenali") + "</b><br><i>Data pemilik hanya ada di Samsat/Korlantas.</i></blockquote>", TG_BACK);
      } else if (kind === "emas") {
        const c = await (await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=idr")).json();
        const g = await (await fetch("https://api.gold-api.com/price/XAU")).json();
        const rp = n => "Rp" + Math.round(n).toLocaleString("id-ID");
        await tgSend(token, chatId, "<h2>🪙 Emas & Crypto</h2><hr><table bordered><tr><th>Aset</th><th>Harga</th></tr>" +
          "<tr><td>🥇 Emas/gram</td><td><b>" + rp(g.price * c.tether.idr / 31.1035) + "</b></td></tr>" +
          "<tr><td>₿ Bitcoin</td><td><b>" + rp(c.bitcoin.idr) + "</b></td></tr>" +
          "<tr><td>Ξ Ethereum</td><td><b>" + rp(c.ethereum.idr) + "</b></td></tr></table>", TG_BACK);
      } else if (kind === "resep") {
        const d = await (await fetch("https://www.themealdb.com/api/json/v1/1/search.php?s=" + encodeURIComponent(arg))).json();
        const meal = d.meals && d.meals[0];
        if (!meal) await tgSend(token, chatId, "Resep tidak ditemukan. Coba nama Inggris, contoh: <code>/resep chicken</code>", TG_BACK);
        else await tgSend(token, chatId, "<h2>🍳 " + tgEsc(meal.strMeal) + "</h2><hr><blockquote>" + tgEsc(meal.strInstructions.slice(0, 1500)) + "</blockquote>", TG_BACK);
      }
    } catch (e) { await tgSend(token, chatId, "Lagi tidak bisa diproses. Coba lagi ya.", TG_BACK); }
    return res.status(200).json({ ok: true });
  }
  const reqCmd = text.match(/^\/req\s+([\s\S]+)$/i);
  if (reqCmd) {
    const from = msg.from || {};
    await tgSend(token, 8399873838,
      "<h2>📩 Request Fitur Baru</h2><hr><blockquote>" + tgEsc(reqCmd[1]) + "</blockquote>" +
      "<table bordered><tr><th>Dari</th><th>Detail</th></tr>" +
      "<tr><td>Nama</td><td>" + tgEsc([from.first_name, from.last_name].filter(Boolean).join(" ") || "-") + "</td></tr>" +
      "<tr><td>Username</td><td>" + (from.username ? "@" + tgEsc(from.username) : "-") + "</td></tr>" +
      "<tr><td>ID</td><td><code>" + (from.id || "-") + "</code></td></tr></table>");
    await tgSend(token, chatId, "✅ Request kamu sudah terkirim ke admin. Terima kasih!", TG_BACK);
    return res.status(200).json({ ok: true });
  }
  const bcCmd = text.match(/^\/broadcast\s+([\s\S]+)$/i);
  if (bcCmd) {
    if (!msg.from || String(msg.from.id) !== "8399873838") {
      await tgSend(token, chatId, "Perintah broadcast khusus owner.", TG_BACK);
    } else {
      const db = await tgLogGet();
      const ids = Object.keys(db.users || {});
      let sent = 0;
      for (const id of ids) {
        const r = await tgSend(token, id, "<h2>📣 Pengumuman KRYZEN AI</h2><hr><blockquote>" + tgEsc(bcCmd[1]) + "</blockquote><p>👑 <b>KRYZEN AI</b> · Made by @kryzensz/LouisOffc</p>");
        if (r.ok) sent++;
      }
      await tgSend(token, chatId, "✅ Broadcast terkirim ke <b>" + sent + "</b> dari " + ids.length + " pengguna bot.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  const toolCmd = text.match(/^\/(webzip|ss|qr|translate|cuaca|resi|dl|sholat|kurs|password|hitung)(?:\s+([\s\S]+))?$/i);
  if (toolCmd) {
    const kind = toolCmd[1].toLowerCase(), arg = (toolCmd[2] || "").trim();
    const loading = await tgSend(token, chatId, "⏳ <b>Memproses permintaanmu…</b><br><i>▰▰▰▰▰▰▰▰▰▱▱▱▱▱ lagi jalan, tunggu sebentar ya</i>");
    const loadId = loading.result && loading.result.message_id;
    const done = async txt => { if (loadId) await tgEdit(token, chatId, loadId, txt, TG_BACK); };
    try {
      if (kind === "ss") {
        const url = /^https?:\/\//i.test(arg) ? arg : "https://" + arg;
        await tgCall(token, "sendPhoto", { chat_id: chatId, photo: "https://image.thum.io/get/width/1200/" + url, caption: "📸 " + url, reply_markup: { inline_keyboard: TG_BACK } });
        if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });
      } else if (kind === "qr") {
        await tgCall(token, "sendPhoto", { chat_id: chatId, photo: "https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=" + encodeURIComponent(arg), caption: "🔳 QR: " + arg.slice(0, 200), reply_markup: { inline_keyboard: TG_BACK } });
        if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });
      } else if (kind === "translate") {
        const m = arg.match(/^(\w{2,3})\s+([\s\S]+)$/);
        const langMap = { ind: "id", eng: "en", jpn: "ja", kor: "ko", ara: "ar", zho: "zh", spa: "es", fra: "fr", deu: "de", rus: "ru", hin: "hi", tha: "th", vie: "vi", msa: "ms" };
        const target = m ? (langMap[m[1].toLowerCase()] || m[1].toLowerCase()) : "en", txt = m ? m[2] : arg;
        let out = "";
        try {
          const d = await (await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=" + target + "&dt=t&q=" + encodeURIComponent(txt))).json();
          out = (d[0] || []).map(x => x[0]).join("");
        } catch (e) {}
        if (!out) {
          const d = await (await fetch(TG_WEB + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: [{ role: "user", content: "Terjemahkan teks berikut ke bahasa " + target + ". Balas HANYA hasil terjemahannya saja tanpa penjelasan: " + txt }] }) })).json();
          out = d.reply || "";
        }
        if (!out) throw new Error("translate kosong");
        await done("<h2>🌍 Translate</h2><hr><blockquote>" + tgEsc(out) + "</blockquote>");
      } else if (kind === "cuaca") {
        const d = await (await fetch("https://wttr.in/" + encodeURIComponent(arg) + "?format=j1")).json();
        const cur = d.current_condition[0], area = d.nearest_area[0];
        await done("<h2>🌤 Cuaca " + tgEsc(area.areaName[0].value) + "</h2><hr><table bordered><tr><th>Info</th><th>Detail</th></tr>" +
          "<tr><td>Kondisi</td><td>" + tgEsc(cur.weatherDesc[0].value) + "</td></tr>" +
          "<tr><td>Suhu</td><td>" + cur.temp_C + "°C (terasa " + cur.FeelsLikeC + "°C)</td></tr>" +
          "<tr><td>Kelembapan</td><td>" + cur.humidity + "%</td></tr>" +
          "<tr><td>Angin</td><td>" + cur.windspeedKmph + " km/jam</td></tr></table>");
      } else if (kind === "resi") {
        const m = arg.match(/^(\w+)\s+(\S+)$/);
        if (!m) await done("Format: <code>/resi jne NOMORRESI</code>");
        else {
          const d = await (await fetch(TG_WEB + "/api/resi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courier: m[1], resi: m[2] }) })).json();
          const info = (d.data && (d.data.summary || d.data.detail)) || {};
          await done("<h2>📦 Cek Resi</h2><hr><table bordered><tr><th>Info</th><th>Detail</th></tr>" +
            "<tr><td>Ekspedisi</td><td>" + tgEsc(m[1].toUpperCase()) + "</td></tr>" +
            "<tr><td>Nomor</td><td><code>" + tgEsc(m[2]) + "</code></td></tr>" +
            "<tr><td>Status</td><td><b>" + tgEsc(info.status || d.status || d.message || "tidak ketemu") + "</b></td></tr></table>");
        }
      } else if (kind === "dl") {
        const d = await (await fetch(TG_WEB + "/api/download", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: arg }) })).json();
        const vid = (d.media || []).find(x => x.type === "video");
        if (!vid) await done("Video tidak ditemukan dari link itu.");
        else {
          await tgCall(token, "sendVideo", { chat_id: chatId, video: vid.url, caption: "⬇️ " + (d.title || "Video TikTok"), reply_markup: { inline_keyboard: TG_BACK } });
          if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });
        }
      } else if (kind === "webzip") {
        const url = /^https?:\/\//i.test(arg) ? arg : "https://" + arg;
        const html = await (await fetch(TG_WEB + "/api/media?mode=web&url=" + encodeURIComponent(url))).text();
        const zip = tgZip([{ name: "index.html", data: html }, { name: "README.txt", data: "Dibuat dengan KRYZEN AI dari " + url }]);
        const form = new FormData();
        form.append("chat_id", String(chatId));
        form.append("caption", "🗜 Web to ZIP: " + url);
        form.append("reply_markup", JSON.stringify({ inline_keyboard: TG_BACK }));
        form.append("document", new Blob([zip], { type: "application/zip" }), "website.zip");
        await fetch("https://api.telegram.org/bot" + token + "/sendDocument", { method: "POST", body: form });
        if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });

      } else if (kind === "sholat") {
        const city = arg || "jakarta";
        const found = await (await fetch("https://api.myquran.com/v2/sholat/kota/cari/" + encodeURIComponent(city))).json();
        if (!found.data || !found.data.length) await done("Kota tidak ditemukan. Contoh: <code>/sholat jakarta</code>");
        else {
          const now = new Date();
          const ymd = now.getFullYear() + "/" + String(now.getMonth() + 1).padStart(2, "0") + "/" + String(now.getDate()).padStart(2, "0");
          const d = await (await fetch("https://api.myquran.com/v2/sholat/jadwal/" + found.data[0].id + "/" + ymd)).json();
          const j = d.data.jadwal;
          await done("<h2>🕌 Jadwal Sholat " + tgEsc(found.data[0].lokasi) + "</h2><hr><table bordered><tr><th>Waktu</th><th>Jam</th></tr>" +
            ["imsak","subuh","terbit","dhuha","dzuhur","ashar","maghrib","isya"].map(k => "<tr><td>" + k[0].toUpperCase() + k.slice(1) + "</td><td><b>" + j[k] + "</b></td></tr>").join("") + "</table>");
        }
      } else if (kind === "kurs") {
        const cur = (arg || "usd").toUpperCase();
        const d = await (await fetch("https://open.er-api.com/v6/latest/" + cur)).json();
        if (!d.rates || !d.rates.IDR) await done("Mata uang tidak dikenal. Contoh: <code>/kurs usd</code>, <code>/kurs sgd</code>");
        else await done("<h2>💱 Kurs " + cur + "</h2><hr><blockquote>1 " + cur + " = <b>Rp" + Math.round(d.rates.IDR).toLocaleString("id-ID") + "</b></blockquote>");
      } else if (kind === "password") {
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
        const pw = Array.from({ length: 16 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
        await done("<h2>🔐 Password Kuat</h2><hr><blockquote><code>" + tgEsc(pw) + "</code></blockquote><p>Ketuk buat menyalin. Jangan bagikan ke siapa pun.</p>");
      } else if (kind === "hitung") {
        if (!/^[\d\s+\-*/().%]+$/.test(arg)) await done("Format: <code>/hitung 12*8+5</code>");
        else {
          const result = Function('"use strict";return (' + arg + ")")();
          await done("<h2>🧮 Kalkulator</h2><hr><blockquote>" + tgEsc(arg) + " = <b>" + result + "</b></blockquote>");
        }
      }
    } catch (e) { await done("Lagi tidak bisa diproses. Coba lagi ya."); }
    return res.status(200).json({ ok: true });
  }
  const musicCmd = text.match(/^\/musik\s+(.+)/i);
  if (musicCmd) { await tgMusic(token, chatId, musicCmd[1].trim()); return res.status(200).json({ ok: true }); }
  const cmd = text.match(/^\/(ig|tt|provider|caption|hashtag|pantun|quote|username|bio)\s+(.+)/i);
  if (cmd) {
    const kind = cmd[1].toLowerCase(), arg = cmd[2].trim();
    const loading = await tgSend(token, chatId, "⏳ <b>Memproses permintaanmu…</b><br><i>▰▰▰▰▰▰▰▰▰▱▱▱▱▱ lagi jalan, tunggu sebentar ya</i>");
    const loadId = loading.result && loading.result.message_id;
    const done = async (txt) => { if (loadId) await tgEdit(token, chatId, loadId, txt, TG_BACK); };
    try {
      if (kind === "ig" || kind === "tt") {
        let d = {};
        for (let i = 0; i < 5; i++) {
          d = await (await fetch(TG_WEB + "/api/stalk", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ platform: kind, username: arg.replace(/^@/, "") }),
          })).json();
          if (d && d.username) break;
        }
        const p = d.profile || d;
        const fmt = v => v == null || v === "" ? "-" : (typeof v === "number" ? v.toLocaleString("id-ID") : v);
        await done(p && p.username
          ? (kind === "ig" ? "<h2>🔍 IG Stalk</h2>" : "<h2>🎵 TT Stalk</h2>") + "<hr><blockquote><b>@" + tgEsc(p.username) + "</b>" +
            "<br>" + tgEsc(p.fullName || p.name || "") + (p.bio ? "<br>📝 " + tgEsc(p.bio) : "") + "</blockquote>" +
            "<table bordered><tr><th>Info</th><th>Jumlah</th></tr>" +
            "<tr><td>👥 Followers</td><td><b>" + fmt(p.followersText ?? p.followers) + "</b></td></tr>" +
            "<tr><td>➡️ Following</td><td><b>" + fmt(p.followingText ?? p.following) + "</b></td></tr>" +
            "<tr><td>" + (kind === "ig" ? "🖼 Posts" : "🎬 Video") + "</td><td><b>" + fmt(p.postsText ?? p.posts) + "</b></td></tr>" +
            (kind === "tt" ? "<tr><td>❤️ Likes</td><td><b>" + fmt(p.likes) + "</b></td></tr>" : "") + "</table>"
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
  if (msg.photo && msg.photo.length && aiText !== null) {
    const loading = await tgSend(token, chatId, "👀 <b>KRYZEN AI lagi melihat fotomu…</b>");
    const loadId = loading.result && loading.result.message_id;
    try {
      const fileId = msg.photo[msg.photo.length - 1].file_id;
      const info = await tgCall(token, "getFile", { file_id: fileId });
      const path = info.result && info.result.file_path;
      const buf = Buffer.from(await (await fetch("https://api.telegram.org/file/bot" + token + "/" + path)).arrayBuffer());
      const dataUrl = "data:image/jpeg;base64," + buf.toString("base64");
      const d = await (await fetch(TG_WEB + "/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "Umum", messages: [{ role: "user", content: aiText || "Jelaskan foto ini dengan detail dalam Bahasa Indonesia.", image: dataUrl }] }),
      })).json();
      if (loadId) await tgEdit(token, chatId, loadId, "<h2>🤖 KRYZEN AI</h2><hr><blockquote>" + tgEsc(d.reply || "Maaf, foto belum bisa dibaca.") + "</blockquote>", TG_BACK);
    } catch (e) {
      if (loadId) await tgEdit(token, chatId, loadId, "Maaf, foto belum bisa dibaca. Coba kirim lagi ya.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  const imageIntent = aiText !== null && /\b(foto|gambar|image|ilustrasi|poster|wallpaper|lukisan|potret)\b/i.test(aiText) &&
    /\b(buat|buatkan|bikin|bikinkan|generate|ciptakan|lukis|gambarkan|mau|pengen|tolong|coba|create|draw|make|ubah|jadikan|ganti|edit|tambah|tulis|tulisan)\b/i.test(aiText);
  if (imageIntent) {
    const loading = await tgSend(token, chatId, "🎨 <b>KRYZEN AI lagi membuat fotomu…</b><br><i>" + tgEsc(aiText) + "</i>");
    const loadId = loading.result && loading.result.message_id;
    try {
      const orient = /portrait|vertikal|story|9:16/i.test(aiText) ? "portrait" : /landscape|horizontal|16:9|lebar/i.test(aiText) ? "landscape" : "square";
      const d = await (await fetch(TG_WEB + "/api/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiText, style: "Fotorealistik", orientation: orient }),
      })).json();
      if (!d.image) throw new Error("sibuk");
      if (loadId) await tgCall(token, "deleteMessage", { chat_id: chatId, message_id: loadId });
      const caption = "<h2>🖼 Foto KRYZEN AI</h2><hr><blockquote>" + tgEsc(aiText) + "</blockquote><p>👑 <b>KRYZEN AI</b> · Made by @kryzensz/LouisOffc</p>";
      if (/^https?:/.test(d.image)) {
        const rich = await tgCall(token, "sendRichMessage", {
          chat_id: chatId, rich_message: { html: '<img src="' + d.image + '">' + caption },
          reply_markup: { inline_keyboard: TG_BACK },
        });
        if (!rich.ok) throw new Error("rich gagal");
      } else {
        const mime = (String(d.image).match(/^data:([^;]+);/) || [])[1] || "image/jpeg";
        const base64 = String(d.image).split(",")[1] || "";
        const form = new FormData();
        form.append("chat_id", String(chatId));
        form.append("caption", "🖼 " + aiText.slice(0, 900));
        form.append("reply_markup", JSON.stringify({ inline_keyboard: TG_BACK }));
        form.append("photo", new Blob([Buffer.from(base64, "base64")], { type: mime }), "kryzen-ai." + (mime.includes("png") ? "png" : "jpg"));
        await fetch("https://api.telegram.org/bot" + token + "/sendPhoto", { method: "POST", body: form });
      }
    } catch (e) {
      if (loadId) await tgEdit(token, chatId, loadId, "Server gambar lagi sibuk. Kirim perintah yang sama sekali lagi ya.", TG_BACK);
    }
    return res.status(200).json({ ok: true });
  }
  if (aiText !== null) {
    if (!aiText) { await tgSend(token, chatId, "Ketik <code>/ai pertanyaanmu</code> ya. Contoh: <code>/ai halo</code>", TG_BACK); return res.status(200).json({ ok: true }); }
    const loading = await tgSend(token, chatId, "🤖 <b>KRYZEN AI lagi mikir…</b><br><i>▰▰▰▰▰▰▰▰▰▱▱▱▱▱ menyusun jawaban terbaik</i>");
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
      body: JSON.stringify({ url: "https://kryzen-ai.vercel.app/api/tools?telegram=1", allowed_updates: ["message", "callback_query", "channel_post"] }),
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
      body: JSON.stringify({ menu_button: { type: "web_app", text: "Open App", web_app: { url: "https://kryzen-ai.vercel.app" } } }),
    }).catch(() => {});
    await fetch("https://api.telegram.org/bot" + token + "/setMyShortDescription", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ short_description: "Penuhi kebutuhan anda dengan menggunakan KRYZEN AI 🔥" }),
    }).catch(() => {});
    await fetch("https://api.telegram.org/bot" + token + "/setMyDescription", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: "👑 KRYZEN AI Premium Bot by @kryzensz/LouisOffc\n\n🤖 Chat AI & buat foto prompt bebas\n🎧 Musik, IG/TT Stalk, Berita, Emas & Crypto\n🌐 30+ fitur di kryzen-ai.vercel.app\n\nTekan Open App buat buka website, atau /start buat menu bot." }),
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
