"use client";

import { useEffect, useRef } from "react";
import { money } from "@/lib/format";
import type { ChatMessage } from "@/lib/types";

export function ChatLog({
  messages,
  thinking,
  className = "",
}: {
  messages: ChatMessage[];
  thinking: boolean;
  className?: string;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, thinking]);

  return (
    <div
      role="log"
      aria-live="polite"
      aria-label="Negotiation chat"
      className={`scroll-thin min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-5 ${className}`}
    >
      {messages.map((message) => {
        if (message.role === "system") {
          return (
            <div
              key={message.id}
              className="my-2 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.18em] text-ink-soft"
            >
              <span className="h-px flex-1 bg-ink/15" />
              <span className="max-w-[80%] text-center leading-relaxed">{message.text}</span>
              <span className="h-px flex-1 bg-ink/15" />
            </div>
          );
        }

        if (message.role === "user") {
          return (
            <div key={message.id} className="mb-3 flex animate-fadeUp flex-col items-end">
              <span className="label mb-1 mr-1">You</span>
              <div className="max-w-[85%] border-2 border-ink bg-amber px-3 py-2 font-mono text-[13px] leading-relaxed text-ink shadow-ticket-sm">
                {message.text}
              </div>
            </div>
          );
        }

        return (
          <div key={message.id} className="mb-3 flex animate-fadeUp items-start gap-2">
            <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-ink bg-burgundy font-display text-[10px] font-black text-cream">
              SG
            </div>
            <div className="min-w-0 max-w-[90%]">
              <span className="label mb-1 block">Solly</span>
              <div className="border-2 border-ink/80 bg-paper px-3 py-2 font-mono text-[13px] leading-relaxed shadow-ticket-sm">
                {message.text}
                {typeof message.offer === "number" && (
                  <div className="mt-2 inline-flex items-center gap-1 border-t border-dashed border-ink/30 pt-1 font-mono text-[10px] font-bold uppercase tracking-wider text-burgundy">
                    Offers {money(message.offer)}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {thinking && (
        <div className="mb-3 flex items-start gap-2">
          <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-ink bg-burgundy font-display text-[10px] font-black text-cream">
            SG
          </div>
          <div className="flex items-center gap-2 border-2 border-dashed border-ink/40 bg-paper/60 px-3 py-2 font-mono text-[11px] italic text-ink-soft">
            <span>Solly is counting his money</span>
            <span className="flex gap-0.5">
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="inline-block h-1 w-1 animate-bounce rounded-full bg-ink-soft"
                  style={{ animationDelay: `${dot * 0.15}s` }}
                />
              ))}
            </span>
          </div>
        </div>
      )}

      <div ref={endRef} />
    </div>
  );
}
