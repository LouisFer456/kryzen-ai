// Auth KRYZEN AI — akun tersimpan di Vercel Blob (private), password di-hash scrypt.
const crypto = require("crypto");
const STORE_ID = process.env.BLOB_STORE_ID || "store_jUY3j7EXOi1YYLue";
const SECRET = process.env.AUTH_SECRET || "kryzen-fallback-secret-ganti-di-vercel";
function blobToken() {
  return process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL_OIDC_TOKEN || "";
}
async function blobGet() {
  const token = blobToken();
  const list = await fetch("https://blob.vercel-storage.com?prefix=kryzen-db.json", {
    headers: { authorization: "Bearer " + token, "x-api-version": "7", "x-store-id": STORE_ID },
  });
  if (!list.ok) throw new Error("blob list " + list.status);
  const data = await list.json();
  const blob = (data.blobs || []).find((b) => b.pathname === "kryzen-db.json");
  if (!blob) return { users: {}, activity: [] };
  const r = await fetch(blob.downloadUrl || blob.url, {
    headers: { authorization: "Bearer " + token, "x-store-id": STORE_ID },
  });
  if (!r.ok) return { users: {}, activity: [] };
  return await r.json().catch(() => ({ users: {}, activity: [] }));
}
async function blobPut(db) {
  const token = blobToken();
  const r = await fetch("https://blob.vercel-storage.com/kryzen-db.json", {
    method: "PUT",
    headers: {
      authorization: "Bearer " + token,
      "x-api-version": "7",
      "x-store-id": STORE_ID,
      "x-content-type": "application/json",
      "x-add-random-suffix": "0",
      "x-allow-overwrite": "1",
      "x-access": "private",
    },
    body: JSON.stringify(db),
  });
  if (!r.ok) throw new Error("blob put " + r.status);
}
function hashPass(pass, salt) {
  return crypto.scryptSync(pass, salt, 64).toString("hex");
}
function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  return body + "." + sig;
}
function verify(token) {
  try {
    const [body, sig] = String(token || "").split(".");
    const expect = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch { return null; }
}
function clientIp(req) {
  return String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "tidak diketahui";
}
module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Pakai POST" });
  const body = req.body || {};
  const action = body.action;
  try {
    if (action === "admin") {
      if (!process.env.DEV_PANEL_PIN || String(body.pin || "") !== process.env.DEV_PANEL_PIN) {
        return res.status(401).json({ error: "PIN salah" });
      }
      const db = await blobGet();
      const users = Object.values(db.users).map((u) => ({
        username: u.username, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt,
        loginCount: u.loginCount || 0, lastIp: u.lastIp || "-", lastSeenAt: u.lastSeenAt || null,
        lastFeature: u.lastFeature || "-",
      })).sort((a, b) => (b.lastSeenAt || 0) - (a.lastSeenAt || 0));
      return res.status(200).json({ ok: true, users, activity: (db.activity || []).slice(-60).reverse() });
    }
    if (action === "me" || action === "activity") {
      const payload = verify((req.headers.authorization || "").replace("Bearer ", ""));
      if (!payload) return res.status(401).json({ error: "Sesi tidak valid, login lagi ya" });
      if (action === "me") return res.status(200).json({ ok: true, username: payload.u });
      const db = await blobGet();
      const user = db.users[payload.u.toLowerCase()];
      if (user) {
        user.lastSeenAt = Date.now();
        user.lastFeature = String(body.feature || "-").slice(0, 40);
        user.lastIp = clientIp(req);
        db.activity = [...(db.activity || []), { u: payload.u, f: user.lastFeature, at: Date.now() }].slice(-300);
        await blobPut(db);
      }
      return res.status(200).json({ ok: true });
    }
    if (action === "signup" || action === "login") {
      const username = String(body.username || "").trim();
      const password = String(body.password || "");
      if (!/^[A-Za-z0-9_.]{3,24}$/.test(username)) {
        return res.status(400).json({ error: "Username 3-24 karakter: huruf, angka, titik, underscore" });
      }
      if (password.length < 6) return res.status(400).json({ error: "Password minimal 6 karakter" });
      const key = username.toLowerCase();
      const db = await blobGet();
      if (action === "signup") {
        if (db.users[key]) return res.status(409).json({ error: "Username sudah dipakai, coba yang lain atau login" });
        const salt = crypto.randomBytes(16).toString("hex");
        db.users[key] = {
          username, salt, hash: hashPass(password, salt),
          createdAt: Date.now(), lastLoginAt: Date.now(), lastSeenAt: Date.now(),
          loginCount: 1, lastIp: clientIp(req), lastFeature: "signup",
        };
        db.activity = [...(db.activity || []), { u: username, f: "signup", at: Date.now() }].slice(-300);
        await blobPut(db);
      } else {
        const user = db.users[key];
        if (!user || hashPass(password, user.salt) !== user.hash) {
          return res.status(401).json({ error: "Username atau password salah" });
        }
        user.lastLoginAt = Date.now();
        user.lastSeenAt = Date.now();
        user.loginCount = (user.loginCount || 0) + 1;
        user.lastIp = clientIp(req);
        db.activity = [...(db.activity || []), { u: user.username, f: "login", at: Date.now() }].slice(-300);
        await blobPut(db);
      }
      const token = sign({ u: db.users[key].username, exp: Date.now() + 365 * 24 * 3600 * 1000 });
      return res.status(200).json({ ok: true, username: db.users[key].username, token });
    }
    return res.status(400).json({ error: "Action tidak dikenal" });
  } catch (err) {
    return res.status(500).json({ error: "Server akun sedang bermasalah, coba lagi sebentar ya" });
  }
};
