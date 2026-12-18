(function createParticles() {
  const container = document.getElementById("particles");
  if (!container) return;

  const count = 30;
  for (let i = 0; i < count; i++) {
    const particle = document.createElement("div");
    particle.classList.add("particle");
    const size = Math.random() * 4 + 2;
    particle.style.width = size + "px";
    particle.style.height = size + "px";
    particle.style.left = Math.random() * 100 + "%";
    particle.style.animationDuration = Math.random() * 15 + 10 + "s";
    particle.style.animationDelay = Math.random() * 10 + "s";
    particle.style.opacity = Math.random() * 0.5 + 0.1;
    container.appendChild(particle);
  }
})();

(function buildMarquee() {
  const track = document.getElementById("heroMarquee");
  if (!track) return;
  const roles = [
    "Web Developer",
    "UI/UX Designer",
    "Game Designer",
    "VR / AR Developer",
    "Front-End Developer",
  ];
  const buildSet = () =>
    roles
      .map(
        (r) =>
          `<span class="hero-marquee-item"><span class="dot">●</span>${r}</span>`,
      )
      .join("");
  track.innerHTML = buildSet() + buildSet();
})();

(function initGlyphPortal() {
  const section = document.querySelector(".hero.glyph-portal");
  if (!section) return;

  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const smooth = (a, b, n) => {
    const t = clamp((n - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

  function interior(ctx, char, font) {
    const canvas = ctx.canvas;
    ctx.font = font;
    const m = ctx.measureText(char);
    const pad = 8;
    const left = Math.ceil(m.actualBoundingBoxLeft);
    const ascent = Math.ceil(m.actualBoundingBoxAscent);
    canvas.width = Math.max(
      1,
      Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) + pad * 2,
    );
    canvas.height = Math.max(
      1,
      Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) +
        pad * 2,
    );
    ctx.font = font;
    ctx.fontKerning = "none";
    ctx.fillText(char, pad + left, pad + ascent);
    const { width, height } = canvas;
    const pixels = ctx.getImageData(0, 0, width, height).data;
    const rows = new Uint16Array(width + 1);
    let size = 0,
      bx = 0,
      by = 0;
    for (let y = 0; y < height; y++) {
      let diagonal = 0;
      for (let x = 0; x < width; x++) {
        const above = rows[x + 1];
        rows[x + 1] =
          pixels[(y * width + x) * 4 + 3] > 245
            ? Math.min(above, rows[x], diagonal) + 1
            : 0;
        diagonal = above;
        if (rows[x + 1] > size) {
          size = rows[x + 1];
          bx = x;
          by = y;
        }
      }
    }
    if (size < 3) return null;
    return {
      x: (bx + 1 - size / 2 - pad - left) / 3,
      y: (by + 1 - size / 2 - pad - ascent) / 3,
      radius: (size / 2 - 1) / 3,
    };
  }

  (function initAboutStory() {
    const wrap = document.getElementById("aboutStory");
    const sticky = document.getElementById("aboutStorySticky");
    if (!wrap || !sticky) return;

    const chapters = Array.from(wrap.querySelectorAll(".about-chapter"));
    const orbitBadges = Array.from(wrap.querySelectorAll(".about-orbit-badge"));
    const progressLabels = Array.from(
      wrap.querySelectorAll(".progress-chapter"),
    );
    const progressFill = document.getElementById("aboutProgressFill");
    const beatCount = chapters.length;

    orbitBadges.forEach((b) => b.classList.add("active"));

    const accents = [
      { solid: "rgba(139, 92, 246, 0.6)", soft: "rgba(139, 92, 246, 0.25)" },
      { solid: "rgba(236, 72, 153, 0.6)", soft: "rgba(236, 72, 153, 0.25)" },
      { solid: "rgba(34, 211, 238, 0.6)", soft: "rgba(34, 211, 238, 0.25)" },
      { solid: "rgba(251, 146, 60, 0.6)", soft: "rgba(251, 146, 60, 0.25)" },
    ];

    let countersFired = false;
    function fireCounters() {
      if (countersFired) return;
      countersFired = true;
      wrap.querySelectorAll("[data-count-to]").forEach((el) => {
        const target = parseFloat(el.dataset.countTo) || 0;
        const suffix = el.dataset.suffix || "";
        const duration = 1100;
        const start = performance.now();
        function tick(now) {
          const p = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }

    function setActiveBeat(beatIndex) {
      chapters.forEach((ch) => {
        const isActive = Number(ch.dataset.beat) === beatIndex;
        ch.classList.toggle("active", isActive);
        ch.setAttribute("aria-hidden", String(!isActive));
      });
      progressLabels.forEach((p) =>
        p.classList.toggle("active", Number(p.dataset.beat) === beatIndex),
      );
      const accent = accents[beatIndex] || accents[0];
      wrap.style.setProperty("--story-accent", accent.solid);
      wrap.style.setProperty("--story-accent-soft", accent.soft);
      if (beatIndex === 2) fireCounters();
    }

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reduceMotion || !window.gsap || !window.ScrollTrigger) {
      chapters.forEach((ch) => ch.classList.add("active"));
      const statChapter = chapters.find((ch) => ch.dataset.beat === "2");
      if (statChapter) {
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                fireCounters();
                io.disconnect();
              }
            });
          },
          { threshold: 0.35 },
        );
        io.observe(statChapter);
      }
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    setActiveBeat(0);

    ScrollTrigger.create({
      trigger: wrap,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.4,
      onUpdate(self) {
        const raw = self.progress;
        const scaled = raw * beatCount;
        let beatIndex = Math.floor(scaled);
        if (beatIndex >= beatCount) beatIndex = beatCount - 1;
        if (beatIndex < 0) beatIndex = 0;
        setActiveBeat(beatIndex);
        if (progressFill) progressFill.style.width = raw * 100 + "%";
      },
    });

    window.addEventListener("load", () => ScrollTrigger.refresh());
  })();

  const word = (section.dataset.word || "BESHOY").trim();
  const focusChar = section.dataset.focusChar || null;
  const interactive = section.dataset.interactive !== "false";
  const scrollLength = clamp(
    parseFloat(section.dataset.scrollLength) || 2.2,
    1,
    8,
  );
  const fontFamily = section.dataset.fontFamily || "'Playfair Display', serif";
  const fontWeight = clamp(
    parseFloat(section.dataset.fontWeight) || 900,
    1,
    1000,
  );
  const uid = "gp-" + Math.random().toString(36).slice(2, 9);

  const pin = section.querySelector(".gp-pin");
  const field = section.querySelector(".gp-field");
  const art = section.querySelector(".gp-art");
  const clipPathEl = section.querySelector(".gp-clip");
  const glyph = section.querySelector(".gp-glyph");
  const marks = section.querySelector(".gp-marks");
  const markPath = marks.querySelector("path");
  const choices = section.querySelector(".gp-choices");
  const picker = section.querySelector(".gp-select");
  const viewportProbe = section.querySelector(".gp-viewport");
  const fallback = section.querySelector(".gp-fallback");

  clipPathEl.id = uid + "-clip";
  field.style.clipPath = "url(#" + clipPathEl.id + ")";

  const chars = Array.from(word || "BESHOY");
  const text = chars.join("");
  glyph.textContent = text;
  glyph.style.fontFamily = fontFamily;
  glyph.style.fontWeight = fontWeight;
  glyph.setAttribute("font-size", "100");
  glyph.style.fontKerning = "none";
  fallback.textContent = text;
  section.style.setProperty("--gp-characters", chars.length);
  section.style.setProperty("--gp-length", scrollLength);

  choices.innerHTML = "";
  picker.innerHTML =
    '<option value="" disabled selected>Choose a letter</option>';
  chars.forEach((char, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", "false");
    btn.tabIndex = -1;
    btn.dataset.letter = i;
    btn.setAttribute(
      "aria-label",
      char + ", letter " + (i + 1) + " of " + chars.length,
    );
    choices.appendChild(btn);
    const opt = document.createElement("option");
    opt.value = i;
    opt.textContent = i + 1 + " · " + char;
    picker.appendChild(opt);
  });
  const buttons = Array.from(choices.querySelectorAll("button"));

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let disposed = false,
    raf = 0,
    dirty = true,
    active = true,
    ready = false,
    fontDirty = true;
  let target = null,
    candidates = [],
    letters = [],
    choosing = false;
  let bounds = { x: 0, y: 0, width: 1, height: 1 },
    center = { x: 0, y: 0 };
  let startScale = 1,
    endScale = 1,
    W = 1,
    H = 1,
    travel = 1;

  function readInk() {
    if (!ctx) return false;
    const cs = getComputedStyle(glyph);
    const scanFont = cs.fontWeight + " 300px " + cs.fontFamily;
    ctx.font = cs.fontWeight + " 100px " + cs.fontFamily;
    ctx.fontKerning = "none";
    const metrics = ctx.measureText(text);
    const advances = Array.from(
      { length: text.length },
      (_, i) => ctx.measureText(text.slice(0, i)).width,
    );
    bounds = {
      x: -metrics.actualBoundingBoxLeft,
      y: -metrics.actualBoundingBoxAscent,
      width: metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight,
      height:
        metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent,
    };
    if (!bounds.width || !bounds.height) return false;
    center = {
      x: bounds.x + bounds.width / 2,
      y: bounds.y + bounds.height / 2,
    };
    const requested = focusChar ? text.indexOf(focusChar) : -1;
    let offset = 0;
    candidates = [];
    letters = [];
    for (const char of Array.from(text)) {
      ctx.font = cs.fontWeight + " 100px " + cs.fontFamily;
      const m = ctx.measureText(char);
      letters.push({
        index: offset,
        x: advances[offset] - m.actualBoundingBoxLeft,
        y: -m.actualBoundingBoxAscent,
        width: m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
        height: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
      });
      const found = interior(ctx, char, scanFont);
      if (found)
        candidates.push(
          Object.assign({}, found, {
            x: found.x + advances[offset],
            index: offset,
          }),
        );
      offset += char.length;
    }
    target =
      candidates.find((c) => c.index === requested) ||
      candidates
        .slice()
        .sort(
          (a, b) =>
            b.radius - a.radius ||
            Math.abs(a.x - center.x) - Math.abs(b.x - center.x),
        )[0] ||
      null;
    return true;
  }

  function select(next) {
    target = next;
    endScale = next
      ? Math.max(startScale, Math.hypot(W, H) / (next.radius * 1.35))
      : startScale;
    buttons.forEach((btn) => {
      const selected = !!next && Number(btn.dataset.letter) === next.index;
      btn.disabled = !candidates.some(
        (c) => c.index === Number(btn.dataset.letter),
      );
      btn.setAttribute("aria-checked", String(selected));
      btn.tabIndex = selected ? 0 : -1;
    });
    if (picker.value !== "") picker.value = String(next ? next.index : -1);
    Array.from(picker.options).forEach((opt) => {
      opt.disabled =
        opt.value === "" ||
        !candidates.some((c) => c.index === Number(opt.value));
    });
    const u = 1 / startScale;
    const y = bounds.y + bounds.height + 25 * u;
    const x = bounds.x,
      right = x + bounds.width;
    const cross = next
      ? "M" +
        (next.x - 9 * u) +
        " " +
        next.y +
        "h" +
        18 * u +
        "M" +
        next.x +
        " " +
        (next.y - 9 * u) +
        "v" +
        18 * u
      : "";
    markPath.setAttribute(
      "d",
      "M" +
        x +
        " " +
        y +
        "H" +
        right +
        "M" +
        x +
        " " +
        (y - 5 * u) +
        "v" +
        10 * u +
        "M" +
        right +
        " " +
        (y - 5 * u) +
        "v" +
        10 * u +
        cross,
    );
    markPath.setAttribute("stroke-width", String(u));
  }

  function position() {
    return clamp((0 - section.getBoundingClientRect().top) / travel);
  }

  function paint(progress) {
    const isStatic = motion.matches || !target;
    const p = isStatic ? 0 : progress;
    const t = clamp(p / 0.78);
    const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
    const scale = Math.exp(
      Math.log(startScale) + Math.log(endScale / startScale) * eased,
    );
    const blend =
      endScale === startScale
        ? 0
        : (1 / scale - 1 / startScale) / (1 / endScale - 1 / startScale);
    const cx = center.x + ((target ? target.x : center.x) - center.x) * blend;
    const cy = center.y + ((target ? target.y : center.y) - center.y) * blend;
    const roll = -4 * smooth(0.06, 0.5, t) * (1 - smooth(0.62, 0.92, t));
    const radians = (roll * Math.PI) / 180;
    const dx = W / 2 / scale,
      dy = (H * 0.46 + H * 0.04 * eased) / scale;
    clipPathEl.setAttribute(
      "transform",
      "scale(" + scale + ") rotate(" + roll + ")",
    );
    glyph.setAttribute(
      "transform",
      "translate(" +
        (Math.cos(radians) * dx + Math.sin(radians) * dy - cx) +
        " " +
        (-Math.sin(radians) * dx + Math.cos(radians) * dy - cy) +
        ")",
    );
    marks.setAttribute(
      "transform",
      "translate(" +
        W / 2 +
        " " +
        (H * 0.46 + H * 0.04 * eased) +
        ") scale(" +
        scale +
        ") rotate(" +
        roll +
        ") translate(" +
        -cx +
        " " +
        -cy +
        ")",
    );
    marks.style.opacity = String(1 - smooth(0.015, 0.17, p));
    choosing = interactive && !isStatic && p < 0.04;
    choices.style.pointerEvents = choosing ? "auto" : "none";
    section.dataset.gpChoosing = String(choosing);
    field.style.clipPath = t >= 1 ? "none" : "url(#" + clipPathEl.id + ")";
    section.style.setProperty(
      "--gp-caption",
      String(1 - smooth(0.01, 0.16, p)),
    );
    section.style.setProperty(
      "--gp-reveal",
      String(isStatic ? 1 : smooth(0.78, 0.9, p)),
    );
    section.style.setProperty(
      "--gp-field-scale",
      String(1 + 0.16 * smooth(0, 0.82, p)),
    );
    section.style.setProperty("--gp-caption-hit", p < 0.08 ? "auto" : "none");
    section.dataset.gpEntered = String(p >= 0.9);
  }

  function layout() {
    if (!section.clientWidth) return;
    W = pin.clientWidth;
    const smallViewport = viewportProbe.offsetHeight;
    const viewportHeight = Math.max(1, smallViewport);
    H = motion.matches ? Math.min(viewportHeight * 0.75, 480) : viewportHeight;
    section.style.setProperty("--gp-height", H + "px");
    travel = H * scrollLength;
    art.setAttribute("viewBox", "0 0 " + W + " " + H);
    if (fontDirty) {
      ready = readInk();
      fontDirty = false;
    }
    if (!ready) return;
    const wordHeight = H * 0.38;
    startScale = Math.min(
      (W * 0.84) / bounds.width,
      wordHeight / bounds.height,
    );
    select(target);
    letters.forEach((letter) => {
      const btn = buttons.find(
        (b) => Number(b.dataset.letter) === letter.index,
      );
      if (!btn) return;
      Object.assign(btn.style, {
        left: W / 2 + (letter.x - center.x) * startScale + "px",
        top:
          H * 0.46 +
          (letter.y - center.y) * startScale -
          Math.max(0, 44 - letter.height * startScale) / 2 +
          "px",
        width: Math.max(1, letter.width * startScale) + "px",
        height: Math.max(44, letter.height * startScale) + "px",
      });
    });
    section.style.setProperty(
      "--gp-word-top",
      H * 0.46 - (bounds.height * startScale) / 2 + "px",
    );
    section.style.setProperty(
      "--gp-word-bottom",
      H * 0.46 + (bounds.height * startScale) / 2 + "px",
    );
    section.dataset.gpReady = "true";
    section.dataset.gpMotion = !motion.matches && target ? "on" : "off";
  }

  function frame() {
    raf = 0;
    if (disposed) return;
    if (dirty) {
      dirty = false;
      layout();
    }
    if (ready) paint(position());
  }
  function schedule() {
    if (!raf && active) raf = requestAnimationFrame(frame);
  }
  function onResize() {
    cancelAnimationFrame(raf);
    raf = 0;
    dirty = true;
    frame();
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }
  function onScroll() {
    schedule();
  }

  function onChoose(e) {
    if (!choosing || position() >= 0.04) return;
    const btn = e.target.closest("[data-letter]");
    if (!btn) return;
    const next = candidates.find((c) => c.index === Number(btn.dataset.letter));
    if (!next || next === target) return;
    select(next);
    paint(position());
  }
  function onKey(e) {
    if (
      !choosing ||
      ![
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End",
      ].includes(e.key)
    )
      return;
    e.preventDefault();
    const current = candidates.indexOf(target);
    const index =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? candidates.length - 1
          : (current +
              (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1) +
              candidates.length) %
            candidates.length;
    const btn = buttons.find(
      (b) => Number(b.dataset.letter) === candidates[index].index,
    );
    if (btn) btn.focus({ preventScroll: true });
  }
  function onPick() {
    if (!choosing || position() >= 0.04) return;
    const next = candidates.find((c) => c.index === Number(picker.value));
    if (next) {
      select(next);
      paint(position());
    }
  }

  choices.addEventListener("pointerover", onChoose);
  choices.addEventListener("click", onChoose);
  choices.addEventListener("focusin", onChoose);
  choices.addEventListener("keydown", onKey);
  picker.addEventListener("change", onPick);

  new ResizeObserver(onResize).observe(section);

  new IntersectionObserver(
    ([entry]) => {
      active = entry.isIntersecting;
      if (active) {
        dirty = true;
        schedule();
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    { rootMargin: "100% 0px" },
  ).observe(section);

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  window.visualViewport &&
    window.visualViewport.addEventListener("resize", onResize);
  motion.addEventListener("change", onResize);

  frame();
  schedule();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      fontDirty = true;
      dirty = true;
      schedule();
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  }
  window.addEventListener("load", () => {
    dirty = true;
    schedule();
  });
})();

(function initCursor() {
  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
  if (prefersReduced || isCoarsePointer) return;
  const dot = document.getElementById("cursorDot");
  const ring = document.getElementById("cursorRing");
  if (!dot || !ring) return;
  let ringX = 0,
    ringY = 0,
    mouseX = 0,
    mouseY = 0;
  window.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.left = mouseX + "px";
    dot.style.top = mouseY + "px";
  });
  (function animateRing() {
    ringX += (mouseX - ringX) * 0.18;
    ringY += (mouseY - ringY) * 0.18;
    ring.style.left = ringX + "px";
    ring.style.top = ringY + "px";
    requestAnimationFrame(animateRing);
  })();
  const hoverSelector =
    "a, button, .dancing-letter, input, textarea, .gp-choices button, .gp-select, .ss-tab, .ss-card-clickable";

  document.addEventListener("pointerover", (e) => {
    if (!(e.target instanceof Element)) return;
    if (e.target.closest(hoverSelector)) ring.classList.add("hovered");
  });

  document.addEventListener("pointerout", (e) => {
    if (!(e.target instanceof Element)) return;
    const from = e.target.closest(hoverSelector);
    if (!from) return;
    const to =
      e.relatedTarget instanceof Element
        ? e.relatedTarget.closest(hoverSelector)
        : null;
    if (to !== from) ring.classList.remove("hovered");
  });
})();

let currentSection = "home";
let isMenuOpen = false;
let navScrollTarget = null;
let navScrollTargetTimer = null;
const navbar = document.getElementById("navbar");

(function initSquigglyUnderline() {
  const svgNS = "http://www.w3.org/2000/svg";
  document.querySelectorAll(".nav-link").forEach((link, idx) => {
    const gradientId = `navSquigglyGradient-${idx}`;

    const svg = document.createElementNS(svgNS, "svg");
    svg.classList.add("nav-squiggly");
    svg.setAttribute("viewBox", "0 0 100 12");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");

    svg.innerHTML = `
            <defs>
                <linearGradient id="${gradientId}" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#8b5cf6"/>
                    <stop offset="55%" stop-color="#ec4899"/>
                    <stop offset="100%" stop-color="#22d3ee"/>
                </linearGradient>
            </defs>
            <path
                d="M1 6 Q 9 0, 17 6 T 33 6 T 49 6 T 65 6 T 81 6 T 99 6"
                pathLength="100"
                stroke="url(#${gradientId})"
            />
        `;

    link.appendChild(svg);
  });
})();

const navLinksGroup = document.querySelector(".nav-links");
const navIndicator = document.getElementById("navIndicator");
const navProgressBar = document.getElementById("navProgressBar");

function getNavLinks() {
  return navLinksGroup
    ? Array.from(navLinksGroup.querySelectorAll(".nav-link"))
    : [];
}

function positionNavIndicator(target) {
  if (!navLinksGroup || !navIndicator) return;
  const link =
    target ||
    navLinksGroup.querySelector(".nav-link.active") ||
    getNavLinks()[0];
  if (!link || !navLinksGroup.offsetWidth) return;

  navIndicator.style.width = `${link.offsetWidth}px`;
  navIndicator.style.transform = `translateX(${link.offsetLeft}px)`;
  navIndicator.classList.add("is-visible");
}

(function initNavIndicator() {
  if (!navLinksGroup || !navIndicator) return;

  getNavLinks().forEach((link) => {
    link.addEventListener("mouseenter", () => positionNavIndicator(link));
    link.addEventListener("focus", () => positionNavIndicator(link));
  });

  navLinksGroup.addEventListener("mouseleave", () => positionNavIndicator());
  navLinksGroup.addEventListener("focusout", (event) => {
    if (!navLinksGroup.contains(event.relatedTarget)) positionNavIndicator();
  });

  if ("ResizeObserver" in window) {
    new ResizeObserver(() => positionNavIndicator()).observe(navLinksGroup);
  }

  window.addEventListener("load", () => positionNavIndicator());
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => positionNavIndicator());
  }

  positionNavIndicator();
})();

["wheel", "touchstart", "keydown"].forEach((eventName) => {
  window.addEventListener(
    eventName,
    () => {
      if (navScrollTarget) clearNavScrollTarget();
    },
    { passive: true },
  );
});

function updateScrollProgress() {
  if (!navProgressBar) return;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress =
    maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
  navProgressBar.style.transform = `scaleX(${progress})`;
}

function handleNavScroll() {
  navbar.classList.toggle("scrolled", window.scrollY > 50);
  updateScrollProgress();
  updateActiveSection();
}

window.addEventListener("scroll", handleNavScroll, { passive: true });
handleNavScroll();

function scrollToSection(sectionId) {
  closeMobileMenu();

  const section = document.getElementById(sectionId);

  currentSection = sectionId;
  updateActiveNavLink();
  setNavScrollTarget(sectionId, section);

  if (sectionId === "home") window.scrollTo({ top: 0, behavior: "smooth" });
  else if (section) section.scrollIntoView({ behavior: "smooth" });
}

function setNavScrollTarget(sectionId, section) {
  clearNavScrollTarget();
  if (!section) return;

  if (Math.abs(section.getBoundingClientRect().top) <= 2) return;

  navScrollTarget = sectionId;
  navScrollTargetTimer = window.setTimeout(() => {
    clearNavScrollTarget();
    updateActiveSection();
  }, 2000);
}

function clearNavScrollTarget() {
  navScrollTarget = null;
  if (navScrollTargetTimer) {
    window.clearTimeout(navScrollTargetTimer);
    navScrollTargetTimer = null;
  }
}

function isNavTargetReached(sectionId) {
  const section = document.getElementById(sectionId);
  if (!section) return true;

  if (Math.abs(section.getBoundingClientRect().top) <= 2) return true;

  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const targetEndsPage =
    section.offsetTop + section.offsetHeight >=
    document.documentElement.scrollHeight - 2;
  return targetEndsPage && maxScroll > 0 && window.scrollY >= maxScroll - 2;
}

function scrollToTop() {
  scrollToSection("home");
}

function updateActiveSection() {
  if (navScrollTarget) {
    if (!isNavTargetReached(navScrollTarget)) return;
    clearNavScrollTarget();
  }

  const sections = ["home", "about", "skills", "projects"];
  const scrollPosition = window.scrollY + 200;
  sections.forEach((sectionId) => {
    const section = document.getElementById(sectionId);
    if (section) {
      const sectionTop = section.offsetTop;
      const sectionHeight = section.offsetHeight;
      if (
        scrollPosition >= sectionTop &&
        scrollPosition < sectionTop + sectionHeight
      ) {
        if (currentSection !== sectionId) {
          currentSection = sectionId;
          updateActiveNavLink();
        }
      }
    }
  });
}

function updateActiveNavLink() {
  document.querySelectorAll(".nav-link").forEach((link) => {
    const isActive = link.dataset.section === currentSection;
    link.classList.toggle("active", isActive);
    if (isActive) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  positionNavIndicator();
}

function toggleMobileMenu() {
  setMobileMenuState(!isMenuOpen);
}

function setMobileMenuState(open) {
  const mobileMenu = document.getElementById("mobileMenu");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  if (!mobileMenu || !mobileMenuBtn) return;

  isMenuOpen = open;
  mobileMenu.classList.toggle("open", open);
  mobileMenuBtn.classList.toggle("active", open);
  mobileMenu.setAttribute("aria-hidden", String(!open));
  mobileMenuBtn.setAttribute("aria-expanded", String(open));
  mobileMenuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  document.body.style.overflow = open ? "hidden" : "";

  if (open) {
    const firstLink = mobileMenu.querySelector(".mobile-menu-link");
    if (firstLink) {
      window.setTimeout(() => firstLink.focus({ preventScroll: true }), 140);
    }
  }
}

function closeMobileMenu(restoreFocus = false) {
  const wasOpen = isMenuOpen;
  setMobileMenuState(false);

  if (restoreFocus && wasOpen) {
    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    if (mobileMenuBtn) mobileMenuBtn.focus({ preventScroll: true });
  }
}

window.addEventListener("resize", () => {
  positionNavIndicator();
  if (window.innerWidth > 768 && isMenuOpen) closeMobileMenu();
});

document.querySelectorAll(".magnetic-btn").forEach((btn) => {
  btn.addEventListener("mousemove", (e) => {
    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    btn.style.transform = `translate(${x * 0.3}px, ${y * 0.3}px) scale(1.05)`;
  });
  btn.addEventListener("mouseleave", () => {
    btn.style.transform = "translate(0, 0) scale(1)";
  });
});

const observerOptions = { threshold: 0.1, rootMargin: "0px 0px -50px 0px" };
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("active");
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);

document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

document.addEventListener("click", (e) => {
  const mobileMenu = document.getElementById("mobileMenu");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  if (
    isMenuOpen &&
    !mobileMenu.contains(e.target) &&
    !mobileMenuBtn.contains(e.target)
  )
    closeMobileMenu();
});
document.addEventListener("keydown", (e) => {
  if (!isMenuOpen) return;

  if (e.key === "Escape") {
    e.preventDefault();
    closeMobileMenu(true);
    return;
  }

  if (e.key !== "Tab") return;
  const mobileMenu = document.getElementById("mobileMenu");
  if (!mobileMenu) return;

  const focusables = Array.from(
    mobileMenu.querySelectorAll("a[href], button:not([disabled])"),
  ).filter((el) => el.offsetParent !== null);
  if (!focusables.length) return;

  const first = focusables[0];
  const last = focusables[focusables.length - 1];

  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
});

const dancingLettersElement = document.getElementById("dancingLetters");
const dancingText = "Web Developer";
const letterAnimations = [
  "anim-rubber-band",
  "anim-hinge",
  "anim-squash-jump",
  "anim-fall-rotate",
  "anim-elastic-slide",
  "anim-impact-shake",
  "anim-pop",
  "anim-levitate",
  "anim-wobble",
];

if (dancingLettersElement) {
  dancingLettersElement.innerHTML = "";
  dancingLettersElement.classList.add("dancing-letters-container");
  dancingLettersElement.classList.remove("hero-title");
  const letters = dancingText.split("");
  letters.forEach((letter, index) => {
    if (letter === " ") {
      const space = document.createElement("span");
      space.innerHTML = "&nbsp;";
      space.style.width = "0.5rem";
      dancingLettersElement.appendChild(space);
    } else {
      const letterSpan = document.createElement("span");
      letterSpan.textContent = letter;
      letterSpan.classList.add("dancing-letter");
      const animClass = letterAnimations[index % letterAnimations.length];
      letterSpan.dataset.animation = animClass;
      letterSpan.style.opacity = "0";
      letterSpan.style.transform = "translateY(30px) scale(0.8)";
      letterSpan.style.animationDelay = index * 0.05 + "s";

      letterSpan.addEventListener("mouseenter", () => {
        if (!letterSpan.classList.contains("animating")) {
          triggerLetterAnimation(letterSpan);
        }
      });
      letterSpan.addEventListener("click", () => {
        triggerLetterAnimation(letterSpan);
      });
      letterSpan.addEventListener("animationend", () => {
        letterSpan.classList.remove("animating");
        letterSpan.classList.remove(animClass);
      });
      dancingLettersElement.appendChild(letterSpan);
    }
  });

  const letterElements =
    dancingLettersElement.querySelectorAll(".dancing-letter");
  letterElements.forEach((letterEl, index) => {
    setTimeout(
      () => {
        letterEl.style.transition =
          "all 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55)";
        letterEl.style.opacity = "1";
        letterEl.style.transform = "translateY(0) scale(1)";
      },
      800 + index * 40,
    );
  });
  function fitDancingLetters() {
    if (!dancingLettersElement) return;
    dancingLettersElement.style.transform = "none";
    const naturalWidth = dancingLettersElement.scrollWidth;
    if (!naturalWidth) return;
    const viewportWidth = window.innerWidth;
    const horizontalPadding = viewportWidth < 640 ? 32 : 64;
    const maxAllowed = Math.min(viewportWidth - horizontalPadding, 900);
    if (naturalWidth > maxAllowed) {
      const scale = Math.max(0.32, maxAllowed / naturalWidth);
      dancingLettersElement.style.transform = `scale(${scale})`;
    }
  }

  fitDancingLetters();

  let dancingFitResizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(dancingFitResizeTimer);
    dancingFitResizeTimer = setTimeout(fitDancingLetters, 120);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(fitDancingLetters);
  }
}

function triggerLetterAnimation(letterElement) {
  const animClass = letterElement.dataset.animation;
  letterAnimations.forEach((anim) => letterElement.classList.remove(anim));
  void letterElement.offsetWidth;
  letterElement.classList.add("animating");
  letterElement.classList.add(animClass);
  setTimeout(() => {
    letterElement.classList.remove("animating");
    letterElement.classList.remove(animClass);
  }, 2000);
}

class CoverflowCarousel {
  constructor(container, options = {}) {
    this.container = container;
    this.slides = options.slides || [];
    this.options = {
      rotate: options.rotate || 44,
      depth: options.depth || 0.6,
      falloff: options.falloff || 0.56,
      fade: options.fade || 0.1,
      gap: options.gap || 0.05,
      loop: options.loop !== false,
      showCaption: options.showCaption || false,
      showPagination: options.showPagination || false,
      showNavigation: options.showNavigation || false,
    };
    this.pos = 0;
    this.target = 0;
    this.width = 0;
    this.rafId = null;
    this.drag = null;
    this.slideElements = [];
    this.init();
  }
  init() {
    this.render();
    this.setupEventListeners();
    this.updateWidth();
    this.paint();
    window.addEventListener("resize", () => {
      this.updateWidth();
      this.paint();
    });
  }
  render() {
    const slides = this.slides;
    const { showCaption, showPagination, showNavigation } = this.options;
    this.container.innerHTML = `
                    <div class="coverflow-carousel">
                        <div class="coverflow-frame" tabindex="0">
                            <div class="coverflow-stage">
                                ${slides.map((slide, i) => `<div class="coverflow-slide" data-index="${i}"${slide.ariaLabel ? ` role="img" aria-label="${slide.ariaLabel}"` : ""}>${slide.content ? slide.content : `<img src="${slide.src}" alt="${slide.alt}" draggable="false">`}</div>`).join("")}
                            </div>
                        </div>
                        ${
                          showNavigation
                            ? `
                            <button class="coverflow-nav-button prev" aria-label="Previous slide"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
                            <button class="coverflow-nav-button next" aria-label="Next slide"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg></button>
                        `
                            : ""
                        }
                        ${showCaption ? `<div class="coverflow-caption"></div>` : ""}
                        ${showPagination ? `<div class="coverflow-pagination"></div>` : ""}
                    </div>
                `;
    this.frame = this.container.querySelector(".coverflow-frame");
    this.stage = this.container.querySelector(".coverflow-stage");
    this.slideElements = Array.from(
      this.container.querySelectorAll(".coverflow-slide"),
    );
    this.captionEl = this.container.querySelector(".coverflow-caption");
    this.paginationEl = this.container.querySelector(".coverflow-pagination");
    if (showPagination) this.renderPagination();
    if (showCaption) this.updateCaption();
  }
  setupEventListeners() {
    this.frame.addEventListener("pointerdown", this.onPointerDown.bind(this));
    this.frame.addEventListener("pointermove", this.onPointerMove.bind(this));
    this.frame.addEventListener("pointerup", this.endDrag.bind(this));
    this.frame.addEventListener("pointercancel", this.endDrag.bind(this));
    this.frame.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        this.nudge(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        this.nudge(1);
      }
    });
    const prevBtn = this.container.querySelector(".coverflow-nav-button.prev");
    const nextBtn = this.container.querySelector(".coverflow-nav-button.next");
    if (prevBtn) prevBtn.addEventListener("click", () => this.nudge(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => this.nudge(1));
    if (this.paginationEl) {
      this.paginationEl.addEventListener("click", (e) => {
        const dot = e.target.closest(".coverflow-dot");
        if (dot) {
          const index = parseInt(dot.dataset.index);
          this.goTo(index);
        }
      });
    }
  }
  updateWidth() {
    if (this.slideElements.length > 0)
      this.width = this.slideElements[0].offsetWidth;
  }
  indexAt(pos) {
    const count = this.slides.length;
    return ((Math.round(pos) % count) + count) % count;
  }
  clamp(pos) {
    if (this.options.loop) return pos;
    return Math.max(0, Math.min(this.slides.length - 1, pos));
  }
  paint() {
    if (!this.width) return;
    const { rotate, depth, falloff, fade, gap, loop } = this.options;
    const count = this.slides.length;
    const pitch = this.width * (1 + gap);
    const pos = this.pos;
    this.slideElements.forEach((slide, index) => {
      let offset = index - pos;
      if (loop) {
        offset = ((offset % count) + count) % count;
        if (offset > count / 2) offset -= count;
      }
      const distance = Math.abs(offset);
      const ramp = Math.pow(distance, falloff);
      const tilt = Math.min(rotate * ramp, 82) * Math.sign(offset);
      slide.style.transform =
        `translateX(calc(-50% + ${offset * pitch}px)) ` +
        `translateZ(${-depth * this.width * ramp}px) ` +
        `rotateY(${-tilt}deg)`;
      const edge = loop ? Math.min(1, Math.max(0, count / 2 - distance)) : 1;
      slide.style.opacity = Math.max(0, 1 - fade * distance) * edge;
      slide.style.zIndex = 100 - Math.round(distance);
    });
  }
  settle(target) {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.target = target;
    const selectedIndex = this.indexAt(target);
    if (this.options.showCaption) this.updateCaption(selectedIndex);
    if (this.options.showPagination) this.updatePagination(selectedIndex);
    const step = () => {
      const remaining = this.target - this.pos;
      if (Math.abs(remaining) < 0.0004) {
        this.pos = this.target;
        this.paint();
        this.rafId = null;
        return;
      }
      this.pos += remaining * 0.16;
      this.paint();
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }
  goTo(index) {
    const count = this.slides.length;
    const target = this.options.loop
      ? index + Math.round((this.target - index) / count) * count
      : index;
    this.settle(this.clamp(target));
  }
  nudge(by) {
    this.settle(this.clamp(Math.round(this.target) + by));
  }
  onPointerDown(event) {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.frame.setPointerCapture(event.pointerId);
    this.target = this.pos;
    this.drag = {
      id: event.pointerId,
      x: event.clientX,
      pos: this.pos,
      v: 0,
      t: performance.now(),
    };
  }
  onPointerMove(event) {
    if (!this.drag || this.drag.id !== event.pointerId) return;
    const pitch = this.width * (1 + this.options.gap);
    if (!pitch) return;
    const now = performance.now();
    const previous = this.pos;
    this.pos = this.clamp(
      this.drag.pos - (event.clientX - this.drag.x) / pitch,
    );
    this.drag.v =
      ((this.pos - previous) / Math.max(now - this.drag.t, 1)) * 1000;
    this.drag.t = now;
    this.paint();
  }
  endDrag(event) {
    if (!this.drag || this.drag.id !== event.pointerId) return;
    const carried = Math.max(-2, Math.min(2, this.drag.v * 0.18));
    this.drag = null;
    this.settle(this.clamp(Math.round(this.pos + carried)));
  }
  updateCaption(index) {
    if (!this.captionEl) return;
    const selectedIndex = index !== undefined ? index : this.indexAt(this.pos);
    const slide = this.slides[selectedIndex];
    if (!slide) return;

    const accent = slide.accent || "linear-gradient(135deg, #a78bfa, #ec4899)";

    const statHTML = slide.stat
      ? `
        <div class="coverflow-stat">
            <div class="coverflow-stat-top">
                <span class="coverflow-stat-value" style="background-image:${accent};">${slide.stat.value}<small>%</small></span>
                <span class="coverflow-stat-label">${slide.stat.label}</span>
            </div>
            <div class="coverflow-stat-bar">
                <span class="coverflow-stat-bar-fill" style="width:${slide.stat.value}%; background-image:${accent};"></span>
            </div>
        </div>
    `
      : "";

    const tagsHTML =
      slide.tags && slide.tags.length
        ? `
        <div class="coverflow-tag-list">
            <span class="coverflow-tag-label">Toolkit</span>
            <div class="coverflow-tag-chips">
                ${slide.tags.map((t) => `<span class="coverflow-chip">${t}</span>`).join("")}
            </div>
        </div>
    `
        : "";

    const legacyMetaHTML =
      slide.meta && slide.meta.length
        ? `
        <div class="coverflow-caption-meta">${slide.meta.map((row) => `<div class="coverflow-caption-meta-row"><span class="coverflow-caption-meta-label">${row.label}</span><span class="coverflow-caption-meta-value">${row.value}</span></div>`).join("")}</div>
    `
        : "";

    this.captionEl.innerHTML = `
        ${slide.title ? `<div class="coverflow-caption-title">${slide.title}</div>` : ""}
        ${slide.subtitle ? `<div class="coverflow-caption-subtitle">${slide.subtitle}</div>` : ""}
        ${statHTML || tagsHTML ? `<div class="coverflow-caption-details">${statHTML}${tagsHTML}</div>` : ""}
        ${legacyMetaHTML}
    `;
  }
  updatePagination(index) {
    if (!this.paginationEl) return;
    const selectedIndex = index !== undefined ? index : this.indexAt(this.pos);
    const dots = this.paginationEl.querySelectorAll(".coverflow-dot");
    dots.forEach((dot, i) =>
      dot.classList.toggle("active", i === selectedIndex),
    );
  }
  renderPagination() {
    if (!this.paginationEl) return;
    this.paginationEl.innerHTML = this.slides
      .map(
        (_, i) =>
          `<button class="coverflow-dot${i === 0 ? " active" : ""}" data-index="${i}" aria-label="Go to slide ${i + 1}"></button>`,
      )
      .join("");
  }
  destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
  }
}

function initSkillsCoverflow() {
  const container = document.getElementById("skillsCoverflow");
  if (!container) return;

  const skillsData = [
    {
      name: "Programming Languages",
      icon: "💻",
      level: 82,
      desc: "Versatile, multi-paradigm coding across desktop, web, and game engines.",
      tags: ["JavaScript", "C++", "C#", "Java", "Python"],
      gradient: "linear-gradient(135deg, #8b5cf6, #5b21b6)",
    },
    {
      name: "Front-End & Web",
      icon: "🌐",
      level: 89,
      desc: "Responsive, accessible, and search-friendly interfaces built from scratch.",
      tags: ["HTML5", "CSS3", "Responsive Design", "SEO"],
      gradient: "linear-gradient(135deg, #ec4899, #9d174d)",
    },
    {
      name: "E-Commerce",
      icon: "🛒",
      level: 83,
      desc: "Storefront builds, theme customization, and conversion-focused content.",
      tags: ["Shopify Development", "Theme Customization", "Product Content"],
      gradient: "linear-gradient(135deg, #22d3ee, #0e7490)",
    },
    {
      name: "UI/UX Design",
      icon: "🎨",
      level: 80,
      desc: "Designing and auditing interfaces that feel as good as they look.",
      tags: ["Figma", "UX Auditing", "Wireframing", "Prototyping"],
      gradient: "linear-gradient(135deg, #fb923c, #9a3412)",
    },
    {
      name: "Game & Interactive",
      icon: "🎮",
      level: 82,
      desc: "Playable prototypes and immersive worlds across two engines.",
      tags: ["Unity", "Unreal Engine", "VR Development", "AR Research"],
      gradient: "linear-gradient(135deg, #8b5cf6, #ec4899)",
    },
    {
      name: "CS & Analysis",
      icon: "🧠",
      level: 83,
      desc: "Strong computer science foundations and research-driven thinking.",
      tags: ["Git", "OOP", "Data Structures", "AI Code Evaluation"],
      gradient: "linear-gradient(135deg, #22d3ee, #6d28d9)",
    },
  ];

  const slides = skillsData.map((skill) => ({
    ariaLabel: `${skill.name}, ${skill.level}% proficiency`,
    title: skill.name,
    subtitle: skill.desc,
    accent: skill.gradient,
    stat: { label: "Proficiency", value: skill.level },
    tags: skill.tags.slice(0, 3),
    content: `
        <div class="skill-slide-inner" style="background:${skill.gradient}">
            <div class="skill-slide-icon" aria-hidden="true">${skill.icon}</div>
            <div class="skill-slide-name">${skill.name}</div>
            <div class="skill-slide-minibar">
                <div class="skill-slide-minibar-fill" style="width:${skill.level}%"></div>
            </div>
            <div class="skill-slide-level">${skill.level}%</div>
        </div>
    `,
  }));

  new CoverflowCarousel(container, {
    slides,
    showCaption: true,
    showNavigation: true,
    showPagination: true,
    loop: true,
  });
}
setTimeout(initSkillsCoverflow, 400);

const modalOverlay = document.getElementById("projectModalOverlay");
const modalPanel = document.getElementById("projectModal");
const modalCloseBtn = document.getElementById("projectModalClose");
const modalImage = document.getElementById("projectModalImage");
const modalIndex = document.getElementById("projectModalIndex");
const modalCategory = document.getElementById("projectModalCategory");
const modalTitle = document.getElementById("projectModalTitle");
const modalDesc = document.getElementById("projectModalDesc");
const modalTags = document.getElementById("projectModalTags");
const modalGithub = document.getElementById("projectModalGithub");
const modalVideo = document.getElementById("projectModalVideo");
const modalDownload = document.getElementById("projectModalDownload");
const modalDownloadLabel = document.getElementById("projectModalDownloadLabel");
const modalLive = document.getElementById("projectModalLive");
const modalLiveLabel = document.getElementById("projectModalLiveLabel");
const modalArticles = document.getElementById("projectModalArticles");
const modalArticlesList = document.getElementById("projectModalArticlesList");

let projectModalOpen = false;
let lastFocusedEl = null;

function openProjectModal(data, triggerEl) {
  if (!modalOverlay) return;
  lastFocusedEl = triggerEl || document.activeElement;

  modalImage.src = data.src;
  modalImage.alt = data.alt || data.title || "";
  modalImage.style.objectFit = data.mediaFit || "cover";
  modalIndex.textContent = data.indexLabel || "";
  modalCategory.textContent = data.category || "";
  modalTitle.textContent = data.title || "";
  modalDesc.textContent = data.desc || "";
  modalTags.innerHTML = (data.tags || [])
    .map((t) => `<span class="project-modal-tag">${t}</span>`)
    .join("");

  if (data.live) {
    modalLive.href = data.live;
    if (modalLiveLabel)
      modalLiveLabel.textContent = data.liveLabel || "Live Site";
    modalLive.style.display = "inline-flex";
  } else {
    modalLive.style.display = "none";
  }

  if (data.download) {
    modalDownload.href = data.download;
    if (modalDownloadLabel)
      modalDownloadLabel.textContent = data.downloadLabel || "Download APK";
    modalDownload.style.display = "inline-flex";
  } else {
    modalDownload.style.display = "none";
  }

  const articles = Array.isArray(data.articles) ? data.articles : [];
  if (modalArticles && modalArticlesList) {
    modalArticles.hidden = articles.length === 0;
    modalArticlesList.innerHTML = "";
    articles.forEach((article) => {
      const link = document.createElement("a");
      link.className = "project-modal-article";
      link.href = article.url;
      link.target = "_blank";
      link.rel = "noopener";
      link.innerHTML =
        '<span class="project-modal-article-icon" aria-hidden="true">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>' +
        '<path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg></span>' +
        '<span class="project-modal-article-title"></span>' +
        '<svg class="project-modal-article-arrow" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M7 17 17 7M7 7h10v10"/></svg>';
      link.querySelector(".project-modal-article-title").textContent =
        article.label || article.url;
      modalArticlesList.appendChild(link);
    });
  }

  if (data.github) {
    modalGithub.href = data.github;
    modalGithub.style.display = "inline-flex";
  } else {
    modalGithub.style.display = "none";
  }

  if (data.video) {
    modalVideo.href = data.video;
    modalVideo.style.display = "inline-flex";
  } else {
    modalVideo.style.display = "none";
  }

  modalOverlay.classList.add("open");
  modalOverlay.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  projectModalOpen = true;

  if (window.gsap) {
    gsap.killTweensOf(modalPanel);
    gsap.fromTo(
      modalPanel,
      { scale: 0.88, y: 40, opacity: 0 },
      { scale: 1, y: 0, opacity: 1, duration: 0.55, ease: "back.out(1.6)" },
    );
  } else {
    modalPanel.style.opacity = "1";
    modalPanel.style.transform = "scale(1) translateY(0)";
  }

  setTimeout(() => modalCloseBtn && modalCloseBtn.focus(), 60);
}

function closeProjectModal() {
  if (!modalOverlay || !projectModalOpen) return;
  const finish = () => {
    modalOverlay.classList.remove("open");
    modalOverlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    projectModalOpen = false;
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function")
      lastFocusedEl.focus();
  };

  if (window.gsap) {
    gsap.to(modalPanel, {
      scale: 0.92,
      y: 20,
      opacity: 0,
      duration: 0.3,
      ease: "power2.in",
      onComplete: finish,
    });
  } else {
    finish();
  }
}

if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeProjectModal);
if (modalOverlay) {
  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeProjectModal();
  });
}
document.addEventListener("keydown", (e) => {
  if (!projectModalOpen) return;
  if (e.key === "Escape") {
    closeProjectModal();
    return;
  }
  if (e.key !== "Tab" || !modalPanel) return;

  const focusables = Array.from(
    modalPanel.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.offsetParent !== null);
  if (!focusables.length) return;

  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;
  if (e.shiftKey && (active === first || !modalPanel.contains(active))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (active === last || !modalPanel.contains(active))) {
    e.preventDefault();
    first.focus();
  }
});

(function initStackSpread() {
  const section = document.getElementById("projects");
  const copyEl = document.getElementById("stack-spread-copy");
  const cardsEl = document.getElementById("stack-spread-cards");
  const hintEl = document.getElementById("stack-spread-hint");
  const tabsEl = document.getElementById("project-tabs");
  if (!section || !copyEl || !cardsEl || !hintEl || !tabsEl) return;

  const copyHeadingEl = copyEl.querySelector("h2");
  const copySubEl = copyEl.querySelector("p");
  if (!copyHeadingEl || !copySubEl) return;

  const CATEGORIES = [
    {
      id: "web",
      label: "Websites & Web Apps",
      accent: "#8b5cf6",
      copy: {
        lead: "Interfaces",
        muted: " That Move",
        punch: "Built for the Browser.",
        sub: "Scroll-driven portfolios, a quiz platform, and a TMDB-powered movie app, all responsive, animated, and built from scratch.",
      },
    },
    {
      id: "games",
      label: "Game Development",
      accent: "#ec4899",
      copy: {
        lead: "Worlds",
        muted: " to Play",
        punch: "Built Level by Level.",
        sub: "Playable prototypes in Unity and Unreal Engine, from classic game logic to VR mechanics and survival gameplay.",
      },
    },
    {
      id: "apps",
      label: "Apps & Writing",
      accent: "#22d3ee",
      copy: {
        lead: "Software",
        muted: " & Stories",
        punch: "Built to Perform. Written to Rank.",
        sub: "A cyberpunk desktop game launcher, a cross-platform football score-prediction app, and SEO-driven tech articles for PC Build Advisor, covering PC hardware, mini PCs, GPUs, laptops, and AI tools.",
      },
    },
  ];

  const CARDS = [
    {
      src: "Images/Portfolio.png",
      alt: "Portfolio Website",
      category: "web",
      project: {
        title: "Portfolio Website",
        category: "Web Development",
        desc: "A creative portfolio website with advanced animations and interactive elements.",
        tags: ["HTML", "CSS", "JavaScript"],
        live: "https://beshoyaziz7.github.io/Beshoy-Portfolio/",
        github: "https://github.com/BeshoyAziz7/Beshoy-Portfolio",
      },
    },
    {
      src: "Images/UNREAL.png",
      alt: "Unreal Engine Game",
      category: "games",
      project: {
        title: "Unreal Engine Game Project",
        category: "Game Development",
        desc: "An immersive 3D environment and game prototype developed in Unreal Engine, showcasing level design and interactive elements.",
        tags: ["Unreal Engine", "Blueprints", "Level Design"],
        video: "https://jmp.sh/KaTlmM1a",
      },
    },
    {
      src: "Images/MEMORY.png",
      alt: "Memory Game",
      category: "games",
      project: {
        title: "Memory Game",
        category: "C# / Windows Forms",
        desc: "A classic memory game developed using Windows Forms, showcasing interactive UI and game logic.",
        tags: ["C#", ".NET Framework", "Windows Forms"],
        video: "https://jmp.sh/kRCQOKMf",
        github: "https://github.com/BeshoyAziz7/FinalProject-MemoryGame-",
      },
    },
    {
      src: "Images/VR.png",
      alt: "VR Game Project",
      category: "games",
      project: {
        title: "VR Simple Game Project",
        category: "VR Development",
        desc: "A basic Virtual Reality game developed using Unity and C#, demonstrating fundamental VR mechanics.",
        tags: ["Unity", "C#", "VR Development"],
        video: "https://jmp.sh/ysOER0eL",
        github: "https://github.com/BeshoyAziz7/VR-Simple-Game-Project",
      },
    },
    {
      src: "Images/Unity.jpg",
      alt: "Unity Survival Game",
      category: "games",
      project: {
        title: "Simple Unity Survival Game",
        category: "Game Development",
        desc: "A survival game prototype developed in Unity, featuring core mechanics like resource gathering, crafting, and basic combat.",
        tags: ["Unity", "C#", "Game Design"],
        video: "https://jmp.sh/gkL6tjwg",
        github: "https://github.com/BeshoyAziz7/Simple-Unity-Survival-Game",
      },
    },
    {
      src: "Images/Quizzer.png",
      alt: "A&N Quizzery",
      category: "web",
      project: {
        title: "A&N Quizzery",
        category: "Web Application",
        desc: "An interactive quiz web application designed to test knowledge on various topics with real-time feedback.",
        tags: ["HTML", "CSS", "JavaScript", "Firebase"],
        live: "https://beshoyaziz7.github.io/A-NQuizzery/",
        github: "https://github.com/BeshoyAziz7/A-NQuizzery",
      },
    },
    {
      src: "Images/WebsitePortfolio.png",
      alt: "Cinematic Scroll Portfolio",
      category: "web",
      project: {
        title: "Cinematic Scroll Portfolio",
        category: "Web Development",
        desc: "A hand-built, scroll-driven portfolio that treats scrolling as a camera move, featuring a glyph-portal hero you scroll through, a pinned four-chapter origin story, a draggable skills coverflow, and a scatter-animated project stack, all powered by vanilla JavaScript and GSAP ScrollTrigger with zero frameworks or build tooling.",
        tags: ["HTML5", "CSS3", "JavaScript", "GSAP", "ScrollTrigger"],
        live: "https://beshoyaziz7.github.io/Portfolio-Website/",
        github: "https://github.com/BeshoyAziz7/Portfolio-Website",
      },
    },
    {
      src: "Images/CineFind.jpg",
      alt: "CineFind - Movie Browsing App",
      category: "web",
      project: {
        title: "CineFind",
        category: "Web Application",
        desc: "A cinematic, streaming-style movie browsing app where you can explore films by genre, search instantly, watch official trailers, and save titles to your own watchlist.",
        tags: [
          "React",
          "Vite",
          "TypeScript",
          "Tailwind CSS",
          "Framer Motion",
          "TMDB API",
        ],
        live: "https://beshoyaziz7.github.io/cinefind/",
        github: "https://github.com/BeshoyAziz7/cinefind",
      },
    },
    {
      src: "Images/Vaultex.png",
      alt: "Vaultex - Desktop Game Launcher",
      category: "apps",
      project: {
        title: "Vaultex",
        category: "Desktop App / Game Launcher",
        desc: "A cyberpunk-styled Windows game launcher and library manager. It pulls game metadata from the RAWG API, matches titles against Hydra-compatible catalogs, and downloads them through a Python sidecar (torrents, resumable HTTP, multi-part archives). It then auto-extracts, launches with one click, and tracks playtime, all behind a hardened, Zod-validated IPC layer.",
        tags: [
          "Electron",
          "React",
          "TypeScript",
          "Tailwind CSS",
          "Python",
          "libtorrent",
          "SQLite",
        ],
        github: "https://github.com/BeshoyAziz7/Vaultex",
      },
    },
    {
      src: "Images/Nutmeggle.png",
      alt: "Nutmeggle: Football Score Prediction App",
      category: "apps",
      project: {
        title: "Nutmeggle",
        category: "Mobile App / Web App",
        desc: "A cross-platform football score-prediction app for iOS, Android and the web. Players call scorelines before kickoff, earn 2 points for an exact score or 1 for the right winner, and climb all-time, weekly and private-league tables. It pairs an Expo and React Native interface with a Supabase/Postgres back end that keeps kickoff locks, sealed community pick splits, leaderboards and scoring inside the database. Live results from football-data.org, push notifications, badge rewards, and light and dark themes round it out.",
        tags: [
          "Expo",
          "React Native",
          "TypeScript",
          "Supabase",
          "PostgreSQL",
          "Reanimated",
          "football-data.org",
        ],
        github: "https://github.com/BeshoyAziz7/Nutmeggle-V1-",
        download:
          "https://drive.google.com/file/d/12RjjdHBhR0tOIiV7GNkCfzOkIDZNLsuu/view",
        downloadLabel: "Download APK",
      },
    },
    {
      src: "Images/PCBuildAdvisor.png",
      alt: "PC Build Advisor homepage: Expert Guides for Tech Enthusiasts",
      category: "apps",
      square: true,
      project: {
        title: "PC Build Advisor",
        category: "Technical Writing & SEO Content",
        desc: "Technical writer and content editor for PC Build Advisor, a consumer tech publication covering PC hardware, mini PCs, GPUs, laptops, and AI tools. Across 18 weekly milestones, I researched, fact-checked, edited, and published 135+ SEO-driven articles, turning AI-assisted drafts into accurate, reader-friendly guides with custom infographics, authoritative sources, and embedded video.",
        mediaFit: "contain",
        tags: [
          "SEO Writing",
          "Technical Editing",
          "Fact-Checking",
          "AI Content",
          "PC Hardware",
          "WordPress",
        ],
        live: "https://www.pcbuildadvisor.com/",
        liveLabel: "Visit PC Build Advisor",
        articles: [
          {
            label: "How to Clean a Laptop Like a Pro: The Complete Guide",
            url: "https://www.pcbuildadvisor.com/how-to-clean-a-laptop-like-a-pro-the-complete-guide-to-screen-keyboard-and-full-laptop-cleaning",
          },
          {
            label:
              "What Is Hardware Accelerated GPU Scheduling? Complete 2026 Guide",
            url: "https://www.pcbuildadvisor.com/what-is-hardware-accelerated-gpu-scheduling-complete-2026-guide",
          },
        ],
      },
    },
  ];

  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  const noMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const STACK_SCALE = 0.82;
  const SCATTER_START = 0.12;
  const SCATTER_END = 1;
  const TEXT_FADE_START = 0.3;
  const PARALLAX_X = 2.6;
  const PARALLAX_Y = 2.2;

  const LAYOUT_PRESETS = {
    1: [
      {
        stackOX: 0,
        stackOY: 0,
        stackRotate: -8,
        w: 24,
        h: 42,
        scale: 0.94,
        endX: 36,
        endY: 0,
        endRotate: 0,
        endSmX: 0,
        endSmY: 34,
      },
    ],
    2: [
      {
        stackOX: -8,
        stackOY: -8,
        stackRotate: -12,
        w: 19,
        h: 26,
        scale: 0.88,
        endX: -34,
        endY: -14,
        endRotate: 0,
        endSmX: -22,
        endSmY: -24,
      },
      {
        stackOX: 10,
        stackOY: -4,
        stackRotate: 14,
        w: 19,
        h: 26,
        scale: 0.88,
        endX: 34,
        endY: 30,
        endRotate: 0,
        endSmX: 22,
        endSmY: 36,
      },
    ],
    3: [
      {
        stackOX: -12,
        stackOY: -10,
        stackRotate: -14,
        w: 18,
        h: 25,
        scale: 0.86,
        endX: -35,
        endY: -30,
        endRotate: 0,
        endSmX: -22,
        endSmY: -40,
      },
      {
        stackOX: 10,
        stackOY: -12,
        stackRotate: 12,
        w: 18,
        h: 25,
        scale: 0.86,
        endX: 35,
        endY: -30,
        endRotate: 0,
        endSmX: 22,
        endSmY: -40,
      },
      {
        stackOX: -2,
        stackOY: 8,
        stackRotate: -4,
        w: 18,
        h: 24,
        scale: 0.86,
        endX: 0,
        endY: 32,
        endRotate: 0,
        endSmX: 0,
        endSmY: 40,
      },
    ],
    4: [
      {
        stackOX: -10,
        stackOY: -10,
        stackRotate: -16,
        w: 18,
        h: 24,
        scale: 0.86,
        endX: -36,
        endY: -30,
        endRotate: 0,
        endSmX: -22,
        endSmY: -40,
      },
      {
        stackOX: 12,
        stackOY: -12,
        stackRotate: 18,
        w: 18,
        h: 24,
        scale: 0.86,
        endX: 36,
        endY: -30,
        endRotate: 0,
        endSmX: 22,
        endSmY: -40,
      },
      {
        stackOX: -20,
        stackOY: 2,
        stackRotate: -5,
        w: 18,
        h: 24,
        scale: 0.86,
        endX: -36,
        endY: 30,
        endRotate: 0,
        endSmX: -22,
        endSmY: 40,
      },
      {
        stackOX: 1,
        stackOY: 6,
        stackRotate: -2,
        w: 18,
        h: 24,
        scale: 0.86,
        endX: 36,
        endY: 30,
        endRotate: 0,
        endSmX: 22,
        endSmY: 40,
      },
    ],
  };

  const cardsByCategory = (id) => CARDS.filter((card) => card.category === id);
  const useMobileLayout = () => isTouch || window.innerWidth <= 768;
  const cardTransform = (tx, ty, rotate, scale) =>
    `translate(calc(-50% + ${tx}vw), calc(-50% + ${ty}vh)) rotate(${rotate}deg) scale(${scale})`;

  let tabsIndicator = document.getElementById("projectTabsIndicator");
  let tabs = [];
  let isMobile = useMobileLayout();
  let activeCategoryId = CATEGORIES[0].id;
  let activeEntries = [];
  let scrubTrigger = null;
  let parallaxTrigger = null;
  let parallaxRaf = 0;
  let parallaxSpread = false;
  let pointerX = 0;
  let pointerY = 0;
  let smoothX = 0;
  let smoothY = 0;
  let onPointerMove = null;
  let onPointerLeave = null;
  let isSwitching = false;
  let pendingCategoryId = null;
  let activeProgress = 0;
  let switchTween = null;
  let accentTween = null;
  let activeAccent = CATEGORIES[0].accent;
  let resizeTimer = 0;
  const preloadedImages = new Set();

  function buildProceduralLayout(count) {
    return Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
      return {
        stackOX: Math.round(Math.cos(index * 2.4) * 10),
        stackOY: Math.round(Math.sin(index * 1.7) * 8),
        stackRotate: ((index % 5) - 2) * 5,
        w: count > 6 ? 14 : 16,
        h: count > 6 ? 21 : 24,
        scale: 0.86,
        endX: Math.cos(angle) * 39,
        endY: Math.sin(angle) * 35,
        endRotate: 0,
        endSmX: Math.cos(angle) * 22,
        endSmY: Math.sin(angle) * 38,
      };
    });
  }

  function getLayout(count) {
    const preset = LAYOUT_PRESETS[count];
    return preset
      ? preset.map((item) => ({ ...item }))
      : buildProceduralLayout(count);
  }

  function usesFeatureCard(cards) {
    return cards.length === 1 && !cards[0].square;
  }

  function renderCategoryCopy(copy) {
    copyHeadingEl.textContent = "";
    copyHeadingEl.appendChild(document.createTextNode(copy.lead));

    const muted = document.createElement("span");
    muted.className = "ss-muted";
    muted.textContent = copy.muted;
    copyHeadingEl.appendChild(muted);

    copyHeadingEl.appendChild(document.createElement("br"));

    const punch = document.createElement("span");
    punch.className = "ss-punch";
    punch.appendChild(document.createTextNode(copy.punch));

    const rule = document.createElement("span");
    rule.className = "ss-punch-rule";
    rule.setAttribute("aria-hidden", "true");
    punch.appendChild(rule);

    copyHeadingEl.appendChild(punch);
    copySubEl.textContent = copy.sub;
  }

  function applyAccent(accent, animate) {
    const rule = copyHeadingEl.querySelector(".ss-punch-rule");
    if (!rule) return;

    if (accentTween) {
      accentTween.kill();
      accentTween = null;
    }

    if (!animate || noMotion || !window.gsap || accent === activeAccent) {
      rule.style.color = accent;
      activeAccent = accent;
      return;
    }

    const from = activeAccent;
    activeAccent = accent;
    rule.style.color = from;
    accentTween = gsap.to(rule, {
      color: accent,
      duration: 0.6,
      ease: "power2.out",
      onComplete: () => {
        accentTween = null;
      },
    });
  }

  function killCopyTweens() {
    if (window.gsap) gsap.killTweensOf([copyHeadingEl, copySubEl]);
  }

  function resetCopyMotion() {
    [copyHeadingEl, copySubEl].forEach((el) => {
      el.style.opacity = "";
      el.style.transform = "";
    });
  }

  function buildTabs() {
    if (!tabsIndicator) {
      tabsIndicator = document.createElement("span");
      tabsIndicator.className = "ss-tab-indicator";
      tabsIndicator.setAttribute("aria-hidden", "true");
    }

    tabsEl.innerHTML = "";
    tabsEl.appendChild(tabsIndicator);

    tabs = CATEGORIES.map((category, index) => {
      const count = cardsByCategory(category.id).length;
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "ss-tab";
      tab.id = `project-tab-${category.id}`;
      tab.dataset.category = category.id;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", "stack-spread-cards");
      tab.setAttribute("aria-selected", String(index === 0));
      tab.setAttribute(
        "aria-label",
        `${category.label} (${count} project${count === 1 ? "" : "s"})`,
      );
      tab.tabIndex = index === 0 ? 0 : -1;
      tab.innerHTML =
        '<span class="ss-tab-label"></span>' +
        '<span class="ss-tab-count" aria-hidden="true"></span>';
      tab.querySelector(".ss-tab-label").textContent = category.label;
      tab.querySelector(".ss-tab-count").textContent = String(count);

      tab.addEventListener("click", () => {
        if (tab.dataset.category === activeCategoryId) return;
        switchCategory(tab.dataset.category);
      });
      tab.addEventListener("mouseenter", () => {
        positionTabIndicator(tab);
        preloadCategory(tab.dataset.category);
      });
      tab.addEventListener("focus", () => {
        positionTabIndicator(tab);
        preloadCategory(tab.dataset.category);
      });

      tabsEl.appendChild(tab);
      return tab;
    });

    tabsEl.addEventListener("keydown", handleTabKeydown);
    tabsEl.addEventListener("mouseleave", () => positionTabIndicator());
    tabsEl.addEventListener("focusout", (event) => {
      if (!tabsEl.contains(event.relatedTarget)) positionTabIndicator();
    });
  }

  function handleTabKeydown(event) {
    const activeElement = document.activeElement;
    if (!(activeElement instanceof Element)) return;
    const currentTab = activeElement.closest(".ss-tab");
    const currentIndex = tabs.indexOf(currentTab);
    if (currentIndex === -1) return;

    let nextIndex = null;
    if (event.key === "ArrowRight")
      nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabs.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    nextTab.focus({ preventScroll: true });
    ensureTabVisible(nextTab);
    if (nextTab.dataset.category !== activeCategoryId) {
      switchCategory(nextTab.dataset.category);
    }
  }

  function ensureTabVisible(tab) {
    if (!tab || !tabsEl.offsetWidth) return;
    const left = tab.offsetLeft;
    const right = left + tab.offsetWidth;
    if (left < tabsEl.scrollLeft) {
      tabsEl.scrollLeft = Math.max(0, left - 12);
    } else if (right > tabsEl.scrollLeft + tabsEl.clientWidth) {
      tabsEl.scrollLeft = right - tabsEl.clientWidth + 12;
    }
  }

  function positionTabIndicator(tab) {
    if (!tabsIndicator) return;
    const target =
      tab || tabsEl.querySelector('.ss-tab[aria-selected="true"]') || tabs[0];
    if (!target || !tabsEl.offsetWidth) return;

    tabsIndicator.style.width = `${target.offsetWidth}px`;
    tabsIndicator.style.transform = `translateX(${target.offsetLeft}px)`;
    tabsIndicator.classList.add("is-visible");
  }

  function setActiveTab(id) {
    tabs.forEach((tab) => {
      const selected = tab.dataset.category === id;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected) {
        cardsEl.setAttribute("aria-labelledby", tab.id);
        positionTabIndicator(tab);
        ensureTabVisible(tab);
      }
    });
  }

  function preloadCategory(id) {
    cardsByCategory(id).forEach((card) => {
      if (preloadedImages.has(card.src)) return;
      preloadedImages.add(card.src);
      const image = new Image();
      image.decoding = "async";
      image.src = card.src;
    });
  }

  function buildCards(categoryId) {
    const cards = cardsByCategory(categoryId);
    const layout = getLayout(cards.length);
    cardsEl.innerHTML = "";

    activeEntries = cards.map((card, index) => {
      const itemLayout = layout[index];
      const el = document.createElement("div");
      el.className = "ss-card";
      if (usesFeatureCard(cards)) el.classList.add("ss-card--feature");
      if (!isMobile) {
        el.style.width = `${itemLayout.w}vw`;
        el.style.height = `${itemLayout.h}vh`;
      }
      el.style.zIndex = String(index + 1);
      el.style.opacity = "0";
      el.style.transform = cardTransform(
        itemLayout.stackOX,
        itemLayout.stackOY,
        itemLayout.stackRotate,
        STACK_SCALE,
      );

      const img = document.createElement("img");
      img.src = card.src;
      img.alt = card.alt;
      img.loading = "lazy";
      img.draggable = false;
      el.appendChild(img);

      if (card.project) {
        el.classList.add("ss-card-clickable");
        el.setAttribute("role", "button");
        el.setAttribute("tabindex", "0");
        el.setAttribute("aria-label", `View details for ${card.project.title}`);

        const overlay = document.createElement("div");
        overlay.className = "ss-card-hover-overlay";
        overlay.innerHTML =
          '<span class="ss-card-hover-label">View Project <span aria-hidden="true">→</span></span>';
        el.appendChild(overlay);

        const openHandler = () =>
          openProjectModal(
            {
              ...card.project,
              src: card.src,
              alt: card.alt,
              indexLabel: String(index + 1).padStart(2, "0"),
            },
            el,
          );

        el.addEventListener("click", openHandler);
        el.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openHandler();
          }
        });
      }

      cardsEl.appendChild(el);
      return { data: card, el, layout: itemLayout };
    });
  }

  function applyCardSizes() {
    activeEntries.forEach(({ el, layout }) => {
      if (isMobile) {
        el.style.width = "";
        el.style.height = "";
      } else {
        el.style.width = `${layout.w}vw`;
        el.style.height = `${layout.h}vh`;
      }
    });
  }

  function resetVisuals() {
    copyEl.style.opacity = "0";
    copyEl.style.transform = "scale(0.85)";
    hintEl.style.opacity = "1";
    activeEntries.forEach(({ el, layout }) => {
      el.style.transform = cardTransform(
        layout.stackOX,
        layout.stackOY,
        layout.stackRotate,
        STACK_SCALE,
      );
    });
  }

  function updateSectionHeight() {
    const count = Math.max(1, activeEntries.length);
    const base = isMobile ? 156 : 174;
    const perCard = isMobile ? 15.5 : 22;
    const minimum = isMobile ? 170 : 190;
    const height = Math.max(minimum, base + perCard * count);
    section.style.height = `${Math.round(height)}vh`;
  }

  function getScatterProgress(raw) {
    if (raw <= SCATTER_START) return 0;
    if (raw >= SCATTER_END) return 1;
    return (raw - SCATTER_START) / (SCATTER_END - SCATTER_START);
  }

  function renderScatter(raw) {
    activeProgress = raw;

    const p = getScatterProgress(raw);
    const allowParallax = parallaxSpread && !isTouch && !noMotion;

    activeEntries.forEach(({ el, layout }, index) => {
      const endX = isMobile ? layout.endSmX : layout.endX;
      const endY = isMobile ? layout.endSmY : layout.endY;
      const endRotate = isMobile ? 0 : layout.endRotate;
      const endScale = isMobile ? 0.72 : layout.scale;

      let tx = layout.stackOX + (endX - layout.stackOX) * p;
      let ty = layout.stackOY + (endY - layout.stackOY) * p;
      const tr = layout.stackRotate + (endRotate - layout.stackRotate) * p;
      const ts = STACK_SCALE + (endScale - STACK_SCALE) * p;

      if (allowParallax) {
        const total = activeEntries.length;
        const depth = total <= 1 ? 1 : 0.55 + (index / (total - 1)) * 0.75;
        tx -= smoothX * PARALLAX_X * depth;
        ty -= smoothY * PARALLAX_Y * depth;
      }

      el.style.transform = cardTransform(tx, ty, tr, ts);
    });

    const textP = Math.max(0, Math.min(1, (p - TEXT_FADE_START) / 0.3));
    copyEl.style.opacity = String(textP);
    copyEl.style.transform = `scale(${0.85 + 0.15 * Math.min(p / 0.9, 1)})`;

    const hintP = Math.max(0, 1 - raw / SCATTER_START);
    hintEl.style.opacity = String(hintP);
  }

  function applyParallax() {
    const total = activeEntries.length;
    const p = getScatterProgress(activeProgress);
    activeEntries.forEach(({ el, layout }, index) => {
      const depth = total <= 1 ? 1 : 0.55 + (index / (total - 1)) * 0.75;
      const endX = isMobile ? layout.endSmX : layout.endX;
      const endY = isMobile ? layout.endSmY : layout.endY;
      const endRotate = isMobile ? 0 : layout.endRotate;
      const endScale = isMobile ? 0.72 : layout.scale;

      const baseX = layout.stackOX + (endX - layout.stackOX) * p;
      const baseY = layout.stackOY + (endY - layout.stackOY) * p;
      const baseRotate =
        layout.stackRotate + (endRotate - layout.stackRotate) * p;
      const baseScale = STACK_SCALE + (endScale - STACK_SCALE) * p;

      const dx = baseX - smoothX * PARALLAX_X * depth;
      const dy = baseY - smoothY * PARALLAX_Y * depth;
      el.style.transform = cardTransform(dx, dy, baseRotate, baseScale);
    });
  }

  function startParallaxLoop() {
    if (parallaxRaf) return;
    const tick = () => {
      smoothX += (pointerX - smoothX) * 0.085;
      smoothY += (pointerY - smoothY) * 0.085;
      if (
        parallaxSpread &&
        (Math.abs(smoothX) > 0.0005 || Math.abs(smoothY) > 0.0005)
      ) {
        applyParallax();
      }
      parallaxRaf = requestAnimationFrame(tick);
    };
    parallaxRaf = requestAnimationFrame(tick);
  }

  function stopParallaxLoop() {
    if (parallaxRaf) cancelAnimationFrame(parallaxRaf);
    parallaxRaf = 0;
  }

  function createScrollTrigger() {
    if (typeof ScrollTrigger === "undefined") return;

    scrubTrigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      scrub: 1,
      onUpdate(self) {
        if (isSwitching) return;
        renderScatter(self.progress);
      },
      onRefresh(self) {
        if (!isSwitching) renderScatter(self.progress);
      },
    });

    if (isTouch || noMotion) return;

    parallaxSpread = false;
    parallaxTrigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      onUpdate(self) {
        const p = getScatterProgress(self.progress);
        parallaxSpread = p > TEXT_FADE_START;
      },
    });

    onPointerMove = (event) => {
      if (!parallaxSpread) return;
      pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      pointerY = (event.clientY / window.innerHeight) * 2 - 1;
    };
    onPointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    startParallaxLoop();
  }

  function destroyActive() {
    if (scrubTrigger) {
      scrubTrigger.kill();
      scrubTrigger = null;
    }
    if (parallaxTrigger) {
      parallaxTrigger.kill();
      parallaxTrigger = null;
    }
    stopParallaxLoop();

    if (onPointerMove) window.removeEventListener("pointermove", onPointerMove);
    if (onPointerLeave)
      document.removeEventListener("pointerleave", onPointerLeave);
    onPointerMove = null;
    onPointerLeave = null;

    parallaxSpread = false;
    pointerX = 0;
    pointerY = 0;
    smoothX = 0;
    smoothY = 0;
    activeProgress = 0;

    if (window.gsap) {
      gsap.killTweensOf(Array.from(cardsEl.children));
      if (switchTween) {
        switchTween.kill();
        switchTween = null;
      }
    }

    cardsEl.innerHTML = "";
    activeEntries = [];
  }

  function jumpToSectionTop() {
    const root = document.documentElement;
    const previousRoot = root.style.scrollBehavior;
    const previousBody = document.body.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    document.body.style.scrollBehavior = "auto";
    window.scrollTo(0, section.offsetTop);
    root.style.scrollBehavior = previousRoot;
    document.body.style.scrollBehavior = previousBody;
  }

  function flushPendingCategory() {
    const next = pendingCategoryId;
    pendingCategoryId = null;
    if (next && CATEGORIES.some((item) => item.id === next)) {
      switchCategory(next);
    }
  }

  function switchCategory(id) {
    const category = CATEGORIES.find((item) => item.id === id);
    if (!category) return;
    if (isSwitching) {
      pendingCategoryId = id;
      return;
    }
    if (id === activeCategoryId) {
      pendingCategoryId = null;
      return;
    }

    pendingCategoryId = null;
    isSwitching = true;
    setActiveTab(id);

    const finish = () => {
      destroyActive();
      activeCategoryId = id;
      isMobile = useMobileLayout();
      buildCards(id);
      updateSectionHeight();
      setActiveTab(id);
      renderCategoryCopy(category.copy);
      applyAccent(category.accent, true);
      resetVisuals();
      jumpToSectionTop();
      createScrollTrigger();
      renderScatter(0);

      if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
      if (typeof handleNavScroll === "function") handleNavScroll();

      if (noMotion || !window.gsap) {
        activeEntries.forEach(({ el }) => {
          el.style.opacity = "1";
        });
        resetCopyMotion();
        isSwitching = false;
        flushPendingCategory();
        return;
      }

      activeEntries.forEach(({ el }) => {
        el.style.opacity = "0";
      });

      gsap.set([copyHeadingEl, copySubEl], { opacity: 0, y: 12 });
      switchTween = gsap
        .timeline({
          onComplete: () => {
            switchTween = null;
            isSwitching = false;
            if (scrubTrigger) renderScatter(scrubTrigger.progress);
            if (typeof handleNavScroll === "function") handleNavScroll();
            flushPendingCategory();
          },
        })
        .to(
          activeEntries.map((entry) => entry.el),
          {
            opacity: 1,
            duration: 0.4,
            ease: "power2.out",
            stagger: 0.04,
          },
          0,
        )
        .to(
          [copyHeadingEl, copySubEl],
          {
            opacity: 1,
            y: 0,
            duration: 0.4,
            ease: "power2.out",
          },
          0,
        );
    };

    if (noMotion || !window.gsap) {
      finish();
      return;
    }

    killCopyTweens();
    switchTween = gsap
      .timeline({
        onComplete: () => {
          switchTween = null;
          finish();
        },
      })
      .to(
        activeEntries.map((entry) => entry.el),
        {
          opacity: 0,
          scale: 0.92,
          duration: 0.35,
          ease: "power2.in",
          stagger: 0.025,
        },
        0,
      )
      .to(
        [copyHeadingEl, copySubEl],
        {
          opacity: 0,
          y: -12,
          duration: 0.25,
          ease: "power2.in",
        },
        0,
      );
  }

  function onResize() {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      const nextMobile = useMobileLayout();
      const layoutChanged = nextMobile !== isMobile;
      isMobile = nextMobile;

      if (layoutChanged) applyCardSizes();
      updateSectionHeight();
      if (layoutChanged) renderScatter(activeProgress);

      positionTabIndicator();
      ensureTabVisible(tabsEl.querySelector('.ss-tab[aria-selected="true"]'));
      if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
      if (typeof handleNavScroll === "function") handleNavScroll();
      else if (typeof updateScrollProgress === "function")
        updateScrollProgress();
    }, 150);
  }

  buildTabs();
  isMobile = useMobileLayout();
  buildCards(activeCategoryId);
  updateSectionHeight();
  setActiveTab(activeCategoryId);
  renderCategoryCopy(CATEGORIES[0].copy);
  applyAccent(CATEGORIES[0].accent, false);
  resetVisuals();
  createScrollTrigger();
  renderScatter(0);
  activeEntries.forEach(({ el }) => {
    el.style.opacity = "1";
  });
  if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
  positionTabIndicator();
  if (typeof handleNavScroll === "function") handleNavScroll();

  window.requestAnimationFrame(() => {
    copyEl.setAttribute("aria-live", "polite");
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(positionTabIndicator);
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(() => positionTabIndicator()).observe(tabsEl);
  }

  window.addEventListener("resize", onResize);
  window.addEventListener("load", () => {
    updateSectionHeight();
    if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
    positionTabIndicator();
    if (typeof handleNavScroll === "function") handleNavScroll();
  });
})();

(function initMotionFooter() {
  gsap.registerPlugin(ScrollTrigger);

  const footerMarqueeTrack = document.getElementById("footerMarqueeTrack");
  if (footerMarqueeTrack) {
    const items = [
      "Web Developer",
      "UI/UX Designer",
      "Game Designer",
      "VR / AR Developer",
      "Creative Coder",
    ];

    function buildMarqueeSet() {
      return items
        .map((label, i) => {
          const dotColor = i % 2 === 0 ? "var(--primary)" : "var(--secondary)";
          return `
                            <span class="footer-marquee-item">
                                <span>${label}</span>
                                <span class="fmi-dot" style="color:${dotColor};">✦</span>
                            </span>
                        `;
        })
        .join("");
    }

    footerMarqueeTrack.innerHTML = buildMarqueeSet() + buildMarqueeSet();
  }

  const curtain = document.getElementById("footer-curtain");
  const giantText = document.getElementById("footer-giant-text");
  const heading = document.getElementById("footer-heading");
  const links = document.getElementById("footer-links");

  if (curtain && giantText) {
    gsap.fromTo(
      giantText,
      { y: "10vh", scale: 0.8, opacity: 0 },
      {
        y: "0vh",
        scale: 1,
        opacity: 1,
        ease: "power1.out",
        scrollTrigger: {
          trigger: curtain,
          start: "top 80%",
          end: "bottom bottom",
          scrub: 1,
        },
      },
    );
  }

  if (curtain && heading && links) {
    gsap.fromTo(
      [heading, links],
      { y: 50, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        stagger: 0.15,
        ease: "power3.out",
        scrollTrigger: {
          trigger: curtain,
          start: "top 40%",
          end: "bottom bottom",
          scrub: 1,
        },
      },
    );
  }

  function initFooterMagneticButtons() {
    const buttons = document.querySelectorAll(".footer-magnetic");

    buttons.forEach((btn) => {
      btn.addEventListener("mousemove", function (e) {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;

        gsap.to(btn, {
          x: x * 0.4,
          y: y * 0.4,
          rotationX: -y * 0.15,
          rotationY: x * 0.15,
          scale: 1.05,
          ease: "power2.out",
          duration: 0.4,
        });
      });

      btn.addEventListener("mouseleave", function () {
        gsap.to(btn, {
          x: 0,
          y: 0,
          rotationX: 0,
          rotationY: 0,
          scale: 1,
          ease: "elastic.out(1, 0.3)",
          duration: 1.2,
        });
      });
    });
  }

  initFooterMagneticButtons();

  window.addEventListener("load", () => {
    ScrollTrigger.refresh();
  });
})();
