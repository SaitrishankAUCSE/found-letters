import "./globals.css";
import "@/components/DemoMode";
import Providers from "@/components/Providers";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
export const metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  title: { default: "Found Letters", template: "%s · Found Letters" },
  description: "Find people by what they write. Leave an anonymous letter, find one that feels like yours, and write back.",
  openGraph: { title: "Found Letters", description: "Find people by what they write, not how they look.", type: "website" },
};
export default function Layout({ children }) {
  return (<html lang="en"><body><Providers><Nav />{children}<Footer /></Providers></body></html>);
}
