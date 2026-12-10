import type { SaveState } from "./types";

/** Compact memory digest sent to the shopkeeper so he can hold a grudge across items. */
export function buildMemorySummary(save: SaveState): string {
  const deals = save.memory.deals
    .slice(-8)
    .map((deal) => `${deal.item} for $${deal.paid}`)
    .join("; ");
  const claims = save.memory.claims
    .slice(-5)
    .map((claim) => `"${claim}"`)
    .join("; ");
  const parts: string[] = [];
  parts.push(`Previous deals: ${deals || "none yet"}.`);
  if (claims) parts.push(`Claimed provenance: ${claims}.`);
  parts.push(`Negotiations so far: ${save.memory.negotiations}.`);
  parts.push(`Shopkeeper's baseline wariness: ${save.memory.suspicion}/100.`);
  return parts.join(" ").slice(0, 900);
}
