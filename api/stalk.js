const { createHmac, createHash, createCipheriv, createDecipheriv, randomBytes } = require('crypto');

const GTC_BASE = 'https://pbssrv-centralevents.com';
const VFK_BASE = 'https://api.verifykit.com';
const HMAC_KEY = '31426764382a642f3a6665497235466f3d236d5d785b722b4c657457442a495b494524324866782a2364292478587a78662d7a7b7578593f71703e2b7e365762';
const VFK_HMAC_KEY = '3452235d713252604a35562d325f765238695738485863672a705e6841544d3c7e6e45463028266f372b544e596f3829236b392825262e534a7e774f37653932';
const VFK_CLIENT_KEY = 'bhvbd7ced119dc6ad6a0b35bd3cf836555d6f71930d9e5a405f32105c790d';
const VFK_FINAL_KEY = 'bd48d8c25293cfb537619cc93ae3d6e372eb2ddfffff4ab0eb000777144c7bfa';
const BUNDLE_ID = 'app.source.getcontact';
const DH_P = 900719898367n;
const DH_G = 7n;
const APP_VERSION = '8.4.0';
const ANDROID_OS = 'android 9';
const LANG = 'en_US';
const COUNTRY = 'id';

function modPow(base, exp, mod) {
  let res = 1n;
  base = base % mod;
  while (exp > 0n) {
    if (exp % 2n === 1n) res = (res * base) % mod;
    base = (base * base) % mod;
    exp = exp / 2n;
  }
  return res;
}

function dhKeypair() {
  const priv = BigInt(Math.floor(Math.random() * 99000000) + 1000000);
  const pub = modPow(DH_G, priv, DH_P);
  return { priv, pub: Number(pub) };
}

function dhFinalKey(priv, serverPub) {
  const shared = modPow(BigInt(serverPub), priv, DH_P);
  return createHash('sha256').update(shared.toString()).digest('hex');
}

function sig(ts, message, keyHex) {
  return createHmac('sha256', Buffer.from(keyHex, 'hex'))
    .update(`${ts}-${message}`)
    .digest('base64');
}

function encrypt(text, keyHex) {
  const cipher = createCipheriv('aes-256-ecb', Buffer.from(keyHex, 'hex'), null);
  return Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]).toString('base64');
}

function decrypt(b64, keyHex) {
  const decipher = createDecipheriv('aes-256-ecb', Buffer.from(keyHex, 'hex'), null);
  return Buffer.concat([decipher.update(Buffer.from(b64, 'base64')), decipher.final()]).toString('utf8');
}

function normalizePhone(raw) {
  if (!raw || typeof raw !== 'string') throw new Error('Phone number is required');
  const p = raw.trim().replace(/[^\d+]/g, '');
  if (p.startsWith('+')) return p;
  if (p.startsWith('0')) return `+62${p.slice(1)}`;
  if (p.startsWith('62')) return `+${p}`;
  return `+${p}`;
}



async function vfkCall(endpoint, payload, deviceId) {
  const raw = JSON.stringify(payload);
  const ts = String(Date.now());
  const signature = sig(ts, raw, VFK_HMAC_KEY);

  const res = await fetch(`${VFK_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-VFK-Client-Device-Id': deviceId,
      'X-VFK-Client-Key': VFK_CLIENT_KEY,
      'X-VFK-Sdk-Version': '0.11.4',
      'X-VFK-Os': 'android 9.0',
      'X-VFK-App-Version': '8.16.0',
      'X-VFK-Encrypted': '1',
      'X-VFK-Lang': 'in_ID',
      'X-VFK-Req-Timestamp': ts,
      'X-VFK-Req-Signature': signature
    },
    body: JSON.stringify({ data: encrypt(raw, VFK_FINAL_KEY) })
  });

  const json = await res.json();
  if (json.data) {
    try {
      return { status: res.status, data: JSON.parse(decrypt(json.data, VFK_FINAL_KEY)) };
    } catch {}
  }
  return { status: res.status, data: json };
}

async function gtcCall(endpoint, payload, { token, finalKey, clientDeviceId }) {
  const raw = JSON.stringify(payload);
  const ts = String(Date.now());
  const signature = sig(ts, raw, HMAC_KEY);

  const res = await fetch(`${GTC_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-os': ANDROID_OS,
      'x-app-version': APP_VERSION,
      'x-client-device-id': clientDeviceId,
      'x-lang': LANG,
      'x-req-timestamp': ts,
      'x-country-code': COUNTRY,
      'x-encrypted': '1',
      'x-req-signature': signature,
      'x-token': token,
      'User-Agent': 'okhttp/4.12.0'
    },
    body: JSON.stringify({ data: encrypt(raw, finalKey) })
  });

  const json = await res.json();
  if (json.data) {
    try {
      return { status: res.status, data: JSON.parse(decrypt(json.data, finalKey)) };
    } catch {}
  }
  return { status: res.status, data: json };
}

async function initAuth(phoneNumber, options = {}) {
  const phone = normalizePhone(phoneNumber);
  const deviceId = options.clientDeviceId || randomBytes(8).toString('hex');
  const { priv, pub } = dhKeypair();
  const ts = String(Date.now());

  const regBody = {
    carrierCountryCode: '510',
    carrierName: 'Indosat Ooredoo',
    carrierNetworkCode: '01',
    countryCode: COUNTRY,
    deepLink: null,
    deviceName: 'SM-G977N',
    deviceType: 'Android',
    email: null,
    notificationToken: '',
    oldToken: null,
    peerKey: pub,
    timeZone: 'Asia/Bangkok',
    token: ''
  };

  const raw = JSON.stringify(regBody);
  const signature = sig(ts, raw, HMAC_KEY);

  const res = await fetch(`${GTC_BASE}/v2.8/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-os': ANDROID_OS,
      'x-app-version': APP_VERSION,
      'x-client-device-id': deviceId,
      'x-lang': LANG,
      'x-req-timestamp': ts,
      'x-country-code': COUNTRY,
      'x-encrypted': '0',
      'x-req-signature': signature,
      'User-Agent': 'okhttp/4.12.0'
    },
    body: raw
  });

  const regJson = await res.json();
  if (res.status !== 201 || !regJson.result?.token || !regJson.result?.serverKey) {
    throw new Error(regJson.meta?.errorMessage || `Registration failed: HTTP ${res.status}`);
  }

  const token = regJson.result.token;
  const finalKey = dhFinalKey(priv, regJson.result.serverKey);
  const common = { token, finalKey, clientDeviceId: deviceId };

  const base = {
    carrierCountryCode: '510',
    carrierName: 'Indosat Ooredoo',
    carrierNetworkCode: '01',
    countryCode: COUNTRY,
    deviceName: 'SM-G977N',
    notificationToken: '',
    timeZone: 'Asia/Bangkok',
    token
  };

  await gtcCall('/v2.8/init-basic', base, common);
  await gtcCall('/v2.8/ad-settings', { source: 'init', token }, common);
  await gtcCall('/v2.8/init-intro', { ...base, hasRouting: false }, common);
  await gtcCall('/v2.8/country', { countryCode: 'ID', token }, common);
  await gtcCall('/v2.8/validation-start', { app: 'verifykit', countryCode: COUNTRY, notificationToken: '', token }, common);

  await vfkCall('/v2.0/init', {
    isCallPermissionGranted: true,
    countryCode: 'ID',
    deviceName: 'SM-G977N',
    installedApps: '{"whatsapp":0,"telegram":0,"viber":0}',
    outsideCountryCode: 'ID',
    outsidePhoneNumber: phone,
    timezone: 'Asia/Bangkok',
    bundleId: BUNDLE_ID
  }, deviceId);

  await vfkCall('/v2.0/country', { countryCode: 'ID', bundleId: BUNDLE_ID }, deviceId);

  const startRes = await vfkCall('/v2.0/start', {
    countryCode: 'ID',
    mcc: '510',
    mnc: '01',
    phoneNumber: phone,
    app: 'whatsapp',
    bundleId: BUNDLE_ID
  }, deviceId);

  const deeplink = startRes.data?.result?.deeplink;
  const reference = startRes.data?.result?.reference;

  if (!deeplink || !reference) {
    throw new Error(startRes.data?.meta?.errorMessage || 'Gagal memulai sesi VerifyKit');
  }

  const session = {
    phoneNumber: phone,
    clientDeviceId: deviceId,
    token,
    finalKey,
    reference,
    deeplink,
    message: 'Buka tautan deeplink WhatsApp dan kirim pesan verifikasi. Setelah centang dua, panggil checkAuth().'
  };

  return session;
}

async function checkAuth(session) {
  if (!session || !session.reference || !session.token) {
    throw new Error('Sesi verifikasi tidak ditemukan. Mulai verifikasi dulu.');
  }
  const checkRes = await vfkCall('/v2.0/check', {
    reference: session.reference,
    bundleId: BUNDLE_ID
  }, session.clientDeviceId);
  const sessionId = checkRes.data?.result?.sessionId;
  if (!sessionId) {
    return { verified: false, message: 'Belum terverifikasi. Pastikan pesan WhatsApp sudah terkirim centang dua, lalu tekan tombol lagi.' };
  }
  const resultRes = await gtcCall('/v2.8/verifykit-result', {
    sessionId,
    token: session.token
  }, session);
  const validationDate = resultRes.data?.result?.validationDate;
  if (!validationDate) {
    throw new Error(resultRes.data?.meta?.errorMessage || 'Gagal mengonfirmasi hasil verifikasi');
  }
  return {
    verified: true,
    credentials: {
      phoneNumber: session.phoneNumber,
      clientDeviceId: session.clientDeviceId,
      token: session.token,
      finalKey: session.finalKey,
      validationDate
    }
  };
}

function resolveCreds(customCreds) {
  if (customCreds && customCreds.token && customCreds.finalKey && customCreds.clientDeviceId) return customCreds;
  throw new Error('Akun GetContact belum diverifikasi');
}

async function search(phoneNumber, customCreds = null) {
  const creds = resolveCreds(customCreds);
  const phone = normalizePhone(phoneNumber);
  const res = await gtcCall('/v2.8/search', {
    countryCode: COUNTRY,
    phoneNumber: phone,
    source: 'search',
    token: creds.token
  }, creds);

  if (res.data?.meta && res.data.meta.httpStatusCode !== 200) {
    const msg = res.data.meta.errorMessage || `HTTP error ${res.status}`;
    const code = res.data.meta.errorCode || res.status;
    throw new Error(`[Getcontact ${code}] ${msg}`);
  }

  const d = res.data?.result || {};
  const profile = d.profile || {};
  return {
    phone,
    name: profile.name || '',
    surname: profile.surname || '',
    displayName: profile.displayName || '',
    email: profile.email || '',
    tagCount: profile.tagCount || 0,
    tags: (d.tags || []).map((t) => ({
      tag: t.tag,
      count: t.count || 1
    }))
  };
}

async function getTags(phoneNumber, customCreds = null) {
  const creds = resolveCreds(customCreds);
  const phone = normalizePhone(phoneNumber);
  const res = await gtcCall('/v2.8/number-detail', {
    countryCode: COUNTRY,
    phoneNumber: phone,
    source: 'profile',
    token: creds.token
  }, creds);

  if (res.data?.meta && res.data.meta.httpStatusCode !== 200) {
    const msg = res.data.meta.errorMessage || `HTTP error ${res.status}`;
    const code = res.data.meta.errorCode || res.status;
    throw new Error(`[Getcontact ${code}] ${msg}`);
  }

  const d = res.data?.result || {};
  return (d.tags || []).map((t) => ({
    tag: t.tag,
    count: t.count || 1
  }));
}

async function getQuota(customCreds = null) {
  const creds = resolveCreds(customCreds);
  const res = await gtcCall('/v2.8/subscription', {
    token: creds.token
  }, creds);

  if (res.data?.meta && res.data.meta.httpStatusCode !== 200) {
    const msg = res.data.meta.errorMessage || `HTTP error ${res.status}`;
    const code = res.data.meta.errorCode || res.status;
    throw new Error(`[Getcontact ${code}] ${msg}`);
  }

  const usage = res.data?.result?.subscriptionInfo?.usage || {};
  return {
    renewDate: res.data?.result?.subscriptionInfo?.renewDate || '',
    searchRemaining: usage.search?.remainingCount ?? 0,
    searchLimit: usage.search?.limit ?? 0,
    detailRemaining: usage.numberDetail?.remainingCount ?? 0,
    detailLimit: usage.numberDetail?.limit ?? 0
  };
}

/* ---------- Handler API KRYZEN ---------- */
const STORE_ID = process.env.BLOB_STORE_ID || "store_jUY3j7EXOi1YYLue";
async function blobRead(name) {
  const { get } = await import("@vercel/blob");
  try {
    const r = await get(name, { access: "private", storeId: STORE_ID });
    if (!r || !r.stream) return null;
    return JSON.parse(await new Response(r.stream).text());
  } catch (e) { return null; }
}
async function blobWrite(name, data) {
  const { put } = await import("@vercel/blob");
  await put(name, JSON.stringify(data), {
    access: "private", storeId: STORE_ID, addRandomSuffix: false,
    allowOverwrite: true, contentType: "application/json",
  });
}
async function getcontactHandler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Pakai POST" });
  const body = req.body || {};
  const action = body.action;
  const pinOk = process.env.DEV_PANEL_PIN && String(body.pin || "") === process.env.DEV_PANEL_PIN;
  try {
    if (action === "status") {
      const creds = await blobRead("getcontact-session.json");
      return res.status(200).json({ ok: true, verified: !!(creds && creds.token) });
    }
    if (action === "verify-start") {
      if (!pinOk) return res.status(401).json({ error: "PIN developer salah" });
      const session = await initAuth(String(body.phone || ""));
      await blobWrite("getcontact-pending.json", session);
      return res.status(200).json({ ok: true, deeplink: session.deeplink, phone: session.phoneNumber });
    }
    if (action === "verify-check") {
      if (!pinOk) return res.status(401).json({ error: "PIN developer salah" });
      const pending = await blobRead("getcontact-pending.json");
      const result = await checkAuth(pending);
      if (result.verified) await blobWrite("getcontact-session.json", result.credentials);
      return res.status(200).json({ ok: true, verified: result.verified, message: result.message || "Berhasil diverifikasi" });
    }
    if (action === "lookup") {
      const creds = await blobRead("getcontact-session.json");
      if (!creds || !creds.token) {
        return res.status(503).json({ error: "Fitur nama tag belum diaktifkan developer. Developer perlu verifikasi WhatsApp sekali di menu ini." });
      }
      const info = await search(String(body.number || ""), creds);
      let tags = info.tags || [];
      try {
        const detail = await getTags(String(body.number || ""), creds);
        if (detail.length) tags = detail;
      } catch (e) { /* pakai tag dari search */ }
      tags.sort((a, b) => b.count - a.count);
      return res.status(200).json({ ok: true, ...info, tags });
    }
    return res.status(400).json({ error: "Action tidak dikenal" });
  } catch (err) {
    return res.status(502).json({ error: err.message || "Gagal menghubungi GetContact" });
  }
};

// POST /api/stalk {platform:"ig"|"tt", username} — info profil publik Instagram/TikTok
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
function cleanUser(raw) {
  return String(raw || "").trim().replace(/^@/, "")
    .replace(/^https?:\/\/(www\.)?(instagram|tiktok)\.com\/@?/i, "")
    .split(/[/?#]/)[0].trim();
}
async function igStalk(username) {
  // 1) API profil web Instagram (data lengkap bila tidak dibatasi)
  for (const host of ["www.instagram.com", "i.instagram.com"]) {
    try {
      const r = await fetch(`https://${host}/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`, {
        headers: { "x-ig-app-id": "936619743392459", "User-Agent": UA, Accept: "*/*" },
      });
      if (r.ok) {
        const d = await r.json();
        const u = d && d.data && d.data.user;
        if (u) {
          return {
            platform: "ig", username: u.username, name: u.full_name || u.username,
            avatar: u.profile_pic_url_hd || u.profile_pic_url || "",
            bio: u.biography || "", verified: !!u.is_verified, private: !!u.is_private,
            followers: u.edge_followed_by ? u.edge_followed_by.count : null,
            following: u.edge_follow ? u.edge_follow.count : null,
            posts: u.edge_owner_to_timeline_media ? u.edge_owner_to_timeline_media.count : null,
            externalUrl: u.external_url || "",
            url: "https://www.instagram.com/" + u.username + "/",
          };
        }
      }
    } catch (e) { /* coba sumber berikutnya */ }
  }
  // 2) Meta og halaman profil (nama, avatar, followers/following/posts)
  let html = "";
  const attempts = [
    ["https://www.instagram.com/" + encodeURIComponent(username) + "/?hl=en", "facebookexternalhit/1.1"],
    ["https://www.instagram.com/" + encodeURIComponent(username) + "/", "Twitterbot/1.0"],
    ["https://www.instagram.com/" + encodeURIComponent(username) + "/", "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)"],
    ["https://www.instagram.com/" + encodeURIComponent(username) + "/", "WhatsApp/2.23.20.0"],
  ];
  for (let round = 0; round < 3 && !/Followers,/.test(html); round++) {
    for (const [url, ua] of attempts) {
      try {
        const r = await fetch(url, { headers: { "User-Agent": ua }, redirect: "follow" });
        const text = await r.text();
        if (/Followers,/.test(text)) { html = text; break; }
        if (!html || round === 2) html = text;
      } catch (e) { /* coba berikutnya */ }
    }
  }
  const og = (prop) => {
    const m = html.match(new RegExp('property="og:' + prop + '" content="([^"]*)"', "i"));
    return m ? m[1].replace(/&amp;/g, "&").replace(/&#064;/g, "@").replace(/&#x2022;/g, "•") : "";
  };
  const desc = og("description"), title = og("title"), image = og("image");
  if ((!desc && !title) || /^Login/i.test(title)) throw new Error("Akun @" + username + " tidak ditemukan atau Instagram sedang membatasi. Cek lagi usernamenya ya.");
  const stats = desc.match(/([\d.,]+[KMB]?)\s+Followers,\s*([\d.,]+[KMB]?)\s+Following,\s*([\d.,]+[KMB]?)\s+Posts/i);
  const name = (title.split("(@")[0] || username).trim();
  return {
    platform: "ig", username, name, avatar: image, bio: "",
    verified: null, private: null,
    followersText: stats ? stats[1] : null,
    followingText: stats ? stats[2] : null,
    postsText: stats ? stats[3] : null,
    externalUrl: "", url: "https://www.instagram.com/" + username + "/",
    note: "Data ringkas dari profil publik Instagram. Bio & status privat kadang tidak ditampilkan Instagram tanpa login.",
  };
}
async function ttStalk(username) {
  const r = await fetch("https://www.tiktok.com/@" + encodeURIComponent(username), {
    headers: { "User-Agent": UA, "Accept-Language": "id-ID,id;q=0.9,en;q=0.8" }, redirect: "follow",
  });
  const html = await r.text();
  const m = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application\/json">([\s\S]*?)<\/script>/);
  if (m) {
    try {
      const data = JSON.parse(m[1]);
      const scope = data["__DEFAULT_SCOPE__"] || {};
      const detail = scope["webapp.user-detail"] || {};
      const info = detail.userInfo || {};
      const u = info.user, s = info.stats || info.statsV2 || {};
      if (u && u.uniqueId) {
        return {
          platform: "tt", username: u.uniqueId, name: u.nickname || u.uniqueId,
          avatar: u.avatarLarger || u.avatarMedium || u.avatarThumb || "",
          bio: u.signature || "", verified: !!u.verified, private: !!u.privateAccount,
          followers: Number(s.followerCount || 0), following: Number(s.followingCount || 0),
          posts: Number(s.videoCount || 0), likes: Number(s.heartCount || s.heart || 0),
          externalUrl: (u.bioLink && u.bioLink.link) || "",
          url: "https://www.tiktok.com/@" + u.uniqueId,
        };
      }
      if (detail.statusCode && detail.statusCode !== 0) {
        throw new Error("Akun @" + username + " tidak ditemukan di TikTok. Cek lagi usernamenya ya.");
      }
    } catch (e) {
      if (e.message.includes("tidak ditemukan")) throw e;
    }
  }
  throw new Error("Akun @" + username + " tidak ditemukan atau TikTok sedang membatasi. Coba lagi sebentar ya.");
}
module.exports = async (req, res) => {
  const act = (req.body || {}).action;
  if (act === "status" || act === "verify-start" || act === "verify-check" || act === "lookup") {
    return getcontactHandler(req, res);
  }
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Pakai POST" });
  const platform = String((req.body || {}).platform || "");
  const username = cleanUser((req.body || {}).username);
  if (!/^[A-Za-z0-9_.]{1,30}$/.test(username)) {
    return res.status(400).json({ error: "Username tidak valid. Tulis tanpa @, contoh: kryzensz" });
  }
  try {
    const data = platform === "tt" ? await ttStalk(username) : await igStalk(username);
    return res.status(200).json({ ok: true, ...data });
  } catch (err) {
    return res.status(404).json({ error: err.message || "Gagal mengambil profil" });
  }
};
