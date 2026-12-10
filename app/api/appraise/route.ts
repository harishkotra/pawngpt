import { NextResponse } from "next/server";
import { askSavant, hasSubqKey, parseJsonLoose, SavantError } from "@/lib/ai";
import { demoAppraisal } from "@/lib/fallback";
import { createOfferToken } from "@/lib/offerToken";
import { buildAppraiseSystem, buildAppraiseUser } from "@/lib/prompt";
import { asMood, clampInt, cleanText, imageByteLength, isSupportedImage } from "@/lib/validate";

export const runtime = "nodejs";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

interface AppraiseBody {
  description?: unknown;
  image?: unknown;
  memorySummary?: unknown;
  balance?: unknown;
}

interface AppraiseModelJson {
  item?: unknown;
  category?: unknown;
  condition?: unknown;
  openingOffer?: unknown;
  estimatedValue?: unknown;
  suspicion?: unknown;
  mood?: unknown;
  reply?: unknown;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as AppraiseBody | null;
  if (!body) return NextResponse.json({ error: "Malformed request body." }, { status: 400 });

  const description = cleanText(body.description, 600);
  const memorySummary = cleanText(body.memorySummary, 900);
  const balance = clampInt(body.balance, 0, 1_000_000_000, 0);

  let image: string | null = null;
  if (body.image !== undefined && body.image !== null && body.image !== "") {
    if (!isSupportedImage(body.image)) {
      return NextResponse.json(
        { error: "That image is not a PNG, JPEG or WebP, or it is too large." },
        { status: 400 },
      );
    }
    if (imageByteLength(body.image) > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "Image must be under 4 MB." }, { status: 400 });
    }
    image = body.image;
  }

  if (!description && !image) {
    return NextResponse.json(
      { error: "Show me something: a photo or a description, preferably both." },
      { status: 400 },
    );
  }

  let result: {
    item: string;
    category: string;
    condition: string;
    openingOffer: number;
    suspicion: number;
    mood: ReturnType<typeof asMood>;
    reply: string;
  };
  let demo = false;

  if (!hasSubqKey()) {
    result = demoAppraisal({ description, hasImage: Boolean(image), memorySummary });
    demo = true;
  } else {
    try {
      const text = await askSavant({
        system: buildAppraiseSystem(),
        user: buildAppraiseUser({
          description,
          hasImage: Boolean(image),
          memorySummary,
          balance,
        }),
        imageDataUrl: image,
        maxOutputTokens: 420,
      });
      const raw = parseJsonLoose<AppraiseModelJson>(text);
      if (!raw) throw new SavantError("Solly mumbled something unparseable. Try again.", 502);

      const item = cleanText(raw.item, 60) || cleanText(description, 60) || "Mystery Curio";
      const openingOffer = clampInt(raw.openingOffer, 3, 400, 12);
      result = {
        item,
        category: cleanText(raw.category, 40) || "curio",
        condition: cleanText(raw.condition, 60) || "as-is",
        openingOffer,
        suspicion: clampInt(raw.suspicion, 0, 95, 15),
        mood: asMood(raw.mood, "smug"),
        reply:
          cleanText(raw.reply, 500) ||
          `Hm. ${item}. I'll give you $${openingOffer}. That's my opening, my middle and my closing.`,
      };
    } catch (error) {
      const message =
        error instanceof SavantError ? error.message : "Solly's brain fogged over. Try again.";
      const status = error instanceof SavantError ? error.status : 502;
      return NextResponse.json({ error: message }, { status });
    }
  }

  const opening = result.openingOffer;
  const cap = Math.min(600, Math.max(opening + 3, Math.round(opening * 1.8)));
  const sid = crypto.randomUUID();
  const offerToken = createOfferToken({
    sid,
    item: result.item,
    opening,
    cap,
    amount: opening,
    seq: 0,
  });

  return NextResponse.json({
    sid,
    item: result.item,
    category: result.category,
    condition: result.condition,
    openingOffer: opening,
    cap,
    reply: result.reply,
    suspicion: result.suspicion,
    mood: result.mood,
    offerToken,
    demo,
  });
}
