// POST /api/resi {courier, resi} — lacak paket via OpenResi (API publik multi-ekspedisi)
module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Pakai POST" });
  const courier = String((req.body || {}).courier || "").trim().toLowerCase();
  const resi = String((req.body || {}).resi || "").trim().toUpperCase().replace(/\s+/g, "");
  if (!courier || resi.length < 6) return res.status(400).json({ error: "Pilih ekspedisi dan isi nomor resi yang benar ya" });
  try {
    const r = await fetch("https://openresi.vercel.app/api/track?courier=" + encodeURIComponent(courier) + "&resi=" + encodeURIComponent(resi), {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; KRYZEN-AI/1.0)" },
    });
    const d = await r.json().catch(() => null);
    if (!d) return res.status(502).json({ error: "Server pelacakan sedang sibuk, coba lagi sebentar ya" });
    if (d.success === false) return res.status(404).json({ error: d.message || "Resi tidak ditemukan" });
    return res.status(200).json({ ok: true, data: d.data || d });
  } catch (e) {
    return res.status(502).json({ error: "Gagal melacak resi, coba lagi sebentar ya" });
  }
};
