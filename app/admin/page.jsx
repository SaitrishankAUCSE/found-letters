"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import useMe from "@/components/useMe";
export default function Admin() {
  const u = useMe(), router = useRouter();
  const [d, setD] = useState(null);
  const load = useCallback(() => fetch("/api/admin").then((r) => (r.ok ? r.json() : null)).then(setD), []);
  useEffect(() => { if (u === null) router.replace("/login"); else if (u && u.admin) load(); }, [u, router, load]);
  const act = async (id, action) => { await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action }) }); load(); };
  if (!u) return null;
  if (!u.admin) return <div className="wrap"><div className="panel">Only the site admin can see this page.</div></div>;
  return (
    <div className="wrap" style={{ maxWidth: 760 }}>
      <h2>Admin</h2>
      {d && <div className="stat3">{[["users", "People"], ["letters", "Live letters"], ["messages", "Messages"]].map(([k, l]) => (<div className="panel" key={k}><b>{d.stats[k]}</b><span className="sub">{l}</span></div>))}</div>}
      <h2>Reported letters</h2>
      {d && !d.letters.length && <div className="panel sub">No reports. The sky is calm.</div>}
      {(d?.letters || []).map((l) => (
        <motion.div key={l.id} layout className="panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <p className="sub">{l.reports} report{l.reports > 1 ? "s" : ""}{l.removed ? " · removed" : ""}</p><div className="quote">{l.body}</div>
          <div className="row">
            {l.removed ? <button className="btn ghost" onClick={() => act(l.id, "restore")}>Restore</button> : <button className="btn" onClick={() => act(l.id, "remove")}>Remove letter</button>}
            <button className="btn ghost" onClick={() => act(l.id, "dismiss")}>Dismiss reports</button>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
