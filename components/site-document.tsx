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
  return <html lang={language} className={`${body.variable} ${display.variable}`} suppressHydrationWarning><body><script dangerouslySetInnerHTML={{ __html: welcomeNavigationScript }} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} /><script dangerouslySetInnerHTML={{ __html: "if(new URLSearchParams(location.search).has(\"motionDebug\")){const origin=performance.now(),rows=[],events=[],ids=new WeakMap();let nextId=0;document.addEventListener(\"animationstart\",e=>{if(e.target===document.documentElement||e.target.closest?.(\".hero\"))events.push({t:Math.round(performance.now()-origin),name:e.animationName,target:e.target.tagName+\".\"+e.target.className});});function sample(){const n=document.querySelector(\".hero-title-part\");if(n){if(!ids.has(n))ids.set(n,++nextId);const s=getComputedStyle(n);rows.push({t:Math.round(performance.now()-origin),node:ids.get(n),opacity:s.opacity,transform:s.transform,rootMode:document.documentElement.getAttribute(\"data-welcome\"),rootAnimation:getComputedStyle(document.documentElement).animationName});}if(performance.now()-origin<1800)requestAnimationFrame(sample);else{const drops=rows.filter((r,i)=>i&&Number(r.opacity)<Number(rows[i-1].opacity)-.05);console.info(\"MOTION_TRACE \"+JSON.stringify({navigation:performance.getEntriesByType(\"navigation\")[0]?.type,first:rows.slice(0,8),last:rows.slice(-3),nodes:nextId,drops,events}));}}requestAnimationFrame(sample);}" }} />{children}</body></html>;
}
