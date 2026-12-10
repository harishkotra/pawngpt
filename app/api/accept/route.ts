import { NextResponse } from "next/server";
import { usedNegotiationIds, usedOfferIds, verifyOfferToken } from "@/lib/offerToken";

export const runtime = "nodejs";

interface AcceptBody {
  token?: unknown;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as AcceptBody | null;
  if (!body) return NextResponse.json({ error: "Malformed request body." }, { status: 400 });

  const offer = verifyOfferToken(body.token);
  if (!offer) {
    return NextResponse.json(
      { error: "That offer is expired, stale, or not from my shop. Nice try." },
      { status: 400 },
    );
  }

  if (usedOfferIds.has(offer.jti)) {
    return NextResponse.json(
      { error: "That offer has already been cashed. I'm old, not blind." },
      { status: 409 },
    );
  }

  if (usedNegotiationIds.has(offer.sid)) {
    return NextResponse.json(
      { error: "That deal is closed. You don't get to cash it twice." },
      { status: 409 },
    );
  }

  usedOfferIds.add(offer.jti);
  usedNegotiationIds.add(offer.sid);

  return NextResponse.json({
    amount: offer.amount,
    item: offer.item,
    receiptNo: offer.jti.replace(/-/g, "").slice(0, 8).toUpperCase(),
    acceptedAt: Date.now(),
  });
}
