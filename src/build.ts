/**
 * Exploded view: เลื่อนหน้าแล้วจานแยกออกเป็นชั้นๆ พร้อมคำอธิบายแต่ละชั้น
 */
import { parts, type Part } from "./art3d";
import { DISHES, type Dish } from "./data";

const KEYS = ["omelet-rice", "fried-pork", "fried-chicken", "basil-pork", "mama"] as const;
const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
const ease = (t: number): number => t * t * (3 - 2 * t);

export function initBuild(): void {
  const sec = document.getElementById("build");
  const stage = document.getElementById("buildStage");
  const rig = document.getElementById("buildRig");
  const stepsEl = document.getElementById("buildSteps");
  const chips = document.getElementById("buildChips");
  const capIdx = document.getElementById("buildIdx");
  const capName = document.getElementById("buildName");
  const capNote = document.getElementById("buildNote");
  if (!sec || !stage || !rig || !stepsEl || !chips || !capIdx || !capName || !capNote) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const items = KEYS.map((k) => DISHES.find((m) => m.art === k)).filter((m): m is Dish => !!m);
  let cur = 0;
  let ps: Part[] = [];
  let nodes: HTMLElement[][] = []; // [part][layer]
  let zs: number[][] = [];
  let GAP = 70;

  const mount = (i: number): void => {
    cur = i;
    const key = items[i].art as (typeof KEYS)[number];
    ps = parts(key) ?? [];
    rig.innerHTML = "";
    nodes = [];
    zs = [];
    ps.forEach((p) => {
      const row: HTMLElement[] = [];
      zs.push(p.layers.map((l) => l.z));
      p.layers.forEach((l) => {
        const d = document.createElement("div");
        d.className = "lyr";
        d.innerHTML = l.svg;
        row.push(d);
        rig.appendChild(d);
      });
      nodes.push(row);
    });
    stepsEl.innerHTML = ps.map((p, n) => `<li data-n="${n}"><i>${n + 1}</i>${p.name}</li>`).join("");
    chips.querySelectorAll("button").forEach((b, n) => b.setAttribute("aria-selected", String(n === i)));
    update();
  };

  chips.innerHTML = items.map((m, i) => `<button role="tab" aria-selected="${i === 0}" data-i="${i}">${m.name}</button>`).join("");
  chips.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-i]");
    if (b) mount(+b.dataset.i!);
  });

  const update = (): void => {
    const r = sec.getBoundingClientRect();
    const span = Math.max(1, r.height - innerHeight);
    const p = clamp(-r.top / span);
    const n = ps.length;
    if (!n) return;
    // 0–.18 แยกออก, .18–.84 เล่าทีละชั้น, .84–1 รวมกลับ
    const ex = reduce ? 1 : p < 0.18 ? ease(p / 0.18) : p > 0.84 ? 1 - ease((p - 0.84) / 0.16) : 1;
    const q = clamp((p - 0.18) / 0.66);
    const act = p < 0.18 || p > 0.84 ? -1 : Math.min(n - 1, Math.floor(q * (n - 1)) + 1); // ข้ามจาน (0) ตอนเล่า
    const w = stage.clientWidth;
    const k = w / 370;
    const ang = 20 + p * 260;
    const tilt = 58 - ex * 8;
    rig.style.transform = `scale(${k.toFixed(3)}) rotateX(${tilt}deg) rotateZ(${ang.toFixed(1)}deg)`;
    GAP = 78;
    ps.forEach((_, gi) => {
      const off = ex * gi * GAP;
      const dim = act < 0 ? 1 : gi === act || gi === 0 ? 1 : 0.16;
      nodes[gi].forEach((el, li) => {
        el.style.transform = `translateZ(${(zs[gi][li] + off).toFixed(1)}px)`;
        el.style.opacity = String(dim);
      });
    });
    const shown = act < 0 ? (p <= 0.18 ? -1 : -2) : act;
    stepsEl.querySelectorAll("li").forEach((li, gi) => li.classList.toggle("on", gi === shown));
    if (shown >= 0) {
      capIdx.textContent = String(shown + 1);
      capName.textContent = ps[shown].name;
      capNote.textContent = ps[shown].note;
    } else {
      capIdx.textContent = "";
      capName.textContent = items[cur].name;
      capNote.textContent = shown === -1 ? "เลื่อนลงเพื่อแยกดูทีละชั้น" : "ครบจบในจานเดียว";
    }
  };

  let ticking = false;
  const onScroll = (): void => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      update();
    });
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  mount(0);
}
