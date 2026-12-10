const DEFAULT_BASE_URL = "https://api.subq.ai/v1";
const DEFAULT_MODEL = "subq-savant-1.4";

export class SavantError extends Error {
  status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "SavantError";
    this.status = status;
  }
}

export function hasSubqKey(): boolean {
  return Boolean(process.env.SUBQ_API_KEY);
}

export function subqModel(): string {
  return process.env.SUBQ_MODEL || DEFAULT_MODEL;
}

interface SavantOptions {
  system: string;
  user: string;
  imageDataUrl?: string | null;
  maxOutputTokens?: number;
}

/**
 * Calls SubQ Savant 1.4 through the OpenAI-compatible Responses API.
 * Savant accepts images as `input_image` parts (see SubQ docs: Sending files).
 */
export async function askSavant(options: SavantOptions): Promise<string> {
  const apiKey = process.env.SUBQ_API_KEY;
  if (!apiKey) throw new SavantError("Missing SUBQ_API_KEY", 503);

  const baseUrl = (process.env.SUBQ_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const content: Array<Record<string, unknown>> = [
    { type: "input_text", text: options.user },
  ];
  if (options.imageDataUrl) {
    content.push({ type: "input_image", image_url: options.imageDataUrl });
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/responses`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: subqModel(),
        input: [
          { role: "system", content: options.system },
          { role: "user", content },
        ],
        max_output_tokens: options.maxOutputTokens ?? 500,
      }),
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new SavantError("Could not reach SubQ. Check your connection and SUBQ_BASE_URL.", 502);
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new SavantError(
      `SubQ API error ${response.status}${detail ? `: ${detail.slice(0, 180)}` : ""}`,
      502,
    );
  }

  const data = (await response.json()) as Record<string, unknown>;
  const text = extractText(data);
  if (!text) throw new SavantError("SubQ returned an empty response.", 502);
  return text;
}

function extractText(data: Record<string, unknown>): string {
  if (typeof data.output_text === "string" && data.output_text.trim()) {
    return data.output_text.trim();
  }

  const output = data.output;
  if (Array.isArray(output)) {
    for (const item of output) {
      if (!item || typeof item !== "object") continue;
      const record = item as Record<string, unknown>;
      if (record.type !== "message" || !Array.isArray(record.content)) continue;
      for (const part of record.content) {
        if (!part || typeof part !== "object") continue;
        const contentPart = part as Record<string, unknown>;
        if (contentPart.type === "output_text" && typeof contentPart.text === "string") {
          return contentPart.text.trim();
        }
      }
    }
  }

  // Defensive fallback for a Chat Completions-shaped response.
  const choices = data.choices;
  if (Array.isArray(choices) && choices[0]?.message?.content) {
    return String(choices[0].message.content).trim();
  }

  return "";
}

/** Parses JSON even when the model wraps it in prose or a markdown fence. */
export function parseJsonLoose<T>(text: string): T | null {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Fall through to brace extraction.
  }
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    } catch {
      return null;
    }
  }
  return null;
}
