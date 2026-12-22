// KRYZEN AI — health check API
// GET /api/health -> { ok, aiConfigured, model }
module.exports = (req, res) => {
  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY || "";
  res.status(200).json({
    ok: true,
    service: "KRYZEN AI API",
    aiConfigured: Boolean(key),
    model:
      process.env.AI_MODEL ||
      (process.env.GROQ_API_KEY && !process.env.AI_API_KEY && !process.env.OPENAI_API_KEY
        ? "openai/gpt-oss-20b"
        : "gpt-4o-mini"),
    imageModel: process.env.AI_IMAGE_MODEL || "gpt-image-1",
    endpoints: ["/api/health", "/api/chat", "/api/generate", "/api/tools", "/api/download", "/api/tourl"],
    tools: ["caption", "hashtag", "idea", "pantun", "username", "bio", "quote", "judul"],
  });
};
