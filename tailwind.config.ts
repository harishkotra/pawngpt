import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#2a1a12",
        "ink-soft": "#5a4433",
        paper: "#f4e7cd",
        cream: "#fbf3e2",
        amber: "#e0a33a",
        "amber-deep": "#c07b22",
        rust: "#a8442b",
        burgundy: "#6f2b25",
        "burgundy-deep": "#4d1c18",
        shopgreen: "#2f5d50",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        ticket: "4px 4px 0 0 rgba(42,26,18,0.18)",
        "ticket-sm": "2px 2px 0 0 rgba(42,26,18,0.18)",
        inset: "inset 0 1px 0 rgba(255,255,255,0.5)",
      },
      keyframes: {
        bob: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-3px)" },
        },
        blink: {
          "0%, 92%, 100%": { transform: "scaleY(1)" },
          "95%": { transform: "scaleY(0.08)" },
        },
        wiggle: {
          "0%, 100%": { transform: "rotate(-1deg)" },
          "50%": { transform: "rotate(1deg)" },
        },
        stamp: {
          "0%": { opacity: "0", transform: "scale(1.6) rotate(-12deg)" },
          "60%": { opacity: "1", transform: "scale(0.95) rotate(-8deg)" },
          "100%": { opacity: "1", transform: "scale(1) rotate(-8deg)" },
        },
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        flicker: {
          "0%, 18%, 22%, 25%, 53%, 57%, 100%": { opacity: "1" },
          "20%, 24%, 55%": { opacity: "0.55" },
        },
        ticker: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        pop: {
          "0%": { transform: "scale(0.92)" },
          "60%": { transform: "scale(1.03)" },
          "100%": { transform: "scale(1)" },
        },
      },
      animation: {
        bob: "bob 5s ease-in-out infinite",
        blink: "blink 6.5s infinite",
        wiggle: "wiggle 0.5s ease-in-out 2",
        stamp: "stamp 0.45s cubic-bezier(0.2, 0.8, 0.3, 1) forwards",
        fadeUp: "fadeUp 0.25s ease-out both",
        flicker: "flicker 4s linear infinite",
        ticker: "ticker 30s linear infinite",
        pop: "pop 0.3s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
