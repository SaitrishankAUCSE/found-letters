"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import useMe, { refreshMe } from "./useMe";
export default function Nav() {
  const u = useMe(), path = usePathname(), router = useRouter();
  const [hasUnread, setHasUnread] = useState(false);
  useEffect(() => {
    if (!u) { setHasUnread(false); return; }
    let live = true;
    fetch("/api/mine").then((r) => (r.ok ? r.json() : { letters: [] })).then((d) => {
      if (live) setHasUnread((d.letters || []).some((l) => l.canReply));
    }).catch(() => {});
    return () => { live = false; };
  }, [u, path]);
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
        {u && (
          <L href="/mine">
            My people
            {hasUnread && (
              <span
                aria-label="New reply waiting"
                style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: "var(--acc)", marginLeft: 5, verticalAlign: "middle" }}
              />
            )}
          </L>
        )}
        <L href="/post-office">Post Office</L>
        {u && u.admin && <L href="/admin">Admin</L>}
        {u ? <><L href="/settings">{u.emoji} {u.pen}</L><button className="btn ghost" onClick={out}>Log out</button></>
          : u === null && <><L href="/login">Log in</L><Link className="btn" href="/signup">Sign up</Link></>}
      </nav>
    </div></div>
  );
}
