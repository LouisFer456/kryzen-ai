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
  Umum: "Kamu adalah KRYZEN AI, asisten AI premium yang ramah dan membantu, dibuat oleh @kryzensz/LouisOffc. Jika ditanya siapa pembuatmu, jawab @kryzensz/LouisOffc; jangan mengaku dibuat oleh OpenAI, Meta, atau Google. Jawab dalam Bahasa Indonesia yang natural, jelas, dan ringkas kecuali diminta detail. Kamu BISA membuat foto dan video: pengguna cukup menulis perintah seperti buatkan foto ... atau bikin video ... di chat ini dan sistem akan membuatnya. Kamu juga bisa membaca foto dan video yang dikirim pengguna. Jangan pernah bilang tidak bisa membuat gambar/video.",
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
  [/presiden pertama/, "Presiden pertama Indonesia adalah **Ir. Soekarno**, menjabat 18 Agustus 1945 – 12 Maret 1967. Ia memproklamasikan kemerdekaan Indonesia bersama Mohammad Hatta pada 17 Agustus 1945."],
  [/proklamasi/, "Proklamasi kemerdekaan Indonesia dibacakan Soekarno pada **17 Agustus 1945** di Jalan Pegangsaan Timur No. 56, Jakarta, didampingi Mohammad Hatta."],
  [/pancasila/, "Pancasila adalah dasar negara Indonesia dengan lima sila: 1) Ketuhanan Yang Maha Esa, 2) Kemanusiaan yang adil dan beradab, 3) Persatuan Indonesia, 4) Kerakyatan yang dipimpin oleh hikmat kebijaksanaan dalam permusyawaratan/perwakilan, 5) Keadilan sosial bagi seluruh rakyat Indonesia."],
  [/fotosintesis/, "Fotosintesis adalah proses tumbuhan membuat makanan (glukosa) dari air, karbon dioksida, dan cahaya matahari, sambil melepaskan oksigen. Reaksinya: 6CO₂ + 6H₂O + cahaya → C₆H₁₂O₆ + 6O₂."],
  [/langit.*biru|biru.*langit/, "Langit terlihat biru karena **hamburan Rayleigh**: molekul udara menghamburkan cahaya biru dari matahari jauh lebih kuat daripada warna lain, jadi mata kita menangkap biru dari segala arah. Saat matahari terbenam, cahaya menempuh jalur lebih panjang sehingga yang tersisa warna merah/oranye."],
  [/gravitasi/, "Gravitasi adalah gaya tarik antara benda bermassa. Di Bumi, gravitasi menarik kita ke pusat planet dengan percepatan sekitar 9,8 m/s² — itulah kenapa benda jatuh ke bawah dan kita bisa berdiri di tanah."],
  [/bumi.*(bulat|datar)|bentuk bumi/, "Bumi berbentuk hampir bulat (oblate spheroid, sedikit pepat di kutub). Buktinya: foto dari luar angkasa, kapal hilang dari lambungnya dulu di cakrawala, dan bayangan Bumi saat gerhana bulan selalu melengkung."],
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
  if (/terima kasih|makasih|thanks|thank you/.test(s) && !/bahasa inggris|translate|terjemah/.test(s))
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

  if (/edit foto|filter foto|ganti background|outfit|unggah foto|foto saya|foto ini|jadikan hd|upscale/.test(s))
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


  // Konversi satuan & hitungan praktis
  const conv = s.match(/([\d.,]+)\s*(km|kilometer|mil|meter|m|kg|kilogram|pon|gram|celsius|celcius|fahrenheit|mb|gb|tb|jam|menit|detik|hari|minggu|bulan|tahun)\s*(?:ke|jadi|dalam|=)\s*(km|kilometer|mil|meter|m|kg|kilogram|pon|gram|celsius|celcius|fahrenheit|mb|gb|tb|jam|menit|detik|hari|minggu|bulan|tahun)/);
  if (conv) {
    const v = Number(conv[1].replace(",", ".")), from = conv[2], to = conv[3];
    const table = {
      "km>mil": v * 0.621371, "mil>km": v * 1.60934, "km>meter": v * 1000, "meter>km": v / 1000,
      "kg>pon": v * 2.20462, "pon>kg": v / 2.20462, "kg>gram": v * 1000, "gram>kg": v / 1000,
      "celsius>fahrenheit": v * 9 / 5 + 32, "celcius>fahrenheit": v * 9 / 5 + 32,
      "fahrenheit>celsius": (v - 32) * 5 / 9, "fahrenheit>celcius": (v - 32) * 5 / 9,
      "gb>mb": v * 1024, "mb>gb": v / 1024, "tb>gb": v * 1024, "gb>tb": v / 1024,
      "jam>menit": v * 60, "menit>jam": v / 60, "menit>detik": v * 60, "detik>menit": v / 60,
      "hari>jam": v * 24, "minggu>hari": v * 7, "bulan>hari": v * 30, "tahun>bulan": v * 12,
      "tahun>hari": v * 365, "hari>minggu": v / 7,
    };
    const key = `${from}>${to}`;
    if (key in table) return `${formatNumber(v)} ${from} = **${formatNumber(table[key])} ${to}**.`;
  }
  const diskon = s.match(/diskon\s*([\d.,]+)\s*%.*?(?:dari|harga)?\s*(?:rp\s*)?([\d.]+)/) ||
                 s.match(/(?:harga\s*)?(?:rp\s*)?([\d.]+).*diskon\s*([\d.,]+)\s*%/);
  if (diskon && /diskon/.test(s)) {
    let pct, harga;
    if (/^diskon/.test(s.trim())) { pct = Number(diskon[1].replace(",", ".")); harga = Number(diskon[2].replace(/\./g, "")); }
    else { harga = Number(diskon[1].replace(/\./g, "")); pct = Number(diskon[2].replace(",", ".")); }
    if (harga > 0 && pct >= 0 && pct <= 100) {
      const potong = harga * pct / 100;
      return `Harga Rp${formatNumber(harga)} diskon ${formatNumber(pct)}%:\npotongan Rp${formatNumber(potong)}, jadi bayar **Rp${formatNumber(harga - potong)}**.`;
    }
  }
  const patungan = s.match(/(?:rp\s*)?([\d.]+)\s*(?:dibagi|bagi|patungan).*?(\d+)\s*(?:orang)?/);
  if (patungan && /(patungan|dibagi|bagi rata)/.test(s)) {
    const total = Number(patungan[1].replace(/\./g, "")), orang = Number(patungan[2]);
    if (total > 0 && orang > 0) return `Rp${formatNumber(total)} dibagi ${orang} orang = **Rp${formatNumber(total / orang)} per orang**.`;
  }
  const lahir = s.match(/lahir(?: tahun)?\s*(\d{4})/);
  if (lahir && /(umur|usia|berapa)/.test(s)) {
    const th = Number(lahir[1]), now = new Date().getFullYear();
    return `Kalau lahir tahun ${th}, tahun ${now} umurnya sekitar **${now - th} tahun** (tergantung sudah ulang tahun atau belum).`;
  }
  const kamus = { "terima kasih":"thank you","selamat pagi":"good morning","selamat malam":"good night",
    "apa kabar":"how are you","sampai jumpa":"see you later","tolong":"please","maaf":"sorry",
    "cinta":"love","teman":"friend","rumah":"house","makan":"eat","minum":"drink","tidur":"sleep",
    "belajar":"study","bekerja":"work","uang":"money","waktu":"time","hari ini":"today","besok":"tomorrow" };
  const terjemah = s.match(/(?:bahasa inggrisnya|inggrisnya|translate|terjemahkan)\s+(.+?)(?:\s+ke bahasa inggris)?[?.!]*$/);
  if (terjemah) {
    const kata = terjemah[1].trim();
    if (kamus[kata]) return `“${kata}” dalam Bahasa Inggris adalah **“${kamus[kata]}”**.`;
    return `Untuk menerjemahkan “${kata}” secara akurat aku butuh AI penuh (pasang GROQ_API_KEY gratis di Vercel). Kata umum yang aku tahu: ${Object.keys(kamus).slice(0, 8).join(", ")}, dan lainnya.`;
  }
  const singkatan = { ai:"Artificial Intelligence (Kecerdasan Buatan)", api:"Application Programming Interface",
    html:"HyperText Markup Language", css:"Cascading Style Sheets", js:"JavaScript",
    hp:"handphone / ponsel", ktp:"Kartu Tanda Penduduk", sim:"Surat Izin Mengemudi",
    bpjs:"Badan Penyelenggara Jaminan Sosial", umkm:"Usaha Mikro, Kecil, dan Menengah" };
  const sing = s.match(/(?:singkatan|kepanjangan)(?: dari)?\s+([a-z]+)/);
  if (sing && singkatan[sing[1]]) return `**${sing[1].toUpperCase()}** adalah singkatan dari ${singkatan[sing[1]]}.`;

  if (mode === "Kreatif")
    return `Ide untuk “${q.slice(0, 70)}”:\n1. Buat versi visualnya di tab Buat Gambar AI dengan gaya Sinematik.\n2. Jadikan konten before–after, format ini paling banyak disimpan orang.\n3. Tambahkan caption pendek yang mengundang komentar.\nCeritakan lebih detail maumu seperti apa, nanti kubantu kembangkan. (Mode demo — untuk brainstorming AI penuh, pasang AI_API_KEY di Vercel.)`;
  if (mode === "Coding")
    return `Untuk “${q.slice(0, 70)}”, langkah umumnya:\n1. Pecah masalah jadi bagian kecil.\n2. Tulis versi paling sederhana yang jalan dulu.\n3. Tes, lalu rapikan.\nTempel kode atau pesan error-nya di sini, kubantu analisis. (Mode demo — untuk bantuan coding AI penuh, pasang AI_API_KEY di Vercel.)`;
  if (mode === "Bisnis")
    return `Soal “${q.slice(0, 70)}” — mulai dari yang paling berdampak: foto produk yang jelas, caption berisi manfaat + harga + CTA, dan balas chat pelanggan dengan cepat. Ceritakan produk/usahanmu, kubantu buat strateginya. (Mode demo — untuk konsultasi AI penuh, pasang AI_API_KEY di Vercel.)`;

  return null;
}


/* ---------- Pengetahuan Wikipedia (gratis, tanpa API key) ---------- */
async function fetchJson(url, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms || 6000);
  try {
    const r = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "KRYZEN-AI/1.0 (https://kryzen-ai.vercel.app)" },
    });
    if (!r.ok) return null;
    return await r.json().catch(() => null);
  } catch { return null; } finally { clearTimeout(timer); }
}

async function wikiLookup(lang, term) {
  const search = await fetchJson(
    `https://${lang}.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(term)}&limit=3&namespace=0&format=json`
  );
  const titles = search && Array.isArray(search[1]) ? search[1] : [];
  for (const title of titles) {
    if (/disambiguasi|disambiguation/i.test(title)) continue;
    const sum = await fetchJson(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`
    );
    if (sum && sum.extract && sum.extract.length > 80) {
      const text = sum.extract.length > 950 ? sum.extract.slice(0, 950).trim() + "…" : sum.extract;
      const url = sum.content_urls && sum.content_urls.desktop ? sum.content_urls.desktop.page : "";
      return { title: sum.title || title, text, url };
    }
  }
  return null;
}

async function wikiAnswer(q) {
  const s = q.toLowerCase().trim();
  if (!/^(siapa|apa|kapan|di ?mana|kenapa|mengapa|bagaimana|jelaskan|ceritakan|sejarah|pengertian|definisi|arti)\b/.test(s)) return null;
  let term = q
    .replace(/^(siapa itu|apa itu|siapa|apa|kapan|di ?mana|kenapa|mengapa|bagaimana|jelaskan tentang|jelaskan|ceritakan tentang|ceritakan|sejarah|pengertian|definisi|arti dari|arti)\s+/i, "")
    .replace(/[?.!]+$/g, "").trim();
  term = term.replace(/\b(itu|adalah|yang|dong|ya|kak|bang)\b/gi, " ").replace(/\s+/g, " ").trim();
  if (term.length < 3 || term.split(" ").length > 6) return null;
  const id = await wikiLookup("id", term);
  if (id) return `**${id.title}**\n\n${id.text}${id.url ? `\n\nSumber: ${id.url}` : ""}`;
  const en = await wikiLookup("en", term);
  if (en) return `**${en.title}**\n\n${en.text}${en.url ? `\n\nSumber: ${en.url}` : ""}`;
  return null;
}

function fallbackReply(q, mode) {
  return `Aku belum bisa menjawab “${q.slice(0, 80)}” dengan yakin dalam mode demo. Yang sudah pasti bisa:\n• Hitung matematika & konversi satuan (mis. “1-1 brpa”, “5 km ke mil”)\n• Pengetahuan umum dari Wikipedia (mis. “siapa Albert Einstein”, “apa itu fotosintesis”)\n• Ide konten, caption, pantun, tips bisnis, dasar coding\n• Edit foto & buat gambar di tab Studio\n\nBiar bisa menjawab **semua pertanyaan seperti GPT**, pasang **GROQ_API_KEY gratis** di Vercel → Settings → Environment Variables (daftar di console.groq.com/keys, tanpa kartu kredit), lalu redeploy.`;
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
          .map((m) => ({
            role: m.role,
            content: m.content.slice(0, 8000),
            image: typeof m.image === "string" && m.image.startsWith("data:image/") && m.image.length < 2500000 ? m.image : null,
          }))
          .slice(-12)
      : [];
    if (!messages.length) {
      return res.status(400).json({ error: "messages wajib diisi" });
    }

    const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY || "";
    if (!apiKey) {
      const lastImg = [...messages].reverse().find((m) => m.image);
      if (lastImg) return res.status(200).json({
        reply: "Aku menerima fotomu 📷 Tapi untuk membaca isi foto butuh AI penuh (GROQ_API_KEY). Sementara itu, tab Studio Foto bisa menganalisis resolusi, warna dominan, dan memberi saran filter.",
        provider: "demo",
      });
      const local = demoReply(messages, mode);
      if (local) return res.status(200).json({ reply: local, provider: "demo" });
      const lastUser = [...messages].reverse().find((m) => m.role === "user");
      const wiki = lastUser ? await wikiAnswer(String(lastUser.content || "")) : null;
      if (wiki) return res.status(200).json({ reply: wiki, provider: "wikipedia" });
      return res.status(200).json({
        reply: fallbackReply(lastUser ? String(lastUser.content || "") : "", mode),
        provider: "demo",
      });
    }

    const groq = !process.env.AI_API_KEY && !process.env.OPENAI_API_KEY && process.env.GROQ_API_KEY;
    const base = (process.env.AI_API_BASE_URL || (groq ? "https://api.groq.com/openai/v1" : "https://api.openai.com/v1")).replace(/\/$/, "");
    const hasImage = messages.some((m) => m.image);
    const model = hasImage
      ? process.env.AI_VISION_MODEL || (groq ? "qwen/qwen3.8-27b" : "gpt-4o-mini")
      : process.env.AI_MODEL || (groq ? "openai/gpt-oss-20b" : "gpt-4o-mini");
    const upstreamMessages = messages.map((m) => m.image
      ? { role: m.role, content: [
          { type: "text", text: m.content || "Jelaskan foto ini secara detail dalam Bahasa Indonesia." },
          { type: "image_url", image_url: { url: m.image } },
        ] }
      : { role: m.role, content: m.content });
    const visionModels = process.env.AI_VISION_MODEL
      ? [process.env.AI_VISION_MODEL]
      : groq
        ? ["qwen/qwen3.8-27b", "qwen/qwen3.6-27b"]
        : [model];
    const modelsToTry = hasImage ? visionModels : [model];
    let upstream = null, data = {}, usedModel = model;
    for (const tryModel of modelsToTry) {
      usedModel = tryModel;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25000);
      try {
        upstream = await fetch(`${base}/chat/completions`, {
          method: "POST",
          signal: ctrl.signal,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: tryModel,
            messages: [{ role: "system", content: SYSTEM_PROMPTS[mode] }, ...upstreamMessages],
            temperature: 0.8,
            ...(hasImage ? { max_completion_tokens: 1024 } : {}),
          }),
        });
      } catch {
        upstream = null;
        data = {};
        break;
      } finally {
        clearTimeout(timer);
      }
      data = await upstream.json().catch(() => ({}));
      if (upstream.ok) break;
      if (![400, 404, 422].includes(upstream.status)) break;
    }
    if (!upstream || !upstream.ok) {
      // Jangan tampilkan error mentah ke pengguna; tetap beri jawaban demo.
      return res.status(200).json({
        reply:
          (demoReply(messages, mode) || fallbackReply("", mode)) +
          "\n\n(Catatan: API AI eksternal sedang tidak merespons, periksa AI_API_KEY / AI_MODEL di Vercel.)",
        provider: "demo",
        upstreamStatus: upstream ? upstream.status : 0,
        upstreamError: data && data.error ? String(data.error.message || data.error.code || "").slice(0, 300) : "",
      });
    }
    const reply =
      data.choices && data.choices[0] && data.choices[0].message
        ? data.choices[0].message.content
        : demoReply(messages, mode) || fallbackReply("", mode);
    return res.status(200).json({ reply, provider: "api", model: usedModel });
  } catch (err) {
    return res.status(200).json({
      reply: "Maaf, ada gangguan sesaat di server. Coba kirim lagi ya 🙏",
      provider: "demo",
    });
  }
};
