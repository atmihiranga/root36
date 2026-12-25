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

  /* ---------- Rotating hero word: pixel morph ---------- */
  // The real words stay in the DOM (SEO, screen readers, no-JS fallback).
  // Each word is drawn crisply into an offscreen canvas and cut into small square
  // tiles. The tiles of the old word burst into a cloud and the tiles of the next
  // word fly in from it. Tiles butt edge to edge, so at rest they rebuild the exact
  // text: the swap between text and canvas is invisible at both ends.
  const rotator = document.querySelector(".rotator");
  const words = rotator ? [...rotator.querySelectorAll(".rotator__word")] : [];
  if (words.length > 1 && !reduceMotion) {
    const HOLD = 2000; // ms a word rests as crisp text
    const MORPH = 1700; // ms for explode + regroup
    const WAVE = 0.18; // left-to-right stagger, as a fraction of MORPH
    const JITTER = 0.04; // random extra stagger per tile
    const SPLIT = 0.45; // share of each tile's flight spent bursting out (rest: flying in)

    const canvas = document.createElement("canvas");
    canvas.className = "rotator__canvas";
    canvas.setAttribute("aria-hidden", "true");
    rotator.appendChild(canvas);
    rotator.classList.add("is-pixel");
    const ctx = canvas.getContext("2d");

    let index = 0,
      running = false,
      needLayout = false,
      onScreen = true;
    let cssW = 0,
      cssH = 0,
      bleedX = 0,
      bleedY = 0,
      boxW = 0,
      boxH = 0;
    let gap = 4; // tile size, CSS px
    let D = 1; // integer backing-store scale, so tiles land on whole device pixels
    const cache = new Map();
    const mobile = window.matchMedia("(max-width: 760px)"); // matches the CSS breakpoint

    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const easeInOut = (t) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);

    const layout = () => {
      const r = rotator.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(rotator).fontSize);
      boxW = r.width;
      boxH = r.height;
      bleedX = Math.round(fs * 0.9);
      bleedY = Math.round(fs * 0.8);
      cssW = Math.ceil(boxW + bleedX * 2);
      cssH = Math.ceil(boxH + bleedY * 2);
      D = Math.max(1, Math.min(2, Math.round(window.devicePixelRatio || 1)));
      Object.assign(canvas.style, {
        left: `${-bleedX}px`,
        top: `${-bleedY}px`,
        width: `${cssW}px`,
        height: `${cssH}px`,
      });
      canvas.width = cssW * D;
      canvas.height = cssH * D;
      ctx.setTransform(D, 0, 0, D, 0, 0);
      // chunky tiles read as pixels rather than fine noise; phones get 3x bigger
      // tiles again (about a ninth as many)
      const base = Math.max(4, Math.round(fs / 13));
      gap = mobile.matches ? base * 1.5 : base;
      cache.clear();
    };

    // Draw a word, in its own colour, exactly where its span sits; list every
    // grid cell that holds any ink (edge cells included, so anti-aliasing survives).
    const sample = (i) => {
      if (cache.has(i)) return cache.get(i);
      const el = words[i];
      const cs = getComputedStyle(el);
      const rr = rotator.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      const img = document.createElement("canvas");
      img.width = cssW * D;
      img.height = cssH * D;
      const g = img.getContext("2d", {willReadFrequently: true});
      g.setTransform(D, 0, 0, D, 0, 0);
      g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if ("letterSpacing" in g) g.letterSpacing = cs.letterSpacing;
      g.textBaseline = "alphabetic";
      const text = el.textContent.trim();
      const m = g.measureText(text);
      const asc = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent;
      const desc = m.fontBoundingBoxDescent ?? m.actualBoundingBoxDescent;
      const x = er.left - rr.left + bleedX;
      const y = er.top - rr.top + bleedY + (er.height - (asc + desc)) / 2 + asc;
      g.fillStyle = cs.color;
      g.fillText(text, x, y);

      const W = img.width,
        H = img.height,
        cell = gap * D;
      const cols = Math.ceil(W / cell);
      const ink = new Uint8Array(cols * Math.ceil(H / cell));
      const data = g.getImageData(0, 0, W, H).data;
      for (let py = 0; py < H; py++) {
        const row = ((py / cell) | 0) * cols;
        for (let px = 0; px < W; px++) {
          if (data[(py * W + px) * 4 + 3]) ink[row + ((px / cell) | 0)] = 1;
        }
      }
      const pts = [];
      for (let c = 0; c < ink.length; c++) {
        if (ink[c]) pts.push((c % cols) * gap, ((c / cols) | 0) * gap);
      }
      const out = {img, pts};
      cache.set(i, out);
      return out;
    };

    const shuffled = (n) => {
      const a = Array.from({length: n}, (_, k) => k);
      for (let k = n - 1; k > 0; k--) {
        const j = (Math.random() * (k + 1)) | 0;
        [a[k], a[j]] = [a[j], a[k]];
      }
      return a;
    };

    const morph = (from, to, done) => {
      const A = sample(from),
        B = sample(to);
      const na = A.pts.length / 2,
        nb = B.pts.length / 2;
      if (!na || !nb) {
        done();
        return;
      }
      // One particle per tile of the bigger word. The smaller word's tiles get
      // reused; those extra copies fade in (or out) so no cell is ever drawn twice
      // at rest, which would double the alpha on anti-aliased edges.
      const n = Math.max(na, nb);
      const ia = shuffled(na),
        ib = shuffled(nb);
      const P = new Float32Array(n * 7); // start xy, cloud xy, end xy, delay
      const midX = bleedX + boxW / 2,
        midY = bleedY + boxH / 2;
      const rx = boxW / 2 + bleedX * 0.7,
        ry = boxH / 2 + bleedY * 0.7;
      for (let k = 0; k < n; k++) {
        const a = ia[k % na] * 2,
          b = ib[k % nb] * 2;
        const sx = A.pts[a],
          sy = A.pts[a + 1],
          ex = B.pts[b],
          ey = B.pts[b + 1];
        const ang = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random());
        const o = k * 7;
        P[o] = sx;
        P[o + 1] = sy;
        P[o + 2] = midX + Math.cos(ang) * d * rx;
        P[o + 3] = midY + Math.sin(ang) * d * ry;
        P[o + 4] = ex;
        P[o + 5] = ey;
        P[o + 6] =
          clamp01((sx - bleedX) / (boxW || 1)) * WAVE + Math.random() * JITTER;
      }

      const src = gap * D;
      const span = 1 - WAVE - JITTER;
      const t0 = performance.now();

      const frame = (now) => {
        const t = (now - t0) / MORPH;
        ctx.clearRect(0, 0, cssW, cssH);

        for (let k = 0; k < n; k++) {
          const o = k * 7;
          const p = clamp01((t - P[o + 6]) / span);
          let x,
            y,
            img,
            tx,
            ty,
            alpha = 1;
          if (p < SPLIT) {
            const q = easeOut(p / SPLIT);
            x = P[o] + (P[o + 2] - P[o]) * q;
            y = P[o + 1] + (P[o + 3] - P[o + 1]) * q;
            img = A.img;
            tx = P[o];
            ty = P[o + 1];
            if (k >= na) alpha = clamp01(p / (SPLIT * 0.6));
          } else {
            const q = easeInOut((p - SPLIT) / (1 - SPLIT));
            x = P[o + 2] + (P[o + 4] - P[o + 2]) * q;
            y = P[o + 3] + (P[o + 5] - P[o + 3]) * q;
            img = B.img;
            tx = P[o + 4];
            ty = P[o + 5];
            if (k >= nb) alpha = 1 - clamp01((p - 0.7) / 0.3);
          }
          if (alpha <= 0) continue;
          // tiles shrink while airborne, opening gaps that read as a pixel cloud;
          // at rest they are full size and tile seamlessly
          const s = gap * (1 - 0.45 * Math.sin(Math.PI * p));
          const off = (gap - s) / 2;
          ctx.globalAlpha = alpha;
          ctx.drawImage(img, tx * D, ty * D, src, src, x + off, y + off, s, s);
        }
        ctx.globalAlpha = 1;

        if (t < 1) {
          // first frame: the canvas now shows the old word exactly, so hide the text
          if (words[from].classList.contains("is-active"))
            words[from].classList.remove("is-active");
          requestAnimationFrame(frame);
        } else {
          // every tile has landed: show the real text and clear in the same frame
          words[to].classList.add("is-active");
          ctx.clearRect(0, 0, cssW, cssH);
          done();
        }
      };
      requestAnimationFrame(frame);
    };

    const next = () => {
      if (!onScreen || document.hidden) {
        setTimeout(next, 500);
        return;
      }
      running = true;
      const from = index;
      index = (index + 1) % words.length;
      morph(from, index, () => {
        running = false;
        if (needLayout) {
          needLayout = false;
          layout();
        }
        setTimeout(next, HOLD);
      });
    };

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!running) layout();
        else needLayout = true;
      }, 150);
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        onScreen = e.isIntersecting;
      }).observe(rotator);
    }

    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      layout();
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
