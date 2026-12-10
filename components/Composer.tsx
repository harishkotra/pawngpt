"use client";

import { useRef, useState } from "react";

export function Composer({
  disabled,
  busy,
  onSend,
  suggestions = [],
  placeholder = "Make your case, kid…",
}: {
  disabled: boolean;
  busy: boolean;
  onSend: (message: string) => void;
  suggestions?: string[];
  placeholder?: string;
}) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function submit() {
    const message = value.trim();
    if (!message || disabled || busy) return;
    onSend(message);
    setValue("");
    inputRef.current?.focus();
  }

  return (
    <div className="border-t-2 border-ink/20 bg-paper/60 px-3 pb-3 pt-2 sm:px-4">
      {suggestions.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={disabled || busy}
              onClick={() => {
                setValue(suggestion);
                inputRef.current?.focus();
              }}
              className="border border-ink/40 bg-cream px-2 py-1 font-mono text-[10px] text-ink-soft transition-colors hover:border-ink hover:bg-amber/20 hover:text-ink disabled:opacity-40"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      <form
        className="flex items-stretch gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <input
          ref={inputRef}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          maxLength={400}
          disabled={disabled}
          placeholder={placeholder}
          aria-label="Your message to Solly"
          className="field min-w-0 flex-1 disabled:opacity-50"
        />
        <button
          type="submit"
          className="btn-amber shrink-0 px-3 sm:px-4"
          disabled={disabled || busy || !value.trim()}
          aria-label="Send message"
        >
          <span className="hidden sm:inline">Send</span>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none">
            <path
              d="M2 8h11M9 4l4 4-4 4"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </form>
    </div>
  );
}
