"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
            <span className="logo-env" aria-hidden="true">✉️</span>
            <span>Found <b>letters</b></span>
          </Link>
          <nav className="menu" aria-label="Main">
            {(u ? WEB : [["/sky", "The sky"]]).map(([href, label]) => (
              <Link key={href} href={href} className={"mi" + (on(href) ? " on" : "")}>
                {on(href) && <span className="pillbg" />}
                <span className="mi-l">{label}</span>
              </Link>
            ))}
            {u && (
              <Link href="/post-office" className="stamps" title="Stamps and Gold Stamps">
                <span>◎ <b>{pts ? pts.points : "·"}</b></span>
                <span>✦ <b>{pts ? pts.gold : "·"}</b></span>
              </Link>
            )}
            {u === undefined && <span className="nav-skeleton skeleton" aria-hidden="true" />}
            {u === null && <Link className="mi" href="/login"><span className="mi-l">Log in</span></Link>}
            {u === null && <Link className="btn sm" href="/signup">Sign up</Link>}
            {u && <Link className="mepill" href="/profile"><span className="av">{u.emoji}</span><span className="mepill-n">{u.pen}</span></Link>}
          </nav>
        </div>
      </header>
      {(
        <nav className="dock" aria-label="Quick links">
          {(u ? DOCK : u === null ? GUEST_DOCK : [["/sky", "Sky", "✉"]]).map(([href, label, icon]) => (
            <Link key={href} href={href} className={"dk" + (on(href) ? " on" : "")}>
              {on(href) && <span className="dkbg" />}
              <span className="dk-i">{icon}</span><span className="dk-l">{label}</span>
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
