"use client";

import { useEffect } from "react";

export function Motion() {
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const elements = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    const title = document.getElementById("hero-title");
    const heroCopy = document.querySelector<HTMLElement>(".hero-copy");
    let titleMotionAllowed = !preference.matches && !window.location.hash;
    const stopTitleMotion = () => {
      titleMotionAllowed = false;
      title?.removeAttribute("data-lines");
    };
    // Measure real rendered rows after fonts settle; words retain their natural wrapping.
    document.fonts.ready.then(() => {
      if (!titleMotionAllowed || preference.matches || window.location.hash || heroCopy?.contains(document.activeElement)) return;
      const words = Array.from(title?.querySelectorAll<HTMLElement>(".hero-word") ?? []);
      const tops = words.map(word => word.getBoundingClientRect().top);
      let rowTop = -Infinity;
      let line = -1;
      for (const [index, word] of words.entries()) {
        const top = tops[index];
        if (Math.abs(top - rowTop) > 1) { rowTop = top; line += 1; }
        word.style.setProperty("--line", String(line));
      }
      if (words.length) title?.setAttribute("data-lines", "ready");
    });
    const header = document.querySelector<HTMLElement>(".site-header");
    const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.nav-links a[href^="#"]'));
    const destinations = links.flatMap(link => {
      const section = document.getElementById(link.hash.slice(1));
      return section ? [{ link, section }] : [];
    });

    // Navigation follows the section underneath the sticky header.
    // Read layout at most once per animation frame and only change attributes if needed.
    let frame = 0;
    const updateNavigation = () => {
      frame = 0;
      const marker = (header?.getBoundingClientRect().bottom ?? 0) + 32;
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      const active = atEnd
        ? destinations.find(({ section }) => section.id === "escribir")?.link
        : destinations.find(({ section }) => {
            const rect = section.getBoundingClientRect();
            return rect.top <= marker && rect.bottom > marker;
          })?.link;
      for (const { link } of destinations) {
        if (link === active) {
          if (link.getAttribute("aria-current") !== "location") link.setAttribute("aria-current", "location");
        } else if (link.hasAttribute("aria-current")) {
          link.removeAttribute("aria-current");
        }
      }
    };
    const scheduleNavigation = () => {
      if (!frame) frame = window.requestAnimationFrame(updateNavigation);
    };
    window.addEventListener("scroll", scheduleNavigation, { passive: true });
    window.addEventListener("resize", scheduleNavigation);
    window.addEventListener("pageshow", scheduleNavigation);
    scheduleNavigation();

    // Progressive enhancement: content is never hidden before hydration or while waiting
    // for the observer. Animate only once, on entry, from a mostly visible state.
    let observer: IntersectionObserver | undefined;
    const seen = new Set<Element>();
    let motionEnabled = false;
    const showElement = (element: HTMLElement) => {
      seen.add(element);
      observer?.unobserve(element);
      element.removeAttribute("data-motion");
    };
    const showTarget = (target: HTMLElement, includeChildren = false) => {
      // Section anchors land on the heading, not every later project in that section.
      let element = target.closest<HTMLElement>(".reveal") ?? target.querySelector<HTMLElement>(".reveal");
      while (element) {
        if (includeChildren) element.querySelectorAll<HTMLElement>(".reveal").forEach(showElement);
        showElement(element);
        element = element.parentElement?.closest<HTMLElement>(".reveal") ?? null;
      }
    };
    const showHashTarget = () => {
      let id = window.location.hash.slice(1);
      try { id = decodeURIComponent(id); } catch { /* A malformed fragment is still a valid literal ID. */ }
      const target = document.getElementById(id);
      if (target) showTarget(target);
    };
    const stopMotion = () => {
      stopTitleMotion();
      motionEnabled = false;
      observer?.disconnect();
      elements.forEach(element => element.removeAttribute("data-motion"));
    };
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting || !motionEnabled || seen.has(entry.target)) continue;
          observer?.unobserve(entry.target);
          seen.add(entry.target);
          if (!preference.matches && !entry.target.contains(document.activeElement)) {
            entry.target.setAttribute("data-motion", "entered");
          }
        }
      }, { threshold: 0, rootMargin: "0px 0px -24px 0px" });
    }
    const observeRemaining = () => {
      if (preference.matches || !observer) return;
      motionEnabled = true;
      for (const element of elements) {
        if (seen.has(element)) continue;
        if (element.getBoundingClientRect().top >= window.innerHeight && !element.contains(document.activeElement)) {
          observer.observe(element);
        } else {
          showElement(element);
        }
      }
    };
    showHashTarget();
    observeRemaining();
    const showFocused = (event: FocusEvent) => {
      if (!(event.target instanceof HTMLElement)) return;
      if (heroCopy?.contains(event.target)) stopTitleMotion();
      // Match :focus-within cancellation so sibling animations cannot replay on blur.
      showTarget(event.target, true);
    };
    const onHashChange = () => {
      stopTitleMotion();
      showHashTarget();
      scheduleNavigation();
    };
    const onPreferenceChange = () => {
      stopTitleMotion();
      if (preference.matches) stopMotion();
      else observeRemaining();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) stopMotion();
    };

    document.addEventListener("focusin", showFocused);
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("pageshow", onPageShow);
    preference.addEventListener("change", onPreferenceChange);
    return () => {
      stopMotion();
      if (frame) window.cancelAnimationFrame(frame);
      destinations.forEach(({ link }) => link.removeAttribute("aria-current"));
      window.removeEventListener("scroll", scheduleNavigation);
      window.removeEventListener("resize", scheduleNavigation);
      window.removeEventListener("pageshow", scheduleNavigation);
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("focusin", showFocused);
      preference.removeEventListener("change", onPreferenceChange);
    };
  }, []);
  return null;
}
