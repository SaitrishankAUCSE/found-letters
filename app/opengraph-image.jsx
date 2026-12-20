import { ImageResponse } from "next/og";
export const runtime = "edge";
export const alt = "Found Letters: find people by what they write";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
const paper = (bg, rot, left, top, text) => (
  <div style={{ position: "absolute", left, top, width: 250, padding: "26px 22px", background: bg, borderRadius: 6, fontSize: 26, color: "#2b2620", transform: `rotate(${rot}deg)`, boxShadow: "0 14px 34px rgba(0,0,0,.16)", display: "flex" }}>{text}</div>
);
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "linear-gradient(135deg,#fff1ea,#ffffff 45%,#eef4ff)", fontFamily: "serif" }}>
        {paper("#dff3e4", -6, 760, 70, "I found a single red glove on the bridge.")}
        {paper("#fff7c2", 5, 900, 250, "Your neighbor's cat has simply chosen you.")}
        {paper("#ffe1d6", -3, 700, 400, "It's quiet tonight. Hello from the other side.")}
        <div style={{ position: "absolute", left: 80, top: 150, width: 600, display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, letterSpacing: 6, color: "#c2553a", textTransform: "uppercase", display: "flex" }}>Found Letters</div>
          <div style={{ fontSize: 76, lineHeight: 1.08, marginTop: 18, color: "#1d1d1f", display: "flex" }}>Find people by what they write.</div>
          <div style={{ fontSize: 30, marginTop: 26, color: "#6b6b6b", display: "flex" }}>No photos. No profiles. Just words.</div>
        </div>
      </div>
    ),
    size
  );
}
