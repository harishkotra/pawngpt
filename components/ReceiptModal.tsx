"use client";

import { useEffect, useState } from "react";
import { money, receiptDate } from "@/lib/format";
import type { Transaction } from "@/lib/types";

function receiptNumber(transaction: Transaction): string {
  return transaction.receiptNo ?? transaction.id.replace(/[^a-z0-9]/gi, "").slice(-8).toUpperCase();
}

export function buildReceiptText(transaction: Transaction): string {
  const number = receiptNumber(transaction);
  return [
    "GRIFT & SONS PAWN & CURIOS",
    "EST. 1974 · WE BUY YOUR REGRETS",
    "--------------------------------",
    `RECEIPT #${number}`,
    `DATE: ${receiptDate(transaction.at)}`,
    `ITEM: ${transaction.item}`,
    `OPENING OFFER: ${money(transaction.openingOffer)}`,
    `FINAL PRICE: ${money(transaction.finalPrice)}`,
    "PAID: FICTIONAL CASH",
    "--------------------------------",
    `"${transaction.quip}"`,
    "— SOLLY GRIFT, PROPRIETOR",
    "--------------------------------",
    "PawnGPT · Everything has a price.",
  ].join("\n");
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function ReceiptModal({
  transaction,
  onClose,
  onToast,
}: {
  transaction: Transaction;
  onClose: () => void;
  onToast: (message: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const number = receiptNumber(transaction);
  const receiptText = buildReceiptText(transaction);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleCopy() {
    const ok = await copyText(receiptText);
    setCopied(ok);
    onToast(ok ? "Receipt copied. Go brag." : "Couldn't copy. Select it by hand, champ.");
  }

  async function handleShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "My PawnGPT receipt", text: receiptText });
        return;
      } catch {
        // User cancelled or sharing failed; fall back to copying.
      }
    }
    await handleCopy();
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/65 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-title"
        className="w-full max-w-[390px] animate-fadeUp"
      >
        <div className="relative border-2 border-ink bg-cream p-5 font-mono text-ink shadow-ticket">
          <div className="pointer-events-none absolute inset-1.5 border border-dashed border-ink/25" />
          <div className="relative">
            <div className="text-center">
              <h2 id="receipt-title" className="font-display text-2xl font-black leading-none">
                Grift &amp; Sons
              </h2>
              <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.28em]">Pawn &amp; Curios</p>
              <p className="mt-0.5 text-[8px] uppercase tracking-[0.18em] text-ink-soft">
                Est. 1974 · We buy your regrets
              </p>
            </div>

            <div className="my-4 border-y-2 border-dashed border-ink/40 py-2 text-[10px] uppercase tracking-wider">
              <div className="flex justify-between gap-2">
                <span>Receipt</span>
                <span className="font-bold">#{number}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Date</span>
                <span>{receiptDate(transaction.at)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Clerk</span>
                <span>S. Grift</span>
              </div>
            </div>

            <div className="space-y-1 text-[11px]">
              <div className="flex items-start justify-between gap-3">
                <span className="uppercase tracking-wider text-ink-soft">Item</span>
                <span className="max-w-[65%] text-right font-bold">{transaction.item}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="uppercase tracking-wider text-ink-soft">Opening</span>
                <span>{money(transaction.openingOffer)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="uppercase tracking-wider text-ink-soft">Final</span>
                <span className="font-bold">{money(transaction.finalPrice)}</span>
              </div>
            </div>

            <div className="my-3 border-y-2 border-ink py-2 text-center">
              <div className="text-[9px] uppercase tracking-[0.2em] text-ink-soft">Paid in full</div>
              <div className="font-display text-4xl font-black leading-none text-burgundy">
                {money(transaction.finalPrice)}
              </div>
              <div className="mt-1 text-[8px] uppercase tracking-[0.18em] text-ink-soft">
                Fictional cash · no refunds
              </div>
            </div>

            <blockquote className="min-h-[3.5rem] text-center text-[11px] italic leading-relaxed">
              &ldquo;{transaction.quip}&rdquo;
              <footer className="mt-1 not-italic text-[8px] uppercase tracking-[0.2em] text-ink-soft">
                — Solly Grift, proprietor
              </footer>
            </blockquote>

            <div className="mt-4 flex flex-col items-center gap-1">
              <div className="barcode h-9 w-4/5 opacity-80" aria-hidden="true" />
              <div className="text-[8px] tracking-[0.3em]">{number}</div>
            </div>

            <p className="mt-3 text-center text-[8px] uppercase tracking-[0.16em] text-ink-soft">
              Thank you for your questionable merchandise.
              <br />
              No refunds · No returns · No exceptions
            </p>
          </div>

          <div className="stamp absolute right-3 top-24 animate-stamp text-rust">Paid</div>
        </div>

        <div className="mt-3 flex gap-2">
          <button type="button" onClick={handleCopy} className="btn-ghost flex-1">
            {copied ? "Copied!" : "Copy"}
          </button>
          <button type="button" onClick={handleShare} className="btn-amber flex-1">
            Share
          </button>
          <button type="button" onClick={onClose} className="btn-primary flex-1">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
