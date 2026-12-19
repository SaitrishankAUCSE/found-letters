import Link from "next/link";
export default function Footer() {
  return (
    <div className="wrap"><div className="foot">
      <span>✉️ Found Letters · find people by what they write</span>
      <span><Link href="/how">How it works</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></span>
    </div></div>
  );
}
