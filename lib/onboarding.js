// Onboarding answers: one shared vocabulary for the UI, the API checks and
// firestore.rules. Answers live on the private users/{uid} doc. Interests,
// style and the one-liner are copied into a letter's reveal doc only when
// that person presses "Keep each other", so nothing here is public.
import { TAGS, BAD } from "./rules.js";

export const HERE_FOR = [
  ["friends", "Make friends"],
  ["deep", "Deep talks"],
  ["vent", "Just vent"],
  ["advice", "Advice"],
  ["fun", "Fun chats"],
];
export const MOOD_LABELS = { kind: "Kind", funny: "Funny", random: "Random", advice: "Advice", lonely: "Lonely" };
export const INTERESTS = ["Music", "Movies", "Gym", "Books", "Travel", "Tech", "Food", "Art", "Sports", "Study"];
export const STYLES = [
  ["short", "Short replies"],
  ["long", "Long letters"],
  ["funny", "Funny first"],
  ["serious", "Serious first"],
];
export const LIMITS = { hereFor: 3, moods: 5, interests: 6, line: 80 };
export const EMPTY_ONBOARDING = { hereFor: [], moods: [], interests: [], style: "", line: "", done: false };

const pickList = (v, allowed, max) => {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const x of v) if (allowed.includes(x) && !out.includes(x) && out.length < max) out.push(x);
  return out;
};

// Returns { value } with only known-safe fields, or { error } for the user.
// Unknown values are dropped rather than stored; the one-liner is the only
// free text, so it gets the same no-contact-details rule as letters.
export function cleanOnboarding(b) {
  const src = b && typeof b === "object" ? b : {};
  const line = String(src.line || "").trim().replace(/\s+/g, " ");
  if (line.length > LIMITS.line) return { error: `Keep your one line under ${LIMITS.line} characters.` };
  if (/https?:|www\.|\.com\b|@\w+\.|\d{7,}/i.test(line)) return { error: "No links, emails or phone numbers in your one line, please." };
  if (BAD.some((w) => line.toLowerCase().includes(w))) return { error: "Please keep your one line kind." };
  return {
    value: {
      hereFor: pickList(src.hereFor, HERE_FOR.map(([k]) => k), LIMITS.hereFor),
      moods: pickList(src.moods, TAGS, LIMITS.moods),
      interests: pickList(src.interests, INTERESTS, LIMITS.interests),
      style: STYLES.some(([k]) => k === src.style) ? src.style : "",
      line,
    },
  };
}

export const onboardingDone = (u) => !!(u && u.onboarding && u.onboarding.done);
export const onboardingDismissed = (u) => !!(u && u.onboarding && u.onboarding.dismissedAt);

// How much a letter "feels like you": the existing word/tag history score,
// plus a clear boost when the letter's mood is one the user chose. The
// badge threshold in the sky is score >= 3, so a chosen mood alone (3)
// earns it honestly, and history alone still can too.
export function matchScore(letter, historyScore, onboarding) {
  if (!letter || letter.mine) return 0;
  const moodBoost = onboarding && Array.isArray(onboarding.moods) && onboarding.moods.includes(letter.tag) ? 3 : 0;
  return (historyScore || 0) + moodBoost;
}

// What a kept person may see. Never hereFor, never anything identifying.
export function revealCard(onboarding) {
  const o = onboarding || {};
  const card = {};
  if (Array.isArray(o.interests) && o.interests.length) card.interests = pickList(o.interests, INTERESTS, LIMITS.interests);
  if (STYLES.some(([k]) => k === o.style)) card.style = o.style;
  const line = String(o.line || "").trim();
  if (line) card.line = line.slice(0, LIMITS.line);
  return card;
}
export const styleLabel = (k) => (STYLES.find(([s]) => s === k) || [])[1] || "";
export const hereForLabel = (k) => (HERE_FOR.find(([s]) => s === k) || [])[1] || "";
