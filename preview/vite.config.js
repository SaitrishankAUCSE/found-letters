// Builds a single-file interactive demo of the real UI, backed by an in-memory mock API.
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import path from "path";
import { fileURLToPath } from "url";
const root = path.dirname(fileURLToPath(import.meta.url)), proj = path.resolve(root, "..");
export default defineConfig({
  root, plugins: [viteSingleFile()], esbuild: { jsx: "automatic" },
  resolve: { alias: { "@": proj, "next/link": path.resolve(root, "shims/link.jsx"), "next/navigation": path.resolve(root, "shims/navigation.js") }, dedupe: ["react", "react-dom", "framer-motion"] },
  build: { outDir: path.resolve(root, "dist"), emptyOutDir: true, chunkSizeWarningLimit: 4000 },
  define: { "process.env.NODE_ENV": '"production"' },
});
