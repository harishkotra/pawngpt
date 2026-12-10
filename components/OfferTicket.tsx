import { money } from "@/lib/format";
import type { DealStatus } from "@/lib/types";

interface OfferTicketProps {
  offer: number | null;
  openingOffer: number;
  status: DealStatus;
  busy: boolean;
  onAccept: () => void;
  onNext: () => void;
}

export function OfferTicket({
  offer,
  openingOffer,
  status,
  busy,
  onAccept,
  onNext,
}: OfferTicketProps) {
  return (
    <div className="ticket relative border-2 border-ink/80 px-4 py-3 shadow-ticket-sm">
      <span className="absolute -top-3 left-4 bg-ink px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-paper">
        On the table
      </span>

      {status === "walked_away" ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="stamp text-rust">Deal off</span>
            <p className="mt-2 font-mono text-[11px] text-ink-soft">
              Solly has decided your treasure is his problem no longer.
            </p>
          </div>
          <button type="button" className="btn-ghost" onClick={onNext}>
            Try another item
          </button>
        </div>
      ) : status === "accepted" ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="stamp animate-stamp text-shopgreen">Sold</span>
            <p className="mt-2 font-mono text-[11px] text-ink-soft">
              Paid {money(offer ?? openingOffer)} in fictional cash. Receipt on file.
            </p>
          </div>
          <button type="button" className="btn-amber" onClick={onNext}>
            Next customer
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="label">Current offer</div>
            <div
              key={offer ?? "none"}
              className="animate-pop font-display text-4xl font-black leading-none tracking-tight text-burgundy"
            >
              {offer === null ? "—" : money(offer)}
            </div>
            <div className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-ink-soft">
              Opened at {money(openingOffer)} · cash, no questions
            </div>
          </div>
          <button
            type="button"
            className="btn-primary min-w-[150px]"
            onClick={onAccept}
            disabled={busy || offer === null}
            aria-label={offer === null ? "No offer to accept" : `Accept deal for ${money(offer)}`}
          >
            {busy ? "Counting bills…" : "Accept deal"}
          </button>
        </div>
      )}
    </div>
  );
}
