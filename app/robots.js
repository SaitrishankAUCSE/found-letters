import { siteUrl } from "@/lib/site";
export default function robots() {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/write", "/post-office", "/friends", "/chat", "/mine", "/profile", "/settings", "/forgot", "/reset", "/verify"] }, sitemap: siteUrl() + "/sitemap.xml" };
}
