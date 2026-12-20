import { siteUrl } from "@/lib/site";
export default function sitemap() {
  const b = siteUrl(), now = new Date();
  return [["", 1], ["/sky", 0.9], ["/how", 0.6], ["/signup", 0.6], ["/login", 0.4], ["/privacy", 0.3], ["/terms", 0.3]].map(([p, priority]) => ({ url: b + p, lastModified: now, priority }));
}
