import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../components/site-document.tsx", import.meta.url), "utf8");
const script = source.match(/const welcomeNavigationScript = `([\s\S]*?)`;/)[1];

function navigate(type, hash = "", timingAvailable = true) {
  const attributes = new Map();
  runInNewContext(script, {
    performance: { getEntriesByType() { if (!timingAvailable) throw new Error("Unavailable"); return type ? [{ type }] : []; } },
    location: { hash },
    document: { documentElement: { setAttribute: (name, value) => attributes.set(name, value) } },
  });
  return attributes.get("data-welcome");
}

test("a fresh visit keeps the visible entrance", () => {
  assert.equal(navigate("navigate"), undefined);
});

test("refresh and history keep the already-visible hero in place before paint", () => {
  assert.equal(navigate("reload"), "skip");
  assert.equal(navigate("back_forward"), "skip");
});

test("deep links do not replay the welcome", () => {
  assert.equal(navigate("navigate", "#proyectos"), "skip");
});

test("unsupported navigation timing preserves content and the normal entrance", () => {
  assert.equal(navigate(undefined), undefined);
  assert.equal(navigate("navigate", "", false), undefined);
});
