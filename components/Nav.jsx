"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import useMe from "./useMe";
import usePoints from "./usePoints";
const LINKS = [["/sky", "The sky"], ["/write", "Write"], ["/post-office", "Post Office"], ["/mine", "My people"]];
export default function Nav() {
  const u = useMe(), path = usePathname(), pts = usePoints(!!u);
  const links = u ? [...LINKS, ...(u.admin ? [["/admin", "Admin"]] : [])] : [["/sky", "The sky"]];
  return (
    <header className="topbar">
      <div className="bar">
        <Link className="logo" href="/">
          <motion.span animate={{ rotate: [-10, 10, -10], y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}>✉️</motion.span>
          <span>Found <b>letters</b></span>
        </Link>
        <nav className="menu">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className={"mi" + (path === href ? " on" : "")}>
              {path === href && <motion.span layoutId="navpill" className="pillbg" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              <span className="mi-l">{label}</span>
            </Link>
          ))}
          {u && (
            <Link href="/post-office" className="stamps" title="Stamps and Gold Stamps">
              <span>◎ <b>{pts ? pts.points : "·"}</b></span>
              <span>✦ <b>{pts ? pts.gold : "·"}</b></span>
            </Link>
          )}
          {u === null && <Link className="btn sm" href="/signup">Sign up</Link>}
          {u === null && <Link className="mi" href="/login"><span className="mi-l">Log in</span></Link>}
          {u && <Link className="mepill" href="/settings"><span className="av">{u.emoji}</span>{u.pen}</Link>}
        </nav>
      </div>
    </header>
  );
}
