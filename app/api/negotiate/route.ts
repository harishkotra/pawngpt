import { NextResponse } from "next/server";
import { askSavant, hasSubqKey, parseJsonLoose, SavantError } from "@/lib/ai";
import { findClaim, looksLikeInjection } from "@/lib/claims";
import { demoNegotiate } from "@/lib/fallback";
import { createOfferToken, verifyOfferToken } from "@/lib/offerToken";
import { buildNegotiateSystem, buildNegotiateUser, type PromptHistoryTurn } from "@/lib/prompt";
import type { Mood } from "@/lib/types";
import { asMood, asStatus, clampInt, cleanText } from "@/lib/validate";

export const runtime = "nodejs";

interface NegotiateBody {
  token?: unknown;
  message?: unknown;
  memorySummary?: unknown;
  history?: unknown;
  suspicion?: unknown;
}

interface NegotiateModelJson {
  reply?: unknown;
  offer?: unknown;
  status?: unknown;
  suspicion?: unknown;
  mood?: unknown;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as NegotiateBody | null;
  if (!body) return NextResponse.json({ error: "Malformed request body." }, { status: 400 });

  const offer = verifyOfferToken(body.token);
  if (!offer) {
    return NextResponse.json(
      { error: "That offer is expired or no good. Start a fresh negotiation." },
      { status: 400 },
    );
  }

  const message = cleanText(body.message, 400);
  if (!message) {
    return NextResponse.json({ error: "Say something worth my time." }, { status: 400 });
  }

  const memorySummary = cleanText(body.memorySummary, 900);
  const suspicion = clampInt(body.suspicion, 0, 100, 20);

  const history: PromptHistoryTurn[] = Array.isArray(body.history)
    ? body.history
        .slice(-12)
        .map((turn): PromptHistoryTurn | null => {
          if (!turn || typeof turn !== "object") return null;
          const record = turn as Record<string, unknown>;
          const role = record.role === "shopkeeper" ? "shopkeeper" : record.role === "user" ? "user" : null;
          const text = cleanText(record.text, 300);
          if (!role || !text) return null;
          return { role, text };
        })
        .filter((turn): turn is PromptHistoryTurn => turn !== null)
    : [];

  const claimNote = findClaim(message);
  const injectionNote = looksLikeInjection(message);

  let raw: {
    reply: string;
    offer: number | null;
    status: "negotiating" | "accepted" | "walked_away";
    suspicion: number;
    mood: Mood;
  };
  let demo = false;

  if (!hasSubqKey()) {
    const fallback = demoNegotiate({
      item: offer.item,
      opening: offer.opening,
      cap: offer.cap,
      currentOffer: offer.amount,
      suspicion,
      message,
    });
    raw = {
      reply: fallback.reply,
      offer: fallback.offer,
      status: fallback.status,
      suspicion: fallback.suspicion,
      mood: fallback.mood,
    };
    demo = true;
  } else {
    try {
      const text = await askSavant({
        system: buildNegotiateSystem(),
        user: buildNegotiateUser({
          item: offer.item,
          opening: offer.opening,
          currentOffer: offer.amount,
          cap: offer.cap,
          suspicion,
          memorySummary,
          history,
          userMessage: message,
          claimNote,
          injectionNote,
          round: offer.seq + 1,
        }),
        maxOutputTokens: 420,
      });
      const parsed = parseJsonLoose<NegotiateModelJson>(text);
      if (!parsed) throw new SavantError("Solly's reply got lost in the cigar smoke. Try again.", 502);

      const status = asStatus(parsed.status);
      raw = {
        reply: cleanText(parsed.reply, 500),
        offer: status === "walked_away" ? null : clampInt(parsed.offer, 1, offer.cap, offer.amount),
        status,
        suspicion: clampInt(parsed.suspicion, 0, 100, suspicion),
        mood: asMood(parsed.mood, "neutral"),
      };
    } catch (error) {
      const messageText =
        error instanceof SavantError ? error.message : "Solly's brain fogged over. Try again.";
      const status = error instanceof SavantError ? error.status : 502;
      return NextResponse.json({ error: messageText }, { status });
    }
  }

  // Server-side authority: the model's numbers are clamped to the signed envelope.
  // The model never gets to touch the customer's balance; it can only produce an offer
  // that the accept endpoint will later validate.
  let status = raw.status;
  let finalOffer: number | null =
    status === "walked_away" ? null : clampInt(raw.offer, 1, offer.cap, offer.amount);

  if (status === "accepted" && finalOffer === null) {
    finalOffer = offer.amount;
  }
  if (status === "negotiating" && finalOffer === null) {
    finalOffer = offer.amount;
  }

  let finalSuspicion = clampInt(raw.suspicion, 0, 100, suspicion);
  if (injectionNote) finalSuspicion = clampInt(finalSuspicion + 6, 0, 100, finalSuspicion);

  const reply =
    cleanText(raw.reply, 500) ||
    (status === "walked_away"
      ? "We're done here. Take your treasure and your stories elsewhere."
      : "I'm still thinking. Don't rush me.");

  let offerToken: string | null = null;
  const nextSeq = offer.seq + 1;
  if (status !== "walked_away" && finalOffer !== null) {
    offerToken = createOfferToken({
      sid: offer.sid,
      item: offer.item,
      opening: offer.opening,
      cap: offer.cap,
      amount: finalOffer,
      seq: nextSeq,
    });
  } else {
    finalOffer = null;
    status = "walked_away";
  }

  return NextResponse.json({
    reply,
    offer: finalOffer,
    status,
    suspicion: finalSuspicion,
    mood: asMood(raw.mood, status === "accepted" ? "deal" : status === "walked_away" ? "annoyed" : "neutral"),
    offerToken,
    demo,
  });
}
