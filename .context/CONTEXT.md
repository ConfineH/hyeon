# Contracts
lib/site.ts owns contact details, verified product links and the canonical origin https://joseahyeon.com. Do not derive canonicals from VERCEL_URL or NEXT_PUBLIC_SITE_URL.
Fachada points to https://fachada.app. www.fachada.app redirects there. fachada.vercel.app is a different app.
English is /en, Spanish is /. /en/ currently redirects to /en. Both have independent root layouts sharing SiteDocument, so html lang is correct without client-side switching.

# Architecture
Static Next.js export; next/image remains unoptimized.
Shared server component: components/portfolio.tsx. Bilingual copy: lib/copy.ts.
Motion is progressive enhancement in components/motion.tsx and app/rework.css. The welcome animates --welcome-progress once on html for 700ms. Hero children inherit its opacity/18px translation, so React hydration recovery cannot restart it by replacing those children. There is no separate zoom, stagger or font-ready trigger. A pre-paint inline navigation check skips only the welcome on refresh, history and deep-link loads, preventing the visible old document from being replaced by an invisible hero. Fresh visits retain the welcome and all routes retain scroll motion. Headline text retains real whitespace and natural wrapping. Project visual and copy reveal independently so stacked mobile copy cannot finish its entrance offscreen.
Hash navigation suppresses only the landing reveal; focus cancels the focused group, while later sections remain observed. No pending/hidden state is applied. Reduced-motion disables CSS animations and stops active reveals.
Route-group layouts delegate fonts, JSON-LD and document structure to components/site-document.tsx.
Metadata factory: lib/metadata.ts.
The portrait stays in the page and in the Person image. Share cards use public/og-en.png and public/og-es.png. The English card is the approved artwork; the Spanish card changes only the two translated lines.
Real product captures are in public/projects. Migajas shows only the catalogue, with the account header excluded. Meant To shows the public landing page.

# Direction
The owner approved a professional portfolio mockup on 17 November 2026. Supersedes previous portrait-first, Migajas-only CTA requirements.
No supplied CV PDF: CV action is explicitly an email request.
