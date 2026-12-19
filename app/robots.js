export default function robots() {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin"] }, sitemap: (process.env.APP_URL || "") + "/sitemap.xml" };
}
