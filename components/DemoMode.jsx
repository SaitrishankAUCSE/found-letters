"use client";
// Chooses the backend in the browser. ONE rule, mirrored in next.config.mjs (which
// disables the Postgres /api routes under exactly the same condition):
//  - NEXT_PUBLIC_BACKEND=firebase OR a Firebase API key is set
//      -> Firebase Auth + Firestore (lib/firebaseApi intercepts fetch("/api/...")).
//         The API-key fallback means losing the BACKEND flag in a redeploy can
//         never silently drop auth onto the Postgres routes.
//  - NEXT_PUBLIC_DEMO=1 outside production -> in-memory fake API. Run `npm run dev:demo`.
//  - otherwise -> the Next.js API routes with Postgres. Run `npm run dev`.
if (typeof window !== "undefined") {
  if (process.env.NEXT_PUBLIC_BACKEND === "firebase" || process.env.NEXT_PUBLIC_FIREBASE_API_KEY) require("../lib/firebaseApi");
  else if (process.env.NEXT_PUBLIC_DEMO === "1" && process.env.NODE_ENV !== "production") require("../preview/mockApi");
}
export default function DemoMode() { return null; }
