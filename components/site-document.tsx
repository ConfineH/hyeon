import type { ReactNode } from "react";
import { Manrope, Newsreader } from "next/font/google";
import type { Language } from "@/lib/copy";
import { structuredData } from "@/lib/structured-data";
import "@/app/globals.css";
import "@/app/rework.css";

const body = Manrope({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Newsreader({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export function SiteDocument({ children, language }: { children: ReactNode; language: Language }) {
  const jsonLd = JSON.stringify(structuredData(language)).replace(/</g, "\\u003c");
  return <html lang={language} className={`${body.variable} ${display.variable}`}><body><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} /><script dangerouslySetInnerHTML={{ __html: "if(new URLSearchParams(location.search).has(\"motionDebug\")){const origin=performance.now(),rows=[],events=[],ids=new WeakMap();let nextId=0;document.addEventListener(\"animationstart\",e=>{if(e.target.closest?.(\".hero\"))events.push({t:Math.round(performance.now()-origin),name:e.animationName,target:e.target.className});});function sample(){const n=document.querySelector(\".hero-title-part\");if(n){if(!ids.has(n))ids.set(n,++nextId);const s=getComputedStyle(n);rows.push({t:Math.round(performance.now()-origin),node:ids.get(n),opacity:s.opacity,transform:s.transform,animation:s.animationName,fonts:document.fonts.status});}if(performance.now()-origin<1600)requestAnimationFrame(sample);else{const drops=rows.filter((r,i)=>i&&Number(r.opacity)<Number(rows[i-1].opacity)-.05);console.info(\"MOTION_TRACE \"+JSON.stringify({navigation:performance.getEntriesByType(\"navigation\")[0]?.type,first:rows.slice(0,8),last:rows.slice(-3),nodes:nextId,drops,events}));}}requestAnimationFrame(sample);}" }} />{children}</body></html>;
}

