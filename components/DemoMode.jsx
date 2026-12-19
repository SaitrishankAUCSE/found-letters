"use client";
// Chooses the backend in the browser:
//  - NEXT_PUBLIC_DEMO=1            -> in-memory fake API (no setup). Run `npm run dev:demo`.
//  - NEXT_PUBLIC_BACKEND=firebase  -> Firebase Auth + Firestore. Run `npm run dev:firebase`.
//  - otherwise                     -> the Next.js API routes with Postgres. Run `npm run dev`.
if (typeof window !== "undefined") {
  if (process.env.NEXT_PUBLIC_DEMO === "1") require("../preview/mockApi");
  else if (process.env.NEXT_PUBLIC_BACKEND === "firebase") require("../lib/firebaseApi");
}
export default function DemoMode() { return null; }
