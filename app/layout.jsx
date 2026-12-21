import "./globals.css";
import "@/components/DemoMode";
import Providers from "@/components/Providers";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { siteUrl } from "@/lib/site";
const DESC = "Find people by what they write. Leave an anonymous letter, find one that feels like yours, and write back.";
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", interactiveWidget: "resizes-content", themeColor: "#fffdf9" };
export const metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Found Letters · find people by what they write", template: "%s · Found Letters" },
  description: DESC,
  applicationName: "Found Letters",
  keywords: ["anonymous letters", "pen pals", "meet people by writing", "found letters"],
  alternates: { canonical: "/" },
  openGraph: { title: "Found Letters", description: "Find people by what they write, not how they look.", type: "website", siteName: "Found Letters" },
  twitter: { card: "summary_large_image", title: "Found Letters", description: "Find people by what they write, not how they look." },
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Providers><Nav /><main id="main">{children}</main><Footer /></Providers>
      </body>
    </html>
  );
}
