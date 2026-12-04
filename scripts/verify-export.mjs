import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

// Structural smoke tests and reproducible compressed-size estimates.
// This is NOT a Lighthouse run or a real-browser/network measurement.
const root = "out";
const routes = [
  { path: "index.html", lang: "es", canonical: "https://joseahyeon.com" },
  { path: existsSync(join(root, "en.html")) ? "en.html" : "en/index.html", lang: "en", canonical: "https://joseahyeon.com/en" }
];
const kb = n => +(n / 1024).toFixed(1);
for (const route of routes) {
  const html = readFileSync(join(root, route.path), "utf8");
  assert.match(html, new RegExp('<html[^>]+lang="' + route.lang + '"'), route.path + ": document language");
  assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1, route.path + ": one H1");
  assert.ok(html.includes('rel="canonical" href="' + route.canonical + '"'), route.path + ": canonical");
  for (const id of ["contenido", "proyectos", "trayectoria", "escribir"]) {
    assert.ok(html.includes('id="' + id + '"'), route.path + ": anchor " + id);
  }
  for (const src of ["/projects/migajas-exercise.jpg", "/projects/meant-to.jpg", "/projects/fachada.jpg"]) {
    const tag = [...html.matchAll(/<img\b[^>]+>/g)].map(m => m[0]).find(s => s.includes('src="' + src + '"'));
    assert.ok(tag && tag.includes('loading="lazy"') && /width="\d+"/.test(tag) && /height="\d+"/.test(tag), route.path + ": project image lazy/dimensions");
    assert.ok(existsSync(join(root, src.slice(1))), "Missing image " + src);
  }
  const portrait = [...html.matchAll(/<img\b[^>]+>/g)].map(m=>m[0]).find(s=>s.includes('src="/jose-hyeon-retouched.jpg"'));
  assert.ok(portrait && !portrait.includes('loading="lazy"') && /width="\d+"/.test(portrait) && /height="\d+"/.test(portrait), route.path + ": hero image");
  const scripts = [...new Set([...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1]).filter(x=>x.startsWith("/_next/")))];
  const styles = [...new Set([...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map(m=>m[1]).filter(x=>x.startsWith("/_next/")))];
  const size = paths => paths.reduce((acc,p) => {const b=readFileSync(join(root,p.slice(1)));return acc+gzipSync(b).length;},0);
  assert.ok(scripts.length > 0 && styles.length > 0, "Expected exported JS and CSS");
  const js = size(scripts), css = size(styles);
  const cssSource = styles.map(p=>readFileSync(join(root,p.slice(1)),"utf8")).join("\n");
  assert.ok(cssSource.includes("prefers-reduced-motion") && cssSource.includes("premium-scroll-visual"), "Motion styles missing");
  const estimate = gzipSync(html).length + js + css + readFileSync(join(root,"jose-hyeon-retouched.jpg")).length;
  console.log(JSON.stringify({route:route.lang,htmlGzipKiB:kb(gzipSync(html).length),jsGzipKiB:kb(js),cssGzipKiB:kb(css),initialSubtotalKiB:kb(estimate),note:"Subtotal excludes fonts, headers, requests and any runtime-loaded assets; gzip estimates, not measured transfer"},null,2));
  if(js>150*1024) console.warn(route.lang+": review JS budget (150 KiB gzip target); no artificial build failure before a measured baseline.");
}
console.log("PASS: both exported routes, canonical, anchors, image loading and motion stylesheet checks.");
