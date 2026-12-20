// Friend search, requests and friend list for the Firebase edition.
// Public names and icons live in `profiles/{uid}`. Requests live in `friendships/{requester}_{addressee}`.
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, limit } from "firebase/firestore";
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });
const E = (m, s = 400) => J({ error: m }, s);
export async function friendsFirebase(db, u, action, b, term) {
  if (!u) return E("Please log in.", 401);
  const me = u.uid, fr = collection(db, "friendships");
  if (!action) {
    const [out, inc] = await Promise.all([getDocs(query(fr, where("requester", "==", me))), getDocs(query(fr, where("addressee", "==", me)))]);
    const rows = [...out.docs.map((d) => d.data()), ...inc.docs.map((d) => d.data())].map((r) => ({ ...r, other: r.requester === me ? r.addressee : r.requester }));
    const seen = new Map(); rows.forEach((r) => seen.set(r.other, r));
    const relOf = (id) => { const r = seen.get(id); return !r ? "none" : r.status === "accepted" ? "friend" : r.requester === me ? "outgoing" : "incoming"; };
    const profile = async (id) => { const s = await getDoc(doc(db, "profiles", id)); const d = s.data() || {}; return { id, pen: d.pen || "someone", emoji: d.emoji || "🙂" }; };
    const friends = await Promise.all([...seen.values()].filter((r) => r.status === "accepted").map((r) => profile(r.other)));
    const incoming = await Promise.all([...seen.values()].filter((r) => r.status === "pending" && r.addressee === me).map((r) => profile(r.other)));
    const outgoing = await Promise.all([...seen.values()].filter((r) => r.status === "pending" && r.requester === me).map((r) => profile(r.other)));
    let results = [];
    const t = (term || "").trim().toLowerCase();
    if (t.length >= 2) {
      const s = await getDocs(query(collection(db, "profiles"), where("penLower", ">=", t), where("penLower", "<=", t + "\uf8ff"), limit(11)));
      results = s.docs.filter((d) => d.id !== me).slice(0, 10).map((d) => ({ id: d.id, pen: d.data().pen, emoji: d.data().emoji, rel: relOf(d.id) }));
    }
    return J({ friends, incoming, outgoing, results });
  }
  const id = String(b.id || "");
  if (!id || id === me) return E("Pick someone else.");
  if (action === "request") {
    const [a, c] = await Promise.all([getDoc(doc(fr, `${me}_${id}`)), getDoc(doc(fr, `${id}_${me}`))]);
    if (a.exists() || c.exists()) return E("You're already connected or a request is pending.", 409);
    try { await setDoc(doc(fr, `${me}_${id}`), { requester: me, addressee: id, status: "pending", createdAt: Date.now() }); }
    catch { return E("Couldn't send the request.", 403); }
    return J({ ok: 1 });
  }
  if (action === "accept") {
    try { await updateDoc(doc(fr, `${id}_${me}`), { status: "accepted" }); } catch { return E("That request is gone.", 404); }
    return J({ ok: 1 });
  }
  if (action === "decline") {
    try { await deleteDoc(doc(fr, `${id}_${me}`)); } catch {}
    return J({ ok: 1 });
  }
  if (action === "remove") {
    for (const fid of [`${me}_${id}`, `${id}_${me}`]) { const s = await getDoc(doc(fr, fid)); if (s.exists()) await deleteDoc(doc(fr, fid)).catch(() => {}); }
    return J({ ok: 1 });
  }
  return E("Not found", 404);
}
