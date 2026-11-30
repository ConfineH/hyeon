/**
 * Rebuilds the Open Graph cards at 1200×630 from the site typefaces and the
 * favicon H path. Does not trace or embed the reference bitmap.
 *
 *   node scripts/og/render.mjs
 *
 * Requires Google Chrome. Writes public/og-en.png and public/og-es.png.
 */
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const fonts = path.join(root, "scripts/og/fonts");
const outDir = path.join(root, "public");

const H_PATH =
  "M19.55 33.04 20.41 30.23H44.61L43.75 33.04ZM21.8 16.46 18.32 15.18 18.64 14.08H32.79L32.47 15.18L28.3 16.57L18.85 47.54L22.33 48.82L21.98 49.92H7.86L8.18 48.82L12.35 47.43ZM45.12 16.46 41.67 15.18 41.99 14.08H56.14L55.79 15.18L51.62 16.57L42.2 47.54L45.68 48.82L45.33 49.92H31.18L31.53 48.82L35.7 47.43Z";

const WIDTH = 1200;
const HEIGHT = 630;

const cards = {
  en: {
    lang: "en",
    role: "Product, Solutions & Technology",
    label: "Personal Portfolio",
    file: "og-en.png",
  },
  es: {
    lang: "es",
    role: "Producto, soluciones y tecnología",
    label: "Portfolio personal",
    file: "og-es.png",
  },
};

function fileUrl(filePath) {
  return `file://${filePath}`;
}

function cardHtml(card) {
  const newsreader = fileUrl(path.join(fonts, "Newsreader.ttf"));
  const manrope = fileUrl(path.join(fonts, "Manrope.ttf"));
  return `<!DOCTYPE html>
<html lang="${card.lang}">
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: "Newsreader";
    src: url("${newsreader}") format("truetype");
    font-weight: 200 800;
    font-style: normal;
    font-display: block;
  }
  @font-face {
    font-family: "Manrope";
    src: url("${manrope}") format("truetype");
    font-weight: 200 800;
    font-style: normal;
    font-display: block;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: #100E09; }
  .card {
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    background: #100E09;
    position: relative;
    overflow: hidden;
    color: #F2EEE6;
  }
  .monogram {
    position: absolute;
    right: 70px;
    top: 168px;
    width: 340px;
    height: 252px;
  }
  .stack {
    position: relative;
    z-index: 1;
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: 74px 76px 62px;
  }
  .mark { display: block; width: 54px; height: 40px; }
  h1 {
    margin-top: 108px;
    font-family: "Newsreader", Georgia, serif;
    font-weight: 400;
    font-size: 78px;
    line-height: 0.96;
    letter-spacing: -0.03em;
    white-space: nowrap;
    font-variation-settings: "opsz" 72, "wght" 400;
    font-optical-sizing: none;
    color: #F2EEE6;
  }
  .role {
    margin-top: 28px;
    font-family: "Manrope", Arial, sans-serif;
    font-weight: 500;
    font-size: 30px;
    line-height: 1.15;
    letter-spacing: -0.011em;
    white-space: nowrap;
    font-variation-settings: "wght" 500;
    color: #C9C2B4;
  }
  .rule {
    margin-top: auto;
    height: 1px;
    background: #B69764;
  }
  .foot {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-top: 28px;
    font-family: "Manrope", Arial, sans-serif;
    font-weight: 500;
    font-size: 23px;
    line-height: 1;
    letter-spacing: -0.006em;
    font-variation-settings: "wght" 500;
  }
  .domain { color: #E4BD75; }
  .label { color: #C9C2B4; }
</style>
</head>
<body>
  <div class="card">
    <svg class="monogram" viewBox="7.86 14.08 48.28 35.84" aria-hidden="true">
      <path d="${H_PATH}" fill="none" stroke="#E4BD75" stroke-width="0.9" stroke-linejoin="miter" stroke-miterlimit="2.2"/>
    </svg>
    <div class="stack">
      <svg class="mark" viewBox="7.86 14.08 48.28 35.84" aria-hidden="true">
        <path d="${H_PATH}" fill="#E4BD75"/>
      </svg>
      <h1>José Antonio Hyeon</h1>
      <p class="role">${card.role}</p>
      <div class="rule"></div>
      <div class="foot">
        <span class="domain">joseahyeon.com</span>
        <span class="label">${card.label}</span>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let next = 1;
  const pending = new Map();
  const opened = new Promise((resolve, reject) => {
    ws.addEventListener("open", () => resolve());
    ws.addEventListener("error", () => reject(new Error("DevTools socket failed")));
  });
  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(JSON.stringify(message.error)));
    else resolve(message.result);
  });
  return {
    async send(method, params = {}) {
      await opened;
      const id = next++;
      const result = new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
      ws.send(JSON.stringify({ id, method, params }));
      return result;
    },
    close() {
      ws.close();
    },
  };
}

async function waitForChrome(port) {
  const deadline = Date.now() + 15000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw lastError instanceof Error ? lastError : new Error("Chrome did not start");
}

async function openTarget(port, url) {
  const endpoint = `http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`;
  let response = await fetch(endpoint, { method: "PUT" });
  if (!response.ok) response = await fetch(endpoint);
  if (!response.ok) throw new Error(`Unable to open tab (${response.status})`);
  return response.json();
}

async function shoot(client, htmlPath) {
  await client.send("Page.enable");
  await client.send("Emulation.setDeviceMetricsOverride", {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await client.send("Page.navigate", { url: fileUrl(htmlPath) });
  await client.send("Runtime.evaluate", {
    expression: "document.fonts.ready.then(() => document.fonts.check('92px Newsreader') && document.fonts.check('32px Manrope'))",
    awaitPromise: true,
  });
  const layout = await client.send("Runtime.evaluate", {
    expression: `(() => {
      const box = (selector) => {
        const node = document.querySelector(selector);
        const range = document.createRange();
        range.selectNodeContents(node);
        const rect = range.getBoundingClientRect();
        const block = node.getBoundingClientRect();
        const text = rect.width ? rect : block;
        return { left: text.left, right: text.right, top: text.top, bottom: text.bottom, width: text.width, height: text.height };
      };
      return { name: box("h1"), role: box(".role"), domain: box(".domain"), label: box(".label"), mark: box(".mark"), monogram: box(".monogram"), rule: box(".rule") };
    })()`,
    returnByValue: true,
  });
  const boxes = layout.result.value;
  const problems = [];
  if (boxes.name.width < 400) problems.push("name did not render");
  if (boxes.name.height > 100) problems.push(`name wraps (${Math.round(boxes.name.height)}px)`);
  if (boxes.role.height > 46) problems.push(`role wraps (${Math.round(boxes.role.height)}px)`);
  if (boxes.name.right > boxes.monogram.left - 28) problems.push("name collides with the monogram");
  if (boxes.role.right > boxes.monogram.left - 28) problems.push("role collides with the monogram");
  if (boxes.domain.right > boxes.label.left - 24) problems.push("footer labels collide");
  if (boxes.monogram.bottom > boxes.rule.top - 24) problems.push("monogram crosses the rule");
  for (const [name, rect] of Object.entries(boxes)) {
    if (rect.left < 8 || rect.top < 8 || rect.right > WIDTH - 8 || rect.bottom > HEIGHT - 8) {
      problems.push(`${name} leaves the safe area`);
    }
  }
  if (problems.length) throw new Error(`${problems.join("; ")} ${JSON.stringify(boxes)}`);

  const shot = await client.send("Page.captureScreenshot", {
    format: "png",
    clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: 1 },
    captureBeyondViewport: true,
  });
  return Buffer.from(shot.data, "base64");
}

async function main() {
  const port = 9229;
  const profile = path.join(tmpdir(), `og-chrome-${process.pid}`);
  await mkdir(profile, { recursive: true });
  const chrome = spawn(
    "google-chrome",
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  try {
    await waitForChrome(port);
    const work = path.join(tmpdir(), `og-html-${process.pid}`);
    await mkdir(work, { recursive: true });
    for (const card of Object.values(cards)) {
      const htmlPath = path.join(work, `${card.lang}.html`);
      await writeFile(htmlPath, cardHtml(card));
      const target = await openTarget(port, fileUrl(htmlPath));
      const client = connect(target.webSocketDebuggerUrl);
      try {
        const png = await shoot(client, htmlPath);
        const destination = path.join(outDir, card.file);
        await writeFile(destination, png);
        console.log(`${card.file} ${png.length} bytes`);
      } finally {
        client.close();
      }
    }
  } finally {
    chrome.kill("SIGKILL");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
