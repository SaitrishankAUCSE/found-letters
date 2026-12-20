// One place for the public site address (sitemap, social cards, canonical links).
export const siteUrl = () => (process.env.APP_URL || (process.env.NODE_ENV === "production" ? "https://found-letters-sky.vercel.app" : "http://localhost:3000")).replace(/\/$/, "");
export const contactEmail = () => process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";
