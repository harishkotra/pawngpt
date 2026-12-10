import type { Metadata, Viewport } from "next";
import { Fraunces, Space_Mono } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const mono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PawnGPT — Everything has a price. Convince me.",
  description:
    "Negotiate with Solly Grift, a sarcastic AI pawn shop owner. Bring an object, talk up its value, and try to walk out with more fictional cash than you deserve.",
};

export const viewport: Viewport = {
  themeColor: "#f4e7cd",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${mono.variable} font-mono text-ink antialiased`}>
        {children}
      </body>
    </html>
  );
}
