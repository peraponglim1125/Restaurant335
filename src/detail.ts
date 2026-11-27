/**
 * หน้ารายละเอียดเมนู + ตัวดู 360°
 * - ลาก (เมาส์/นิ้ว) เพื่อหมุน, ลากขึ้น-ลงเพื่อเอียงมุมมอง, ปุ่มลูกศร/Space ใช้ได้
 * - ถ้าเมนูมีรูปถ่ายจริงชุดหมุน (spin) จะใช้รูปจริงแทนโมเดล 3 มิติโดยอัตโนมัติ
 */

import { layers } from "./art3d";
import { CATEGORY_LABEL, type Dish } from "./data";

const SPICE_LABEL = ["ไม่เผ็ด", "เผ็ดน้อย", "เผ็ดกลาง", "เผ็ดมาก"];
const FLAME =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-4.5 3-6 0 2 1 3 2 3 1-3 0-6 1-9z"/></svg>';

interface State {
  list: readonly Dish[];
  index: number;
  angle: number;
  tilt: number;
  vel: number;
  auto: boolean;
  dragging: boolean;
}

const st: State = { list: [], index: 0, angle: 28, tilt: 58, vel: 0, auto: true, dragging: false };

let root: HTMLElement | null = null;
let opener: HTMLElement | null = null;
let raf = 0;
let last = 0;
let scaleK = 1;
let frameUrls: string[] = [];

const reduceMotion = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const norm = (a: number): number => ((a % 360) + 360) % 360;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

function q<T extends HTMLElement>(sel: string): T {
  const el = root?.querySelector<T>(sel);
  if (!el) throw new Error(`ไม่พบ ${sel}`);
  return el;
}

/* ---------- สร้างโครงหน้าต่าง (ครั้งเดียว) ---------- */
function build(): HTMLElement {
  const el = document.createElement("div");
  el.className = "dt";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-labelledby", "dtName");
  el.innerHTML = `
  <div class="dt-backdrop" data-close></div>
  <div class="dt-card">
    <button class="dt-close" data-close aria-label="ปิด">&#10005;</button>
    <div class="dt-view">
      <div class="dt-stage" id="dtStage" tabindex="0" aria-label="โมเดลอาหาร หมุนได้ ลากเพื่อหมุน ใช้ลูกศรซ้ายขวาเพื่อหมุน">
        <div class="dt-table"></div>
        <div class="dt-rig" id="dtRig"></div>
        <img class="dt-frame" id="dtFrame" alt="" hidden draggable="false">
      </div>
      <div class="dt-bar">
        <span class="dt-badge">360°</span>
        <span class="dt-hint" id="dtHint">ลากเพื่อหมุน • ลากขึ้นลงเพื่อเอียง</span>
        <span class="dt-deg" id="dtDeg">0°</span>
      </div>
      <div class="dt-ctrl">
        <button class="dt-btn" id="dtPlay" aria-pressed="true">หยุดหมุน</button>
        <button class="dt-btn ghost" id="dtReset">รีเซ็ตมุม</button>
      </div>
      <div class="dt-nav">
        <button class="dt-step" id="dtPrev"><span aria-hidden="true">&#8249;</span><b id="dtPrevName"></b></button>
        <button class="dt-step r" id="dtNext"><b id="dtNextName"></b><span aria-hidden="true">&#8250;</span></button>
      </div>
    </div>
    <div class="dt-info" id="dtInfo"></div>
  </div>`;
  document.body.append(el);

  el.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("[data-close]")) closeDetail();
  });
  return el;
}

/* ---------- แสดงเมนูที่เลือก ---------- */
function render(): void {
  const d = st.list[st.index];
  const prev = st.list[(st.index - 1 + st.list.length) % st.list.length];
  const next = st.list[(st.index + 1) % st.list.length];

  // ตัวดู: รูปถ่ายหมุนจริง หรือโมเดล 3 มิติ
  const rig = q("#dtRig");
  const frame = q<HTMLImageElement>("#dtFrame");
  if (d.spin) {
    const ext = d.spin.ext ?? "jpg";
    frameUrls = Array.from({ length: d.spin.count }, (_, i) => `${d.spin!.dir}${String(i + 1).padStart(2, "0")}.${ext}`);
    frameUrls.forEach((u) => (new Image().src = u)); // โหลดล่วงหน้า
    rig.hidden = true;
    frame.hidden = false;
    frame.alt = d.name;
  } else {
    frameUrls = [];
    frame.hidden = true;
    rig.hidden = false;
    rig.innerHTML = layers(d.art)
      .map((l) => `<div class="lyr" style="transform:translateZ(${l.z}px)${l.blur ? `;filter:blur(${l.blur}px)` : ""}">${l.svg}</div>`)
      .join("");
  }

  q("#dtPrevName").textContent = prev.name;
  q("#dtNextName").textContent = next.name;

  const flames = [1, 2, 3].map((n) => `<i class="${n <= d.spice ? "on" : ""}">${FLAME}</i>`).join("");
  const chips = (a: string[], cls = ""): string => a.map((x) => `<span class="${cls}">${x}</span>`).join("");

  q("#dtInfo").innerHTML = `
    <span class="dt-cat">${CATEGORY_LABEL[d.category]}</span>
    <h2 id="dtName">${d.name}</h2>
    <p class="dt-en">${d.en}</p>
    <p class="dt-desc">${d.desc}</p>
    <div class="dt-facts">
      <div><small>ความเผ็ด</small><span class="flames">${flames}</span><em>${SPICE_LABEL[d.spice]}</em></div>
      <div><small>เวลาปรุง</small><em>${d.time}</em></div>
    </div>
    <h3>ส่วนประกอบหลัก</h3>
    <div class="dt-chips">${chips(d.ingredients)}</div>
    ${d.tags?.length ? `<h3>ตัวเลือก</h3><div class="dt-chips">${chips(d.tags, "y")}</div>` : ""}
    <h3>สารก่อภูมิแพ้</h3>
    <div class="dt-chips">${d.allergens.length ? chips(d.allergens.map((a) => `มี${a}`), "w") : '<span class="n">ไม่ระบุ</span>'}</div>
    ${d.tip ? `<p class="dt-tip"><b>เคล็ดลับ</b> ${d.tip}</p>` : ""}
    <p class="dt-note">ข้อมูลอาจเปลี่ยนตามสูตรของร้าน หากแพ้อาหารกรุณาแจ้งพนักงานก่อนสั่ง</p>`;
  q("#dtInfo").scrollTop = 0;

  st.angle = 28;
  st.tilt = 58;
  st.vel = 0;
  apply();
}

/* ---------- หมุน ---------- */
function apply(): void {
  if (frameUrls.length) {
    const i = Math.floor((norm(st.angle) / 360) * frameUrls.length) % frameUrls.length;
    q<HTMLImageElement>("#dtFrame").src = frameUrls[i];
  } else {
    q("#dtRig").style.transform = `scale(${scaleK}) rotateX(${st.tilt}deg) rotateZ(${st.angle}deg)`;
  }
  q("#dtDeg").textContent = `${Math.round(norm(st.angle))}°`;
}

function resize(): void {
  const stage = q("#dtStage");
  scaleK = Math.max(0.3, stage.clientWidth / 370);
  apply();
}

function tick(t: number): void {
  const dt = Math.min(0.05, (t - last) / 1000 || 0);
  last = t;
  if (!st.dragging) {
    if (Math.abs(st.vel) > 1) {
      st.angle += st.vel * dt;
      st.vel *= Math.pow(0.04, dt); // ค่อยๆ ชะลอ
    } else if (st.auto) {
      st.angle += 16 * dt;
    }
    apply();
  }
  raf = requestAnimationFrame(tick);
}

function setAuto(on: boolean): void {
  st.auto = on;
  const b = q("#dtPlay");
  b.textContent = on ? "หยุดหมุน" : "หมุนอัตโนมัติ";
  b.setAttribute("aria-pressed", String(on));
}

function bindStage(): void {
  const stage = q("#dtStage");
  let lx = 0, ly = 0, lt = 0;

  stage.addEventListener("pointerdown", (e: PointerEvent) => {
    st.dragging = true;
    st.vel = 0;
    lx = e.clientX;
    ly = e.clientY;
    lt = e.timeStamp;
    stage.setPointerCapture(e.pointerId);
    stage.classList.add("grab");
    q("#dtHint").classList.add("fade");
  });
  stage.addEventListener("pointermove", (e: PointerEvent) => {
    if (!st.dragging) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    const dts = Math.max(1, e.timeStamp - lt) / 1000;
    st.angle += dx * 0.7;
    st.tilt = clamp(st.tilt - dy * 0.25, 22, 82);
    st.vel = (dx * 0.7) / dts; // ความเร็วสำหรับแรงเฉื่อยตอนปล่อย
    lx = e.clientX;
    ly = e.clientY;
    lt = e.timeStamp;
    apply();
  });
  const end = (e: PointerEvent): void => {
    if (!st.dragging) return;
    st.dragging = false;
    st.vel = clamp(st.vel, -600, 600);
    if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
    stage.classList.remove("grab");
  };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);

  stage.addEventListener("keydown", (e: KeyboardEvent) => {
    const k = e.key;
    if (k === "ArrowLeft") st.angle -= 12;
    else if (k === "ArrowRight") st.angle += 12;
    else if (k === "ArrowUp") st.tilt = clamp(st.tilt + 4, 22, 82);
    else if (k === "ArrowDown") st.tilt = clamp(st.tilt - 4, 22, 82);
    else return;
    e.preventDefault();
    st.vel = 0;
    apply();
  });

  q("#dtPlay").addEventListener("click", () => setAuto(!st.auto));
  q("#dtReset").addEventListener("click", () => {
    st.angle = 28;
    st.tilt = 58;
    st.vel = 0;
    apply();
  });
  q("#dtPrev").addEventListener("click", () => go(-1));
  q("#dtNext").addEventListener("click", () => go(1));
}

function go(step: number): void {
  st.index = (st.index + step + st.list.length) % st.list.length;
  render();
}

/* ---------- เปิด/ปิด ---------- */
function onKey(e: KeyboardEvent): void {
  if (!root) return;
  if (e.key === "Escape") {
    closeDetail();
    return;
  }
  if (e.key === "Tab") {
    const f = Array.from(root.querySelectorAll<HTMLElement>("button, [tabindex='0']")).filter((x) => !x.hidden && x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], lastEl = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      lastEl.focus();
    } else if (!e.shiftKey && document.activeElement === lastEl) {
      e.preventDefault();
      first.focus();
    }
  }
}

export function openDetail(list: readonly Dish[], index: number): void {
  opener = document.activeElement as HTMLElement | null;
  if (!root) {
    root = build();
    bindStage();
    new ResizeObserver(resize).observe(q("#dtStage"));
  }
  st.list = list;
  st.index = index;
  setAuto(!reduceMotion());
  render();

  document.body.style.overflow = "hidden";
  root.classList.add("open");
  document.addEventListener("keydown", onKey);
  resize();
  last = performance.now();
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(tick);
  window.setTimeout(() => q(".dt-close").focus({ preventScroll: true }), 50);
}

export function closeDetail(): void {
  if (!root) return;
  root.classList.remove("open");
  cancelAnimationFrame(raf);
  document.removeEventListener("keydown", onKey);
  document.body.style.overflow = "";
  opener?.focus?.({ preventScroll: true });
}
