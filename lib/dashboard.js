// My letters dashboard: every number here is derived from real letter
// threads the API already returns — nothing is estimated or invented.
// There is no view/impression tracking in the data model, so no views
// metric exists anywhere in the dashboard.
import { REACTION_TYPES, totalReactions } from "./reactions";

// Where one of your letters is in its life, from its real state:
//   drifting — still in the sky, nobody has caught it
//   caught   — someone caught it and wrote the first reply
//   replied  — the conversation went back and forth at least once
//   kept     — you both pressed Keep each other
export function letterState(t) {
  if (!t || t.status === "open") return "drifting";
  if (t.status === "kept") return "kept";
  const msgs = Array.isArray(t.msgs) ? t.msgs : [];
  const mine = msgs.filter((m) => m.mine).length;
  const theirs = msgs.length - mine;
  return mine > 0 || theirs > 1 ? "replied" : "caught";
}
export const STATE_LABEL = {
  drifting: "Still drifting",
  caught: "Caught",
  replied: "In conversation",
  kept: "Kept each other",
};

// Replies you received on a letter: the catch message counts, it is a
// real reply to your letter. Your own messages never count.
export const repliesReceived = (t) =>
  (Array.isArray(t?.msgs) ? t.msgs : []).filter((m) => !m.mine).length;

// Summary over letters YOU wrote (finder threads are someone else's
// letters and never inflate your numbers). reactionsKnown is false when
// any letter's reaction counts could not be read (rules not deployed
// yet) — the UI then shows an honest dash instead of a fake zero.
export function summarize(threads) {
  const own = (Array.isArray(threads) ? threads : []).filter((t) => t && t.role === "author");
  const s = {
    written: own.length, caught: 0, replied: 0, kept: 0,
    reactions: 0, reactionsKnown: true, promptLetters: 0,
    drifting: 0,
  };
  for (const t of own) {
    const state = letterState(t);
    if (state === "drifting") s.drifting++;
    else s.caught++;
    if (state === "replied" || state === "kept") s.replied++;
    if (state === "kept") s.kept++;
    if (t.promptDay) s.promptLetters++;
    if (t.reactions && t.reactions.counts) s.reactions += totalReactions(t.reactions.counts);
    else s.reactionsKnown = false;
  }
  return s;
}

export const DASH_FILTERS = [
  ["all", "All"],
  ["drifting", "Drifting"],
  ["caught", "Caught"],
  ["kept", "Kept"],
];
// "Caught" filter = caught or in conversation (claimed, not yet kept).
export function filterOwn(threads, filter) {
  const own = (Array.isArray(threads) ? threads : []).filter((t) => t && t.role === "author");
  if (!filter || filter === "all") return own;
  return own.filter((t) => {
    const state = letterState(t);
    return filter === "caught" ? state === "caught" || state === "replied" : state === filter;
  });
}
export const filterCount = (threads, filter) => filterOwn(threads, filter).length;

// Reaction counts worth showing on a row: only types with a real count,
// in the shared vocabulary order. Unknown types never appear.
export function reactionBreakdown(t) {
  const counts = t?.reactions?.counts;
  if (!counts) return null; // unknown (rules not deployed), not zero
  return REACTION_TYPES.filter((k) => (counts[k] || 0) > 0).map((k) => [k, counts[k]]);
}

// Letter date for a row. Accepts epoch ms (Firebase/demo) or an ISO
// string (legacy Postgres). Missing/invalid dates show nothing rather
// than a made-up one.
export function letterDate(at, now = new Date()) {
  const ms = typeof at === "number" ? at : typeof at === "string" ? Date.parse(at) : NaN;
  if (!Number.isFinite(ms) || ms <= 0) return "";
  const d = new Date(ms);
  const opts = { day: "numeric", month: "short" };
  if (d.getFullYear() !== now.getFullYear()) opts.year = "numeric";
  return d.toLocaleDateString(undefined, opts);
}
