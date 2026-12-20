"use client";
export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#fffdf9", color: "#1d1d1f", display: "grid", placeItems: "center", minHeight: "100vh", textAlign: "center", padding: 24 }}>
        <div>
          <div style={{ fontSize: 64 }} aria-hidden>📭</div>
          <h1 style={{ fontFamily: "Georgia, serif", fontWeight: 400 }}>Something went wrong.</h1>
          <p style={{ color: "#6b6b6b" }}>Please reload the page. Your letters are safe.</p>
          <button onClick={() => reset()} style={{ font: "inherit", fontWeight: 600, border: 0, borderRadius: 999, padding: "11px 22px", color: "#fff", background: "linear-gradient(135deg,#ff7a59,#c2553a)", cursor: "pointer" }}>Reload</button>
        </div>
      </body>
    </html>
  );
}
