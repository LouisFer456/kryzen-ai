# KRYZEN AI ✨

Website premium HD untuk **edit foto**, **chat AI**, **buat gambar AI**, dan **galeri kreasi** — siap deploy ke Vercel.

## Fitur

- **🎨 Studio Foto** — unggah / seret foto, 9 filter premium (Sinematik, Vivid, HDR, Mono, Hangat, Dingin, Vintage, Neon, Normal), 8 slider penyesuaian (kecerahan, kontras, saturasi, hue, blur, sepia, hitam-putih, vignette), potong rasio (1:1, 4:5, 16:9, 9:16), putar & balik, teks di foto, bingkai premium, bandingkan sebelum/sesudah, analisis foto (suasana, warna dominan, saran filter, caption), unduh **HD PNG/JPG resolusi penuh**. Semua proses di browser — foto tidak diunggah ke server.
- **💬 Chat AI** — 4 mode (Umum, Kreatif, Coding, Bisnis) dengan riwayat tersimpan.
- **✨ Buat Gambar AI** — dari deskripsi teks, 6 gaya, 3 orientasi.
- **🧰 Tools AI** — caption, hashtag, ide konten, judul, pantun, username, bio, dan quote lewat `/api/tools`, lengkap dengan tombol salin.
- **🖼️ Galeri** — kreasi tersimpan di browser, bisa diedit ulang / diunduh / dihapus.

## API

| Endpoint | Metode | Keterangan |
| --- | --- | --- |
| `/api/health` | GET | Status API & apakah AI penuh aktif |
| `/api/chat` | POST | `{ mode, messages: [{role, content}] }` → `{ reply, provider }` |
| `/api/generate` | POST | `{ prompt, style, orientation }` → `{ image }` atau `{ demo: true }` |
| `/api/tools` | GET / POST | `{ type, input, mood }` → `{ ok, type, results[] }` — type: `caption`, `hashtag`, `idea`, `pantun`, `username`, `bio`, `quote`, `judul`. Contoh: `/api/tools?type=caption&input=sunset%20di%20pantai` |

Tanpa API key, API tetap menjawab dalam **mode demo** (chat memberi jawaban bantuan, gambar dibuat prosedural di browser) sehingga website tidak pernah error.

## Mengaktifkan AI penuh di Vercel

1. Buka project di [Vercel Dashboard](https://vercel.com/dashboard) → **Settings → Environment Variables**.
2. Tambahkan:
   - `AI_API_KEY` — API key provider AI kamu (kompatibel OpenAI). Boleh juga memakai nama `OPENAI_API_KEY`.
   - `AI_MODEL` *(opsional)* — model chat, default `gpt-4o-mini`.
   - `AI_IMAGE_MODEL` *(opsional)* — model gambar, default `gpt-image-1`.
   - `AI_API_BASE_URL` *(opsional)* — base URL API kompatibel OpenAI, default `https://api.openai.com/v1`.
3. **Redeploy** project (Deployments → ⋯ → Redeploy). Indikator di halaman utama berubah menjadi “API AI terhubung”.

### Opsi gratis: Groq (tanpa kartu kredit)

Chat AI bisa jadi AI penuh secara gratis memakai Groq:

1. Daftar di [console.groq.com](https://console.groq.com), buka **API Keys** → **Create API Key**.
2. Di Vercel → Settings → Environment Variables, tambahkan satu variabel saja:
   - `GROQ_API_KEY` = API key Groq kamu
3. Redeploy. KRYZEN otomatis memakai base URL `https://api.groq.com/openai/v1` dan model `openai/gpt-oss-20b` (bisa diganti lewat `AI_MODEL`).

Tanpa API key apa pun, chat tetap menjawab dengan otak pintar bawaan: hitung matematika bahasa santai ("1-1 brpa", "5x5"), konversi satuan, diskon & patungan, tanggal/jam, pengetahuan umum (basis lokal + Wikipedia Bahasa Indonesia/Inggris dengan sumber), ide konten, caption, tips bisnis, dasar coding, pantun, motivasi, dan panduan fitur. Buat gambar tanpa key akan mencoba layanan gambar AI gratis (Pollinations) dan jatuh ke karya prosedural bila kena rate-limit.

> ⚠️ Jangan pernah menulis API key di kode / repo. Selalu lewat Environment Variables.

## Deploy

Repo ini terhubung ke Vercel: setiap `push` ke branch `main` otomatis ter-deploy.

Deploy manual:

```bash
npm i -g vercel
vercel --prod
```

## Jalankan lokal

```bash
npx vercel dev   # frontend + API sekaligus
# atau hanya frontend statis:
npx serve .
```

## Struktur

```
index.html        # seluruh frontend (HTML + CSS + JS, tanpa build step)
api/health.js     # GET  /api/health
api/chat.js       # POST /api/chat
api/generate.js   # POST /api/generate
api/tools.js      # GET/POST /api/tools (caption, hashtag, ide, pantun, username, bio, quote, judul)
vercel.json       # konfigurasi Vercel
```

Desain antarmuka diperbarui mengikuti [Taste Skill](https://www.tasteskill.dev) (`design-taste-frontend`, MIT) — skill desain untuk AI coding agent yang terpasang di Muse, bukan plugin website, jadi tidak ada file skill besar yang ikut ter-deploy.

Dibuat dengan ❤️ oleh KRYZEN AI.
