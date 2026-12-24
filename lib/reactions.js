// Letter reactions: one shared vocabulary for the UI, both APIs and
// firestore.rules. A reaction is a quiet "I felt this" without a reply.
// One per person per letter; the writer sees counts only, never who.
export const REACTIONS = [
  ["heart", "❤️", "Felt this"],
  ["moved", "🥹", "Moved"],
  ["laughed", "😂", "Laughed"],
  ["hug", "🤗", "Hug"],
];
export const REACTION_TYPES = REACTIONS.map(([k]) => k);
export const cleanReaction = (t) => (REACTION_TYPES.includes(t) ? t : "");
export const reactionLabel = (t) => (REACTIONS.find(([k]) => k === t) || [])[2] || "";

export const emptyCounts = () => Object.fromEntries(REACTION_TYPES.map((k) => [k, 0]));

// Count real reaction docs/rows. Unknown types are dropped, never shown.
export function countReactions(types) {
  const counts = emptyCounts();
  for (const t of Array.isArray(types) ? types : []) if (t in counts) counts[t]++;
  return counts;
}
export const totalReactions = (counts) =>
  REACTION_TYPES.reduce((s, k) => s + Math.max(0, (counts && counts[k]) || 0), 0);

// The one-per-person rule in one place: tapping your current reaction
// removes it, tapping another switches, tapping with none adds.
// state: { counts, mine } -> the next state (also used for optimistic UI).
export function applyReaction(state, type) {
  const counts = { ...emptyCounts(), ...(state && state.counts) };
  const mine = cleanReaction(state && state.mine);
  const next = cleanReaction(type);
  if (!next) return { counts, mine };
  if (mine === next) { counts[next] = Math.max(0, counts[next] - 1); return { counts, mine: "" }; }
  if (mine) counts[mine] = Math.max(0, counts[mine] - 1);
  counts[next]++;
  return { counts, mine: next };
}
