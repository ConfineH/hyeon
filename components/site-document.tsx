import type { ReactNode } from "react";
import { Manrope, Newsreader } from "next/font/google";
import type { Language } from "@/lib/copy";
import { structuredData } from "@/lib/structured-data";
import "@/app/globals.css";
import "@/app/rework.css";

const body = Manrope({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Newsreader({ subsets: ["latin"], variable: "--font-display", display: "swap" });

// Select the document's single entrance before hero markup is parsed.
const welcomeNavigationScript = `try {
  const navigation = performance.getEntriesByType("navigation")[0];
  if (location.hash || navigation?.type === "reload" || navigation?.type === "back_forward") {
    document.documentElement.setAttribute("data-welcome", "skip");
  } else if (typeof CSS !== "undefined" && "registerProperty" in CSS) {
    document.documentElement.setAttribute("data-welcome", "play");
  }
} catch { /* Unsupported navigation APIs leave the content visible. */ }`;

export function SiteDocument({ children, language }: { children: ReactNode; language: Language }) {
  const jsonLd = JSON.stringify(structuredData(language)).replace(/</g, "\\u003c");
  return <html lang={language} className={`${body.variable} ${display.variable}`} suppressHydrationWarning><body><script dangerouslySetInnerHTML={{ __html: welcomeNavigationScript }} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />{children}</body></html>;
}
