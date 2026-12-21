// Firebase backend for Found Letters.
// The UI calls fetch("/api/..."). This module answers those calls with Firebase Auth + Firestore
// straight from the browser. Real security comes from firestore.rules, not from this file.
import { initializeApp, getApps } from "firebase/app";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendEmailVerification, sendPasswordResetEmail, confirmPasswordReset, applyActionCode, deleteUser } from "firebase/auth";
import { getFirestore, collection, doc, getDoc, getDocs, addDoc, setDoc, updateDoc, writeBatch, query, where, orderBy, limit, increment, onSnapshot } from "firebase/firestore";
import { checkText, BAD, TAGS, EMOJI } from "./rules";
import { postOfficeFirebase, placeGoldFirebase } from "./firebasePostOffice";
import { friendsFirebase } from "./firebaseFriends";
import { chatFirebase, subscribeChatFirebase } from "./firebaseChat";

const cfg = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY, authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
// Fail loudly (names only, never values) instead of generic auth errors when Vercel env is incomplete.
const missingCfg = [["NEXT_PUBLIC_FIREBASE_API_KEY", cfg.apiKey], ["NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", cfg.authDomain], ["NEXT_PUBLIC_FIREBASE_PROJECT_ID", cfg.projectId], ["NEXT_PUBLIC_FIREBASE_APP_ID", cfg.appId]].filter(([, v]) => !v).map(([k]) => k);
if (missingCfg.length) console.error("Firebase config missing env:", missingCfg.join(", "));
const app = missingCfg.length ? null : (getApps()[0] || initializeApp(cfg));
const auth = app ? getAuth(app) : null, db = app ? getFirestore(app) : null;
const ready = !auth ? Promise.resolve() : new Promise((res) => { const off = onAuthStateChanged(auth, () => { off(); res(); }, (e) => { console.error("auth state error:", e?.code || e); off(); res(); }); setTimeout(res, 5000); });
// Real Firebase error codes for config/network problems; credential errors stay vague on purpose.
const CONFIG_CODES = ["auth/operation-not-allowed", "auth/api-key-not-valid", "auth/invalid-api-key", "auth/unauthorized-domain", "auth/app-not-authorized", "auth/invalid-app-credential"];
const authErr = (what, e) => CONFIG_CODES.includes(e?.code) ? E(what + " is not configured correctly (" + e.code + "). Please tell the site owner.", 500)
  : e?.code === "auth/network-request-failed" ? E("Network problem. Check your connection and try again.", 500)
  : e?.code === "auth/too-many-requests" ? E("Too many tries. Wait a few minutes.", 429) : null;
const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } });
const E = (m, s = 400) => J({ error: m }, s);
const words = (t) => new Set(t.toLowerCase().match(/[a-z]{5,}/g) || []);
const WEEK = 7 * 864e5;
let profCache = { uid: null, data: null };
const clearProfCache = () => { profCache = { uid: null, data: null }; };
const newAid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
const profile = async (u) => {
  if (profCache.uid === u.uid && profCache.data) return profCache.data;
  const uref = doc(db, "users", u.uid);
  let s = await getDoc(uref), data = s.exists() ? s.data() : null;
  if (data && !data.aid) {
    // Letters carry a private random id (aid), never the account uid. Older accounts get theirs the first time they are seen.
    try { const aid = newAid(), bt = writeBatch(db); bt.set(doc(db, "aids", aid), { uid: u.uid }); bt.update(uref, { aid }); await bt.commit(); data = { ...data, aid }; }
    catch { s = await getDoc(uref); data = s.exists() ? s.data() : data; }
  }
  if (data) {
    profCache = { uid: u.uid, data };
    // Legacy accounts may predate profiles/ (friend search) or pens/ (name reservation). Backfill once, best-effort.
    getDoc(doc(db, "profiles", u.uid)).then((s) => { if (!data.pen) return; const lower = (data.penLower || data.pen).toLowerCase(); if (!s.exists()) { setDoc(doc(db, "pens", lower), { uid: u.uid }).catch(() => {}); return setDoc(doc(db, "profiles", u.uid), { pen: data.pen, penLower: lower, emoji: data.emoji || EMOJI[0] }); } if (s.data().penLower !== lower) return setDoc(doc(db, "profiles", u.uid), { pen: data.pen, penLower: lower, emoji: s.data().emoji || data.emoji || EMOJI[0] }); }).catch(() => {});
  }
  return data;
};
const aidOf = async (u) => (u ? (await profile(u).catch(() => null))?.aid || "" : "");
const lref = (id) => doc(db, "letters", id);
const msgsOf = async (id) => (await getDocs(query(collection(db, "letters", id, "messages"), orderBy("createdAt")))).docs.map((d) => d.data());

async function handle(url, b) {
  if (missingCfg.length) return E("Firebase is not configured: missing " + missingCfg.join(", ") + " in the site env. Please tell the site owner.", 500);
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
    if (a === "reset") {
      if (String(b.password || "").length < 8) return E("Password needs at least 8 characters.");
      try { await confirmPasswordReset(auth, b.token, b.password); return J({ ok: 1 }); }
      catch (e) { console.error("reset failed:", e?.code || e); return authErr("Password reset", e) || E(e?.code === "auth/weak-password" ? "Password needs at least 8 characters." : "That link has expired. Request a new one."); }
    }
    if (a === "verify") { try { await applyActionCode(auth, b.token); await auth.currentUser?.reload(); return J({ ok: 1 }); } catch (e) { console.error("verify failed:", e?.code || e); return authErr("Email verification", e) || E("That link has expired. Request a new one from Settings."); } }
    if (a === "resend") { if (!u) return E("Please log in.", 401); try { await sendEmailVerification(u); return J({ ok: 1 }); } catch (e) { console.error("resend failed:", e?.code || e); return authErr("Email verification", e) || E("Couldn't send the verification email. Please try again.", 500); } }
    if (a === "delete") {
      if (!u) return E("Please log in.", 401);
      // deleteUser needs a recent login; check BEFORE wiping Firestore data, else the
      // profile is gone but the Auth account survives as an unusable orphan.
      const lastIn = Date.parse(u.metadata?.lastSignInTime || "");
      if (!lastIn || Date.now() - lastIn > 5 * 60e3) return E("For safety, please log out, log in again, then delete your account.", 401);
      try {
        const aid = await aidOf(u), bt = writeBatch(db);
        // Only unclaimed letters can be taken down; letters already in a conversation stay with the other person.
        if (aid) (await getDocs(query(collection(db, "letters"), where("author", "==", aid), where("claimer", "==", null)))).docs.forEach((d) => { if (d.data().removed !== true) bt.update(d.ref, { removed: true }); });
        const [fo, fi] = await Promise.all([getDocs(query(collection(db, "friendships"), where("requester", "==", u.uid))), getDocs(query(collection(db, "friendships"), where("addressee", "==", u.uid)))]);
        [...fo.docs, ...fi.docs].forEach((d) => bt.delete(d.ref));
        const pr = await profile(u); if (pr) bt.delete(doc(db, "pens", pr.penLower));
        bt.delete(doc(db, "profiles", u.uid)); bt.delete(doc(db, "users", u.uid)); await bt.commit(); clearProfCache(); await deleteUser(u); return J({ ok: 1 });
      } catch { return E("For safety, please log out, log in again, then delete your account."); }
    }
    const email = String(b.email || "").trim().toLowerCase(), pass = String(b.password || "");
    if (!/^\S+@\S+\.\S+$/.test(email)) return E("Enter a valid email.");
    if (a === "forgot") { try { await sendPasswordResetEmail(auth, email); } catch (e) { console.error("forgot failed:", e?.code || e); const x = authErr("Password reset", e); if (x) return x; /* user-not-found etc: stay vague */ } return J({ ok: 1 }); }
    if (a === "login") {
      try { clearProfCache(); const cred = await signInWithEmailAndPassword(auth, email, pass);
        // Orphan Auth account (signup died before the Firestore profile was written):
        // clear it so the same email can sign up cleanly instead of looping forever.
        const s = await getDoc(doc(db, "users", cred.user.uid)).catch(() => null);
        if (s && !s.exists()) { await deleteUser(cred.user).catch(() => {}); clearProfCache(); return E("That account setup never finished, so it was cleared. Please sign up again.", 409); }
        return J({ ok: 1 });
      } catch (e) { console.error("login failed:", e?.code || e); return authErr("Login", e) || E("Wrong email or password.", 401); }
    }
    if (a === "signup") {
      const pen = String(b.pen || "").trim();
      if (!/^[A-Za-z0-9_]{3,16}$/.test(pen)) return E("Pen name: 3 to 16 letters, numbers or underscores.");
      if (BAD.some((w) => pen.toLowerCase().includes(w))) return E("Please pick a friendlier name.");
      if (pass.length < 8) return E("Password needs at least 8 characters.");
      let cred;
      try { cred = await createUserWithEmailAndPassword(auth, email, pass); }
      catch (e) { console.error("signup failed:", e?.code || e); return authErr("Sign-up", e) || (e.code === "auth/email-already-in-use" ? E("Email already registered — log in instead. If setup never finished, logging in clears it so you can sign up again.", 409) : e.code === "auth/weak-password" ? E("Password needs at least 8 characters.") : e.code === "auth/invalid-email" ? E("Enter a valid email.") : E("Couldn't sign up (" + (e.code || "unknown") + "). Please try again.", 500)); }
      try {
        const lower = pen.toLowerCase();
        // Now signed in, so profiles/ is readable: distinguish "pen taken" from other batch denials.
        const taken = await getDocs(query(collection(db, "profiles"), where("penLower", "==", lower), limit(1))).catch(() => null);
        if (taken && taken.docs.some((d) => d.id !== cred.user.uid)) { await deleteUser(cred.user).catch(() => {}); return E("That pen name is already taken. Try another one.", 409); }
        const aid = newAid(), bt = writeBatch(db);
        bt.set(doc(db, "aids", aid), { uid: cred.user.uid });
        bt.set(doc(db, "pens", lower), { uid: cred.user.uid });
        bt.set(doc(db, "profiles", cred.user.uid), { pen, penLower: lower, emoji: EMOJI.includes(b.emoji) ? b.emoji : EMOJI[0] });
        bt.set(doc(db, "users", cred.user.uid), { pen, penLower: lower, emoji: EMOJI.includes(b.emoji) ? b.emoji : EMOJI[0], createdAt: Date.now(), aid });
        await bt.commit();
      } catch (err) {
        console.error("signup batch failed:", err);
        await deleteUser(cred.user).catch(() => {});
        return err?.code === "permission-denied"
          ? E("That pen name is already taken. Try another one.", 409)
          : E("Couldn't finish setting up your account (" + (err?.code || "unknown") + "). Please try again.", 500);
      }
      sendEmailVerification(cred.user).catch(() => {});
      return J({ ok: 1 });
    }
  }
  if (p[0] === "letters" && p.length === 1) {
    if (post) {
      if (!u) return E("Please log in.", 401);
      const e = checkText(b.body) || (TAGS.includes(b.tag) ? "" : "Pick a mood."); if (e) return E(e);
      const aid = await aidOf(u); if (!aid) return E("Couldn't check your account. Please log in again.", 401);
      const today = await getDocs(query(collection(db, "letters"), where("author", "==", aid), where("createdAt", ">", Date.now() - 864e5)));
      if (today.size >= 3) return E("That's three letters today. Come back tomorrow.", 429);
      try {
        const ref = await addDoc(collection(db, "letters"), { author: aid, body: b.body.trim(), tag: b.tag, createdAt: Date.now(), claimer: null, keepA: false, keepC: false, removed: false, evergreen: false, reportCount: 0 });
        if (b.gold === true) {
          const gr = await placeGoldFirebase(db, u, ref.id);
          if (!gr.ok) return gr;
        }
        return J({ ok: 1, id: ref.id });
      } catch { return E("Couldn't send your letter. Please try again."); }
    }
    const tag = new URLSearchParams(qs || "").get("tag"), tagN = {}, mine = new Set();
    let snap;
    const aid = await aidOf(u);
    try {
      const openQ = getDocs(query(collection(db, "letters"), where("claimer", "==", null), where("removed", "==", false), orderBy("createdAt", "desc"), limit(120)));
      if (u) {
        const [s, x, y] = await Promise.all([openQ, aid ? getDocs(query(collection(db, "letters"), where("author", "==", aid))) : Promise.resolve({ docs: [] }), aid ? getDocs(query(collection(db, "letters"), where("claimer", "==", aid))) : Promise.resolve({ docs: [] })]);
        snap = s;
        [...x.docs, ...y.docs].forEach((d) => { const l = d.data(); tagN[l.tag] = (tagN[l.tag] || 0) + 1; words(l.body).forEach((w) => mine.add(w)); });
      } else {
        snap = await openQ;
      }
    } catch (err) { console.error("letters load failed:", err?.code || err); return E("Couldn't load letters (" + (err?.code || "unknown") + "). Please try again.", 500); }
    const letters = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .filter((l) => !l.evergreen && l.author !== "wallkeeper" && Date.now() - l.createdAt < WEEK && (l.reportCount || 0) < 3 && (!TAGS.includes(tag) || l.tag === tag))
      .map((l) => { const own = !!aid && l.author === aid; let score = (tagN[l.tag] || 0) * 2; words(l.body).forEach((w) => { if (mine.has(w)) score++; });
        return { id: l.id, body: l.body, tag: l.tag, at: l.createdAt, mine: own, gold: !!l.gold && (l.goldUntil || 0) > Date.now(), goldUntil: l.goldUntil || 0, score: own ? 0 : score }; })
      .sort((x, y) => (y.gold ? 1 : 0) - (x.gold ? 1 : 0) || y.at - x.at);
    return J({ letters });
  }
  if (p[0] === "letters" && p.length === 3) {
    if (!u) return E("Please log in.", 401);
    const a = p[2], id = p[1], ref = lref(id), aid = await aidOf(u);
    let l; try { const s = await getDoc(ref); l = s.exists() ? s.data() : null; } catch { return a === "claim" ? E("Someone found this one first.", 409) : E("That letter is gone.", 404); }
    if (!l || l.removed) return E("That letter is gone.", 404);
    if (a === "report") {
      try { const bt = writeBatch(db); bt.set(doc(db, "letters", id, "reports", u.uid), { at: Date.now(), reason: ["spam", "unkind", "personal", "other"].includes(b.reason) ? b.reason : "other" }); bt.update(ref, { reportCount: increment(1) }); await bt.commit(); } catch {}
      return J({ ok: 1 });
    }
    if (a === "claim") {
      if (!aid) return E("Couldn't check your account. Please log in again.", 401);
      if (l.author === aid) return E("That's your own letter."); const e = checkText(b.body); if (e) return E(e);
      if (l.claimer) return E("Someone found this one first.", 409);
      try { const bt = writeBatch(db); bt.update(ref, { claimer: aid }); bt.set(doc(collection(ref, "messages")), { sender: aid, body: b.body.trim(), createdAt: Date.now() }); await bt.commit(); return J({ ok: 1 }); }
      catch { return E("Someone found this one first.", 409); }
    }
    if (a === "remove") {
      if (!aid || l.author !== aid || l.claimer) return E("You can only take down unclaimed letters of your own.", 403);
      await updateDoc(ref, { removed: true }); return J({ ok: 1 });
    }
    const isAuth = !!aid && l.author === aid;
    if (!isAuth && (!aid || l.claimer !== aid)) return E("That's not your thread.", 403);
    const ms = await msgsOf(id), kept = l.keepA && l.keepC, mineN = ms.filter((m) => m.sender === aid).length, last = ms[ms.length - 1];
    if (a === "message") {
      const e = checkText(b.body); if (e) return E(e);
      if (!last || last.sender === aid) return E("Wait for their reply.");
      if (!kept && mineN >= 3) return E("This thread is closed. Keep each other to carry on.");
      await addDoc(collection(ref, "messages"), { sender: aid, body: b.body.trim(), createdAt: Date.now() }); return J({ ok: 1 });
    }
    if (a === "keep") {
      if (!mineN || mineN === ms.length) return E("Write back and forth first.");
      const pr = await profile(u);
      await setDoc(doc(db, "letters", id, "reveal", isAuth ? "author" : "finder"), { pen: pr.pen, emoji: pr.emoji });
      await updateDoc(ref, isAuth ? { keepA: true } : { keepC: true }); return J({ ok: 1 });
    }
  }
  if (p[0] === "mine") {
    if (!u) return J({ letters: [] }, 401);
    const aid = await aidOf(u);
    const [x, y] = await Promise.all([aid ? getDocs(query(collection(db, "letters"), where("author", "==", aid))) : Promise.resolve({ docs: [] }), aid ? getDocs(query(collection(db, "letters"), where("claimer", "==", aid))) : Promise.resolve({ docs: [] })]);
    const seen = new Map(); [...x.docs, ...y.docs].forEach((d) => seen.set(d.id, { id: d.id, ...d.data() }));
    const ls = [...seen.values()].filter((l) => !l.removed).sort((m, n) => n.createdAt - m.createdAt);
    const letters = await Promise.all(ls.map(async (l) => {
      const isA = l.author === aid, kept = l.keepA && l.keepC, m = l.claimer ? await msgsOf(l.id).catch(() => []) : [];
      const myN = m.filter((x) => x.sender === aid).length, last = m[m.length - 1];
      let partner = null;
      if (kept) { try { const s = await getDoc(doc(db, "letters", l.id, "reveal", isA ? "finder" : "author")); if (s.exists()) partner = { pen: s.data().pen, emoji: s.data().emoji }; } catch {} }
      return { id: l.id, body: l.body, tag: l.tag, role: isA ? "author" : "finder", status: l.claimer ? (kept ? "kept" : "found") : "open",
        msgs: m.map((x) => ({ mine: x.sender === aid, body: x.body })), canReply: !!last && last.sender !== aid && (kept || myN < 3),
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
  try { return await handle(url, body); } catch (e) { console.error(e); return E("Something went wrong" + (e?.code ? " (" + e.code + ")" : "") + ". Please try again.", 500); }
};
window.__flSubscribeLetters = (tag, onData) => {
  if (!db) { onData([], new Error("Firebase not configured")); return () => {}; }
  const qOpen = query(collection(db, "letters"), where("claimer", "==", null), where("removed", "==", false), orderBy("createdAt", "desc"), limit(120));
  return onSnapshot(qOpen, async (snap) => {
    const aid = await aidOf(auth.currentUser);
    const letters = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .filter((l) => !l.evergreen && l.author !== "wallkeeper" && Date.now() - l.createdAt < WEEK && (l.reportCount || 0) < 3 && (!TAGS.includes(tag) || l.tag === tag))
      .map((l) => ({ id: l.id, body: l.body, tag: l.tag, at: l.createdAt, mine: !!aid && l.author === aid, gold: !!l.gold && (l.goldUntil || 0) > Date.now(), goldUntil: l.goldUntil || 0, score: 0 }))
      .sort((x, y) => (y.gold ? 1 : 0) - (x.gold ? 1 : 0) || y.at - x.at);
    onData(letters);
  }, (err) => { console.error("letters subscribe failed:", err?.code || err); onData(null, err); });
};
window.__flSubscribeChat = (other, onData) => (db && auth ? subscribeChatFirebase(db, auth, other, onData) : () => {});
