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
  let gridIdle = true; // false while the hero story has the tiles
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
        if (!document.hidden && gridIdle) ripple();
      }, 4200);
    }

    /* ---------- Hero story: tiles → glass cube → service windows → tiles ---------- */
    const stage = document.getElementById("stage");
    const winsEl = document.getElementById("wins");
    const pointer = document.getElementById("pointer");
    if (stage && winsEl && pointer && !reduceMotion && grid.animate) {
      heroStory(stage, grid, cells, winsEl, pointer, colors);
    }
  }

  function heroStory(stage, grid, cells, winsEl, pointer, colors) {
    const ICONS = {
      mail: `<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M3.5 7.5 12 13l8.5-5.5" /></svg>`,
      bot: `<svg viewBox="0 0 24 24"><rect x="4.5" y="8" width="15" height="11.5" rx="3.5" /><path d="M12 4.5V8" /><circle cx="12" cy="3.6" r="1.1" class="f" /><circle cx="9.3" cy="13.6" r="1.4" class="f" /><circle cx="14.7" cy="13.6" r="1.4" class="f" /></svg>`,
      mono: `<svg viewBox="0 0 24 24"><path d="M8 17.5V12a5 5 0 0 1 5-5h2.5" /><circle cx="16" cy="16" r="1.9" /></svg>`,
      chat: `<svg viewBox="0 0 24 24"><path d="M5 18.5V7a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 19 7v6a2.5 2.5 0 0 1-2.5 2.5H8.5z" /></svg>`,
      share: `<svg viewBox="0 0 24 24"><path d="M5 12.5V18a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 18v-5.5M12 4v11M8 8l4-4 4 4" /></svg>`,
      lock: `<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9.5" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>`,
      desktop: `<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="12" rx="2" /><path d="M9 20h6M12 16.5V20" /></svg>`,
      phone: `<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2.5" /><path d="M11 17.5h2" /></svg>`,
      code: `<svg viewBox="0 0 24 24"><path d="M9 7.5 4.5 12 9 16.5M15 7.5l4.5 4.5-4.5 4.5" /></svg>`,
      db: `<svg viewBox="0 0 24 24"><ellipse cx="12" cy="6" rx="7" ry="2.8" /><path d="M5 6v12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8" /></svg>`,
      sheet: `<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2.5" /><path d="M4 10h16M10 10v10" /></svg>`,
    };
    const services = [
      {
        t: "Branding", cls: "w-brand",
        html: `<div class="w-brand__head">
            <span class="w-brand__logo fx-pop">${ICONS.mono}</span>
            <div class="w-brand__name"><b>Lumen</b><small>Brand guidelines</small></div>
            <span class="w-brand__ver">v1.0</span>
          </div>
          <div class="w-brand__mid">
            <div class="w-brand__palette">
              <span class="w-brand__sw w-brand__sw--main fx-pop" style="background:var(--c)"><small>#C6FF3D</small></span>
              ${["#0b0b14", "#f4f4f8", "var(--violet)"].map((b, d) => `<span class="w-brand__sw fx-pop" style="background:${b};--d:${d + 1}"></span>`).join("")}
            </div>
            <div class="w-brand__type">
              <b class="fx-pop" style="--d:2">Aa</b>
              <div class="w-brand__font">
                <small>Space Grotesk</small>
                <div class="w-brand__weights"><span style="font-weight:400">Reg</span><span style="font-weight:500">Med</span><span style="font-weight:700">Bold</span></div>
              </div>
            </div>
          </div>
          <div class="w-brand__apps">
            <span class="w-brand__card fx-rise" style="--d:3"><i></i><span></span><span></span></span>
            <span class="w-brand__card w-brand__card--back fx-rise" style="--d:4">${ICONS.mono}</span>
            <span class="w-brand__icon fx-rise" style="--d:5">${ICONS.mono}</span>
            <span class="w-brand__avatar fx-rise" style="--d:6">${ICONS.mono}</span>
          </div>`,
      },
      {
        t: "Websites", cls: "w-web",
        html: `<div class="w-web__url">${ICONS.lock}<span><b>root36.co</b>/launch</span>
            <span class="w-web__devices">${ICONS.desktop}${ICONS.phone}</span><i class="w-web__load"></i></div>
          <div class="w-web__page">
            <div class="w-web__nav"><i></i><span></span><span></span><span></span></div>
            <div class="w-web__hero">
              <div class="w-web__copy">
                <span class="fx-grow" style="width:92%"></span><span class="fx-grow" style="width:64%;--d:1"></span>
                <span class="w-web__sub fx-grow" style="--d:2"></span>
                <b class="w-web__cta fx-pop" style="--d:4">Get started</b>
              </div>
              <div class="w-web__img fx-pop" style="--d:3"><i></i></div>
            </div>
          </div>
          <div class="w-web__scores">${[["Speed", 100], ["SEO", 100], ["Access", 98]]
            .map(([t, n], d) => `<span><i class="fx-pop" style="--d:${5 + d}"></i>${t} <b>${n}</b></span>`).join("")}</div>`,
      },
      {
        t: "Software", cls: "w-sw",
        html: `<div class="w-sw__top">
            <div class="w-sw__devices">
              <div class="w-sw__web fx-rise">
                <div class="w-sw__web-bar"><i></i><i></i><i></i></div>
                <div class="w-sw__web-body">
                  <div class="w-sw__side"><span></span><span></span><span></span></div>
                  <div class="w-sw__dash">
                    <div class="w-sw__kpis"><span></span><span></span></div>
                    <div class="w-sw__bars">${[40, 65, 50, 85, 70]
                      .map((h, d) => `<span class="fx-rise" style="height:${h}%;--d:${2 + d}"></span>`).join("")}</div>
                  </div>
                </div>
              </div>
              <div class="w-sw__phone fx-rise" style="--d:2"><span></span><span></span><span></span><span></span></div>
            </div>
            <div class="w-sw__api">${[["GET", "/orders", 200], ["POST", "/auth", 201], ["PUT", "/sync", 200]]
              .map(([m, path, code], d) => `<div class="w-sw__req fx-type" style="--d:${3 * d}"><b>${m}</b> ${path} <em>${code}</em></div>`).join("")}
              <div class="w-sw__caret"></div>
            </div>
          </div>
          <div class="w-sw__flow">
            <span class="w-sw__node">${ICONS.phone}App</span><span class="w-sw__link"></span>
            <span class="w-sw__node w-sw__node--api">${ICONS.code}API</span><span class="w-sw__link" style="--d:3"></span>
            <span class="w-sw__node">${ICONS.db}Data</span>
          </div>`,
      },
      {
        t: "Social Media", cls: "w-social",
        html: `<div class="w-social__head">
            <span class="w-social__avatar"><i></i></span>
            <div class="w-social__who"><b>@lumen.studio</b><small>12.4k followers</small></div>
            <span class="w-social__follow">Follow</span>
          </div>
          <div class="w-social__mid">
            <div class="w-social__post">
              <div class="w-social__img"><i></i><span class="w-social__toast fx-pop" style="--d:3">♥ +128</span></div>
              <div class="w-social__actions">
                <span><em class="w-social__heart fx-pop">♥</em> 2.4k</span><span>${ICONS.chat}186</span><span>${ICONS.share}92</span>
              </div>
            </div>
            <div class="w-social__cal">
              <small>Scheduled</small>
              <div class="w-social__days">${["M", "T", "W", "T", "F", "S", "S"]
                .map((d, i) => `<span>${d}${[0, 2, 3, 5].includes(i) ? `<i class="fx-pop" style="--d:${i}"></i>` : ""}</span>`).join("")}</div>
              <div class="w-social__reach">Reach <b>+32%</b></div>
            </div>
          </div>
          <div class="w-social__chips">${["Instagram", "TikTok", "LinkedIn", "Facebook"]
            .map((t, d) => `<span class="fx-pop" style="--d:${4 + d}">${t}</span>`).join("")}</div>`,
      },
      {
        t: "Marketing", cls: "w-mkt",
        html: `<div class="w-mkt__top">
            <div><div class="w-mkt__label">Leads · 30 days</div><div class="w-mkt__kpi acc">+128%</div></div>
            <div class="w-mkt__chips">${["SEO", "Ads", "Email"]
              .map((t, d) => `<span class="fx-pop" style="--d:${d}">${t}</span>`).join("")}</div>
          </div>
          <div class="w-mkt__chart">
            <div class="w-mkt__bars">${[30, 42, 36, 58, 74, 96]
              .map((h, d) => `<span class="fx-rise" style="height:${h}%;--d:${d}"></span>`).join("")}</div>
            <svg class="w-mkt__line fx-draw" viewBox="0 0 100 40" preserveAspectRatio="none"><polyline points="4,34 20,29 37,31 54,21 71,14 90,5" /></svg>
            <span class="w-mkt__dot fx-pop" style="--d:7"></span>
          </div>
          <div class="w-mkt__stats"><span>CTR <b>4.8%</b></span><span>ROAS <b class="acc">3.2×</b></span><span>Reach <b>86k</b></span></div>`,
      },
      {
        t: "AI Services", cls: "w-ai",
        html: `<div class="w-ai__flow">
            <span class="w-ai__node fx-pop">${ICONS.mail}Inbox</span><span class="w-ai__link"></span>
            <span class="w-ai__node w-ai__node--agent fx-pop" style="--d:1">${ICONS.bot}Agent</span><span class="w-ai__link" style="--d:3"></span>
            <span class="w-ai__node fx-pop" style="--d:2">${ICONS.sheet}CRM</span>
          </div>
          <div class="w-ai__chat">
            <div class="w-ai__msg w-ai__msg--me">Automate my inbox</div>
            <div class="w-ai__bot">
              <span class="w-ai__avatar">${ICONS.bot}</span>
              <div class="w-ai__msg w-ai__reply">
                <span class="w-ai__dots"><i style="--d:0"></i><i style="--d:1"></i><i style="--d:2"></i></span>
                <span class="w-ai__text">Done: 48 emails sorted ✓</span>
              </div>
            </div>
          </div>
          <div class="w-ai__status"><span><i></i>3 agents live</span><span><b>1,240</b> tasks automated</span></div>`,
      },
    ];

    const wins = services.map((s, i) => {
      const el = document.createElement("div");
      el.className = "win";
      el.style.setProperty("--c", `var(${colors[i]})`);
      el.innerHTML = `<div class="win__bar"><i></i><i></i><i></i><b>${s.t}</b></div><div class="win__body ${s.cls}">${s.html}</div>`;
      winsEl.appendChild(el);
      return {el, k: 0, f: 0, x: 0, y: 0, w: 0, h: 0, tw: null};
    });

    const core = stage.querySelector(".core");
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const easeOutBack = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

    // timing only advances while the hero is on screen and the tab is visible
    let visible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(stage);
    }
    const active = () => visible && !document.hidden;
    // a visitor's real mouse over the orbit; while it's there, the story holds
    const user = {in: false, x: 0, y: 0};
    let orbiting = false;
    const held = () => user.in && orbiting;
    const wait = (ms) => new Promise((done) => {
      let left = ms, last = performance.now();
      const tick = (now) => {
        if (active() && !held()) left -= Math.min(now - last, 100);
        last = now;
        if (left <= 0) done(); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    let size = stage.clientWidth;
    const measure = () => {
      size = stage.clientWidth;
      wins.forEach((w) => { w.w = w.el.offsetWidth; w.h = w.el.offsetHeight; });
    };
    measure();
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(stage);

    /* orbit + cursor render loop (runs only while windows are out) */
    let running = false, theta = -Math.PI / 2, omega = 0.16;
    let autoFocus = null, hover = null, shownFocus = null, fakeOn = false;
    const cur = {x: 0, y: 0, target: null, press: 0};
    wins.forEach((w) => { w.s = 1; w.tx = 0; w.ty = 0; w.z = 1; });
    let last = 0;

    const frame = (now) => {
      if (!running) return;
      const dt = Math.min(now - last, 50);
      last = now;
      const cx = size / 2, cy = size / 2, rx = size * 0.4, ry = size * 0.31;

      // which window is under the visitor's mouse (the current one wins ties, so it doesn't flicker)
      hover = null;
      if (held()) {
        let best = -1;
        wins.forEach((w) => {
          if (w.k < 0.6) return;
          if (Math.abs(user.x - w.x) > (w.w * w.s) / 2 || Math.abs(user.y - w.y) > (w.h * w.s) / 2) return;
          const score = w.z * 10 + w.depth + (w === hover ? 100 : 0);
          if (score > best) { best = score; hover = w; }
        });
      }
      const focus = held() ? hover : autoFocus;
      if (focus !== shownFocus) {
        if (shownFocus) shownFocus.el.classList.remove("is-focus");
        if (focus) focus.el.classList.add("is-focus");
        winsEl.classList.toggle("has-focus", !!focus);
        shownFocus = focus;
      }
      visual.style.cursor = hover ? "pointer" : "";

      omega += ((focus ? 0.035 : held() ? 0.07 : 0.16) - omega) * (1 - Math.exp(-dt / 300));
      if (active()) theta += omega * dt / 1000;

      wins.forEach((w, i) => {
        if (w.tw) {
          const p = Math.min(1, Math.max(0, (now - w.tw.t0) / w.tw.dur));
          w.k = w.tw.from + (w.tw.to - w.tw.from) * (w.tw.to > w.tw.from ? easeOutBack(p) : ease(p));
          if (p >= 1) { w.k = w.tw.to; w.tw = null; }
        }
        w.f += ((focus === w ? 1 : 0) - w.f) * (1 - Math.exp(-dt / 160));
        const a = theta + (i * Math.PI) / 3;
        const depth = (Math.sin(a) + 1) / 2; // 0 = back (top), 1 = front (bottom)
        const k = Math.max(0, w.k);
        w.x = cx + Math.cos(a) * rx * w.k;
        w.y = cy + Math.sin(a) * ry * w.k;
        const s = (0.3 + 0.7 * Math.min(k, 1.05)) * (0.82 + 0.18 * depth) * (1 + 0.14 * w.f);
        // the hovered window leans toward the mouse
        const q = 1 - Math.exp(-dt / 120);
        const clamp = (v) => Math.max(-1, Math.min(1, v));
        w.tx += ((w === hover ? clamp((user.x - w.x) / ((w.w * s) / 2)) : 0) - w.tx) * q;
        w.ty += ((w === hover ? clamp((user.y - w.y) / ((w.h * s) / 2)) : 0) - w.ty) * q;
        w.s = s; w.depth = depth;
        w.z = focus === w ? 10 : k < 0.5 || Math.sin(a) < 0 ? 1 : 3;
        w.el.style.transform = `translate(${w.x - w.w / 2 + w.tx * 4}px, ${w.y - w.h / 2 + w.ty * 4}px) perspective(900px) rotateX(${-w.ty * 7}deg) rotateY(${w.tx * 9}deg) scale(${s})`;
        w.el.style.opacity = Math.min(1, k * 1.4) * (0.72 + 0.28 * Math.max(depth, w.f));
        w.el.style.zIndex = w.z;
      });

      // hand-off: the demo cursor rides along under the real one, hidden, so it
      // reappears right where the visitor's mouse leaves
      if (held()) { cur.x = user.x; cur.y = user.y; }
      pointer.classList.toggle("is-on", fakeOn && !held());
      if (cur.target && !held()) {
        const t = cur.target();
        const q = 1 - Math.exp(-dt / 150);
        cur.x += (t.x - cur.x) * q;
        cur.y += (t.y - cur.y) * q;
      }
      const ps = pointer.getBoundingClientRect().width || size * 0.06;
      const sc = now < cur.press ? 0.82 : 1;
      // the arrow's tip sits at (4, 2.5) of its 24-unit box
      pointer.style.transform = `translate(${cur.x - ps * 0.17}px, ${cur.y - ps * 0.1}px) scale(${sc})`;

      requestAnimationFrame(frame);
    };
    const startLoop = () => {
      if (running) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    };

    const tweenWins = (to, dur, stagger) => {
      const now = performance.now();
      wins.forEach((w, i) => { w.tw = {from: w.k, to, t0: now + i * stagger, dur}; });
      return wait(dur + stagger * (wins.length - 1));
    };

    const pulse = () => {
      core.classList.add("is-pulse");
      setTimeout(() => core.classList.remove("is-pulse"), 220);
    };

    const click = () => {
      cur.press = performance.now() + 160;
      const ring = document.createElement("span");
      ring.className = "click-ring";
      ring.style.left = `${cur.x}px`; ring.style.top = `${cur.y}px`;
      ring.addEventListener("animationend", () => ring.remove());
      stage.appendChild(ring);
    };

    /* tiles ⇄ cube
       The six diagonal tiles become the cube's faces. At the hand-off a face sits
       exactly on its tile (same place, size, -8° tilt and colour), then flies to
       its spot on the cube while its colour fades into glass. The way back is the
       same in reverse, so nothing pops in or out. */
    const cubeEl = core.querySelector(".cube");
    const glow = core.querySelector(".core__glow");
    const diag = cells.filter((cell) => cell.dataset.r === cell.dataset.c); // lime … coral
    const FACE_OF_TILE = ["t", "l", "f", "b", "r", "d"]; // top-left tiles take the top/left faces
    const faces = diag.map((tile, i) => {
      const el = cubeEl.querySelector(`.cube__face--${FACE_OF_TILE[i]}`);
      const tint = document.createElement("span");
      tint.className = "cube__tint";
      el.style.setProperty("--c", `var(${colors[i]})`);
      el.appendChild(tint);
      return {tile, el, tint, name: FACE_OF_TILE[i]};
    });
    const FACE_T = {
      f: (h) => `translateZ(${h}px)`,
      b: (h) => `rotateY(180deg) translateZ(${h}px)`,
      r: (h) => `rotateY(90deg) translateZ(${h}px)`,
      l: (h) => `rotateY(-90deg) translateZ(${h}px)`,
      t: (h) => `rotateX(90deg) translateZ(${h}px)`,
      d: (h) => `rotateX(-90deg) translateZ(${h}px)`,
    };
    const TILT = -24;               // cube's resting X tilt, deg
    const SPIN = 360 / 14000;       // cube spin, deg per ms
    const FLY = 1500;               // ms for a face to travel
    const STAGGER = 70;

    // cube rotation, driven here so it can start and stop smoothly
    const cube = {on: false, y: 0, v: 0, mode: "in", t0: 0, y0: 0, last: 0, lx: 0, ly: 0};
    const cubeTick = (now) => {
      if (!cube.on) return;
      const dt = Math.min(now - cube.last, 50);
      cube.last = now;
      if (cube.mode === "in") {
        if (now > cube.t0) {
          cube.v += (SPIN - cube.v) * (1 - Math.exp(-dt / 700)); // ease up to speed
          cube.y += cube.v * dt;
        }
      } else {
        // slow down evenly to a stop, exactly FLY ms after the way back starts
        const t = Math.min(now - cube.t0, FLY);
        cube.y = cube.y0 + SPIN * (t - (t * t) / (2 * FLY));
      }
      // lean toward the visitor's mouse (only while orbiting; zero by the time the faces fly)
      const lean = 1 - Math.exp(-dt / 300);
      cube.lx += ((held() ? ((user.y - size / 2) / size) * -18 : 0) - cube.lx) * lean;
      cube.ly += ((held() ? ((user.x - size / 2) / size) * 24 : 0) - cube.ly) * lean;
      cubeEl.style.transform = `rotateX(${TILT + cube.lx}deg) rotateY(${cube.y + cube.ly}deg)`;
      requestAnimationFrame(cubeTick);
    };

    // a face's transform, in the cube's own space, that puts it right on its tile
    // while the cube is turned by rotY degrees
    const onTile = (f, rotY) => {
      const s = stage.getBoundingClientRect(), r = f.tile.getBoundingClientRect();
      const dx = r.left + r.width / 2 - (s.left + s.width / 2);
      const dy = r.top + r.height / 2 - (s.top + s.height / 2);
      const k = f.tile.offsetWidth / core.offsetWidth;
      return new DOMMatrix(
        `rotateY(${-rotY}deg) rotateX(${-TILT}deg) translate3d(${dx}px, ${dy}px, 0) rotateZ(-8deg) scale(${k})`,
      ).toString();
    };
    const onCube = (f) => new DOMMatrix(FACE_T[f.name](core.offsetWidth / 2)).toString();
    const flyEase = "cubic-bezier(.6,0,.3,1)";

    let tileAnims = [], faceAnims = [];
    const morphOut = async () => {
      gridIdle = false;
      tileAnims.forEach((a) => a.cancel());
      faceAnims.forEach((a) => a.cancel());

      // hold the tiles still so where they are now is where they'll be on return
      diag.forEach((t) => { t.style.animationPlayState = "paused"; });
      cube.y = 0; cube.v = 0; cube.mode = "in";
      cubeEl.style.transform = `rotateX(${TILT}deg) rotateY(0deg)`;

      faceAnims = faces.flatMap((f, i) => {
        const timing = {duration: FLY, delay: i * STAGGER, easing: flyEase, fill: "both"};
        return [
          f.el.animate([{transform: onTile(f, 0)}, {transform: onCube(f)}], timing),
          f.tint.animate([{opacity: 1}, {opacity: 1, offset: 0.3}, {opacity: 0}], {...timing, easing: "ease-in-out"}),
        ];
      });
      faceAnims.push(glow.animate([{opacity: 0}, {opacity: 0.55}], {duration: FLY, delay: 400, fill: "both"}));

      // swap: hide the tiles, show the faces sitting on top of them (same frame)
      diag.forEach((t) => { t.style.visibility = "hidden"; });
      stage.classList.add("is-core");
      cube.on = true;
      cube.t0 = performance.now() + STAGGER * 5;
      cube.last = performance.now();
      requestAnimationFrame(cubeTick);

      tileAnims = cells.filter((c) => !diag.includes(c)).map((cell) => {
        const d = Math.hypot(cell.dataset.r - 2.5, cell.dataset.c - 2.5); // outer cells go first
        return cell.animate(
          [{transform: "none", opacity: 1}, {transform: "scale(0.3)", opacity: 0}],
          {duration: 600, delay: (3.6 - d) * 110, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards"},
        );
      });
      await wait(FLY + STAGGER * 5);
    };

    const morphIn = async () => {
      // the cube coasts to a stop; aim each face at its tile for where the cube will end up
      cube.mode = "out";
      cube.lx = 0; cube.ly = 0; // already ~0; exact, so the faces land on the tiles
      cube.y0 = cube.y;
      cube.t0 = performance.now();
      const yEnd = cube.y + (SPIN * FLY) / 2;
      const old = faceAnims;
      faceAnims = faces.flatMap((f) => {
        const from = new DOMMatrix(getComputedStyle(f.el).transform).toString();
        const timing = {duration: FLY, easing: flyEase, fill: "both"};
        return [
          f.el.animate([{transform: from}, {transform: onTile(f, yEnd)}], timing),
          f.tint.animate([{opacity: 0}, {opacity: 1, offset: 0.75}, {opacity: 1}], {...timing, easing: "ease-in-out"}),
        ];
      });
      faceAnims.push(glow.animate([{opacity: 0.55}, {opacity: 0}], {duration: FLY * 0.8, fill: "both"}));
      old.forEach((a) => a.cancel());

      const oldTiles = tileAnims;
      tileAnims = cells.filter((c) => !diag.includes(c)).map((cell) => {
        const d = Math.hypot(cell.dataset.r - 2.5, cell.dataset.c - 2.5); // inner cells come back first
        return cell.animate(
          [{transform: "scale(0.3)", opacity: 0}, {transform: "none", opacity: 1}],
          {duration: 700, delay: 350 + d * 110, easing: "cubic-bezier(.22,1,.36,1)", fill: "both"},
        );
      });
      oldTiles.forEach((a) => a.cancel());

      await Promise.all([...faceAnims, ...tileAnims].map((a) => a.finished.catch(() => {})));

      // swap back: faces are exactly on the tiles now
      cube.on = false;
      diag.forEach((t) => { t.style.visibility = ""; t.style.animationPlayState = ""; });
      stage.classList.remove("is-core");
      faceAnims.forEach((a) => a.cancel());
      tileAnims.forEach((a) => a.cancel());
      faceAnims = []; tileAnims = [];
      gridIdle = true;
    };

    /* cursor visits a window and "clicks" it */
    const visit = async (w) => {
      const ox = -0.15 + Math.random() * 0.4, oy = 0.05 + Math.random() * 0.25;
      cur.target = () => ({x: w.x + ox * w.w, y: w.y + oy * w.h});
      await wait(950);
      click();
      autoFocus = w;
      await wait(1600);
    };

    const shuffle = (arr) => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };

    const visual = stage.closest(".hero__visual") || stage;
    const cards = [...document.querySelectorAll("#services .card")];
    const track = (e) => {
      if (e.pointerType === "touch") return;
      const r = stage.getBoundingClientRect();
      user.x = e.clientX - r.left;
      user.y = e.clientY - r.top;
      user.in = true;
    };
    visual.addEventListener("pointermove", track);
    visual.addEventListener("pointerenter", track);
    visual.addEventListener("pointerleave", () => { user.in = false; });
    visual.addEventListener("click", () => {
      if (!held() || !hover) return;
      const ring = document.createElement("span");
      ring.className = "click-ring";
      ring.style.left = `${user.x}px`; ring.style.top = `${user.y}px`;
      ring.addEventListener("animationend", () => ring.remove());
      stage.appendChild(ring);
      const card = cards[wins.indexOf(hover)];
      if (card) setTimeout(() => card.scrollIntoView({behavior: "smooth", block: "center"}), 250);
    });

    /* "Design · Code · Growth" badge: wiped off while the cube and windows are out */
    const badge = stage.closest(".hero__visual")?.querySelector(".hero__badge");
    const wipeBadge = (show) => {
      if (!badge) return;
      const shown = "inset(0 0% 0 0 round 18px)", hidden = "inset(0 100% 0 0 round 18px)";
      badge.getAnimations().filter((a) => a.id === "wipe").forEach((a) => a.cancel());
      const anim = badge.animate(
        {clipPath: show ? [hidden, shown] : [shown, hidden]},
        {duration: 500, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards"},
      );
      anim.id = "wipe";
    };

    const loop = async () => {
      for (;;) {
        await wait(4200);           // 1. the 6x6 grid as it is today
        await morphOut();           // 2. diagonal tiles merge into the glass cube
        wipeBadge(false);           //    badge wipes away, right to left
        startLoop();
        pulse();
        await tweenWins(1, 1000, 90); // 3. windows fly out and orbit
        orbiting = true;
        cur.x = size * 0.92; cur.y = size * 1.02; // 4. cursor enters, bottom right
        cur.target = () => ({x: size * 0.78, y: size * 0.86});
        fakeOn = true;
        await wait(500);
        for (const w of shuffle(wins).slice(0, 3)) await visit(w);
        autoFocus = null;
        cur.target = () => ({x: size * 0.95, y: size * 1.05});
        fakeOn = false;
        await wait(500);
        orbiting = false;
        await tweenWins(0, 750, 70); // 5. windows return to the cube
        pulse();
        await wait(250);
        running = false;
        await morphIn();            // 6. cube splits back into the tiles
        wipeBadge(true);            //    badge wipes back in, left to right
      }
    };

    (document.fonts ? document.fonts.ready : Promise.resolve()).then(loop);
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
