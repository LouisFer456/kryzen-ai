// POST /api/phishing { url } -> analisis keamanan link (heuristik + RDAP + DNS + redirect)
const BRANDS = ["bca","bri","bni","mandiri","dana","ovo","gopay","shopeepay","tokopedia","shopee","lazada","blibli","whatsapp","instagram","facebook","google","apple","microsoft","netflix","paypal","binance","telkomsel","indosat","pln","bpjs","kemenkes","pajak","djp","ojk","bank"];
const SHORTENERS = ["bit.ly","tinyurl.com","t.co","s.id","cutt.ly","rb.gy","shorturl.at","is.gd","tiny.cc","rebrand.ly","bl.ink","short.io","v.gd","ow.ly","buff.ly","trib.al","lnkd.in","slink.id","lynk.id"];
const SUSPICIOUS_TLD = ["xyz","top","click","link","online","site","fun","icu","buzz","work","live","shop","store","info","club","vip","pro","win","loan","men","date","racing","download","stream","gdn","mom","monster","quest","cfd","sbs","bond","cam","rest","beauty","hair","makeup","skin","boats","yachts"];
function isPrivateHost(host) {
  if (/^(localhost|.*\.local|.*\.internal)$/i.test(host)) return true;
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 169 && b === 254) || a >= 224;
}
async function fetchTimeout(url, opts = {}, ms = 8000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ctrl.signal }); }
  finally { clearTimeout(t); }
}
module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Pakai POST {url}" });
  try {
    let raw = String((req.body && req.body.url) || "").trim();
    if (!raw) return res.status(400).json({ error: "url wajib diisi" });
    if (!/^https?:\/\//i.test(raw)) raw = "https://" + raw;
    let u;
    try { u = new URL(raw); } catch { return res.status(400).json({ error: "Link tidak valid" }); }
    const host = u.hostname.toLowerCase();
    if (isPrivateHost(host)) return res.status(400).json({ error: "Host lokal/pribadi tidak bisa dicek" });

    const checks = [];
    let score = 0; // 0 aman, makin besar makin berbahaya
    const add = (ok, label, detail, points) => {
      checks.push({ ok, label, detail });
      if (!ok) score += points;
    };

    add(u.protocol === "https:", "HTTPS", u.protocol === "https:" ? "Koneksi terenkripsi" : "Tidak terenkripsi (HTTP biasa) — data bisa disadap", 20);
    const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
    add(!isIp, "Nama domain", isIp ? "Memakai alamat IP mentah, ciri khas phishing" : "Memakai nama domain normal", 25);
    add(!host.startsWith("xn--") && !host.includes(".xn--"), "Karakter domain", host.includes("xn--") ? "Domain punycode — bisa meniru huruf merek asli" : "Tidak ada karakter tiruan (punycode)", 20);
    const tld = host.split(".").pop();
    add(!SUSPICIOUS_TLD.includes(tld), "Ekstensi domain (." + tld + ")", SUSPICIOUS_TLD.includes(tld) ? "Ekstensi murah yang sering dipakai penipu" : "Ekstensi umum/terpercaya", 12);
    const subCount = host.split(".").length - 2;
    add(subCount <= 2, "Subdomain", subCount > 2 ? subCount + " lapis subdomain — sering dipakai menyembunyikan domain asli" : "Struktur domain wajar", 12);
    add(!raw.includes("@"), "Simbol @ di link", raw.includes("@") ? "Ada @ — tujuan asli link bisa disembunyikan" : "Tidak ada penyembunyian tujuan", 25);
    const isShort = SHORTENERS.includes(host);
    add(!isShort, "Pemendek link", isShort ? "Link dipendekkan — tujuan akhir tidak terlihat" : "Bukan pemendek link", 15);
    const pathText = (host + u.pathname).toLowerCase().replace(/[^a-z]/g, "");
    const brandHit = BRANDS.find((b) => pathText.includes(b) && !host.startsWith(b + ".") && !host.includes("." + b + "."));
    add(!brandHit, "Nama merek", brandHit ? "Menyebut \"" + brandHit + "\" tapi domainnya bukan domain resmi merek itu" : "Tidak meniru nama merek terkenal", 30);
    const lureWords = ["login","verifikasi","verify","hadiah","gratis","klaim","claim","bonus","saldo","transfer","otp","password","akun","diblokir","suspended","update-data","konfirmasi"];
    const lureHit = lureWords.find((w) => (u.pathname + u.search).toLowerCase().includes(w));
    add(!lureHit, "Kata pancingan", lureHit ? "Ada kata \"" + lureHit + "\" di link — pola umpan penipuan" : "Tidak ada kata pancingan umum", 12);
    add(host.length <= 30, "Panjang domain", host.length > 30 ? "Domain sangat panjang (" + host.length + " karakter)" : "Panjang domain wajar", 8);
    add(!/\d{4,}/.test(host), "Angka di domain", /\d{4,}/.test(host) ? "Banyak angka acak di domain" : "Tidak ada angka acak mencurigakan", 8);


    // Pola penipuan musim liburan (mudah dihapus setelah musimnya lewat)
    const fullText = (host + u.pathname + u.search).toLowerCase();
    let pattern = null;
    if (/(resi|paket|kurir|pengiriman|jne|jnt|sicepat|anteraja|posindonesia|tracking)/.test(fullText) && /(biaya|bayar|tambahan|kurang|gagal|tertahan|verifikasi|klaim)/.test(fullText))
      pattern = { name: "Kemungkinan penipuan paket/resi palsu", advice: "Jangan bayar biaya tambahan apa pun dan jangan unduh file dari link itu. Cek resi hanya di aplikasi/situs resmi ekspedisinya." };
    else if (/(coretax|pajak|djp|npwp|nik)/.test(fullText) && /(aktivasi|verifikasi|update|validasi|apk|unduh|download)/.test(fullText))
      pattern = { name: "Kemungkinan penipuan aktivasi Coretax/pajak palsu", advice: "Jangan masukkan NIK/NPWP dan jangan pasang aplikasi dari link itu. Urusan pajak hanya lewat situs resmi pajak.go.id." };
    else if (/(ferry|feri|tiket|kapal|pelni|asdp)/.test(fullText) && /(murah|promo|diskon|agen|booking|pesan)/.test(fullText))
      pattern = { name: "Kemungkinan penipuan tiket feri/kapal murah palsu", advice: "Jangan transfer ke rekening pribadi agen. Beli tiket hanya di aplikasi/situs resmi operatornya." };
    if (pattern) { score += 35; checks.push({ ok: false, label: "Pola penipuan liburan", detail: pattern.name + ". " + pattern.advice }); }

    // DNS + umur domain + redirect (paralel, gagal = info saja)
    const registrable = host.split(".").slice(-2).join(".");
    const [dnsR, rdapR, headR] = await Promise.allSettled([
      fetchTimeout("https://dns.google/resolve?name=" + encodeURIComponent(host) + "&type=A").then((r) => r.json()),
      fetchTimeout("https://rdap.org/domain/" + encodeURIComponent(registrable)).then((r) => (r.ok ? r.json() : null)),
      fetchTimeout(raw, { method: "GET", redirect: "manual", headers: { "User-Agent": "Mozilla/5.0 (compatible; KRYZEN-AI-LinkCheck/1.0)" } }, 9000),
    ]);
    let ip = null;
    if (dnsR.status === "fulfilled" && dnsR.value && Array.isArray(dnsR.value.Answer)) {
      const a = dnsR.value.Answer.find((x) => x.type === 1);
      if (a) ip = a.data;
    }
    add(!!ip, "DNS aktif", ip ? "Domain terdaftar di DNS (" + ip + ")" : "Domain tidak ditemukan di DNS / tidak aktif", 15);

    let domainAgeDays = null, registrar = null;
    if (rdapR.status === "fulfilled" && rdapR.value) {
      const ev = (rdapR.value.events || []).find((e) => e.eventAction === "registration");
      if (ev && ev.eventDate) domainAgeDays = Math.floor((Date.now() - new Date(ev.eventDate).getTime()) / 86400000);
      const ent = (rdapR.value.entities || []).find((e) => (e.roles || []).includes("registrar"));
      if (ent && ent.vcardArray) {
        const fn = ent.vcardArray[1].find((x) => x[0] === "fn");
        if (fn) registrar = fn[3];
      }
    }
    if (domainAgeDays !== null) {
      add(domainAgeDays >= 180, "Umur domain",
        domainAgeDays < 30 ? "Baru " + domainAgeDays + " hari — sangat mencurigakan, penipu sering pakai domain baru"
        : domainAgeDays < 180 ? "Baru " + domainAgeDays + " hari — masih muda, hati-hati"
        : "Sudah " + Math.floor(domainAgeDays / 365) + " tahun lebih — domain mapan",
        domainAgeDays < 30 ? 30 : 15);
    } else {
      checks.push({ ok: true, label: "Umur domain", detail: "Data registrasi tidak tersedia untuk domain ini" });
    }

    let redirectTo = null, httpStatus = null;
    if (headR.status === "fulfilled") {
      httpStatus = headR.value.status;
      const loc = headR.value.headers.get("location");
      if (loc && httpStatus >= 300 && httpStatus < 400) {
        try { redirectTo = new URL(loc, raw).href; } catch { redirectTo = loc; }
        const destHost = (() => { try { return new URL(redirectTo).hostname; } catch { return ""; } })();
        add(destHost === host, "Pengalihan (redirect)",
          destHost === host ? "Mengalihkan ke halaman lain di domain yang sama" : "Mengalihkan ke domain lain: " + destHost,
          18);
      } else {
        checks.push({ ok: httpStatus < 400, label: "Respons situs", detail: "Server menjawab HTTP " + httpStatus });
        if (httpStatus >= 400) score += 5;
      }
    } else {
      checks.push({ ok: false, label: "Respons situs", detail: "Situs tidak bisa dijangkau dari server pengecek" });
      score += 10;
    }

    score = Math.min(100, score);
    const verdict = score >= 55 ? "BAHAYA" : score >= 28 ? "MENCURIGAKAN" : score >= 12 ? "HATI-HATI" : "AMAN";
    return res.status(200).json({
      ok: true, url: raw, host, verdict, score, checks,
      ip, registrar, domainAgeDays, httpStatus, redirectTo,
      pattern: pattern ? pattern.name : null,
      reportUrl: score >= 12 ? "https://aduannomor.id" : null,
      note: "Hasil analisis otomatis (heuristik + umur domain + DNS). Bukan jaminan 100% — jangan pernah masukkan password/OTP di link dari orang tak dikenal.",
    });
  } catch (err) {
    return res.status(200).json({ ok: false, error: "Gagal mengecek link, coba lagi ya" });
  }
};
