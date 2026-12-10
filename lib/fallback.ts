import { findClaim } from "./claims";
import { titleCase } from "./format";
import type { DealStatus, Mood } from "./types";

function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function pick<T>(options: T[], seed: number): T {
  return options[seed % options.length];
}

function clampInt(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

function guessItem(description: string, hasImage: boolean): string {
  const cleaned = description
    .replace(/^(hey|hi|hello)[, ]+/i, "")
    .replace(/^(this|it)('s| is) (a|an|my)? ?/i, "")
    .replace(/^i (have|found|want to sell) (a|an|my)? ?/i, "")
    .split(/[.,;\n]/)[0]
    .trim();
  if (!cleaned) return hasImage ? "Mystery Curio" : "Unidentified Knick-Knack";
  return titleCase(cleaned.split(/\s+/).slice(0, 6).join(" ")).slice(0, 52);
}

function guessCategory(item: string): string {
  const text = item.toLowerCase();
  const groups: Array<[RegExp, string]> = [
    [/watch|clock|timer/, "horology"],
    [/spoon|fork|knife|pan|mug|plate/, "kitchen"],
    [/phone|laptop|radio|camera|console|tv/, "electronics"],
    [/ring|necklace|brooch|earring|bracelet/, "jewelry"],
    [/book|comic|map|letter|card/, "paper"],
    [/guitar|violin|record|piano/, "music"],
    [/lamp|chair|table|stool|cabinet/, "furniture"],
    [/shoe|bag|jacket|hat|scarf/, "apparel"],
    [/toy|figure|doll|train/, "collectibles"],
  ];
  return groups.find(([pattern]) => pattern.test(text))?.[1] ?? "curio";
}

export interface DemoAppraisal {
  item: string;
  category: string;
  condition: string;
  openingOffer: number;
  suspicion: number;
  mood: Mood;
  reply: string;
}

export function demoAppraisal(input: {
  description: string;
  hasImage: boolean;
  memorySummary: string;
}): DemoAppraisal {
  const seed = hash(input.description + input.memorySummary + String(input.hasImage));
  const item = guessItem(input.description, input.hasImage);
  const category = guessCategory(item);
  const condition = pick(
    [
      "well-loved",
      "mint-ish",
      "suspiciously clean",
      "one owner, allegedly",
      "smells like 1974",
      "works if you jiggle it",
      "cosmetically challenged",
    ],
    seed,
  );
  const openingOffer = 4 + (seed % 27);
  const claim = findClaim(input.description);
  const suspicion = clampInt(14 + (claim ? 22 : 0) + (seed % 12), 0, 95);
  const mood: Mood = claim ? "suspicious" : pick(["smug", "amused", "neutral", "suspicious"], seed);

  const reply = claim
    ? `"${claim}." Uh-huh. And I've got Lincoln's toothbrush in the back. I'll give you $${openingOffer}, and that's me being sentimental.`
    : pick(
        [
          `${item}. I've got three. Two of them work. I'll give you $${openingOffer}. Don't spend it all in one place.`,
          `Hm. ${item}. ${condition === "mint-ish" ? "Mint-ish" : `"${condition}" is what we in the business call a discount`}. $${openingOffer}, take it or leave me alone.`,
          `I can move "${item}" in maybe six years. $${openingOffer} is generous, and I'm not a generous man.`,
          `Look at that. ${item}. My heart says no, my wallet says no, my mouth says $${openingOffer}.`,
        ],
        seed,
      );

  return { item, category, condition, openingOffer, suspicion, mood, reply };
}

export interface DemoNegotiation {
  reply: string;
  offer: number | null;
  status: DealStatus;
  suspicion: number;
  mood: Mood;
}

export function demoNegotiate(input: {
  item: string;
  opening: number;
  cap: number;
  currentOffer: number;
  suspicion: number;
  message: string;
}): DemoNegotiation {
  const seed = hash(input.message + input.item + input.currentOffer);
  const claim = findClaim(input.message);
  const numbers = input.message.match(/\d[\d,]*/g);
  const asked = numbers ? Number(numbers[numbers.length - 1].replace(/,/g, "")) : null;
  let suspicion = clampInt(input.suspicion + (claim ? 14 : 0) + (asked && asked > input.cap * 1.5 ? 8 : 0), 0, 100);

  if (claim) {
    return {
      reply: `"${claim}." Sure. And this moustache is leased. I'll hold at $${input.currentOffer}, and you can keep the story.`,
      offer: input.currentOffer,
      status: "negotiating",
      suspicion,
      mood: "suspicious",
    };
  }

  if (suspicion >= 85) {
    return {
      reply: `You know what? Keep it. I've got a shop full of regrets and no room for another.`,
      offer: null,
      status: "walked_away",
      suspicion,
      mood: "annoyed",
    };
  }

  if (asked !== null) {
    if (asked <= input.currentOffer) {
      return {
        reply: `Sold! At my price, not yours. $${input.currentOffer}, and I'll even pretend to smile.`,
        offer: input.currentOffer,
        status: "accepted",
        suspicion,
        mood: "deal",
      };
    }
    if (asked > input.cap * 1.4) {
      return {
        reply: `$${asked}? For that? I'd have to sell my own kidneys, and they're already spoken for. $${input.cap - 1}, final.`,
        offer: Math.max(1, input.cap - 1),
        status: "negotiating",
        suspicion: clampInt(suspicion + 10, 0, 100),
        mood: "annoyed",
      };
    }
    const counter = clampInt(
      Math.max(input.currentOffer + 1, input.currentOffer + (Math.min(asked, input.cap) - input.currentOffer) * 0.4),
      input.currentOffer,
      input.cap,
    );
    if (asked <= input.cap && counter >= input.cap * 0.92) {
      return {
        reply: `Fine. $${counter}. You're lucky I skipped lunch. Take the money before I come to my senses.`,
        offer: counter,
        status: "accepted",
        suspicion,
        mood: "deal",
      };
    }
    return {
      reply: `$${asked}? Cute. I'll do $${counter}, and only because you reminded me of a guy I owe money to.`,
      offer: counter,
      status: "negotiating",
      suspicion,
      mood: counter > input.currentOffer ? "smug" : "annoyed",
    };
  }

  const bump = input.message.trim().length > 45 ? Math.max(1, Math.round(input.currentOffer * 0.08)) : 0;
  const offer = clampInt(input.currentOffer + bump, 1, input.cap);
  return {
    reply: pick(
      [
        `Nice speech. I'll go $${offer}. Not because I believe you, but because you're blocking the door.`,
        `I've heard better stories from a parking meter. Still: $${offer}.`,
        `You've got persistence. I've got heartburn. $${offer}, and we're both disappointed.`,
        `Keep talking like that and I might start liking you. $${offer}. Don't get ideas.`,
      ],
      seed,
    ),
    offer,
    status: "negotiating",
    suspicion,
    mood: pick(["amused", "smug", "suspicious", "neutral"], seed),
  };
}
