// Firebase backend for Found Letters.
// The UI calls fetch("/api/..."). This module answers those calls with Firebase Auth + Firestore
// straight from the browser. Real security comes from firestore.rules, not from this file.
import { initializeApp, getApps } from "firebase/app";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendEmailVerification, sendPasswordResetEmail, confirmPasswordReset, applyActionCode, deleteUser } from "firebase/auth";
import { getFirestore, collection, collectionGroup, doc, getDoc, getDocs, addDoc, setDoc, updateDoc, writeBatch, query, where, orderBy, limit, increment, getCountFromServer, onSnapshot } from "firebase/firestore";
import { checkText, BAD, TAGS, EMOJI } from "./rules";
import { postOfficeFirebase, placeGoldFirebase } from "./firebasePostOffice";
import { friendsFirebase } from "./firebaseFriends";
import { chatFirebase, subscribeChatFirebase } from "./firebaseChat";

const cfg = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY, authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const app = getApps()[0] || initializeApp(cfg), auth = getAuth(app), db = getFirestore(app);
const ready = new Promise((res) => { const off = onAuthStateChanged(auth, () => { off(); res(); }); });
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });
const E = (m, s = 400) => J({ error: m }, s);
const words = (t) => new Set(t.toLowerCase().match(/[a-z]{5,}/g) || []);
const WEEK = 7 * 864e5;
let profCache = { uid: null, data: null };
const clearProfCache = () => { profCache = { uid: null, data: null }; };
const profile = async (u) => {
  if (profCache.uid === u.uid && profCache.data) return profCache.data;
  const s = await getDoc(doc(db, "users", u.uid));
  const data = s.exists() ? s.data() : null;
  if (data) profCache = { uid: u.uid, data };
  return data;
};
const lref = (id) => doc(db, "letters", id);
const msgsOf = async (id) => (await getDocs(query(collection(db, "letters", id, "messages"), orderBy("createdAt")))).docs.map((d) => d.data());

async function handle(url, b) {
  await ready;
  const [path, qs] = url.split("?"), p = path.replace(/^\/api\//, "").split("/"), u = auth.currentUser, post = b.__method === "POST";
  if (p[0] === "friends") return friendsFirebase(db, u, p[1], b, new URLSearchParams(qs || "").get("q"));
  if (p[0] === "chat") return chatFirebase(db, u, b, new URLSearchParams(qs || "").get("with"));
  if (p[0] === "post-office") return postOfficeFirebase(db, u, p[1], b);
  if (p[0] === "letters" && p[2] === "gold") return placeGoldFirebase(db, u, p[1]);
  if (p[0] === "me") {
    if (!u) return J({ user: null });
    const pr = await profile(u).catch(() => null);
    return pr ? J({ user: { pen: pr.pen, emoji: pr.emoji, verified: u.emailVerified } }) : J({ user: null });
  }
  if (p[0] === "auth") {
    const a = p[1];
    if (a === "logout") { clearProfCache(); await signOut(auth); return J({ ok: 1 }); }
    if (a === "profile") {
      if (!u) return E("Please log in.", 401);
      if (!EMOJI.includes(b.emoji)) return E("Pick an icon.");
      await updateDoc(doc(db, "users", u.uid), { emoji: b.emoji });
      await updateDoc(doc(db, "profiles", u.uid), { emoji: b.emoji }).catch(() => {});
      if (profCache.uid === u.uid && profCache.data) profCache.data = { ...profCache.data, emoji: b.emoji };
      return J({ ok: 1 });
    }
    if (a === "reset") { try { await confirmPasswordReset(auth, b.token, b.password); return J({ ok: 1 }); } catch { return E("That link has expired."); } }
    if (a === "verify") { try { await applyActionCode(auth, b.token); await auth.currentUser?.reload(); return J({ ok: 1 }); } catch { return E("That link has expired."); } }
    if (a === "resend") { if (!u) return E("Please log in.", 401); await sendEmailVerification(u).catch(() => {}); return J({ ok: 1 }); }
    if (a === "delete") {
      if (!u) return E("Please log in.", 401);
      try {
        const mine = await getDocs(query(collection(db, "letters"), where("author", "==", u.uid))), bt = writeBatch(db);
        mine.docs.forEach((d) => bt.update(d.ref, { removed: true }));
        const pr = await profile(u); if (pr) bt.delete(doc(db, "pens", pr.penLower));
        bt.delete(doc(db, "profiles", u.uid)); bt.delete(doc(db, "users", u.uid)); await bt.commit(); await deleteUser(u); return J({ ok: 1 });
      } catch { return E("For safety, please log out, log in again, then delete your account."); }
    }
    const email = String(b.email || "").trim().toLowerCase(), pass = String(b.password || "");
    if (!/^\S+@\S+\.\S+$/.test(email)) return E("Enter a valid email.");
    if (a === "forgot") { await sendPasswordResetEmail(auth, email).catch(() => {}); return J({ ok: 1 }); }
    if (a === "login") { try { clearProfCache(); await signInWithEmailAndPassword(auth, email, pass); return J({ ok: 1 }); } catch { return E("Wrong email or password.", 401); } }
    if (a === "signup") {
      const pen = String(b.pen || "").trim();
      if (!/^[A-Za-z0-9_]{3,16}$/.test(pen)) return E("Pen name: 3 to 16 letters, numbers or underscores.");
      if (BAD.some((w) => pen.toLowerCase().includes(w))) return E("Please pick a friendlier name.");
      if (pass.length < 8) return E("Password needs at least 8 characters.");
      let cred;
      try { cred = await createUserWithEmailAndPassword(auth, email, pass); }
      catch (e) { return e.code === "auth/email-already-in-use" ? E("That email or pen name is taken.", 409) : E("Couldn't sign up.", 500); }
      try {
        const lower = pen.toLowerCase(), bt = writeBatch(db);
        bt.set(doc(db, "pens", lower), { uid: cred.user.uid });
        bt.set(doc(db, "profiles", cred.user.uid), { pen, penLower: lower, emoji: EMOJI.includes(b.emoji) ? b.emoji : EMOJI[0] });
        bt.set(doc(db, "users", cred.user.uid), { pen, penLower: lower, emoji: EMOJI.includes(b.emoji) ? b.emoji : EMOJI[0], createdAt: Date.now() });
        await bt.commit();
      } catch { await deleteUser(cred.user).catch(() => {}); return E("That pen name is taken.", 409); }
      sendEmailVerification(cred.user).catch(() => {});
      return J({ ok: 1 });
    }
  }
  if (p[0] === "letters" && p.length === 1) {
    if (post) {
      if (!u) return E("Please log in.", 401);
      const e = checkText(b.body) || (TAGS.includes(b.tag) ? "" : "Pick a mood."); if (e) return E(e);
      const today = await getDocs(query(collection(db, "letters"), where("author", "==", u.uid), where("createdAt", ">", Date.now() - 864e5)));
      if (today.size >= 3) return E("That's three letters today. Come back tomorrow.", 429);
      try {
        const ref = await addDoc(collection(db, "letters"), { author: u.uid, body: b.body.trim(), tag: b.tag, createdAt: Date.now(), claimer: null, keepA: false, keepC: false, removed: false, evergreen: false, reportCount: 0 });
        if (b.gold === true) {
          const gr = await placeGoldFirebase(db, u, ref.id);
          if (!gr.ok) return gr;
        }
        return J({ ok: 1, id: ref.id });
      } catch { return E("Couldn't send your letter. Please try again."); }
    }
    const tag = new URLSearchParams(qs || "").get("tag"), tagN = {}, mine = new Set();
    let snap;
    try {
      const openQ = getDocs(query(collection(db, "letters"), where("claimer", "==", null), where("removed", "==", false), orderBy("createdAt", "desc"), limit(120)));
      if (u) {
        const [s, x, y] = await Promise.all([openQ, getDocs(query(collection(db, "letters"), where("author", "==", u.uid))), getDocs(query(collection(db, "letters"), where("claimer", "==", u.uid)))]);
        snap = s;
        [...x.docs, ...y.docs].forEach((d) => { const l = d.data(); tagN[l.tag] = (tagN[l.tag] || 0) + 1; words(l.body).forEach((w) => mine.add(w)); });
      } else {
        snap = await openQ;
      }
    } catch (err) { console.error(err); return J({ letters: [] }); }
    const letters = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .filter((l) => !l.evergreen && l.author !== "wallkeeper" && Date.now() - l.createdAt < WEEK && (l.reportCount || 0) < 3 && (!TAGS.includes(tag) || l.tag === tag))
      .map((l) => { const own = !!u && l.author === u.uid; let score = (tagN[l.tag] || 0) * 2; words(l.body).forEach((w) => { if (mine.has(w)) score++; });
        return { id: l.id, body: l.body, tag: l.tag, at: l.createdAt, mine: own, gold: !!l.gold && (l.goldUntil || 0) > Date.now(), goldUntil: l.goldUntil || 0, score: own ? 0 : score }; })
      .sort((x, y) => (y.gold ? 1 : 0) - (x.gold ? 1 : 0) || y.at - x.at);
    return J({ letters });
  }
  if (p[0] === "letters" && p.length === 3) {
    if (!u) return E("Please log in.", 401);
    const a = p[2], id = p[1], ref = lref(id);
    let l; try { const s = await getDoc(ref); l = s.exists() ? s.data() : null; } catch { return a === "claim" ? E("Someone found this one first.", 409) : E("That letter is gone.", 404); }
    if (!l || l.removed) return E("That letter is gone.", 404);
    if (a === "report") {
      try { const bt = writeBatch(db); bt.set(doc(db, "letters", id, "reports", u.uid), { at: Date.now() }); bt.update(ref, { reportCount: increment(1) }); await bt.commit(); } catch {}
      return J({ ok: 1 });
    }
    if (a === "claim") {
      if (l.author === u.uid) return E("That's your own letter."); const e = checkText(b.body); if (e) return E(e);
      if (l.claimer) return E("Someone found this one first.", 409);
      try { const bt = writeBatch(db); bt.update(ref, { claimer: u.uid }); bt.set(doc(collection(ref, "messages")), { sender: u.uid, body: b.body.trim(), createdAt: Date.now() }); await bt.commit(); return J({ ok: 1 }); }
      catch { return E("Someone found this one first.", 409); }
    }
    if (a === "remove") {
      if (l.author !== u.uid || l.claimer) return E("You can only take down unclaimed letters of your own.", 403);
      await updateDoc(ref, { removed: true }); return J({ ok: 1 });
    }
    if (l.author !== u.uid && l.claimer !== u.uid) return E("That's not your thread.", 403);
    const ms = await msgsOf(id), kept = l.keepA && l.keepC, mineN = ms.filter((m) => m.sender === u.uid).length, last = ms[ms.length - 1];
    if (a === "message") {
      const e = checkText(b.body); if (e) return E(e);
      if (!last || last.sender === u.uid) return E("Wait for their reply.");
      if (!kept && mineN >= 3) return E("This thread is closed. Keep each other to carry on.");
      await addDoc(collection(ref, "messages"), { sender: u.uid, body: b.body.trim(), createdAt: Date.now() }); return J({ ok: 1 });
    }
    if (a === "keep") {
      if (!mineN || mineN === ms.length) return E("Write back and forth first.");
      const pr = await profile(u);
      await setDoc(doc(db, "letters", id, "reveal", u.uid), { pen: pr.pen, emoji: pr.emoji });
      await updateDoc(ref, l.author === u.uid ? { keepA: true } : { keepC: true }); return J({ ok: 1 });
    }
  }
  if (p[0] === "mine") {
    if (!u) return J({ letters: [] }, 401);
    const [x, y] = await Promise.all([getDocs(query(collection(db, "letters"), where("author", "==", u.uid))), getDocs(query(collection(db, "letters"), where("claimer", "==", u.uid)))]);
    const seen = new Map(); [...x.docs, ...y.docs].forEach((d) => seen.set(d.id, { id: d.id, ...d.data() }));
    const ls = [...seen.values()].filter((l) => !l.removed).sort((m, n) => n.createdAt - m.createdAt);
    const letters = await Promise.all(ls.map(async (l) => {
      const isA = l.author === u.uid, kept = l.keepA && l.keepC, m = l.claimer ? await msgsOf(l.id) : [];
      const myN = m.filter((x) => x.sender === u.uid).length, last = m[m.length - 1];
      let partner = null;
      if (kept) { try { const s = await getDoc(doc(db, "letters", l.id, "reveal", isA ? l.claimer : l.author)); if (s.exists()) partner = { pen: s.data().pen, emoji: s.data().emoji }; } catch {} }
      return { id: l.id, body: l.body, tag: l.tag, role: isA ? "author" : "finder", status: l.claimer ? (kept ? "kept" : "found") : "open",
        msgs: m.map((x) => ({ mine: x.sender === u.uid, body: x.body })), canReply: !!last && last.sender !== u.uid && (kept || myN < 3),
        canKeep: !kept && myN > 0 && myN < m.length, keepMine: isA ? !!l.keepA : !!l.keepC, partner };
    }));
    return J({ letters });
  }
  return E("Not found", 404);
}
const realFetch = window.fetch.bind(window);
window.fetch = async (url, opt = {}) => {
  if (typeof url !== "string" || !url.startsWith("/api/")) return realFetch(url, opt);
  const body = opt.body ? JSON.parse(opt.body) : {};
  if ((opt.method || "GET") === "POST") body.__method = "POST";
  try { return await handle(url, body); } catch (e) { console.error(e); return E("Something went wrong. Please try again.", 500); }
};
window.__flSubscribeLetters = (tag, onData) => {
  const qOpen = query(collection(db, "letters"), where("claimer", "==", null), where("removed", "==", false), orderBy("createdAt", "desc"), limit(120));
  return onSnapshot(qOpen, (snap) => {
    const uid = auth.currentUser?.uid || null;
    const letters = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .filter((l) => !l.evergreen && l.author !== "wallkeeper" && Date.now() - l.createdAt < WEEK && (l.reportCount || 0) < 3 && (!TAGS.includes(tag) || l.tag === tag))
      .map((l) => ({ id: l.id, body: l.body, tag: l.tag, at: l.createdAt, mine: !!uid && l.author === uid, gold: !!l.gold && (l.goldUntil || 0) > Date.now(), goldUntil: l.goldUntil || 0, score: 0 }))
      .sort((x, y) => (y.gold ? 1 : 0) - (x.gold ? 1 : 0) || y.at - x.at);
    onData(letters);
  }, (err) => console.error(err));
};
window.__flSubscribeChat = (other, onData) => subscribeChatFirebase(db, auth, other, onData);
