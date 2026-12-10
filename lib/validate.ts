import type { DealStatus, Mood } from "./types";

export const MOODS: Mood[] = [
  "neutral",
  "smug",
  "suspicious",
  "amused",
  "annoyed",
  "shocked",
  "pleased",
  "deal",
];

export function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/** Strips control characters, collapses whitespace, trims and caps length. */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

export function asMood(value: unknown, fallback: Mood = "neutral"): Mood {
  return typeof value === "string" && (MOODS as string[]).includes(value)
    ? (value as Mood)
    : fallback;
}

export function asStatus(value: unknown): DealStatus {
  if (value === "accepted" || value === "walked_away") return value;
  return "negotiating";
}

const IMAGE_DATA_URL = /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=\s]+$/;

export function isSupportedImage(value: unknown): value is string {
  return typeof value === "string" && value.length < 6_000_000 && IMAGE_DATA_URL.test(value);
}

export function imageByteLength(dataUrl: string): number {
  const base64 = dataUrl.split(",")[1] ?? "";
  return Math.floor((base64.length * 3) / 4);
}
