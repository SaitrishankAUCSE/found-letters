"use client";
import { useEffect, useState } from "react";
export const refreshMe = () => typeof window !== "undefined" && window.dispatchEvent(new Event("fl-auth"));
// undefined = loading, null = logged out
export default function useMe() {
  const [u, setU] = useState(undefined);
  useEffect(() => {
    let live = true;
    const load = () => fetch("/api/me").then((r) => r.json()).then((d) => live && setU(d.user)).catch(() => live && setU(null));
    load(); window.addEventListener("fl-auth", load);
    return () => { live = false; window.removeEventListener("fl-auth", load); };
  }, []);
  return u;
}
