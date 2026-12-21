"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import useMe from "./useMe";
import usePoints from "./usePoints";
const WEB = [["/sky", "The sky"], ["/write", "Write"], ["/post-office", "Post Office"], ["/friends", "Friends"], ["/chat", "Chat"], ["/mine", "My people"]];
const DOCK = [["/sky", "Sky", "✉"], ["/write", "Write", "✎"], ["/chat", "Chat", "💬"], ["/friends", "Friends", "⚭"], ["/profile", "Me", "☺"]];
const GUEST_DOCK = [["/sky", "Sky", "✉"], ["/login", "Log in", "→"], ["/signup", "Join", "+"]];
export default function Nav() {
  const u = useMe(), path = usePathname(), pts = usePoints(!!u);
  const on = (h) => path === h || (h !== "/" && path.startsWith(h + "/"));
  return (
    <>
      <header className="topbar">
        <div className="bar">
          <Link className="logo" href="/">
            <motion.span animate={{ rotate: [-10, 10, -10], y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}>✉️</motion.span>
            <span>Found <b>letters</b></span>
          </Link>
          <nav className="menu" aria-label="Main">
            {(u === undefined ? [] : u ? WEB : [["/sky", "The sky"]]).map(([href, label]) => (
              <Link key={href} href={href} className={"mi" + (on(href) ? " on" : "")}>
                {on(href) && <motion.span layoutId="navpill" className="pillbg" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span className="mi-l">{label}</span>
              </Link>
            ))}
            {u && (
              <Link href="/post-office" className="stamps" title="Stamps and Gold Stamps">
                <span>◎ <b>{pts ? pts.points : "·"}</b></span>
                <span>✦ <b>{pts ? pts.gold : "·"}</b></span>
              </Link>
            )}
            {u === undefined && <span className="nav-skeleton skeleton" aria-hidden="true" />}{u === null && <Link className="mi" href="/login"><span className="mi-l">Log in</span></Link>}
            {u === null && <Link className="btn sm" href="/signup">Sign up</Link>}
            {u && <Link className="mepill" href="/profile"><span className="av">{u.emoji}</span><span className="mepill-n">{u.pen}</span></Link>}
          </nav>
        </div>
      </header>
      {(
        <nav className="dock" aria-label="Quick links">
          {u === undefined ? [0,1,2,3].map((i) => <span key={i} className="dk dock-skeleton skeleton" aria-hidden="true" />) : (u ? DOCK : GUEST_DOCK).map(([href, label, icon]) => (
            <Link key={href} href={href} className={"dk" + (on(href) ? " on" : "")}>
              {on(href) && <motion.span layoutId="dock" className="dkbg" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
              <span className="dk-i">{icon}</span><span className="dk-l">{label}</span>
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
