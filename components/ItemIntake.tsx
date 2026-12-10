"use client";

import { useRef, useState } from "react";

const MAX_BYTES = 4 * 1024 * 1024;
const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];

const EXAMPLES = [
  "A spoon that allegedly belonged to Elon Musk",
  "A haunted lava lamp",
  "A 2003 flip phone, still warm",
  "My grandmother's brass compass",
];

interface IntakeImage {
  dataUrl: string;
  name: string;
  size: number;
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read that file."));
    reader.readAsDataURL(file);
  });
}

export function ItemIntake({
  busy,
  onAppraise,
}: {
  busy: boolean;
  onAppraise: (input: { description: string; image: string | null }) => void;
}) {
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<IntakeImage | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined | null) {
    if (!file) return;
    setLocalError(null);
    if (!ACCEPTED.includes(file.type)) {
      setLocalError("Solly buys a lot of junk, but not that kind of file. Use PNG, JPEG or WebP.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setLocalError("That photo is over 4 MB. Squint harder and try a smaller one.");
      return;
    }
    try {
      const dataUrl = await readFile(file);
      setImage({ dataUrl, name: file.name, size: file.size });
    } catch {
      setLocalError("Could not read that image. Try another.");
    }
  }

  function submit() {
    if (busy) return;
    if (!image && !description.trim()) {
      setLocalError("Show me something: a photo, a description, or both.");
      return;
    }
    setLocalError(null);
    onAppraise({ description: description.trim(), image: image?.dataUrl ?? null });
  }

  return (
    <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <div>
          <h2 className="font-display text-3xl font-black leading-tight tracking-tight sm:text-4xl">
            What&apos;ve you got?
          </h2>
          <p className="mt-1 font-mono text-[11px] leading-relaxed text-ink-soft">
            Put it on the counter. Photo optional, tall tales encouraged. I&apos;ll tell you what
            it&apos;s worth and then offer you less.
          </p>
        </div>

        {image ? (
          <figure className="paper-panel-sm relative p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.dataUrl}
              alt={`Preview of ${image.name}`}
              className="mx-auto max-h-44 w-auto max-w-full object-contain"
            />
            <button
              type="button"
              onClick={() => setImage(null)}
              className="absolute right-1 top-1 grid h-7 w-7 place-items-center border-2 border-ink bg-cream font-mono text-xs font-bold shadow-ticket-sm transition-colors hover:bg-rust hover:text-cream"
              aria-label="Remove photo"
            >
              ✕
            </button>
            <figcaption className="mt-1 truncate border-t border-dashed border-ink/25 px-1 pt-1 font-mono text-[9px] uppercase tracking-wider text-ink-soft">
              {image.name} · {(image.size / 1024).toFixed(0)} KB
            </figcaption>
          </figure>
        ) : (
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                fileRef.current?.click();
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              void handleFile(event.dataTransfer.files?.[0]);
            }}
            className={`group flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed px-4 py-8 text-center transition-colors ${
              dragging
                ? "border-rust bg-amber/20"
                : "border-ink/40 bg-paper/60 hover:border-ink hover:bg-amber/10"
            }`}
          >
            <svg width="42" height="34" viewBox="0 0 42 34" aria-hidden="true" fill="none">
              <rect x="1.5" y="6.5" width="39" height="26" rx="2" stroke="currentColor" strokeWidth="2" />
              <path d="M6 7 9 1h9l3 6" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
              <circle cx="21" cy="19" r="7" stroke="currentColor" strokeWidth="2" />
              <circle cx="34" cy="12" r="2" fill="currentColor" />
            </svg>
            <span className="font-display text-lg font-bold">Drop a photo here</span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink-soft">
              or click to browse · PNG, JPEG, WebP · 4 MB
            </span>
            <input
              ref={fileRef}
              type="file"
              accept={ACCEPTED.join(",")}
              className="hidden"
              onChange={(event) => {
                void handleFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </div>
        )}

        <div>
          <label htmlFor="item-description" className="label mb-1.5 block">
            Describe it (or lie about it)
          </label>
          <textarea
            id="item-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={600}
            rows={3}
            placeholder="e.g. A brass compass. Smells like a ship. My grandfather swears it pointed to gold."
            className="field resize-none"
          />
          <div className="mt-1 flex justify-between font-mono text-[9px] uppercase tracking-wider text-ink-soft">
            <span>Photo helps. A good story helps more.</span>
            <span className={description.length > 560 ? "text-rust" : ""}>
              {description.length}/600
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => setDescription(example)}
              className="border border-ink/40 bg-cream px-2 py-1 font-mono text-[10px] text-ink-soft transition-colors hover:border-ink hover:bg-amber/20 hover:text-ink"
            >
              {example}
            </button>
          ))}
        </div>

        {localError && (
          <p className="border-2 border-rust bg-rust/10 px-3 py-2 font-mono text-[11px] text-rust">
            {localError}
          </p>
        )}

        <div className="flex flex-col gap-2 border-t-2 border-dotted border-ink/25 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[9px] uppercase leading-relaxed tracking-wider text-ink-soft">
            Offers are fictional. Regrets are complimentary.
          </p>
          <button type="button" onClick={submit} disabled={busy} className="btn-primary">
            {busy ? "Squinting at it…" : "Appraise it"}
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
