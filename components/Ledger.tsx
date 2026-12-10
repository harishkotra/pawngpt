import { money, shortDate } from "@/lib/format";
import type { Transaction } from "@/lib/types";

export function Ledger({
  transactions,
  onSelect,
  className = "",
}: {
  transactions: Transaction[];
  onSelect: (transaction: Transaction) => void;
  className?: string;
}) {
  const total = transactions.reduce((sum, transaction) => sum + transaction.finalPrice, 0);

  return (
    <div className={`paper-panel flex min-h-0 flex-col p-4 ${className}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="label">The Ledger</h2>
        <span className="font-mono text-[10px] uppercase tracking-wider text-ink-soft">
          {transactions.length} {transactions.length === 1 ? "deal" : "deals"}
        </span>
      </div>

      {transactions.length === 0 ? (
        <p className="mt-3 border border-dashed border-ink/30 p-3 font-mono text-[11px] leading-relaxed text-ink-soft">
          No deals yet. Your pockets are empty and my patience is thinner than the paper on this
          receipt.
        </p>
      ) : (
        <>
          <ul className="scroll-thin mt-2 max-h-48 divide-y divide-dashed divide-ink/20 overflow-y-auto pr-1 lg:max-h-56">
            {transactions.map((transaction) => (
              <li key={transaction.id}>
                <button
                  type="button"
                  onClick={() => onSelect(transaction)}
                  className="group flex w-full items-center justify-between gap-3 py-2 text-left transition-colors hover:bg-amber/15"
                  title="View receipt"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-mono text-[12px] font-bold text-ink">
                      {transaction.item}
                    </span>
                    <span className="block font-mono text-[9px] uppercase tracking-wider text-ink-soft">
                      {shortDate(transaction.at)} · {transaction.category}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-burgundy group-hover:underline">
                    {money(transaction.finalPrice)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex items-center justify-between border-t-2 border-dotted border-ink/30 pt-2 font-mono text-[10px] uppercase tracking-wider text-ink-soft">
            <span>Total paid out</span>
            <span className="font-bold text-ink">{money(total)}</span>
          </div>
        </>
      )}
    </div>
  );
}
