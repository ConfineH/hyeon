"use client";

import { useEffect } from "react";

export function Motion() {
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const elements = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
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
    const stopMotion = () => {
      observer?.disconnect();
      elements.forEach(element => element.removeAttribute("data-motion"));
    };
    if (!preference.matches && !window.location.hash && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer?.unobserve(entry.target);
          if (!preference.matches && !entry.target.contains(document.activeElement)) {
            entry.target.setAttribute("data-motion", "entered");
          }
        }
      }, { threshold: 0, rootMargin: "0px 0px -24px 0px" });
      for (const element of elements) {
        if (element.getBoundingClientRect().top >= window.innerHeight) observer.observe(element);
      }
    }
    const showFocused = (event: FocusEvent) => {
      if (!(event.target instanceof HTMLElement)) return;
      const element = event.target.closest<HTMLElement>(".reveal");
      if (element) {
        observer?.unobserve(element);
        element.removeAttribute("data-motion");
      }
    };
    const onHashChange = () => {
      stopMotion();
      scheduleNavigation();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) stopMotion();
    };

    document.addEventListener("focusin", showFocused);
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("pageshow", onPageShow);
    preference.addEventListener("change", stopMotion);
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
      preference.removeEventListener("change", stopMotion);
    };
  }, []);
  return null;
}
