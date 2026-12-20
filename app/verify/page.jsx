"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { refreshMe } from "@/components/useMe";
export default function Verify() {
  const [s, setS] = useState("working");
  useEffect(() => {
    const token = new URLSearchParams(location.search || location.hash.split("?")[1] || "").get("token") || new URLSearchParams(location.search).get("oobCode") || "";
    fetch("/api/auth/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) })
      .then((r) => { setS(r.ok ? "ok" : "bad"); refreshMe(); }).catch(() => setS("bad"));
  }, []);
  return (
    <div className="wrap"><div className="panel" style={{ maxWidth: 440, margin: "30px auto", textAlign: "center" }}>
      <h2>{s === "working" ? "Verifying..." : s === "ok" ? "Email verified" : "That link has expired"}</h2>
      <p className="sub">{s === "ok" ? "Thanks. Your account is now easier to recover." : s === "bad" ? "Request a new link from Settings." : ""}</p>
      <Link className="btn" href="/sky">Go to the sky</Link>
    </div></div>
  );
}
