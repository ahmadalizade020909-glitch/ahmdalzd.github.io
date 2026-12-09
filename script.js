"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Cool animated ambient background
  if (!document.querySelector(".ambient-bg")) {
    const bg = document.createElement("div");
    bg.className = "ambient-bg";
    bg.setAttribute("aria-hidden", "true");
    bg.innerHTML = `
      <span class="ambient-orb ambient-orb--green"></span>
      <span class="ambient-orb ambient-orb--orange"></span>
      <span class="ambient-orb ambient-orb--mint"></span>
    `;
    document.body.prepend(bg);
  }

  // Smooth page-switch progress bar & fade transition
  let routeBar = document.querySelector(".route-progress");
  if (!routeBar) {
    routeBar = document.createElement("div");
    routeBar.className = "route-progress";
    routeBar.setAttribute("aria-hidden", "true");
    document.body.prepend(routeBar);
  }

  window.addEventListener("pageshow", () => {
    document.body.classList.remove("is-leaving");
    routeBar.classList.remove("is-active", "is-done");
  });

  if (!prefersReducedMotion) {
    document.addEventListener("click", (event) => {
      const link = event.target.closest("a");
      if (!link) return;

      const href = link.getAttribute("href");
      if (!href) return;

      if (
        link.target === "_blank" ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:")
      ) {
        return;
      }

      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.hash) return;

      event.preventDefault();
      document.body.classList.add("is-leaving");
      routeBar.classList.add("is-active");

      setTimeout(() => {
        routeBar.classList.add("is-done");
        window.location.href = url.href;
      }, 210);
    });
  }

  const navToggle = document.querySelector(".nav-toggle");
  const navLinks = document.querySelector(".nav-links");

  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const isOpen = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!isOpen));
      navToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
      navLinks.classList.toggle("is-open", !isOpen);
    });

    navLinks.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.setAttribute("aria-label", "Open navigation");
        navLinks.classList.remove("is-open");
      }
    });
  }

  document.querySelectorAll("[data-year]").forEach((year) => {
    year.textContent = String(new Date().getFullYear());
  });

  const cards = [...document.querySelectorAll(".path-card")];
  if (cards.length) {
    const progress = document.querySelector(".xp-track");
    const progressBar = document.querySelector("[data-xp-bar]");
    const xpCount = document.querySelector("[data-xp]");
    const feedback = document.querySelector("[data-game-feedback]");
    const completed = new Set();
    const messages = [
      "Checkpoint 1 cleared — patience is part of the solution.",
      "Checkpoint 2 cleared — think ahead, stay flexible.",
      "Checkpoint 3 cleared — ideas get better when you build them.",
      "Checkpoint 4 cleared — showing up is a skill, too."
    ];

    cards.forEach((card, index) => {
      card.addEventListener("click", () => {
        const opening = card.getAttribute("aria-expanded") !== "true";
        card.setAttribute("aria-expanded", String(opening));

        if (opening && !completed.has(index)) {
          completed.add(index);
          const count = completed.size;
          if (xpCount) xpCount.textContent = String(count);
          if (progress) progress.setAttribute("aria-valuenow", String(count));
          if (progressBar) progressBar.style.width = `${(count / cards.length) * 100}%`;
          if (feedback) {
            feedback.textContent = count === cards.length
              ? "All four checkpoints cleared. Keep learning; there’s no final level."
              : messages[index];
          }
        } else if (!opening && feedback) {
          feedback.textContent = `${completed.size} of ${cards.length} checkpoints explored.`;
        }
      });
    });
  }
});
