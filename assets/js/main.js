(() => {
  "use strict";

  document.documentElement.classList.remove("no-js");
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  /* ---------- Nav: scrolled state ---------- */
  const nav = document.querySelector(".nav");
  const onScroll = () =>
    nav.classList.toggle("is-scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, {passive: true});

  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector(".nav__toggle");
  const menu = document.getElementById("mobile-menu");
  const setMenu = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.hidden = !open;
    nav.classList.toggle("is-scrolled", open || window.scrollY > 20);
  };
  toggle.addEventListener("click", () => setMenu(menu.hidden));
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) setMenu(false);
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 760 && !menu.hidden) setMenu(false);
  });

  /* ---------- Logo: smooth scroll to top ---------- */
  // #top is the fixed header, which browsers won't reliably scroll to, so do it in JS.
  document.querySelectorAll('a[href="#top"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      if (!menu.hidden) setMenu(false);
      window.scrollTo({top: 0, behavior: reduceMotion ? "auto" : "smooth"});
      if (location.hash)
        history.replaceState(null, "", location.pathname + location.search);
    });
  });

  /* ---------- Rotating hero word: light sweep ---------- */
  // The real words stay in the DOM (SEO, screen readers, no-JS fallback).
  // A soft white band passes across the word, clipped to the text. The band sits
  // at the same spot for both words (they share a left edge) and doubles as a
  // soft wipe: the old word shows to its right, the new word to its left. So the
  // word never blanks out, the two never overlap, and it stays readable.
  const rotator = document.querySelector(".rotator");
  const words = rotator ? [...rotator.querySelectorAll(".rotator__word")] : [];
  if (words.length > 1 && !reduceMotion) {
    const HOLD = 2800;  // ms a word rests
    const SWEEP = 1100; // ms for the band to cross
    const ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
    const park = () => rotator.style.setProperty("--x", "-9999px");
    rotator.classList.add("is-sweep");
    park();

    let index = 0, onScreen = true;

    const sweep = (from, to) => new Promise((done) => {
      const fs = parseFloat(getComputedStyle(rotator).fontSize);
      const x0 = -fs, x1 = Math.max(words[from].offsetWidth, words[to].offsetWidth) + fs;
      rotator.style.setProperty("--x", `${x0}px`);
      words[from].classList.add("is-old");
      words[to].classList.add("is-new");
      rotator.classList.add("is-sweeping");
      const t0 = performance.now();
      const frame = (now) => {
        const p = Math.min(1, (now - t0) / SWEEP);
        rotator.style.setProperty("--x", `${x0 + (x1 - x0) * ease(p)}px`);
        if (p < 1) { requestAnimationFrame(frame); return; }
        words[from].classList.remove("is-active", "is-old");
        words[to].classList.remove("is-new");
        words[to].classList.add("is-active");
        rotator.classList.remove("is-sweeping");
        park();
        done();
      };
      requestAnimationFrame(frame);
    });

    const next = async () => {
      if (!onScreen || document.hidden) { setTimeout(next, 500); return; }
      const from = index;
      index = (index + 1) % words.length;
      await sweep(from, index);
      setTimeout(next, HOLD);
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(rotator);
    }
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      setTimeout(next, HOLD);
    });
  }

  /* ---------- 6x6 grid (√36 = 6: the diagonal) ---------- */
  const grid = document.getElementById("grid36");
  if (grid) {
    const colors = [
      "--lime",
      "--sky",
      "--violet",
      "--pink",
      "--amber",
      "--coral",
    ];
    const cells = [];
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const cell = document.createElement("span");
        cell.className = "cell";
        if (r === c) {
          cell.classList.add("cell--diag");
          cell.style.setProperty("--c", `var(${colors[r]})`);
          cell.style.setProperty("--i", r);
        }
        cell.dataset.r = r;
        cell.dataset.c = c;
        grid.appendChild(cell);
        cells.push(cell);
      }
    }

    const light = (cell) => {
      cell.classList.add("is-lit");
      clearTimeout(cell._t);
      cell._t = setTimeout(() => cell.classList.remove("is-lit"), 160);
    };

    grid.addEventListener("pointerover", (e) => {
      const cell = e.target.closest(".cell");
      if (cell) light(cell);
    });

    // Periodic ripple from a random cell
    if (!reduceMotion) {
      const ripple = () => {
        const or = Math.floor(Math.random() * 6);
        const oc = Math.floor(Math.random() * 6);
        cells.forEach((cell) => {
          const d = Math.hypot(cell.dataset.r - or, cell.dataset.c - oc);
          setTimeout(() => light(cell), d * 90);
        });
      };
      setTimeout(ripple, 900);
      setInterval(() => {
        if (!document.hidden) ripple();
      }, 4200);
    }
  }

  /* ---------- Card spotlight follows pointer ---------- */
  document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });

  /* ---------- Reveal on scroll ---------- */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          // stagger siblings in the same group
          const siblings = [...el.parentElement.children].filter((n) =>
            n.classList.contains("reveal"),
          );
          el.style.transitionDelay = `${Math.min(siblings.indexOf(el), 5) * 80}ms`;
          el.classList.add("is-visible");
          io.unobserve(el);
        });
      },
      {threshold: 0.12, rootMargin: "0px 0px -40px 0px"},
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Active nav link ---------- */
  const links = [...document.querySelectorAll(".nav__links a")];
  const sections = links
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);
  if ("IntersectionObserver" in window) {
    const so = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((a) =>
            a.classList.toggle(
              "is-active",
              a.getAttribute("href") === `#${entry.target.id}`,
            ),
          );
        });
      },
      {rootMargin: "-45% 0px -50% 0px"},
    );
    sections.forEach((s) => so.observe(s));
  }

  /* ---------- Contact form → mailto ---------- */
  const form = document.getElementById("contact-form");
  const note = document.getElementById("form-note");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let valid = true;
      form.querySelectorAll("[required]").forEach((input) => {
        const ok = input.value.trim() !== "" && input.checkValidity();
        input.closest(".field").classList.toggle("is-invalid", !ok);
        if (!ok) valid = false;
      });
      if (!valid) {
        note.textContent =
          "Please fill in your name, a valid email and a short message.";
        note.classList.add("is-error");
        return;
      }
      note.classList.remove("is-error");

      const data = new FormData(form);
      const services = data.getAll("services");
      const name = data.get("name").trim();
      const subject = `New project enquiry from ${name}${services.length ? ` (${services.join(", ")})` : ""}`;
      const body = [
        `Name: ${name}`,
        `Email: ${data.get("email").trim()}`,
        services.length ? `Interested in: ${services.join(", ")}` : null,
        "",
        data.get("message").trim(),
      ]
        .filter((l) => l !== null)
        .join("\n");

      window.location.href = `mailto:hello@root36.co?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      note.textContent =
        "Opening your email app… If nothing happens, email us at hello@root36.co";
    });

    form.addEventListener("input", (e) => {
      const field = e.target.closest(".field");
      if (field) field.classList.remove("is-invalid");
    });
  }

  /* ---------- Social handle swap ---------- */
  const socials = document.querySelector(".socials");
  const handle = socials && socials.querySelector(".socials__handle");
  if (handle) {
    const defaultHandle = handle.textContent;
    let swapTimer;

    const showHandle = (text, active) => {
      if (handle.textContent === text) {
        handle.classList.toggle("is-active", active);
        return;
      }
      clearTimeout(swapTimer);
      if (reduceMotion) {
        handle.textContent = text;
        handle.classList.toggle("is-active", active);
        return;
      }
      handle.classList.add("is-swapping");
      swapTimer = setTimeout(() => {
        handle.textContent = text;
        handle.classList.toggle("is-active", active);
        handle.classList.remove("is-swapping");
      }, 150);
    };

    socials.querySelectorAll("a[data-handle]").forEach((link) => {
      const show = () => showHandle(link.dataset.handle, true);
      link.addEventListener("mouseenter", show);
      link.addEventListener("focus", show);
    });

    const reset = () => showHandle(defaultHandle, false);
    socials.addEventListener("mouseleave", () => {
      if (!socials.contains(document.activeElement)) reset();
    });
    socials.addEventListener("focusout", (e) => {
      if (!socials.contains(e.relatedTarget)) reset();
    });
  }

  /* ---------- Year ---------- */
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
