"use client";
import { useEffect } from "react";
import Link from "next/link";
export default function Error({ error, reset }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="wrap errpage">
      <div style={{ fontSize: 64 }} aria-hidden>📭</div>
      <h1>Something got crumpled.</h1>
      <p className="sub">That page hit a snag. Your letters are safe. Try again, or head back to the sky.</p>
      <div className="row" style={{ justifyContent: "center" }}>
        <button className="btn" onClick={() => reset()}>Try again</button>
        <Link className="btn ghost" href="/sky">Back to the sky</Link>
      </div>
    </div>
  );
}
