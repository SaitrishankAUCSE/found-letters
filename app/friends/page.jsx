"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import useMe from "@/components/useMe";
const act = (a, id) => fetch(`/api/friends/${a}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) })
  .then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) }));
function Person({ p, children }) {
  return (
    <motion.div layout className="friend-row" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <span className="fr-av">{p.emoji}</span>
      <span className="fr-name">{p.pen}</span>
      <span className="fr-actions">{children}</span>
    </motion.div>
  );
}
export default function Friends() {
  const u = useMe();
  const [q, setQ] = useState(""), [data, setData] = useState({ friends: [], incoming: [], outgoing: [], results: [], canRequestToday: true }), [note, setNote] = useState(""), [searching, setSearching] = useState(false), [searched, setSearched] = useState(""), [loaded, setLoaded] = useState(false), [searchErr, setSearchErr] = useState(false);
  const seq = useRef(0);
  const load = useCallback((term = "") => {
    const my = ++seq.current;
    if (term) setSearching(true);
    return fetch("/api/friends" + (term ? `?q=${encodeURIComponent(term)}` : ""))
      .then(async (r) => { const d = await r.json().catch(() => ({})); if (my !== seq.current) return; if (!r.ok) { setSearchErr(true); setSearched(term); setNote(d.error || "Search couldn't load. Please try again."); return; } setSearchErr(false); setData(d); setSearched(term); })
      .catch(() => { if (my === seq.current) { setSearchErr(true); setSearched(term); setNote("Search couldn't load. Check your connection and try again."); } })
      .finally(() => { if (my === seq.current) { setSearching(false); setLoaded(true); } });
  }, []);
  useEffect(() => { if (u) load(); }, [u, load]);
  useEffect(() => { if (!u) return; const t = setTimeout(() => load(q.trim()), 250); return () => clearTimeout(t); }, [q, u, load]);
  const block = async (p) => {
    if (!window.confirm(`Block ${p.pen}? They won't be able to message you or send requests, and won't be told. Undo anytime in Settings → Safety.`)) return;
    const r = await fetch("/api/safety", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "block-friend", id: p.id, label: p.pen }) })
      .then(async (x) => ({ ok: x.ok, data: await x.json().catch(() => ({})) })).catch(() => ({ ok: false, data: {} }));
    setNote(r.ok ? `Blocked ${p.pen}. Undo anytime in Settings → Safety.` : r.data.error || "Couldn't block just now. Please try again.");
    load(q.trim());
  };
  const go = async (a, id, msg) => {
    if (a === "request" && data.canRequestToday === false) { setNote("Daily limit reached — you've used today's 1 friend request. Try again tomorrow."); return; }
    const r = await act(a, id);
    setNote(r.ok ? msg : r.data.error || "Something went wrong.");
    load(q.trim());
  };
  if (u === undefined) return (<div className="wrap" aria-busy="true" aria-label="Loading friends"><div className="panel skeleton skeleton-block" /></div>);
  const term = q.trim(), pending = term.length >= 2 && (searching || searched !== term);
  if (u === null) return (<div className="wrap"><div className="panel" style={{ maxWidth: 440, margin: "40px auto" }}><h2>Log in to find friends</h2><Link className="btn" href="/login">Log in</Link></div></div>);
  return (
    <div className="wrap">
      <motion.section className="fr-hero" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <span className="eyebrow">Find your people</span>
        <h1>Friends</h1>
        <p className="sub">Search by pen name, send a request (1 per day), and chat securely once accepted.</p>
        <div className="row" style={{ alignItems: "center", marginTop: 8 }}>
          <span className={"pill-static small" + (data.canRequestToday === false ? " warn" : "")}>
            {data.canRequestToday === false ? "Daily limit reached (0/1 request left today)" : "Daily limit: 1 friend request left today"}
          </span>
        </div>
        <input className="fr-search" placeholder="Search a pen name (2+ letters)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search pen names" />
      </motion.section>
      {note && <p className="po-note toast" role="status">{note}</p>}

      {q.trim().length >= 2 && (
        <section className="panel">
          <h2>Results</h2>
          {pending && <p className="sub" aria-live="polite">Searching…</p>}
          {!pending && !searchErr && searched === term && !data.results.length && <p className="sub">No one found with that pen name. Check the exact spelling — capitals don&apos;t matter, and you can search the first few letters.</p>}
          {!pending && searched === term && data.results.some((p) => p.rel === "self") && <p className="sub">That&apos;s you — search someone else&apos;s pen name to add them.</p>}
          {!pending && searched === term && data.results.map((p) => (
            <Person key={p.id} p={p}>
              {p.rel === "none" && (
                <button className="btn sm" onClick={() => go("request", p.id, "Request sent.")}>
                  {data.canRequestToday === false ? "Limit reached" : "Add friend"}
                </button>
              )}
              {p.rel === "outgoing" && <button className="btn sm ghost" onClick={() => go("remove", p.id, "Request cancelled.")}>Cancel request</button>}
              {p.rel === "incoming" && <><button className="btn sm" onClick={() => go("accept", p.id, "You're now friends.")}>Accept</button><button className="btn sm ghost" onClick={() => go("decline", p.id, "Request declined.")}>Decline</button></>}
              {p.rel === "friend" && <Link className="btn sm" href={`/chat?with=${encodeURIComponent(p.id)}`}>Chat</Link>}
              {p.rel === "self" && <span className="pill-static small">You</span>}
            </Person>
          ))}
        </section>
      )}

      <section className="panel">
        <h2>Requests {data.incoming.length ? <span className="count-badge">{data.incoming.length}</span> : null}</h2>
        {!loaded ? <p className="sub" aria-live="polite">Loading…</p> : !data.incoming.length && <p className="sub">No new requests.</p>}
        {data.incoming.map((p) => (
          <Person key={p.id} p={p}>
            <button className="btn sm" onClick={() => go("accept", p.id, "You're now friends.")}>Accept</button>
            <button className="btn sm ghost" onClick={() => go("decline", p.id, "Request declined.")}>Decline</button>
          </Person>
        ))}
        {data.outgoing.length > 0 && <p className="sub" style={{ marginTop: 14 }}>Sent: {data.outgoing.map((p) => p.pen).join(", ")}</p>}
      </section>

      <section className="panel">
        <h2>Your friends</h2>
        {!loaded ? <p className="sub" aria-live="polite">Loading…</p> : !data.friends.length && <p className="sub">No friends yet. Search above, or <Link href="/sky"><u>catch a letter</u></Link> and keep someone you like.</p>}
        {data.friends.map((p) => (
          <Person key={p.id} p={p}>
            <Link className="btn sm" href={`/chat?with=${encodeURIComponent(p.id)}`}>Chat</Link>
            <button className="btn sm ghost" onClick={() => go("remove", p.id, "Friend removed.")}>Remove</button>
            <button className="btn sm ghost" onClick={() => block(p)}>Block</button>
          </Person>
        ))}
      </section>
    </div>
  );
}
