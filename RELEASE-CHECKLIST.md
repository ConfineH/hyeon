# Premium editorial release gate — draft, 4 December 2026

Scope: portfolio ES/EN, V2.2 motion retained, content accuracy, legibility, performance and accessibility. Owner has accepted mobile motion visually; desktop and release remain unapproved. No production changes.

## Included in this candidate
- Clearer hero introduction, concise product problem / decision / build, explicit status labels; original approved headline and real images retained.
- Migajas educational-only, experimental, professional review pending. No diary, report sharing or clinical claims. No domain changed pending verification.
- GitHub link in contact; readable secondary type, stronger focus on dark surfaces, opaque header removes backdrop blur cost.
- No new runtime dependencies. Static export retained. Build now runs `npm run verify:export` after export: both routes, language, canonical, anchors, project image lazy/dimensions, portrait eager/dimensions, CSS motion/reduced-motion, local assets and estimated gzip sizes. JS target 150 KiB is reported as a warning until browser measurement; not a claim of passing a transfer budget.

## Must pass before merge / production
1. Owner desktop visual check at 1440 and 1024 CSS px; mobile 390 and 360; 320 px reflow and 200% zoom. ES and EN. Slow/fast scrolling, reversal, trackpad, hover, no horizontal overflow, no flicker or clipping. Chrome/Edge and Safari where available. Confirm no excessive motion under OS reduced-motion.
2. Browser Lighthouse mobile/desktop (3 runs cold cache, median; save JSON and exact configuration) for both current production and exact candidate. Target mobile performance >=95, accessibility >=95 (automated only). LCP <=1.8 s, CLS <=0.05 in comparable lab conditions; INP <=150 ms as field p75 target, not a Lighthouse measurement. Good CWV field baseline LCP<=2.5s, INP<=200ms, CLS<=0.1. No claim of field p75 if insufficient real data. Inspect network waterfall, gzip/Brotli transfer, JS execution and fonts; proposed initial transfer <=500 KiB and JS <=150 KiB, calibrated with measurements. Test scroll with DevTools performance trace under mobile CPU throttling: no persistent jank, no layout shifts; note hardware and refresh rate.
3. Manual keyboard navigation, skip link, focus visible, language links, mailto/CV, internal anchors, external links, headings, screen reader reading order and WCAG 2.2 AA contrast/reflow/touch targets. Automated audit is supplementary. Validate exact image crop in desktop/mobile.
4. Verify project links and accurate current project states; obtain a real sanitized Meant To in-app screenshot from synthetic fixture or owner-approved capture. Never expose private data or invent screenshots. Existing landing capture is clearly identified; do not mark screenshot replacement done until verified. Case-study detail pages are a separate proposed content investment, not necessary to invent results; concise card narrative is included here.
5. Owner reviews copy and design, confirms whether replacement screenshot is a release blocker; preserve approved headline unless owner authorizes a change. Save evidence for exact commit; no merge or promotion without owner approval. If any target misses, diagnose and compare tradeoffs, document an explicit decision rather than lowering the threshold silently.

## Rollback
Keep main unchanged until approved. Record prior READY production deployment (6fc5cb04) and exact preview commit. If production is later approved, verify both routes and repeat smoke and performance checks. Roll back only with explicit authorization if necessary.
