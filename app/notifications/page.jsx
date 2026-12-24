"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import useMe from "@/components/useMe";
import useCalm from "@/components/useCalm";
import useNotifications, { markAllNotificationsRead, markNotificationRead, refreshNotifications } from "@/components/useNotifications";
import { notifCopy, notifHref, notifyPrefsOf, relativeTime, sortNotifications } from "@/lib/notifications";

export default function Notifications() {
  const u = useMe(), router = useRouter(), calm = useCalm();
  const { list, error } = useNotifications(!!u);
  const [msg, setMsg] = useState("");
  useEffect(() => { if (u === null) router.replace("/login"); }, [u, router]);

  const prefs = notifyPrefsOf(u);
  const items = sortNotifications(list, prefs);
  const unread = items.filter((n) => !n.readAt).length;
  const hidden = (list || []).length - items.length;

  const markAll = async () => {
    const r = await markAllNotificationsRead();
    setMsg(r.ok ? "All caught up." : (r.data?.error || "Couldn't mark them read. Please try again."));
  };

  return (
    <div className="wrap" style={{ maxWidth: 640 }}>
      <div className="notif-head">
        <div>
          <h2>Notifications</h2>
          <p className="sub">Catches, replies and keeps — still anonymous until you both say yes.</p>
        </div>
        {unread > 0 && <button type="button" className="btn ghost sm" onClick={markAll}>Mark all read</button>}
      </div>
      {msg && <p className="sub" role="status">{msg}</p>}
      {list === null && !error && (
        <div aria-busy="true" aria-label="Loading notifications">
          {[0, 1, 2].map((i) => <div key={i} className="panel skeleton skeleton-block" />)}
        </div>
      )}
      {error && list !== null && !items.length && (
        <div className="panel">
          <p className="sub" role="alert">{error}</p>
          <div className="row">
            <button type="button" className="btn ghost sm" onClick={refreshNotifications}>Try again</button>
            <Link className="btn sm" href="/sky">Catch a letter</Link>
          </div>
        </div>
      )}
      {list !== null && !error && !items.length && (
        <div className="panel">
          <p>Nothing here yet. 🔔</p>
          <p className="sub">When someone catches your letter, writes back, or wants to keep you, it lands here.</p>
          <div className="row">
            <Link className="btn sm" href="/sky">Catch a letter</Link>
            <Link className="btn ghost sm" href="/write">Write one</Link>
          </div>
        </div>
      )}
      <div className="notif-list">
        {items.map((n, i) => {
          const c = notifCopy(n.type);
          return (
            <motion.div key={n.id} initial={calm ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 6) * 0.03, duration: 0.18 }}>
              <Link href={notifHref(n)} className={"notif-item" + (n.readAt ? "" : " unread")}
                onClick={() => { if (!n.readAt) markNotificationRead(n.id); }}>
                <span className="notif-icon" aria-hidden="true">{c.icon}</span>
                <span className="notif-text">
                  <strong>{c.title}</strong>
                  <span className="sub">{c.body}</span>
                </span>
                <span className="notif-when">
                  {!n.readAt && <span className="notif-dot" aria-label="Unread" />}
                  <time dateTime={new Date(n.createdAt).toISOString()}>{relativeTime(n.createdAt)}</time>
                </span>
              </Link>
            </motion.div>
          );
        })}
      </div>
      {hidden > 0 && <p className="sub">{hidden} hidden by your <Link href="/settings"><u>notification settings</u></Link>.</p>}
      {items.length > 0 && <p className="sub">Choose what lands here in <Link href="/settings"><u>Settings</u></Link>.</p>}
    </div>
  );
}
