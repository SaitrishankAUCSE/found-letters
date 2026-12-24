const isExport = process.env.EXPORT === "1";
const firebase = process.env.NEXT_PUBLIC_BACKEND === "firebase" || !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY; // same rule as components/DemoMode.jsx
export default {
  poweredByHeader: false,
  ...(isExport ? { output: "export" } : {
    // In Firebase mode the browser talks to Firebase directly, so the Postgres routes under /api are switched off.
    async rewrites() { return firebase ? { beforeFiles: [{ source: "/api/:path*", destination: "/api-disabled" }] } : []; },
    async redirects() { return [{ source: "/how-it-works", destination: "/how", permanent: false }]; },
    async headers() {
      return [{ source: "/(.*)", headers: [
        { key: "X-Frame-Options", value: "DENY" }, { key: "X-Content-Type-Options", "value": "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" }] }];
    },
  }),
};
