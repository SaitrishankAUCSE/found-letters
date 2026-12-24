"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import useMe from "@/components/useMe";
import { checkChatText } from "@/lib/rules";
import BlockConfirm from "@/components/BlockConfirm";

const fmtTime = (ms) => {
  if (!ms) return "";
  const d = new Date(ms);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const READ_KEY = "fl_chat_read_v1";
const getReadMap = () => {
  try { return JSON.parse(localStorage.getItem(READ_KEY) || "{}"); } catch { return {}; }
};
const markRead = (chatId, at = Date.now()) => {
  if (!chatId) return;
  try {
    const m = getReadMap();
    m[chatId] = Math.max(m[chatId] || 0, at);
    localStorage.setItem(READ_KEY, JSON.stringify(m));
  } catch {}
};

export default function ChatPage() {
  const u = useMe();
  const [threads, setThreads] = useState([]);
  const [letterThreads, setLetterThreads] = useState([]);
  const [readMap, setReadMap] = useState({});
  const [activeId, setActiveId] = useState("");
  const [partner, setPartner] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [blocking, setBlocking] = useState(false), [blockBusy, setBlockBusy] = useState(false), [note, setNote] = useState("");
  const endRef = useRef(null), inputRef = useRef(null);

  const loadThreads = useCallback(() => {
    return fetch("/api/chat")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.threads) setThreads(d.threads); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!u) return;
    setReadMap(getReadMap());
    loadThreads();
    fetch("/api/mine").then((r) => r.ok ? r.json() : null).then((d) => { if (d?.letters) setLetterThreads(d.letters.filter((l) => l.status !== "open")); }).catch(() => {});
    const w = new URLSearchParams(window.location.search).get("with") || "";
    if (w) setActiveId(w);
  }, [u, loadThreads]);

  useEffect(() => {
    if (!u || !activeId) { setPartner(null); setMessages([]); return; }
    let cancelled = false;
    setLoading(true);
    setErr("");
    fetch(`/api/chat?with=${encodeURIComponent(activeId)}`)
      .then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) }))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok) { setErr(data.error || "Couldn't open this chat."); setPartner(null); setMessages([]); return; }
        setPartner(data.partner);
        setMessages(data.messages || []);
        if (data.chatId) { markRead(data.chatId, Date.now()); setReadMap(getReadMap()); }
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    let unsub = null;
    if (typeof window !== "undefined" && typeof window.__flSubscribeChat === "function") {
      unsub = window.__flSubscribeChat(activeId, (live) => {
        if (!cancelled) {
          setMessages(live);
          const t = threads.find((x) => String(x.id) === String(activeId));
          if (t?.chatId) { markRead(t.chatId, Date.now()); setReadMap(getReadMap()); }
        }
      });
    }
    return () => {
      cancelled = true;
      if (typeof unsub === "function") unsub();
    };
  }, [u, activeId]); // eslint-disable-line

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const openChat = (id) => {
    const t = threads.find((x) => String(x.id) === String(id));
    if (t?.chatId) { markRead(t.chatId, Date.now()); setReadMap(getReadMap()); }
    setActiveId(String(id));
    window.history.replaceState({}, "", `/chat?with=${encodeURIComponent(id)}`);
  };

  const removeFriend = async () => {
    if (!activeId || !window.confirm("Remove this friend and close your chat? They will no longer be able to message you.")) return;
    await fetch("/api/friends/remove", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: activeId }) });
    setActiveId("");
    setPartner(null);
    setMessages([]);
    window.history.replaceState({}, "", "/chat");
    loadThreads();
  };

  const blockFriend = async () => {
    if (!activeId || blockBusy) return;
    setBlockBusy(true);
    try {
      const r = await fetch("/api/safety", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "block-friend", id: activeId, label: partner?.pen || "" }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(d.error || "Couldn't block just now. Please try again."); return; }
      setBlocking(false); setActiveId(""); setPartner(null); setMessages([]);
      window.history.replaceState({}, "", "/chat");
      setNote("Blocked. This chat is closed — undo anytime in Settings → Safety.");
      loadThreads();
    } catch { setErr("Couldn't block just now. Please try again."); } finally { setBlockBusy(false); }
  };

  const backToList = () => {
    setActiveId("");
    window.history.replaceState({}, "", "/chat");
    loadThreads();
  };

  const send = async (e) => {
    e?.preventDefault();
    if (!activeId || sending) return;
    const localErr = checkChatText(text);
    if (localErr) { setErr(localErr); inputRef.current?.focus(); return; }
    setErr("");
    setSending(true);
    const draft = text.trim();
    setText("");
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ with: activeId, body: draft }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setText(draft);
        setErr(d.error || "Couldn't send message.");
        return;
      }
      if (typeof window === "undefined" || typeof window.__flSubscribeChat !== "function") {
        setMessages((prev) => [...prev, { id: String(d.at || Date.now()), mine: true, body: draft, at: d.at || Date.now() }]);
      }
      loadThreads();
    } catch {
      setText(draft);
      setErr("Couldn't send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  if (u === undefined) return (<div className="wrap" aria-busy="true" aria-label="Loading chat"><div className="panel skeleton skeleton-block" /></div>);
  if (u === null) {
    return (
      <div className="wrap">
        <div className="panel" style={{ maxWidth: 440, margin: "40px auto" }}>
          <h2>Log in to chat</h2>
          <p className="sub">Private, friend-only chat. Only accepted friends can read or send messages.</p>
          <Link className="btn" href="/login">Log in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap">
      <motion.section className="fr-hero" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <span className="eyebrow">Private messages</span>
        <h1>Chat</h1>
        <p className="sub">Secured by friend-only rules: only you and your accepted friend can read or append messages. Messages cannot be edited or deleted by others.</p>
      </motion.section>

      {note && <p className="toast" role="status">{note}</p>}
      <div className={"chat-shell" + (activeId ? " has-active" : "")}>
        <aside className="panel chat-list">
          <div className="chat-list-head">
            <strong>Your friends</strong>
            <Link href="/friends" className="btn sm ghost">+ Add (1/day)</Link>
          </div>
          {letterThreads.length > 0 && (<>
            <strong style={{ display: "block", marginTop: 12 }}>Letter threads</strong>
            {letterThreads.map((t) => (
              <Link key={t.id} href={"/mine?thread=" + encodeURIComponent(t.id)} className="chat-item" style={{ textDecoration: "none" }}>
                <span className="fr-av">✉️</span>
                <span className="chat-item-meta"><b>{t.partner ? t.partner.pen : "Anonymous letter"}</b>
                <small>{t.msgs?.length ? t.msgs[t.msgs.length - 1].body : t.body}</small></span>
              </Link>
            ))}
          </>)}
          {!threads.length && (
            <p className="sub small" style={{ marginTop: 12 }}>
              No friends yet. Send a friend request (1 per day) on <Link href="/friends"><u>Friends</u></Link>.
            </p>
          )}
          {threads.map((t) => {
            const unread = !t.lastMine && t.lastAt > (readMap[t.chatId] || 0) && String(t.id) !== String(activeId);
            return (
              <button
                key={t.id}
                type="button"
                className={"chat-item" + (String(t.id) === String(activeId) ? " on" : "")}
                onClick={() => openChat(t.id)}
              >
                <span className="fr-av">{t.emoji}</span>
                <span className="chat-item-meta">
                  <b>{t.pen}{unread && <span className="chat-unread" aria-label="Unread message" />}</b>
                  <small>{t.lastMessage ? (t.lastMine ? "You: " : "") + t.lastMessage : "Say hello"}</small>
                </span>
                {t.lastAt > 0 && <span className="chat-time">{fmtTime(t.lastAt)}</span>}
              </button>
            );
          })}
        </aside>

        <section className="panel chat-pane">
          {!activeId ? (
            <div className="chat-empty">
              <div style={{ fontSize: "2.2rem" }}>✉️</div>
              <h3>Select a friend to start chatting</h3>
              <p className="sub small">Only accepted friends appear here. You can send 1 friend request per day from the Friends page.</p>
            </div>
          ) : (
            <>
              <div className="chat-pane-head">
                <button type="button" className="btn sm ghost chat-back" onClick={backToList}>← Back</button>
                {partner && (
                  <div className="chat-partner" style={{ flex: 1 }}>
                    <span className="fr-av">{partner.emoji}</span>
                    <div>
                      <strong>{partner.pen}</strong>
                      <div className="chat-sec">Private · Friends only</div>
                    </div>
                  </div>
                )}
                {partner && <button type="button" className="btn sm ghost" onClick={() => { setBlocking(true); setErr(""); }}>Block</button>}
                {partner && <button type="button" className="btn sm ghost" onClick={removeFriend}>Remove</button>}
              </div>

              {blocking && partner && (
                <BlockConfirm who={partner.pen} busy={blockBusy} err={err}
                  onCancel={() => { setBlocking(false); setErr(""); }} onConfirm={blockFriend} />
              )}
              <div className="chat-scroll">
                {loading && !messages.length && <p className="sub small">Loading messages…</p>}
                {!loading && !messages.length && !err && (
                  <p className="sub small" style={{ textAlign: "center", marginTop: 32 }}>
                    No messages yet. Say hello to {partner?.pen || "your friend"}.
                  </p>
                )}
                {messages.map((m) => (
                  <div key={m.id} className={"msg" + (m.mine ? " me" : "")}>
                    <div>{m.body}</div>
                    <div className="msg-t">{fmtTime(m.at)}</div>
                  </div>
                ))}
                <div ref={endRef} />
              </div>

              {err && <p className="err" style={{ margin: "6px 0" }}>{err}</p>}
              <form className="chat-form" onSubmit={send}>
                <input
                  ref={inputRef}
                  value={text}
                  onChange={(e) => { setText(e.target.value); if (err) setErr(""); }}
                  maxLength={1000}
                  placeholder="Write a message..."
                  aria-label="Message"
                />
                <button className="btn sm" type="submit" disabled={sending}>
                  {sending ? "Sending…" : "Send"}
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
