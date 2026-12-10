"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChatLog } from "@/components/ChatLog";
import { Composer } from "@/components/Composer";
import { ItemIntake } from "@/components/ItemIntake";
import { Ledger } from "@/components/Ledger";
import { OfferTicket } from "@/components/OfferTicket";
import { ReceiptModal } from "@/components/ReceiptModal";
import { ShopkeeperAvatar, moodLabel } from "@/components/ShopkeeperAvatar";
import { SuspicionMeter } from "@/components/SuspicionMeter";
import { findClaim } from "@/lib/claims";
import { money, uid } from "@/lib/format";
import { buildMemorySummary } from "@/lib/memory";
import {
  emptySave,
  loadNegotiation,
  loadSave,
  persistNegotiation,
  persistSave,
} from "@/lib/storage";
import type {
  AcceptResponse,
  ApiError,
  AppraiseResponse,
  ChatMessage,
  Mood,
  NegotiateResponse,
  Negotiation,
  SaveState,
  Transaction,
} from "@/lib/types";

const SUGGESTIONS = [
  "It's vintage.",
  "I know what I have.",
  "Rent is due, Solly.",
  "One more dollar?",
];

const TICKER = [
  "We buy",
  "We sell",
  "We judge",
  "Cash only",
  "No refunds",
  "All sales final",
  "In stories we trust",
  "Ask about layaway",
];

const ASIDES: Record<Mood, string> = {
  neutral: "I buy low, sell high, and die alone. What can I do for you?",
  smug: "I've already decided what it's worth. This is theater.",
  suspicious: "That story had a lot of nouns in it.",
  amused: "You're a funny one. Funny doesn't pay rent.",
  annoyed: "There's a line out the door. It's imaginary, but still.",
  shocked: "Well. That's a new one.",
  pleased: "I like you. That won't affect the price.",
  deal: "Pleasure doing business. Allegedly.",
};

function systemMessage(text: string): ChatMessage {
  return { id: uid("msg"), role: "system", text, at: Date.now() };
}

function shopMessage(text: string, offer?: number | null): ChatMessage {
  return { id: uid("msg"), role: "shopkeeper", text, at: Date.now(), offer: offer ?? undefined };
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await response.json().catch(() => ({}))) as T & ApiError;
  if (!response.ok) {
    throw new Error(data?.error || `The shop went quiet (${response.status}). Try again.`);
  }
  return data as T;
}

function sollyAside(mood: Mood, suspicion: number, status: Negotiation["status"]): string {
  if (status === "accepted") return "Another masterpiece for the back room. Don't let the door hit you.";
  if (status === "walked_away") return "And stay out. Bring better junk next time.";
  if (suspicion >= 75) return "I've got a bat under this counter. It's for the bat.";
  if (suspicion >= 50) return "You've got the look of a man who reads the terms and conditions.";
  return ASIDES[mood];
}

export default function Home() {
  const [save, setSave] = useState<SaveState>(emptySave);
  const [negotiation, setNegotiation] = useState<Negotiation | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [busy, setBusy] = useState<"appraise" | "negotiate" | "accept" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setSave(loadSave());
    setNegotiation(loadNegotiation());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) persistSave(save);
  }, [save, hydrated]);

  useEffect(() => {
    if (hydrated) persistNegotiation(negotiation);
  }, [negotiation, hydrated]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const memorySummary = useMemo(() => buildMemorySummary(save), [save]);
  const mood: Mood = negotiation?.mood ?? "neutral";
  const suspicion = negotiation?.suspicion ?? save.memory.suspicion;

  function flash(message: string) {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }

  async function handleAppraise(input: { description: string; image: string | null }) {
    if (busy) return;
    setBusy("appraise");
    setError(null);
    try {
      const appraisal = await postJson<AppraiseResponse>("/api/appraise", {
        description: input.description,
        image: input.image,
        memorySummary,
        balance: save.balance,
      });

      const now = Date.now();
      setNegotiation({
        sid: appraisal.sid,
        itemName: appraisal.item,
        itemDescription: input.description,
        category: appraisal.category,
        condition: appraisal.condition,
        openingOffer: appraisal.openingOffer,
        currentOffer: appraisal.openingOffer,
        status: "negotiating",
        messages: [
          {
            id: uid("msg"),
            role: "system",
            text: `${appraisal.item} · ${appraisal.category} · ${appraisal.condition}`,
            at: now - 1,
          },
          shopMessage(appraisal.reply, appraisal.openingOffer),
        ],
        suspicion: appraisal.suspicion,
        mood: appraisal.mood,
        offerToken: appraisal.offerToken,
        createdAt: now,
        demo: appraisal.demo,
      });
      setImagePreview(input.image);
      setSave((previous) => ({
        ...previous,
        memory: {
          ...previous.memory,
          negotiations: previous.memory.negotiations + 1,
          suspicion: appraisal.suspicion,
        },
      }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Solly dropped his monocle. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function handleSend(text: string) {
    if (!negotiation || busy) return;
    if (!negotiation.offerToken) {
      setError("That offer is gone. Start fresh with a new item.");
      return;
    }
    const active = negotiation;
    const history = active.messages
      .filter(
        (message): message is ChatMessage & { role: "shopkeeper" | "user" } =>
          message.role === "shopkeeper" || message.role === "user",
      )
      .slice(-12)
      .map((message) => ({ role: message.role, text: message.text }));

    const userMessage: ChatMessage = {
      id: uid("msg"),
      role: "user",
      text,
      at: Date.now(),
    };

    setNegotiation((previous) =>
      previous ? { ...previous, messages: [...previous.messages, userMessage] } : previous,
    );
    setBusy("negotiate");
    setError(null);

    try {
      const response = await postJson<NegotiateResponse>("/api/negotiate", {
        token: active.offerToken,
        message: text,
        memorySummary,
        suspicion: active.suspicion,
        history,
      });

      setNegotiation((previous) => {
        if (!previous) return previous;
        const messages = [...previous.messages, shopMessage(response.reply, response.offer)];
        if (response.status === "walked_away") {
          messages.push(systemMessage("Solly folds his newspaper. The conversation is over."));
        }
        return {
          ...previous,
          messages,
          currentOffer: response.offer,
          status: response.status,
          suspicion: response.suspicion,
          mood: response.mood,
          offerToken: response.offerToken,
          demo: response.demo ?? previous.demo,
        };
      });
      setSave((previous) => ({
        ...previous,
        memory: { ...previous.memory, suspicion: response.suspicion },
      }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The line went dead. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function handleAccept() {
    if (!negotiation || busy || !negotiation.offerToken || negotiation.currentOffer === null) return;
    const active = negotiation;
    setBusy("accept");
    setError(null);

    try {
      const accepted = await postJson<AcceptResponse>("/api/accept", {
        token: active.offerToken,
      });

      const at = accepted.acceptedAt ?? Date.now();
      const lastLine =
        [...active.messages].reverse().find((message) => message.role === "shopkeeper")?.text ??
        "Pleasure doing business. Allegedly.";
      const transaction: Transaction = {
        id: uid("tx"),
        item: active.itemName,
        category: active.category,
        openingOffer: active.openingOffer,
        finalPrice: accepted.amount,
        quip: lastLine.replace(/^["“]|["”]$/g, ""),
        at,
        receiptNo: accepted.receiptNo,
      };
      const claims = active.messages
        .filter((message) => message.role === "user" && findClaim(message.text))
        .map((message) => `${active.itemName}: ${message.text.slice(0, 90)}`);

      setSave((previous) => ({
        balance: previous.balance + accepted.amount,
        transactions: [transaction, ...previous.transactions].slice(0, 40),
        memory: {
          ...previous.memory,
          deals: [
            ...previous.memory.deals,
            {
              item: active.itemName,
              category: active.category,
              paid: accepted.amount,
              at,
            },
          ].slice(-20),
          claims: claims.length
            ? [...previous.memory.claims, ...claims].slice(-10)
            : previous.memory.claims,
          suspicion: active.suspicion,
        },
      }));

      setNegotiation((previous) =>
        previous
          ? {
              ...previous,
              status: "accepted",
              mood: "deal",
              currentOffer: accepted.amount,
              messages: [
                ...previous.messages,
                systemMessage(`Deal closed · ${money(accepted.amount)} paid in fictional cash`),
              ],
            }
          : previous,
      );
      setReceipt(transaction);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The deal slipped through my fingers.");
    } finally {
      setBusy(null);
    }
  }

  function handleNext() {
    if (negotiation?.status === "negotiating") {
      const leave = window.confirm("Leave the counter? Solly will remember this.");
      if (!leave) return;
    }
    setNegotiation(null);
    setImagePreview(null);
    setError(null);
  }

  const userTurns = negotiation?.messages.filter((message) => message.role === "user").length ?? 0;
  const suggestions = negotiation && userTurns < 2 ? SUGGESTIONS : [];

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1500px] flex-col gap-3 p-3 sm:p-4 lg:h-dvh lg:overflow-hidden">
      {/* Header */}
      <header className="paper-panel relative flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="rivet left-2 top-2" />
        <span className="rivet right-2 top-2" />
        <span className="rivet bottom-2 left-2" />
        <span className="rivet bottom-2 right-2" />

        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-ink bg-burgundy font-display text-2xl font-black text-cream shadow-ticket-sm">
            $
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-end gap-x-2 gap-y-0.5">
              <h1 className="font-display text-3xl font-black leading-none tracking-tight sm:text-4xl">
                PAWN<span className="text-rust">GPT</span>
              </h1>
              <span className="mb-0.5 border border-ink/50 px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase tracking-[0.18em] text-ink-soft">
                Est. 1974
              </span>
            </div>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft sm:text-[11px]">
              Everything has a price. Convince me.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 border-2 border-ink bg-paper px-3 py-1.5 shadow-ticket-sm">
          <div className="grid h-8 w-8 place-items-center rounded-full border-2 border-ink bg-amber font-display text-lg font-black">
            $
          </div>
          <div>
            <div className="label leading-none">Your roll</div>
            <div
              key={save.balance}
              className="animate-pop font-mono text-xl font-bold leading-none tabular-nums"
            >
              {money(save.balance)}
            </div>
          </div>
        </div>
      </header>

      {/* Ticker */}
      <div className="overflow-hidden border-y-2 border-ink/70 bg-burgundy text-paper">
        <div className="flex w-max animate-ticker items-center py-1.5 font-mono text-[9px] uppercase tracking-[0.25em]">
          {[...TICKER, ...TICKER, ...TICKER, ...TICKER].map((entry, index) => (
            <span key={index} className="flex items-center whitespace-nowrap">
              <span className="px-4">{entry}</span>
              <span className="text-amber">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* Main */}
      <main className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)]">
        {/* Sidebar */}
        <aside className="scroll-thin order-2 flex flex-col gap-3 lg:order-1 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          <section className="paper-panel relative overflow-hidden p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 animate-flicker rounded-full bg-rust" />
                  <span className="label">Behind the counter</span>
                </div>
                <h2 className="mt-1 font-display text-xl font-black leading-none">Solly Grift</h2>
              </div>
              <span className="stamp text-[9px] text-shopgreen">Open</span>
            </div>

            <div className="mx-auto mt-3 w-full max-w-[210px]">
              <div className="overflow-hidden rounded-t-[105px] border-2 border-ink bg-paper p-2 pb-0 shadow-ticket-sm">
                <ShopkeeperAvatar mood={mood} className="w-full" />
              </div>
              <div className="mx-auto h-2 w-4/5 border-2 border-t-0 border-ink bg-burgundy" />
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-dashed border-ink/30 pt-2">
              <span className="font-mono text-[9px] uppercase tracking-wider text-ink-soft">
                Currently
              </span>
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
                {moodLabel(mood)}
              </span>
            </div>
            <p className="mt-2 min-h-[2.5rem] font-mono text-[11px] italic leading-relaxed text-ink-soft">
              &ldquo;{sollyAside(mood, suspicion, negotiation?.status ?? "negotiating")}&rdquo;
            </p>
          </section>

          <SuspicionMeter value={suspicion} />

          <Ledger
            transactions={save.transactions}
            onSelect={(transaction) => setReceipt(transaction)}
            className="lg:flex-none"
          />
        </aside>

        {/* Counter / chat */}
        <section className="paper-panel order-1 flex min-h-[540px] flex-col overflow-hidden lg:order-2 lg:min-h-0">
          {error && (
            <div className="flex items-start justify-between gap-2 border-b-2 border-rust/40 bg-rust/10 px-3 py-2 font-mono text-[11px] leading-relaxed text-rust">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                className="shrink-0 font-bold"
                aria-label="Dismiss error"
              >
                ✕
              </button>
            </div>
          )}

          {negotiation ? (
            <>
              <div className="flex items-center gap-3 border-b-2 border-ink/20 bg-paper/60 px-3 py-2 sm:px-4">
                {imagePreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imagePreview}
                    alt=""
                    className="h-10 w-10 shrink-0 border-2 border-ink object-cover"
                  />
                ) : (
                  <div className="grid h-10 w-10 shrink-0 place-items-center border-2 border-ink bg-cream font-display text-lg font-black">
                    ?
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate font-display text-base font-black leading-tight">
                      {negotiation.itemName}
                    </h2>
                    {negotiation.demo && (
                      <span
                        className="shrink-0 border border-ink/40 px-1 font-mono text-[8px] uppercase tracking-wider text-ink-soft"
                        title="No SUBQ_API_KEY set: Solly is running on canned beans."
                      >
                        Demo
                      </span>
                    )}
                  </div>
                  <p className="truncate font-mono text-[9px] uppercase tracking-wider text-ink-soft">
                    {negotiation.category} · {negotiation.condition} ·{" "}
                    {negotiation.status === "negotiating"
                      ? "negotiating"
                      : negotiation.status === "accepted"
                        ? "sold"
                        : "deal off"}
                  </p>
                </div>
                {negotiation.status === "negotiating" && (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="shrink-0 border border-ink/40 px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-ink-soft transition-colors hover:border-ink hover:text-ink"
                  >
                    Leave
                  </button>
                )}
              </div>

              <div className="px-3 pt-4 sm:px-4">
                <OfferTicket
                  offer={negotiation.currentOffer}
                  openingOffer={negotiation.openingOffer}
                  status={negotiation.status}
                  busy={busy === "accept"}
                  onAccept={handleAccept}
                  onNext={handleNext}
                />
              </div>

              <ChatLog messages={negotiation.messages} thinking={busy === "negotiate"} />

              <Composer
                disabled={negotiation.status !== "negotiating" || !negotiation.offerToken}
                busy={busy !== null}
                onSend={handleSend}
                suggestions={suggestions}
                placeholder={
                  negotiation.status === "negotiating"
                    ? "Make your case, kid…"
                    : "This negotiation is closed."
                }
              />
            </>
          ) : (
            <ItemIntake busy={busy === "appraise"} onAppraise={handleAppraise} />
          )}
        </section>
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 font-mono text-[8px] uppercase tracking-[0.18em] text-ink-soft">
        <span>PawnGPT · fictional money, real attitude</span>
        <span className="hidden sm:inline">No spoons were harmed · Est. 1974</span>
        <span className="text-[9px] normal-case tracking-wide">
          Built by{" "}
          <a
            href="https://harishkotra.me"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-dotted underline-offset-2 transition-colors hover:text-ink"
          >
            Harish Kotra
          </a>
          {" · "}
          <a
            href="https://dailybuild.xyz"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-dotted underline-offset-2 transition-colors hover:text-ink"
          >
            Checkout my other builds
          </a>
        </span>
      </footer>

      {receipt && (
        <ReceiptModal transaction={receipt} onClose={() => setReceipt(null)} onToast={flash} />
      )}

      {toast && (
        <div className="fixed bottom-4 left-1/2 z-[60] -translate-x-1/2 animate-fadeUp whitespace-nowrap border-2 border-ink bg-ink px-4 py-2 font-mono text-[11px] text-paper shadow-ticket">
          {toast}
        </div>
      )}
    </div>
  );
}
