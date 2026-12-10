import crypto from "node:crypto";
import type { OfferPayload } from "./types";

const DEV_SECRET = "pawngpt-dev-secret-change-me";
const TTL_MS = 30 * 60 * 1000;
const MAX_TOKEN_LENGTH = 2000;

/** Best-effort in-memory replay protection (single server instance). */
export const usedOfferIds = new Set<string>();
/** Once a negotiation is cashed, no other offer from it can be redeemed. */
export const usedNegotiationIds = new Set<string>();

function secret(): string {
  return process.env.OFFER_SECRET || DEV_SECRET;
}

function hmac(body: string): string {
  return crypto.createHmac("sha256", secret()).update(body).digest("base64url");
}

export function createOfferToken(input: {
  sid: string;
  item: string;
  opening: number;
  cap: number;
  amount: number;
  seq: number;
}): string {
  const payload: OfferPayload = {
    v: 1,
    sid: input.sid,
    item: input.item.slice(0, 120),
    opening: Math.round(input.opening),
    cap: Math.round(input.cap),
    amount: Math.round(input.amount),
    seq: input.seq,
    exp: Date.now() + TTL_MS,
    jti: crypto.randomUUID(),
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${hmac(body)}`;
}

export function verifyOfferToken(token: unknown): OfferPayload | null {
  if (typeof token !== "string" || token.length === 0 || token.length > MAX_TOKEN_LENGTH) {
    return null;
  }
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, signature] = parts;
  const expected = hmac(body);
  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !crypto.timingSafeEqual(given, wanted)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as OfferPayload;
    if (
      payload?.v !== 1 ||
      typeof payload.sid !== "string" ||
      typeof payload.item !== "string" ||
      !Number.isFinite(payload.opening) ||
      !Number.isFinite(payload.cap) ||
      !Number.isFinite(payload.amount) ||
      !Number.isFinite(payload.seq) ||
      !Number.isFinite(payload.exp) ||
      typeof payload.jti !== "string"
    ) {
      return null;
    }
    if (payload.exp < Date.now()) return null;
    if (payload.opening < 1 || payload.cap < payload.opening || payload.amount < 1 || payload.amount > payload.cap) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}


