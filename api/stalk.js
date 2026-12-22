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
  for (const [url, ua] of attempts) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": ua }, redirect: "follow" });
      const text = await r.text();
      if (/Followers,/.test(text)) { html = text; break; }
      if (!html) html = text;
    } catch (e) { /* coba berikutnya */ }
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
