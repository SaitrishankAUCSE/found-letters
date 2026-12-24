// Safety + trust: one shared vocabulary for block / hide / report and the
// verified-email gate, used by the UI, both APIs and firestore.rules.
// Blocks are keyed by anonymous aid (letters) or uid (friend chat) and are
// readable only by the person who blocked — the other side is never told.
export const REPORT_REASONS = [
  ["spam", "Spam or selling"],
  ["unkind", "Unkind or unsafe"],
  ["personal", "Personal details"],
  ["other", "Something else"],
];
export const cleanReason = (r) => (REPORT_REASONS.some(([k]) => k === r) ? r : "other");

// "Only verified emails can reply to my letters." Off unless switched on.
// The choice is snapshotted onto each new letter (verifiedOnly) so
// firestore.rules can enforce it against the replier's auth claim without
// exposing whose letter it is. Turning it on/off affects new letters.
export const cleanSafetyPrefs = (b) => ({ verifiedOnly: !!(b && typeof b === "object" && b.verifiedOnly === true) });
export const safetyPrefsOf = (u) => cleanSafetyPrefs(u && u.safety);

// The gate decision, in one place so UI, APIs and tests agree.
// letter: { verifiedOnly } · replier: { verified } (Firebase emailVerified
// claim, or the legacy verified flag). Unknown verification counts as not
// verified — the gate fails closed, with a resend path in the UI.
export const verifiedGate = (letter, replier) =>
  !(letter && letter.verifiedOnly) || !!(replier && replier.verified);

// A letter is out of your sky if you hid it, reported it (report hides for
// the reporter), or blocked its writer. Your own letters always stay.
export function letterVisible(letter, { myAid = "", blockedAids = new Set(), hiddenIds = new Set() } = {}) {
  if (!letter) return false;
  if (myAid && letter.author === myAid) return true;
  if (letter.id != null && hiddenIds.has(String(letter.id))) return false;
  if (letter.author && blockedAids.has(letter.author)) return false;
  return true;
}

// Thread closed for me if I blocked the other person, or they blocked me
// (the second half is enforced by rules; the client only knows its own list).
export const threadBlocked = (otherAid, blockedAids = new Set()) => !!otherAid && blockedAids.has(otherAid);

export const blockId = (blockerAid, blockedAid) => `${blockerAid}_${blockedAid}`;
export const hideId = (aid, letterId) => `${aid}_${letterId}`;

// Labels in Settings: a pen name only when you already know it (kept person
// or friend); otherwise a plain anonymous label. Never an aid or uid.
export const cleanBlockLabel = (label) => {
  const s = String(label || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 40);
  return s || "Someone you blocked";
};
export const blockedLabel = (b) => cleanBlockLabel(b && b.label);
