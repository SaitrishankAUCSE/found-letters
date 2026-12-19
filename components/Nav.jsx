"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import useMe, { refreshMe } from "./useMe";
export default function Nav() {
  const u = useMe(), path = usePathname(), router = useRouter();
  const out = async () => { await fetch("/api/auth/logout", { method: "POST" }); refreshMe(); router.push("/"); };
  const L = ({ href, children }) => (
    <Link href={href} className={path === href ? "on" : ""}>{children}{path === href && <motion.span layoutId="navline" className="navline" />}</Link>
  );
  return (
    <div className="wrap"><div className="nav">
      <Link className="logo" href="/"><motion.span animate={{ rotate: [-10, 10, -10], y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}>✉️</motion.span><span>Found <b>letters</b></span></Link>
      <nav>
        <L href="/sky">The sky</L>
        {u && <L href="/write">Write</L>}
        {u && <L href="/mine">My people</L>}
        {u && u.admin && <L href="/admin">Admin</L>}
        {u ? <><L href="/settings">{u.emoji} {u.pen}</L><button className="btn ghost" onClick={out}>Log out</button></>
          : u === null && <><L href="/login">Log in</L><Link className="btn" href="/signup">Sign up</Link></>}
      </nav>
    </div></div>
  );
}
