"use client";
// Chooses the backend in the browser. ONE rule, mirrored in next.config.mjs:
//  - NEXT_PUBLIC_BACKEND=firebase OR a Firebase API key is set -> Firebase.
//  - NEXT_PUBLIC_DEMO=1 outside production -> in-memory fake API.
//  - otherwise -> the Next.js API routes with Postgres.
// Firebase SDK is loaded lazily (dynamic import) so first paint + hydration
// of the landing page are not blocked parsing Auth+Firestore. A tiny fetch
// queue installed synchronously holds /api calls until the interceptor in
// lib/firebaseApi is ready, then replays them through it. Plain links and
// buttons never wait for this.
if (typeof window !== "undefined") {
  if (process.env.NEXT_PUBLIC_BACKEND === "firebase" || process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
    const nativeFetch = window.fetch.bind(window);
    let loaded = false;
    const ready = import("../lib/firebaseApi").then(() => { loaded = true; });
    window.fetch = (url, opt) => {
      if (loaded || typeof url !== "string" || !url.startsWith("/api/")) return nativeFetch(url, opt);
      return ready.then(() => window.fetch(url, opt));
    };
  } else if (process.env.NEXT_PUBLIC_DEMO === "1" && process.env.NODE_ENV !== "production") require("../preview/mockApi");
}
export default function DemoMode() { return null; }
