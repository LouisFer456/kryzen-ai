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

/* ---------- Otak demo bawaan ----------
   Tanpa API key pun chat tetap menjawab hal-hal umum: hitung matematika,
   sapaan, identitas, tanggal/jam, ide konten, caption, tips bisnis,
   dasar coding, pantun, motivasi, dan panduan fitur KRYZEN AI.
   Untuk jawaban AI penuh (topik apa pun), pasang AI_API_KEY di Vercel. */

function formatNumber(n) {
  if (!isFinite(n)) return "tidak terhingga";
  const rounded = Math.round(n * 1e10) / 1e10;
  return rounded.toLocaleString("id-ID", { maximumFractionDigits: 10 });
}

// Evaluator ekspresi matematika aman (tanpa eval): + - * / ^ % dan kurung.
function evalMath(expr) {
  const tokens = expr.replace(/,/g, ".").match(/\d+\.?\d*|[+\-*/^%()]/g);
  if (!tokens || tokens.join("") !== expr.replace(/,/g, ".").replace(/\s/g, "")) return null;
  let pos = 0;
  const peek = () => tokens[pos];
  function parseExpr() {
    let v = parseTerm();
    while (peek() === "+" || peek() === "-") { const op = tokens[pos++]; const r = parseTerm(); v = op === "+" ? v + r : v - r; }
    return v;
  }
  function parseTerm() {
    let v = parseFactor();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = tokens[pos++]; const r = parseFactor();
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  }
  function parseFactor() {
    let v = parseUnary();
    if (peek() === "^") { pos++; v = Math.pow(v, parseFactor()); }
    return v;
  }
  function parseUnary() {
    if (peek() === "-") { pos++; return -parseUnary(); }
    if (peek() === "+") { pos++; return parseUnary(); }
    if (peek() === "(") { pos++; const v = parseExpr(); if (peek() !== ")") throw new Error("kurung"); pos++; return v; }
    const t = tokens[pos++];
    const n = Number(t);
    if (t === undefined || isNaN(n)) throw new Error("angka");
    return n;
  }
  try {
    const v = parseExpr();
    if (pos !== tokens.length || typeof v !== "number" || isNaN(v)) return null;
    return v;
  } catch { return null; }
}

function tryMath(q) {
  let s = q.toLowerCase()
    .replace(/\b(apakah|berapa|brpa|berapakah|hitung|hitunglah|tolong|hasilnya|hasil dari|hasil|dong|ya|kak|bang|sama dengan|adalah|itu)\b/g, " ")
    .replace(/[?=]+/g, " ").replace(/\s+/g, " ").trim();
  // Ambil ekspresi matematika dari kalimat, mis. "1-1 brpa" atau "hasil 10/2 dong"
  const exprMatch = s.match(/\(?[\d][\d\s.,+\-*/^%()x:]*[\d)]/);
  if (exprMatch && /[+\-*/^%x:]/.test(exprMatch[0])) s = exprMatch[0].trim();
  s = s.replace(/(\d)\s*x\s*(\d)/g, "$1*$2").replace(/(\d)\s*:\s*(\d)/g, "$1/$2")
    .replace(/\b(ditambah|tambah|plus)\b/g, "+")
    .replace(/\b(dikurang|kurang|minus)\b/g, "-")
    .replace(/\b(dikali|kali|x)\b/g, "*")
    .replace(/\b(dibagi|bagi|:)\b/g, "/")
    .replace(/\bpangkat\b/g, "^");
  const akar = s.match(/^akar(?: kuadrat)? (?:dari )?([\d.,]+)$/);
  if (akar) {
    const n = Number(akar[1].replace(",", "."));
    return `Akar kuadrat dari ${formatNumber(n)} adalah **${formatNumber(Math.sqrt(n))}**.`;
  }
  const persen = s.match(/^([\d.,]+)\s*%\s*(?:dari|of)\s*([\d.,]+)$/);
  if (persen) {
    const a = Number(persen[1].replace(",", ".")), b = Number(persen[2].replace(",", "."));
    return `${formatNumber(a)}% dari ${formatNumber(b)} adalah **${formatNumber(a / 100 * b)}**.`;
  }
  if (/^[\d\s.,+\-*/^%()]+$/.test(s) && /\d/.test(s) && /[+\-*/^%]/.test(s)) {
    const v = evalMath(s);
    if (v !== null) return `${s.replace(/\*/g, "×").replace(/\//g, "÷")} = **${formatNumber(v)}**`;
  }
  return null;
}

const KNOWLEDGE = [
  [/apa itu (ai|kecerdasan buatan)/, "AI (Artificial Intelligence) adalah teknologi yang membuat komputer bisa belajar dari data dan melakukan tugas yang biasanya butuh kecerdasan manusia — misalnya memahami bahasa, mengenali gambar, dan membuat konten. KRYZEN AI memakai AI untuk chat dan buat gambar."],
  [/apa itu (website|situs web)/, "Website adalah kumpulan halaman yang bisa dibuka lewat browser di internet, misalnya kryzen-ai.vercel.app ini. Website dibangun dengan HTML, CSS, dan JavaScript, lalu di-hosting di server seperti Vercel."],
  [/apa itu github/, "GitHub adalah platform untuk menyimpan dan mengelola kode program dengan Git. Repo KRYZEN AI ada di github.com/LouisFer456/kryzen-ai — setiap update kode di-push ke sana."],
  [/apa itu vercel/, "Vercel adalah platform hosting untuk website dan aplikasi web. KRYZEN AI di-deploy di Vercel, jadi bisa dibuka siapa saja lewat kryzen-ai.vercel.app, lengkap dengan API serverless di /api/chat dan /api/generate."],
  [/apa itu api/, "API (Application Programming Interface) adalah jembatan komunikasi antarprogram. Di KRYZEN AI, halaman web memanggil /api/chat untuk chat AI dan /api/generate untuk buat gambar."],
  [/presiden (indonesia|ri)/, "Presiden Indonesia saat ini adalah Prabowo Subianto, menjabat sejak 20 Oktober 2024."],
  [/ibu ?kota indonesia/, "Ibu kota Indonesia secara resmi adalah Nusantara di Kalimantan Timur, yang sedang dibangun bertahap; pusat pemerintahan masih banyak berjalan di Jakarta selama masa transisi."],
  [/siapa (penemu|pencipta) (internet|www|web)/, "World Wide Web diciptakan oleh Tim Berners-Lee pada tahun 1989 di CERN, Swiss."],
];

function demoReply(messages, mode) {
  const last = [...messages].reverse().find((m) => m.role === "user");
  const q = (last && last.content ? String(last.content) : "").trim();
  const s = q.toLowerCase().replace(/\s+/g, " ");

  const math = tryMath(q);
  if (math) return math;

  if (/^(tes|test|ping|cek|halo tes|tes tes)[!. ]*$/.test(s))
    return "Tes masuk! ✅ Aku online dan siap membantu. Coba tanya aku hitungan (mis. “berapa 15 × 4?”), minta ide konten, caption, pantun, atau tips bisnis.";
  if (/^(halo|hai|hello|hi|hey|hei|pagi|siang|sore|malam|assalamu)/.test(s))
    return "Halo! 👋 Aku KRYZEN AI. Mau kubantu apa hari ini — edit foto, buat gambar, ide konten, coding, atau bisnis?";
  if (/apa kabar|gimana kabar|kabar(mu|nya)/.test(s))
    return "Kabar baik, selalu siap membantu! 😊 Kamu gimana? Mau buat apa hari ini?";
  if (/siapa ?(li|lu|lo|kamu|anda|ini)|namamu|nama kamu|kamu siapa/.test(s))
    return "Aku **KRYZEN AI** ✨ — studio foto HD premium, chat AI, dan pembuat gambar AI dalam satu website. Aku bisa bantu edit foto, buat gambar dari teks, hitung matematika, kasih ide konten, caption, tips bisnis, dan dasar-dasar coding.";
  if (/terima kasih|makasih|thanks|thank you/.test(s))
    return "Sama-sama! Senang bisa membantu 💜 Ada lagi yang mau dibuat?";
  if (/^(bye|dadah|sampai jumpa|selamat tidur|good ?night)/.test(s))
    return "Sampai jumpa! 👋 Kapan pun mau edit foto atau ngobrol lagi, aku di sini.";
  if (/tanggal|hari ini|hari apa|jam berapa|sekarang jam/.test(s)) {
    const now = new Date();
    const tgl = now.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const jam = now.toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" });
    return `Sekarang **${tgl}**, pukul **${jam} WIB**.`;
  }
  if (/cuaca/.test(s))
    return "Aku belum bisa cek cuaca live dalam mode demo. Untuk cuaca akurat, cek BMKG (bmkg.go.id) atau aplikasi cuaca di HP-mu ya. Kalau AI_API_KEY terpasang, aku bisa bantu lebih banyak.";
  for (const [re, ans] of KNOWLEDGE) if (re.test(s)) return ans;

  if (/foto|edit|filter|background|outfit|hd|4k/.test(s))
    return "Untuk edit foto: buka tab **Studio Foto**, unggah fotomu, coba filter Sinematik/HDR/Vivid, atur 8 slider penyesuaian, potong rasio, tambah teks/bingkai, lalu unduh HD PNG resolusi penuh. Tombol **Analisis Foto** memberi saran filter + caption otomatis. Semua diproses di browser, fotomu privat.";
  if (/gambar|generate|lukis|ilustrasi/.test(s))
    return "Buka tab **Buat Gambar AI**, tulis deskripsi sedetail mungkin (subjek + suasana + gaya, mis. “kota futuristik ungu-cyan, hujan neon, sinematik”), pilih gaya dan orientasi, lalu tekan **Buat Gambar**. Hasilnya bisa disimpan ke Galeri atau diedit di Studio.";
  if (/galeri|simpan/.test(s))
    return "Kreasi yang kamu simpan ada di tab **Galeri** — tersimpan aman di browser ini. Dari sana kamu bisa edit ulang, unduh, atau hapus.";
  if (/caption/.test(s))
    return "Ini beberapa caption siap pakai:\n1. “Momen terbaik nggak perlu filter berlebihan, cukup cahaya yang tepat ✨”\n2. “Diedit dengan KRYZEN AI, hasilnya sekelas studio 📸”\n3. “Kecil-kecil cabai rawit, foto ini buktinya 🔥 #KryzenAI #FotoHD”\nMau caption untuk tema apa? Sebutkan temanya, kubuatkan yang lebih pas.";
  if (/ide (konten|video|posting|tiktok|reels|youtube)|konten apa/.test(s))
    return "Ide konten yang lagi jalan:\n1. **Before–after edit foto** 15 detik (pakai Studio Foto KRYZEN)\n2. **Tebak filter** — penonton menebak preset yang dipakai\n3. **1 foto, 5 gaya** — Sinematik, Vintage, Neon, Mono, Vivid\n4. **Tutorial cepat** potong rasio 9:16 untuk Reels/TikTok\n5. **Buat gambar AI dari komentar penonton**\nMau kubantu buat naskah salah satunya?";
  if (/pantun/.test(s))
    return "Pergi ke pasar membeli pepaya,\npulangnya mampir membeli jamu.\nFoto biasa jadi luar biasa,\nberkat KRYZEN AI membantumu. ✨";
  if (/motivasi|semangat|sedih|galau|capek|lelah/.test(s))
    return "Semangat ya 💪 Ingat: progres kecil setiap hari lebih kuat daripada semangat besar yang cuma sesekali. Istirahat kalau capek, tapi jangan berhenti. Kamu sudah sejauh ini — itu bukti kamu bisa.";
  if (/bisnis|jualan|usaha|marketing|promosi|pelanggan/.test(s))
    return "Tips bisnis praktis:\n1. **Foto produk yang bagus** menaikkan kepercayaan — edit di Studio Foto, pakai filter Vivid/HDR dan rasio 1:1 atau 4:5.\n2. **Caption jelas**: manfaat dulu, harga, lalu ajakan (CTA) seperti “chat untuk order”.\n3. **Konsisten posting** 1× sehari lebih baik daripada 10× lalu hilang.\n4. **Balas chat cepat** — pelanggan yang menunggu biasanya pindah ke toko sebelah.\nMau dibantu buat caption jualan? Sebutkan produknya.";
  if (/coding|kode|program|html|css|javascript|python|website.*(buat|bikin)/.test(s))
    return "Siap, mode coding! Contoh dasar:\n\nHTML membuat struktur:\n`<h1>Halo Dunia</h1>`\n\nJavaScript membuat interaktif:\n`document.querySelector('h1').textContent = 'Halo KRYZEN AI';`\n\nPython untuk logika:\n`print('Halo, ' + input('Namamu? '))`\n\nMau belajar yang mana dulu — HTML, CSS, JavaScript, atau Python? Atau tempel kode yang error, kubantu perbaiki sebisaku.";
  if (/resep|masak|makanan/.test(s))
    return "Resep simpel favorit: **nasi goreng spesial** 🍳\n1. Tumis bawang putih + cabai sampai harum.\n2. Masukkan telur, orak-arik.\n3. Masukkan nasi dingin, kecap manis, garam, merica.\n4. Aduk api besar 3 menit, tambah daun bawang.\nSajikan dengan kerupuk. Mau resep menu lain?";
  if (/cerita|dongeng/.test(s))
    return "Di sebuah kota kecil, hiduplah KRYZEN, kristal ungu yang bisa mengubah foto biasa jadi karya seni. Setiap malam ia berkeliling membantu orang mengabadikan momen terbaik mereka — sampai hari ini, lewat website ini. ✨ Mau cerita tema apa berikutnya?";
  if (/lelucon|joke|lucu/.test(s))
    return "Kenapa foto nggak pernah sedih? Karena selalu ada filter yang membuatnya cerah 😄";

  if (mode === "Kreatif")
    return `Ide untuk “${q.slice(0, 70)}”:\n1. Buat versi visualnya di tab Buat Gambar AI dengan gaya Sinematik.\n2. Jadikan konten before–after, format ini paling banyak disimpan orang.\n3. Tambahkan caption pendek yang mengundang komentar.\nCeritakan lebih detail maumu seperti apa, nanti kubantu kembangkan. (Mode demo — untuk brainstorming AI penuh, pasang AI_API_KEY di Vercel.)`;
  if (mode === "Coding")
    return `Untuk “${q.slice(0, 70)}”, langkah umumnya:\n1. Pecah masalah jadi bagian kecil.\n2. Tulis versi paling sederhana yang jalan dulu.\n3. Tes, lalu rapikan.\nTempel kode atau pesan error-nya di sini, kubantu analisis. (Mode demo — untuk bantuan coding AI penuh, pasang AI_API_KEY di Vercel.)`;
  if (mode === "Bisnis")
    return `Soal “${q.slice(0, 70)}” — mulai dari yang paling berdampak: foto produk yang jelas, caption berisi manfaat + harga + CTA, dan balas chat pelanggan dengan cepat. Ceritakan produk/usahanmu, kubantu buat strateginya. (Mode demo — untuk konsultasi AI penuh, pasang AI_API_KEY di Vercel.)`;

  return `Aku dengar pertanyaanmu tentang “${q.slice(0, 80)}”. Dalam mode demo aku bisa bantu: hitung matematika, tanggal/jam, ide konten & caption, tips bisnis, dasar coding, pantun, motivasi, dan panduan fitur KRYZEN AI — coba salah satunya!\n\nUntuk menjawab topik apa pun seperti AI penuh, pasang **AI_API_KEY** di Vercel → Settings → Environment Variables (panduan + opsi key gratis ada di README repo).`;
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

    const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY || "";
    if (!apiKey) {
      return res.status(200).json({ reply: demoReply(messages, mode), provider: "demo" });
    }

    const groq = !process.env.AI_API_KEY && !process.env.OPENAI_API_KEY && process.env.GROQ_API_KEY;
    const base = (process.env.AI_API_BASE_URL || (groq ? "https://api.groq.com/openai/v1" : "https://api.openai.com/v1")).replace(/\/$/, "");
    const model = process.env.AI_MODEL || (groq ? "openai/gpt-oss-20b" : "gpt-4o-mini");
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
          demoReply(messages, mode) +
          "\n\n(Catatan: API AI eksternal sedang tidak merespons, periksa AI_API_KEY / AI_MODEL di Vercel.)",
        provider: "demo",
        upstreamStatus: upstream.status,
      });
    }
    const reply =
      data.choices && data.choices[0] && data.choices[0].message
        ? data.choices[0].message.content
        : demoReply(messages, mode);
    return res.status(200).json({ reply, provider: "api", model });
  } catch (err) {
    return res.status(200).json({
      reply: "Maaf, ada gangguan sesaat di server. Coba kirim lagi ya 🙏",
      provider: "demo",
    });
  }
};
