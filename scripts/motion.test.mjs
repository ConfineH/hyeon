import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = stripTypeScriptTypes(readFileSync(new URL("../components/motion.tsx", import.meta.url), "utf8"))
  .replace('import { useEffect } from "react";', "")
  .replace("export function Motion", "function Motion");

class Events {
  listeners = new Map();
  addEventListener(name, callback) { this.listeners.set(name, [...(this.listeners.get(name) ?? []), callback]); }
  removeEventListener(name, callback) { this.listeners.set(name, (this.listeners.get(name) ?? []).filter(item => item !== callback)); }
  emit(name, event = {}) { for (const callback of this.listeners.get(name) ?? []) callback(event); }
}

class Element {
  attributes = new Map();
  children = [];
  style = { setProperty: (name, value) => this.attributes.set(name, value) };
  constructor(className, top = 1200, parentElement = null, id = "") {
    Object.assign(this, { className, top, parentElement, id });
    parentElement?.children.push(this);
  }
  getBoundingClientRect() { return { top: this.top, bottom: this.top + 100 }; }
  matches(selector) { return this.className.split(" ").includes(selector.slice(1)); }
  closest(selector) { return this.matches(selector) ? this : this.parentElement?.closest(selector) ?? null; }
  querySelectorAll(selector) { return this.children.flatMap(child => [...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)]); }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  contains(element) { return this === element || this.children.some(child => child.contains(element)); }
  setAttribute(name, value) { this.attributes.set(name, value); }
  removeAttribute(name) { this.attributes.delete(name); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
}

function fixture(hash = "", reduced = false) {
  const root = new Element("");
  const section = new Element("", 1200, root, "proyectos");
  const heading = new Element("reveal", 1200, section);
  const project = new Element("reveal", 1500, section);
  const visual = new Element("reveal", 1500, project);
  const copy = new Element("reveal", 2100, project);
  const link = new Element("", 2100, copy);
  const later = new Element("reveal", 2800, section);
  const hero = new Element("hero-copy", 0, root);
  const title = new Element("", 0, hero, "hero-title");
  const words = [new Element("hero-word", 0, title), new Element("hero-word", 0, title), new Element("hero-word", 70, title)];
  const preference = Object.assign(new Events(), { matches: reduced });
  let readyFonts;
  const document = Object.assign(new Events(), {
    activeElement: null,
    fonts: { ready: new Promise(resolve => { readyFonts = resolve; }) },
    querySelectorAll: selector => selector === ".reveal" ? root.querySelectorAll(selector) : [],
    querySelector: selector => root.querySelector(selector),
    getElementById: id => [section, title].find(element => element.id === id) ?? null,
  });
  const observers = [];
  class Observer {
    observed = new Set();
    disconnects = 0;
    constructor(callback) { this.callback = callback; observers.push(this); }
    observe(element) { this.observed.add(element); }
    unobserve(element) { this.observed.delete(element); }
    disconnect() { this.observed.clear(); this.disconnects += 1; }
    enter(element) { this.callback([{ target: element, isIntersecting: true }]); }
  }
  const window = Object.assign(new Events(), {
    location: { hash }, innerHeight: 800, IntersectionObserver: Observer,
    matchMedia: () => preference, requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  });
  let cleanup;
  runInNewContext(`${source}\nMotion();`, { document, window, HTMLElement: Element, IntersectionObserver: Observer, useEffect: effect => { cleanup = effect(); } });
  return { window, document, preference, observer: observers[0], heading, project, visual, copy, link, later, title, words, readyFonts, cleanup };
}

test("hash navigation suppresses the landing heading and preserves later independent project entries", () => {
  const f = fixture();
  f.window.location.hash = "#proyectos";
  f.window.emit("hashchange");
  assert.equal(f.observer.disconnects, 0);
  assert.equal(f.observer.observed.has(f.heading), false);
  assert.equal(f.observer.observed.has(f.copy), true);
  f.observer.enter(f.heading); // A queued entry must not restart the landing heading.
  assert.equal(f.heading.getAttribute("data-motion"), null);
  f.observer.enter(f.visual);
  assert.equal(f.visual.getAttribute("data-motion"), "entered");
  assert.equal(f.copy.getAttribute("data-motion"), "armed");
  f.observer.enter(f.copy);
  assert.equal(f.copy.getAttribute("data-motion"), "entered");
  assert.equal(f.observer.observed.has(f.later), true);
  f.cleanup();
});

test("initial and malformed fragments do not disable subsequent reveals", () => {
  for (const hash of ["#proyectos", "#%E0%A4%A"]) {
    const f = fixture(hash);
    if (hash === "#proyectos") assert.equal(f.observer.observed.has(f.heading), false);
    f.observer.enter(f.later);
    assert.equal(f.later.getAttribute("data-motion"), "entered");
    f.cleanup();
  }
});

test("focus stops nested movement permanently while reduced motion resumes only unseen entries", () => {
  const f = fixture();
  f.observer.enter(f.visual);
  f.document.activeElement = f.link;
  f.document.emit("focusin", { target: f.link });
  assert.equal(f.visual.getAttribute("data-motion"), null);
  f.preference.matches = true;
  f.preference.emit("change");
  assert.equal(f.visual.getAttribute("data-motion"), null);
  f.preference.matches = false;
  f.preference.emit("change");
  assert.equal(f.observer.observed.has(f.visual), false);
  assert.equal(f.observer.observed.has(f.copy), false);
  assert.equal(f.observer.observed.has(f.project), false);
  assert.equal(f.observer.observed.has(f.later), true);
  f.observer.enter(f.copy);
  assert.equal(f.copy.getAttribute("data-motion"), null);
  f.cleanup();
});

test("font readiness leaves the visible headline in its final position", async () => {
  const f = fixture();
  f.readyFonts();
  await Promise.resolve();
  assert.deepEqual(f.words.map(word => word.getAttribute("--line")), [null, null, null]);
  assert.equal(f.title.getAttribute("data-lines"), null);
  f.cleanup();
  assert.equal(f.title.getAttribute("data-lines"), null);
});

test("delayed fonts cannot restart the headline after reduced-motion changes, focus, hashes or unmount", async () => {
  for (const action of [
    f => { f.preference.matches = true; f.preference.emit("change"); f.preference.matches = false; f.preference.emit("change"); },
    f => { f.document.activeElement = f.words[0]; f.document.emit("focusin", { target: f.words[0] }); f.document.activeElement = null; },
    f => { f.window.location.hash = "#proyectos"; f.window.emit("hashchange"); f.window.location.hash = ""; },
    f => f.cleanup(),
  ]) {
    const f = fixture();
    action(f);
    f.readyFonts();
    await Promise.resolve();
    assert.equal(f.title.getAttribute("data-lines"), null);
    f.cleanup();
  }
});
