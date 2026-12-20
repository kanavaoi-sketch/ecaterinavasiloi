{
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Language switch (FR / EN) ---------- */
  const titles = {
    fr: "Ecaterina Vasiloi · Projets internationaux & coopération",
    en: "Ecaterina Vasiloi · International projects & cooperation"
  };
  const altText = { fr: "Portrait d'Ecaterina Vasiloi", en: "Portrait of Ecaterina Vasiloi" };

  function setLang(lang) {
    root.lang = lang;
    document.title = titles[lang];
    const img = document.querySelector(".portrait img");
    if (img) img.alt = altText[lang];
    document.querySelectorAll("[data-set]").forEach(b =>
      b.setAttribute("aria-pressed", String(b.dataset.set === lang)));
    try { localStorage.setItem("lang", lang); } catch (e) {}
  }

  let start = "fr";
  try {
    const saved = localStorage.getItem("lang");
    if (saved === "fr" || saved === "en") start = saved;
    else if (!/^fr/i.test(navigator.language || "fr")) start = "en";
  } catch (e) {}
  setLang(start);
  document.querySelectorAll("[data-set]").forEach(b =>
    b.addEventListener("click", () => setLang(b.dataset.set)));

  /* ---------- Sticky nav background + active link ---------- */
  const nav = document.querySelector(".nav");
  const toTop = document.getElementById("to-top");
  const onScroll = () => {
    nav.classList.toggle("solid", scrollY > 30);
    toTop.classList.toggle("show", scrollY > innerHeight * 0.8);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const links = [...document.querySelectorAll(".links a")];
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("section[id]").forEach(s => spy.observe(s));

  /* ---------- Reveal on scroll ---------- */
  const revealer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); revealer.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 80 + "ms";
    revealer.observe(el);
  });

  /* ---------- Card glow follows the pointer ---------- */
  document.querySelectorAll(".card").forEach(card => {
    card.addEventListener("pointermove", e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  /* ---------- Work samples: filters ---------- */
  const filterBtns = [...document.querySelectorAll("[data-filter]")];
  filterBtns.forEach(btn => btn.addEventListener("click", () => {
    const f = btn.dataset.filter;
    filterBtns.forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
    document.querySelectorAll(".work").forEach(w => {
      w.hidden = f !== "all" && !w.dataset.cat.split(" ").includes(f);
      if (!w.hidden) w.classList.add("in");
    });
  }));

  /* ---------- Work samples: project details ---------- */
  const open = id => {
    const d = document.getElementById(id);
    if (!d || !d.showModal) return;
    d.showModal();
    if (id === "case-magazine") initBook();
  };
  document.querySelectorAll("[data-open]").forEach(b =>
    b.addEventListener("click", () => open(b.dataset.open)));
  document.querySelectorAll("dialog").forEach(d => {
    d.querySelector("[data-close]")?.addEventListener("click", () => d.close());
    // click on the dark backdrop closes the dialog
    d.addEventListener("click", e => { if (e.target === d) d.close(); });
  });

  /* ---------- Picture viewer ---------- */
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lb-img");
  const lbCap = document.getElementById("lb-cap");
  document.querySelectorAll(".shot[data-full]").forEach(t => t.addEventListener("click", () => {
    const img = t.querySelector("img");
    lbImg.src = t.dataset.full;
    lbImg.alt = img ? img.alt : "";
    lbCap.textContent = img ? img.alt : "";
    lbImg.classList.toggle("tall", t.hasAttribute("data-tall"));
    lb.showModal();
  }));
  document.getElementById("lb-close").addEventListener("click", () => lb.close());

  /* ---------- Magazine flip book (StPageFlip) ---------- */
  const PAGES = 30;
  let book = null;
  function initBook() {
    if (book) return;
    const el = document.getElementById("book");
    const count = document.getElementById("book-count");
    for (let i = 1; i <= PAGES; i++) {
      const n = String(i).padStart(2, "0");
      const page = document.createElement("div");
      page.className = "page";
      if (i === 1 || i === PAGES) page.dataset.density = "hard";
      const img = document.createElement("img");
      img.src = "assets/work/magazine/p-" + n + ".jpg";
      img.alt = "Page " + i;
      page.appendChild(img);
      el.appendChild(page);
    }
    const show = i => { count.textContent = (i + 1) + " / " + PAGES; };
    if (!window.St || !St.PageFlip) {
      // library missing: pages simply scroll
      el.classList.add("plain-pages");
      return;
    }
    book = new St.PageFlip(el, {
      width: 414, height: 585, size: "stretch",
      minWidth: 220, maxWidth: 500, minHeight: 311, maxHeight: 707,
      showCover: true, usePortrait: true, mobileScrollSupport: false,
      maxShadowOpacity: 0.4, flippingTime: calm ? 1 : 800
    });
    book.loadFromHTML(el.querySelectorAll(".page"));
    book.on("flip", e => show(e.data));
    document.getElementById("book-prev").addEventListener("click", () => book.flipPrev());
    document.getElementById("book-next").addEventListener("click", () => book.flipNext());
    document.getElementById("case-magazine").addEventListener("keydown", e => {
      if (e.key === "ArrowRight") book.flipNext();
      if (e.key === "ArrowLeft") book.flipPrev();
    });
  }

  /* ---------- Starry sky ---------- */
  const sky = document.getElementById("sky");
  const ctx = sky.getContext("2d");
  let W = 0, H = 0, dpr = 1, stars = [], shooting = [];
  const mouse = { x: -999, y: -999 };
  const tints = ["122,21,48", "168,122,61", "168,50,79", "196,150,90"];

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    sky.width = W * dpr; sky.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(260, W * H / 5200));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() ** 2 * 1.6 + 0.3,
      depth: Math.random() * 0.6 + 0.2,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.002 + 0.0006,
      tint: tints[Math.floor(Math.random() * tints.length)]
    }));
    if (calm) draw(0);
  }

  function sparkle(x, y, size, alpha) {
    // four-point star for the brightest stars
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#b8894a";
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x, y, x + size, y);
    ctx.quadraticCurveTo(x, y, x, y + size);
    ctx.quadraticCurveTo(x, y, x - size, y);
    ctx.quadraticCurveTo(x, y, x, y - size);
    ctx.fill();
    ctx.restore();
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    const scroll = scrollY;
    const near = [];

    for (const s of stars) {
      // gentle parallax with scroll, wrapping vertically
      let y = (s.y - scroll * s.depth * 0.25) % H;
      if (y < 0) y += H;
      const a = 0.18 + 0.5 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.beginPath();
      ctx.fillStyle = `rgba(${s.tint},${a})`;
      ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.r > 1.45) sparkle(s.x, y, s.r * 4.5, a * 0.55);
      const dx = s.x - mouse.x, dy = y - mouse.y;
      if (dx * dx + dy * dy < 150 * 150) near.push([s.x, y]);
    }

    // constellation lines around the pointer
    ctx.lineWidth = 0.6;
    for (let i = 0; i < near.length; i++) {
      for (let j = i + 1; j < near.length; j++) {
        const dx = near[i][0] - near[j][0], dy = near[i][1] - near[j][1];
        const d = Math.hypot(dx, dy);
        if (d < 95) {
          ctx.strokeStyle = `rgba(122,21,48,${0.3 * (1 - d / 95)})`;
          ctx.beginPath();
          ctx.moveTo(near[i][0], near[i][1]);
          ctx.lineTo(near[j][0], near[j][1]);
          ctx.stroke();
        }
      }
    }

    // shooting stars
    if (!calm && Math.random() < 0.006 && shooting.length < 2) {
      shooting.push({ x: Math.random() * W * 0.7 + W * 0.2, y: Math.random() * H * 0.4, life: 0 });
    }
    shooting = shooting.filter(s => s.life < 1);
    for (const s of shooting) {
      s.life += 0.018;
      const len = 140, k = s.life * 520;
      const hx = s.x - k, hy = s.y + k * 0.45;
      const g = ctx.createLinearGradient(hx, hy, hx + len, hy - len * 0.45);
      const fade = Math.sin(s.life * Math.PI);
      g.addColorStop(0, `rgba(122,21,48,${fade * 0.7})`);
      g.addColorStop(1, "rgba(122,21,48,0)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + len, hy - len * 0.45);
      ctx.stroke();
    }
  }

  function loop(t) { draw(t); requestAnimationFrame(loop); }

  addEventListener("resize", resize);
  addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.addEventListener("pointerleave", () => { mouse.x = mouse.y = -999; });
  resize();
  if (calm) addEventListener("scroll", () => draw(0), { passive: true });
  else requestAnimationFrame(loop);
}
