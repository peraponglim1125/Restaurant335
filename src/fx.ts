/**
 * เอฟเฟกต์ทำให้เว็บ "มีชีวิต"
 *  1) แอนิเมชันตอนเปิดเว็บ: จานหล่นลงมา + เสียงตุ้บเบาๆ + หัวข้อเด้งทีละตัวอักษร
 *  2) เลื่อนหน้าแล้วจานหมุน/เลื่อนตาม + แถบตัวหนังสือวิ่งเร็วขึ้นตามความเร็วที่เลื่อน
 *  3) ไอน้ำ + ละอองน้ำมันกระเด็นจากจาน (canvas)
 * ทุกอย่างปิดอัตโนมัติถ้าผู้ใช้ตั้งค่า "ลดการเคลื่อนไหว" ในเครื่อง
 */

const reduce = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const $ = <T extends HTMLElement>(s: string): T | null => document.querySelector<T>(s);

/* ================= เสียง (สังเคราะห์ด้วย Web Audio ไม่ต้องใช้ไฟล์) ================= */

let actx: AudioContext | null = null;
let soundOn = ((): boolean => {
  try {
    return localStorage.getItem("snd") !== "0";
  } catch {
    return true;
  }
})();

const audio = (): AudioContext | null => {
  if (!actx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    actx = new C();
  }
  return actx;
};

/** เสียงจานวางลงโต๊ะ: ตุ้บต่ำๆ + เสียงกระทบเบาๆ */
function thud(volume = 0.5): void {
  const c = audio();
  if (!soundOn || !c || c.state !== "running") return; // เบราว์เซอร์ยังไม่อนุญาตเสียงจนกว่าผู้ใช้จะแตะหน้าจอ
  const t = c.currentTime;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
  g.connect(c.destination);
  const o = c.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(48, t + 0.28);
  o.connect(g);
  o.start(t);
  o.stop(t + 0.4);

  // เสียงกระทบสั้นๆ (noise ผ่าน lowpass)
  const len = Math.floor(c.sampleRate * 0.08);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const n = c.createBufferSource();
  n.buffer = buf;
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 900;
  const ng = c.createGain();
  ng.gain.value = volume * 0.5;
  n.connect(lp).connect(ng).connect(c.destination);
  n.start(t);
}

function setupSoundToggle(): void {
  const b = document.createElement("button");
  b.className = "snd";
  b.type = "button";
  const paint = (): void => {
    b.setAttribute("aria-pressed", String(soundOn));
    b.setAttribute("aria-label", soundOn ? "ปิดเสียงเอฟเฟกต์" : "เปิดเสียงเอฟเฟกต์");
    b.innerHTML = soundOn
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
  };
  b.addEventListener("click", () => {
    soundOn = !soundOn;
    try {
      localStorage.setItem("snd", soundOn ? "1" : "0");
    } catch {
      /* ไม่เป็นไร */
    }
    if (soundOn) {
      void audio()?.resume();
      thud(0.35);
    }
    paint();
  });
  paint();
  document.body.append(b);

  // ปลดล็อกเสียงเมื่อผู้ใช้แตะหน้าจอครั้งแรก
  const unlock = (): void => {
    void audio()?.resume();
    window.removeEventListener("pointerdown", unlock);
  };
  window.addEventListener("pointerdown", unlock);
}

/* ================= 1) แอนิเมชันตอนเปิดเว็บ ================= */

/** แยกข้อความเป็นตัวอักษร (ตามกลุ่มอักขระ ไม่ตัดสระ/วรรณยุกต์ไทย) แล้วใส่ animation ทีละตัว */
function splitLetters(root: HTMLElement, startDelay: number, step: number): void {
  type Seg = { segment(t: string): Iterable<{ segment: string }> };
  const Ctor = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: string }) => Seg }).Segmenter;
  const seg = Ctor ? new Ctor("th", { granularity: "grapheme" }) : null;
  let i = 0;
  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? "";
      if (!text.trim()) return;
      const parts = seg ? Array.from(seg.segment(text), (s) => s.segment) : text.match(/.[ัิ-ฺ็-๎]*/gu) ?? [text];
      const frag = document.createDocumentFragment();
      parts.forEach((ch) => {
        const s = document.createElement("span");
        s.className = "ltr";
        s.setAttribute("aria-hidden", "true");
        s.style.animationDelay = `${(startDelay + i * step).toFixed(2)}s`;
        s.textContent = ch;
        i++;
        frag.append(s);
      });
      (node as ChildNode).replaceWith(frag);
    } else {
      Array.from(node.childNodes).forEach(walk);
    }
  };
  const label = root.textContent?.replace(/\s+/g, " ").trim() ?? "";
  root.setAttribute("aria-label", label);
  walk(root);
}

function setupIntro(): void {
  const hero = $("#top");
  const h1 = $("#top h1");
  if (!hero || !h1) return;
  if (reduce()) {
    hero.classList.add("no-intro");
    return;
  }
  hero.classList.add("intro");

  const DROP_DELAY = 0.45; // วินาที ต้องตรงกับ CSS (--drop-delay)
  const DROP_DUR = 1.15;
  splitLetters(h1, 1.0, 0.05);

  // จานกระทบโต๊ะ ≈ 55% ของแอนิเมชัน
  window.setTimeout(() => {
    thud(0.5);
    landed = true;
    updateEmitter();
    hero.classList.add("impact");
    burst(10, 1.15);
    window.setTimeout(() => hero.classList.remove("impact"), 900);
  }, (DROP_DELAY + DROP_DUR * 0.55) * 1000);

  window.setTimeout(() => hero.classList.remove("intro"), (DROP_DELAY + DROP_DUR + 2.4) * 1000);
}

/* ================= 2) เลื่อนหน้า ================= */

function setupScroll(): void {
  const hero = $("#top");
  const dish = $(".hdish");
  const h1 = $("#top h1");
  const stage = $("#heroStage");
  const rows = Array.from(document.querySelectorAll<HTMLElement>(".mq-row"));
  const xs = rows.map(() => 0);
  if (!hero || !dish || !h1 || !stage) return;

  stage.querySelectorAll<HTMLElement>("[data-depth]").forEach((el, i) => {
    el.style.setProperty("--dp", el.dataset.depth ?? "0");
    el.style.setProperty("--i", String(i));
  });

  const calm = reduce();
  let y = window.scrollY;
  let lastY = y;
  let vel = 0; // px/วินาที (มีเครื่องหมาย)
  let dir = 1;
  let last = performance.now();

  const apply = (): void => {
    const h = hero.offsetHeight;
    const p = clamp(y / (h * 0.95), 0, 1);
    stage.style.setProperty("--sp", p.toFixed(3));
    dish.style.transform = `translateY(${(p * 150).toFixed(1)}px) rotate(${(p * -16).toFixed(1)}deg) scale(${(1 - p * 0.2).toFixed(3)})`;
    h1.style.transform = `translateY(${(p * -50).toFixed(1)}px)`;
    h1.style.opacity = String(1 - p * 0.7);
  };

  window.addEventListener(
    "scroll",
    () => {
      y = window.scrollY;
      if (!calm) apply();
    },
    { passive: true },
  );

  const loop = (t: number): void => {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    const raw = dt > 0 ? (y - lastY) / dt : 0;
    lastY = y;
    vel += (raw - vel) * Math.min(1, dt * 8); // ทำให้ความเร็วนุ่มขึ้น
    if (Math.abs(vel) > 30) dir = vel > 0 ? 1 : -1;

    if (rows.length && !calm) {
      const speed = 70 + Math.min(1400, Math.abs(vel) * 0.9);
      rows.forEach((row, i) => {
        const w = row.scrollWidth / 2; // เนื้อหาซ้ำ 2 ชุดเท่ากัน จึงวนต่อเนื่องไม่สะดุด
        const rowDir = (i % 2 === 0 ? 1 : -1) * dir; // แถวคู่วิ่งสวนทาง
        xs[i] -= speed * (i % 2 === 0 ? 1 : 0.8) * rowDir * dt;
        if (xs[i] <= -w) xs[i] += w;
        if (xs[i] > 0) xs[i] -= w;
        row.style.transform = `translate3d(${xs[i].toFixed(1)}px,0,0)`;
      });
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  if (!calm) apply();
}

/* ================= 3) ไอน้ำ + ละอองน้ำมัน (canvas) ================= */

interface P {
  kind: "steam" | "oil";
  x: number; y: number; vx: number; vy: number;
  r: number; life: number; max: number; seed: number;
}

let cv: HTMLCanvasElement | null = null;
let cx2: CanvasRenderingContext2D | null = null;
let parts: P[] = [];
let running = false;
let visible = true;
let emitter = { x: 0, y: 0, w: 0 };
let landed = false; // จานลงโต๊ะแล้ว (เริ่มปล่อยไอน้ำได้)
let dishEl: HTMLElement | null = null;
let stageEl: HTMLElement | null = null;
let nextBurst = 2.2;
let nextSteam = 0;
let lastT = 0;
let W = 0;
let H = 0;
let dpr = 1;

function measure(): void {
  const hero = $("#top");
  if (!hero || !cv) return;
  const hr = hero.getBoundingClientRect();
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = hr.width;
  H = hr.height;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  cv.style.width = `${W}px`;
  cv.style.height = `${H}px`;
}

/** ตำแหน่งปล่อยไอน้ำ = กลางจาน (คำนวณจากตำแหน่งจริงในเลย์เอาต์ ไม่โดน animation ตอนหล่น) + ระยะที่จานเลื่อนตามการ scroll */
function updateEmitter(): void {
  if (!dishEl || !stageEl) return;
  const sp = parseFloat(getComputedStyle(stageEl).getPropertyValue("--sp")) || 0;
  emitter = {
    x: dishEl.offsetLeft, // .hdish ถูกเลื่อน -50% ด้วย translate ดังนั้นขอบซ้ายใน layout = กึ่งกลางจริง
    y: dishEl.offsetTop + dishEl.offsetHeight * 0.42 + sp * 150,
    w: dishEl.offsetWidth * (1 - sp * 0.2),
  };
}

/** ปล่อยละอองน้ำมันกระเด็นเป็นชุด */
function burst(n: number, power = 1): void {
  if (!cv || reduce()) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
    const s = (150 + Math.random() * 130) * power;
    parts.push({
      kind: "oil",
      x: emitter.x + (Math.random() - 0.5) * emitter.w * 0.5,
      y: emitter.y + (Math.random() - 0.3) * 20,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      r: 2 + Math.random() * 3.4,
      life: 0,
      max: 0.8 + Math.random() * 0.6,
      seed: Math.random() * 6,
    });
  }
  if (parts.length > 220) parts.splice(0, parts.length - 220);
}

function frame(t: number): void {
  if (!running) return;
  const c = cx2;
  if (!c || !cv) return;
  const dt = Math.min(0.05, (t - lastT) / 1000 || 0);
  lastT = t;

  if (visible && !document.hidden && landed) {
    updateEmitter();
    nextSteam -= dt;
    if (nextSteam <= 0) {
      nextSteam = 0.13 + Math.random() * 0.12;
      parts.push({
        kind: "steam",
        x: emitter.x + (Math.random() - 0.5) * emitter.w * 0.5,
        y: emitter.y + (Math.random() - 0.5) * 24,
        vx: (Math.random() - 0.5) * 8,
        vy: -(34 + Math.random() * 26),
        r: 16 + Math.random() * 10,
        life: 0,
        max: 2.6 + Math.random() * 1.2,
        seed: Math.random() * 6,
      });
    }
    nextBurst -= dt;
    if (nextBurst <= 0) {
      nextBurst = 2.4 + Math.random() * 2.6;
      burst(5 + Math.floor(Math.random() * 5));
    }

    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);

    parts = parts.filter((p) => p.life < p.max);
    for (const p of parts) {
      p.life += dt;
      const k = p.life / p.max;
      if (p.kind === "steam") {
        p.x += (p.vx + Math.sin(p.life * 1.7 + p.seed) * 14) * dt;
        p.y += p.vy * dt;
        const r = p.r * (1 + k * 2.6);
        const a = Math.sin(Math.min(1, k) * Math.PI) * 0.2;
        const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g;
        c.beginPath();
        c.arc(p.x, p.y, r, 0, Math.PI * 2);
        c.fill();
      } else {
        p.vy += 560 * dt; // แรงโน้มถ่วง
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const a = 1 - k * k;
        c.fillStyle = `rgba(255,${176 + Math.round(60 * (1 - k))},40,${a.toFixed(2)})`;
        c.beginPath();
        c.ellipse(p.x, p.y, p.r, p.r * (1 + Math.min(0.8, Math.abs(p.vy) / 700)), Math.atan2(p.vy, p.vx) + Math.PI / 2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = `rgba(255,255,255,${(a * 0.7).toFixed(2)})`;
        c.beginPath();
        c.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.32, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  requestAnimationFrame(frame);
}

function setupParticles(): void {
  const hero = $("#top");
  const stage = $("#heroStage");
  if (!hero || !stage || reduce()) return;
  cv = document.createElement("canvas");
  cv.className = "fx-canvas";
  cv.setAttribute("aria-hidden", "true");
  hero.append(cv);
  cx2 = cv.getContext("2d");
  dishEl = $(".hdish");
  stageEl = stage;
  measure();
  window.addEventListener("resize", measure);
  if (!hero.classList.contains("intro")) landed = true;

  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
  }).observe(hero);

  // เปลี่ยนเมนูแล้วมีละอองกระเด็นต้อนรับ
  $("#heroDots")?.addEventListener("click", () => burst(8));

  running = true;
  lastT = performance.now();
  requestAnimationFrame(frame);
}

/* ================= แถบความคืบหน้า + ปุ่มกลับขึ้นบน ================= */

function setupChrome(): void {
  const bar = $("#progress");
  const top = $("#toTop");
  const update = (): void => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
    bar?.style.setProperty("--p", p.toFixed(4));
    top?.classList.toggle("show", window.scrollY > 700);
  };
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
  top?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduce() ? "auto" : "smooth" }));
}

/* ================= เริ่มทำงาน ================= */

export function initFx(): void {
  setupSoundToggle();
  setupChrome();
  setupIntro();
  setupScroll();
  setupParticles();
}
