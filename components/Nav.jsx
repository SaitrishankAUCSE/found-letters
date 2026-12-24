"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import useMe from "./useMe";
import usePoints from "./usePoints";
import useNotifications from "./useNotifications";
import { badgeLabel, notifyPrefsOf, unreadCount } from "@/lib/notifications";
import { motion } from "framer-motion";
import useCalm from "./useCalm";
const WEB = [["/sky", "The sky"], ["/write", "Write"], ["/post-office", "Post Office"], ["/friends", "Friends"], ["/chat", "Chat"], ["/mine", "My people"]];
const DOCK = [["/sky", "Sky", "✉"], ["/write", "Write", "✎"], ["/chat", "Chat", "💬"], ["/friends", "Friends", "⚭"], ["/profile", "Me", "☺"]];
export default function Nav() {
  const u = useMe(), path = usePathname(), pts = usePoints(!!u), calm = useCalm();
  const { list: notifs } = useNotifications(!!u);
  const unread = unreadCount(notifs, notifyPrefsOf(u));
  const on = (h) => path === h || (h !== "/" && path.startsWith(h + "/"));
  return (
    <>
      <header className="topbar">
        <div className="bar">
          <Link className="logo" href="/">
            <span className="logo-env" aria-hidden="true">✉️</span>
            <span>Found <b>letters</b></span>
          </Link>
          <nav className="menu" aria-label="Main">
            {WEB.map(([href, label]) => (
              <Link key={href} href={href} className={"mi" + (on(href) ? " on" : "")}>
                {on(href) && (calm ? <span className="pillbg" /> : <motion.span layoutId="nav-pill" className="pillbg" transition={{ type: "spring", stiffness: 500, damping: 36 }} />)}
                <span className="mi-l">{label}</span>
              </Link>
            ))}
            {u && (
              <Link href="/post-office" className="stamps" title="Stamps and Gold Stamps">
                <span>◎ <b>{pts ? pts.points : "·"}</b></span>
                <span>✦ <b>{pts ? pts.gold : "·"}</b></span>
              </Link>
            )}
            {u && (
              <Link href="/notifications" className={"bell" + (on("/notifications") ? " on" : "")}
                aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} title="Notifications">
                <span aria-hidden="true">🔔</span>
                {unread > 0 && <span className="bell-badge" aria-hidden="true">{badgeLabel(unread)}</span>}
              </Link>
            )}
            {!u && <Link className="mi" href="/login"><span className="mi-l">Log in</span></Link>}
            {!u && <Link className="btn sm" href="/signup">Sign up</Link>}
            {u && <Link className="mepill" href="/profile"><span className="av">{u.emoji}</span><span className="mepill-n">{u.pen}</span></Link>}
          </nav>
        </div>
      </header>
      {(
        <nav className="dock" aria-label="Quick links">
          {DOCK.map(([href, label, icon]) => (
            <Link key={href} href={href} className={"dk" + (on(href) ? " on" : "")}>
              {on(href) && (calm ? <span className="dkbg" /> : <motion.span layoutId="dock-bg" className="dkbg" transition={{ type: "spring", stiffness: 500, damping: 36 }} />)}
              <span className="dk-i">{icon}</span><span className="dk-l">{label}</span>
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
