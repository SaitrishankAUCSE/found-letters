export default function sitemap() {
  const b = process.env.APP_URL || "http://localhost:3000";
  return ["", "/sky", "/how", "/privacy", "/terms", "/signup", "/login"].map((p) => ({ url: b + p }));
}
