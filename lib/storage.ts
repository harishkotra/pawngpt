import type { Negotiation, SaveState } from "./types";

const SAVE_KEY = "pawngpt.save.v1";
const NEGOTIATION_KEY = "pawngpt.negotiation.v1";

export function emptySave(): SaveState {
  return {
    balance: 0,
    transactions: [],
    memory: {
      deals: [],
      claims: [],
      negotiations: 0,
      suspicion: 10,
    },
  };
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function loadSave(): SaveState {
  if (!isBrowser()) return emptySave();
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return emptySave();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const base = emptySave();
    return {
      balance: typeof parsed.balance === "number" && Number.isFinite(parsed.balance) ? Math.max(0, parsed.balance) : 0,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions.slice(0, 40) : [],
      memory: {
        deals: Array.isArray(parsed.memory?.deals) ? parsed.memory.deals.slice(0, 20) : [],
        claims: Array.isArray(parsed.memory?.claims) ? parsed.memory.claims.slice(0, 10) : [],
        negotiations: typeof parsed.memory?.negotiations === "number" ? parsed.memory.negotiations : 0,
        suspicion: typeof parsed.memory?.suspicion === "number" ? parsed.memory.suspicion : base.memory.suspicion,
      },
    };
  } catch {
    return emptySave();
  }
}

export function persistSave(save: SaveState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Private mode or quota exceeded: the game still works for this session.
  }
}

export function loadNegotiation(): Negotiation | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(NEGOTIATION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Negotiation;
    if (!parsed?.sid || !Array.isArray(parsed.messages)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function persistNegotiation(negotiation: Negotiation | null): void {
  if (!isBrowser()) return;
  try {
    if (!negotiation) {
      window.localStorage.removeItem(NEGOTIATION_KEY);
      return;
    }
    window.localStorage.setItem(NEGOTIATION_KEY, JSON.stringify(negotiation));
  } catch {
    // Ignore storage failures.
  }
}
