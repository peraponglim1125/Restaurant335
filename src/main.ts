import "./style.css";
import { art, type ArtKey } from "./art";
import { CATEGORY_LABEL, DISHES, FEATURES, REVIEWS, type Category, type MenuItem } from "./data";
import { openDetail } from "./detail";
import { initFx } from "./fx";
import { initBuild } from "./build";
import { initShop } from "./shop";

/** ภาพของเมนู: รูปถ่ายจริงถ้ามี ไม่งั้นใช้ภาพวาดเวกเตอร์ */
const visual = (d: MenuItem, lazy = true): string =>
  d.img ? `<img src="${d.img}" alt="${d.name}"${lazy ? ' loading="lazy"' : ""}>` : art(d.art);

function $<T extends HTMLElement>(selector: string, root: ParentNode = document): T {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`ไม่พบ element: ${selector}`);
  return el;
}


/* ---------- ภาพวาดในส่วนตกแต่ง (data-art="คีย์") ---------- */
function hydrateArt(): void {
  document.querySelectorAll<HTMLElement>(".art[data-art]").forEach((el) => {
    el.innerHTML = art(el.dataset.art as ArtKey);
  });
}

/* ---------- Hero: หมุนเมนูเด่นอัตโนมัติ ---------- */
function setupHero(): void {
  const heroDishes = DISHES.filter((d) => d.category === "main");
  const plate = $("#heroImg");
  const name = $("#heroName");
  const en = $("#heroEn");
  const dots = $("#heroDots");
  let index = 0;
  let timer = 0;

  dots.innerHTML = heroDishes
    .map((d, i) => `<button class="dot" aria-label="${d.name}" data-i="${i}"></button>`)
    .join("");

  const show = (i: number): void => {
    index = (i + heroDishes.length) % heroDishes.length;
    const d = heroDishes[index];
    plate.classList.add("swap");
    window.setTimeout(() => {
      plate.innerHTML = visual(d, false);
      name.textContent = d.name;
      en.textContent = d.en;
      plate.classList.remove("swap");
    }, 280);
    dots.querySelectorAll<HTMLButtonElement>(".dot").forEach((b, n) => b.classList.toggle("on", n === index));
  };

  const start = (): void => {
    window.clearInterval(timer);
    timer = window.setInterval(() => show(index + 1), 3200);
  };

  dots.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>(".dot");
    if (!btn) return;
    show(Number(btn.dataset.i));
    start();
  });

  const openCurrent = (): void => openDetail(DISHES, DISHES.findIndex((x) => x.art === heroDishes[index].art));
  $("#heroSpin").addEventListener("click", openCurrent);
  plate.addEventListener("click", openCurrent);

  show(0);
  start();
}

/* ---------- Parallax ของลอยตามเมาส์ ---------- */
function setupParallax(): void {
  const stage = $("#heroStage");
  const items = Array.from(stage.querySelectorAll<HTMLElement>("[data-depth]"));
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let raf = 0;
  stage.addEventListener("pointermove", (e: PointerEvent) => {
    const r = stage.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      items.forEach((el) => {
        const depth = Number(el.dataset.depth);
        el.style.setProperty("--px", `${(-x * depth).toFixed(1)}px`);
        el.style.setProperty("--py", `${(-y * depth).toFixed(1)}px`);
      });
    });
  });
  stage.addEventListener("pointerleave", () => {
    items.forEach((el) => {
      el.style.setProperty("--px", "0px");
      el.style.setProperty("--py", "0px");
    });
  });
}

/* ---------- Features ---------- */
function renderFeatures(): void {
  $("#features").innerHTML = FEATURES.map(
    (f) => `<article class="feature reveal">
      <div class="f-icon">${f.icon}</div>
      <h3>${f.title}</h3>
      <span class="f-line"></span>
      <p>${f.text}</p>
    </article>`
  ).join("");
}

/* ---------- แถบเมนูยอดนิยม (แท็บแนวนอน + auto-play) ---------- */
function setupPopular(): void {
  const list = DISHES.filter((d) => d.popular);
  const track = $("#popTrack");
  let active = 0;
  let timer = 0;

  track.innerHTML = list
    .map(
      (d, i) => `<button class="pop-card" data-i="${i}" aria-pressed="false">
        <span class="pop-badge">${d.tags?.[0] ?? CATEGORY_LABEL[d.category]}</span>
        <span class="pop-img">${visual(d)}</span>
        <span class="pop-name">${d.name}</span>
        <span class="pop-en">${d.en}</span>
        <span class="pop-360">ดูแบบ 360° ↻</span>
      </button>`
    )
    .join("");

  const cards = Array.from(track.querySelectorAll<HTMLButtonElement>(".pop-card"));

  const activate = (i: number, scroll: boolean): void => {
    active = (i + cards.length) % cards.length;
    cards.forEach((c, n) => {
      c.classList.toggle("active", n === active);
      c.setAttribute("aria-pressed", String(n === active));
    });
    if (scroll) {
      const c = cards[active];
      track.scrollTo({ left: c.offsetLeft - (track.clientWidth - c.clientWidth) / 2, behavior: "smooth" });
    }
  };

  const play = (): void => {
    window.clearInterval(timer);
    timer = window.setInterval(() => activate(active + 1, true), 2800);
  };

  cards.forEach((c, i) =>
    c.addEventListener("click", () => {
      if (i === active) {
        openDetail(DISHES, DISHES.findIndex((x) => x.art === list[i].art));
        return;
      }
      activate(i, true);
      play();
    })
  );
  track.addEventListener("pointerenter", () => window.clearInterval(timer));
  track.addEventListener("pointerleave", play);
  $("#popPrev").addEventListener("click", () => { activate(active - 1, true); play(); });
  $("#popNext").addEventListener("click", () => { activate(active + 1, true); play(); });

  activate(1, false);
  play();
}

/* ---------- เมนูทั้งหมด + แท็บกรอง ---------- */
function setupMenu(): void {
  const tabs = $("#menuTabs");
  const grid = $("#menuGrid");
  const order: Category[] = ["main", "topping", "snack"];

  tabs.insertAdjacentHTML(
    "beforeend",
    order.map((c, i) => `<button role="tab" class="tab${i === 0 ? " on" : ""}" aria-selected="${i === 0}" data-c="${c}">${CATEGORY_LABEL[c]}</button>`).join("")
  );
  const ind = tabs.querySelector<HTMLElement>(".tab-ind")!;
  const moveInd = (): void => {
    const on = tabs.querySelector<HTMLElement>(".tab.on");
    if (!on) return;
    ind.style.width = on.offsetWidth + "px";
    ind.style.transform = `translateX(${on.offsetLeft}px)`;
  };
  addEventListener("resize", moveInd);
  document.fonts?.ready.then(moveInd);
  requestAnimationFrame(moveInd);

  type Filter = "all" | "mild" | "spicy" | "egg" | "hot";
  const FILTERS: { k: Filter; label: string; test: (d: (typeof DISHES)[number]) => boolean }[] = [
    { k: "all", label: "ทั้งหมด", test: () => true },
    { k: "mild", label: "ไม่เผ็ด", test: (d) => d.spice === 0 },
    { k: "spicy", label: "เผ็ด", test: (d) => d.spice > 0 },
    { k: "egg", label: "มีไข่", test: (d) => d.name.includes("ไข่") || d.ingredients.some((x) => x.includes("ไข่")) },
    { k: "hot", label: "ขายดี", test: (d) => !!d.popular },
  ];
  let cat: Category = "main";
  let flt: Filter = "all";
  const fbar = $("#menuFilters");
  fbar.innerHTML =
    FILTERS.map((f) => `<button class="fchip${f.k === "all" ? " on" : ""}" aria-pressed="${f.k === "all"}" data-f="${f.k}">${f.label}</button>`).join("") +
    '<span class="sr-only" id="menuCount" aria-live="polite"></span>';
  fbar.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>(".fchip");
    if (!b) return;
    flt = b.dataset.f as Filter;
    fbar.querySelectorAll<HTMLButtonElement>(".fchip").forEach((x) => {
      x.classList.toggle("on", x === b);
      x.setAttribute("aria-pressed", String(x === b));
    });
    render();
  });

  const render = (): void => {
    grid.classList.add("fade");
    window.setTimeout(() => {
      const test = FILTERS.find((f) => f.k === flt)!.test;
      const list = DISHES.filter((d) => d.category === cat && test(d));
      $("#menuCount").textContent = `พบ ${list.length} เมนู`;
      grid.innerHTML = list.length
        ? list
        .map(
          (d) => `<article class="dish" data-art="${d.art}" role="button" tabindex="0" aria-label="ดูรายละเอียดและหมุน 360° ${d.name}">
            ${d.popular ? '<span class="dish-hot">ขาย<br>ดี</span>' : ""}
            <span class="dish-360">360°</span>
            <div class="dish-img">${visual(d)}</div>
            <div class="dish-body">
              <h3>${d.name}</h3>
              <p class="dish-en">${d.en}</p>
              <p class="dish-blurb">${d.blurb}</p>
              ${d.tags?.length ? `<div class="chips">${d.tags.map((o) => `<span>${o}</span>`).join("")}</div>` : ""}
              <span class="dish-more">ดูรายละเอียด ›</span>
            </div>
          </article>`
        )
        .join("")
        : '<p class="empty">ยังไม่มีเมนูในหมวดนี้ ลองเลือกตัวกรองอื่นดูนะ 🍳</p>';
      grid.classList.remove("fade");
    }, 180);
  };

  const openFrom = (target: EventTarget | null): void => {
    const card = (target as HTMLElement).closest<HTMLElement>(".dish[data-art]");
    if (!card) return;
    openDetail(DISHES, DISHES.findIndex((x) => x.art === card.dataset.art));
  };
  grid.addEventListener("click", (e) => openFrom(e.target));
  grid.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openFrom(e.target);
    }
  });

  tabs.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>(".tab");
    if (!btn) return;
    tabs.querySelectorAll<HTMLButtonElement>(".tab").forEach((t) => {
      t.classList.toggle("on", t === btn);
      t.setAttribute("aria-selected", String(t === btn));
    });
    cat = btn.dataset.c as Category;
    moveInd();
    render();
  });

  /* การ์ดเอียงตามเมาส์ */
  if (matchMedia("(hover:hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    grid.addEventListener("pointermove", (e) => {
      const c = (e.target as HTMLElement).closest<HTMLElement>(".dish");
      if (!c) return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      c.style.setProperty("--ry", (x * 10).toFixed(2) + "deg");
      c.style.setProperty("--rx", (-y * 10).toFixed(2) + "deg");
      c.style.setProperty("--gx", (x + 0.5) * 100 + "%");
      c.style.setProperty("--gy", (y + 0.5) * 100 + "%");
    });
    grid.addEventListener("pointerout", (e) => {
      const c = (e.target as HTMLElement).closest<HTMLElement>(".dish");
      if (c && !c.contains(e.relatedTarget as Node)) {
        c.style.removeProperty("--rx");
        c.style.removeProperty("--ry");
      }
    });
  }

  render();
}

/* ---------- รีวิว (แสดงเมื่อมีข้อมูลจริงเท่านั้น) ---------- */
function setupReviews(): void {
  const sec = document.getElementById("reviews");
  const grid = document.getElementById("revGrid");
  if (!sec || !grid || !REVIEWS.length) return;
  const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  grid.innerHTML = REVIEWS.map((r) => `<figure class="rev"><div class="stars" aria-label="${r.stars ?? 5} ดาว">${"★".repeat(r.stars ?? 5)}</div><blockquote>${esc(r.text)}</blockquote><figcaption>— ${esc(r.name)}</figcaption></figure>`).join("");
  sec.hidden = false;
}

/* ---------- Nav (ติดบน + เมนูมือถือ) ---------- */
function setupNav(): void {
  const nav = $("#nav");
  const burger = $<HTMLButtonElement>("#burger");
  const links = $("#navLinks");

  const onScroll = (): void => { nav.classList.toggle("stuck", window.scrollY > 24); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  burger.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    burger.setAttribute("aria-expanded", String(open));
  });
  links.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).tagName === "A") {
      links.classList.remove("open");
      burger.setAttribute("aria-expanded", "false");
    }
  });
}

/* ---------- Reveal ตอนเลื่อนหน้า ---------- */
function setupReveal(): void {
  const els = document.querySelectorAll<HTMLElement>(".reveal");
  if (!("IntersectionObserver" in window)) {
    els.forEach((e) => e.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          (en.target as HTMLElement).classList.add("in");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  els.forEach((e, i) => {
    e.style.transitionDelay = `${(i % 4) * 90}ms`;
    io.observe(e);
  });
}

function init(): void {
  hydrateArt();
  setupNav();
  setupHero();
  setupParallax();
  renderFeatures();
  setupPopular();
  setupMenu();
  setupReveal();
  initFx();
  initBuild();
  initShop();
  setupReviews();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
