/**
 * ภาพอาหารแบบเวกเตอร์ (SVG) วาดด้วยโค้ด — คมทุกขนาดหน้าจอ ไม่ต้องใช้ไฟล์รูป
 * ทุกภาพใช้ viewBox 0 0 400 300 และสไตล์เดียวกัน (แสงจากซ้ายบน)
 * เรียกใช้: art("fried-pork") → สตริง <svg>…</svg>
 */

export type ArtKey =
  | "omelet-rice" | "fried-pork" | "fried-chicken" | "basil-pork" | "mama"
  | "extra-rice" | "omelet" | "fried-egg" | "creamy-egg"
  | "fries" | "meatball" | "chicken-skin";

export type Rnd = () => number;

/* ตัวสุ่มแบบกำหนด seed — ได้ลวดลายเดิมทุกครั้งที่โหลด */
export const rng = (seed: number): Rnd => {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
export const f = (n: number): string => n.toFixed(1);

/** เส้นโค้งปิดรูปทรงอิสระ (ก้อนอาหาร) ด้วย Catmull-Rom → Bézier */
export function blob(cx: number, cy: number, rx: number, ry: number, r: Rnd, n = 11, jitter = 0.13): string {
  const p: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n;
    const k = 1 + (r() - 0.5) * 2 * jitter;
    p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + "Z";
}

/** จุดสุ่มภายในวงรี (กระจายสม่ำเสมอ) */
export const inEllipse = (r: Rnd, cx: number, cy: number, rx: number, ry: number): [number, number] => {
  const a = r() * Math.PI * 2, d = Math.sqrt(r());
  return [cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d];
};

const svg = (inner: string, extra = ""): string =>
  `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true" ${extra}>${inner}</svg>`;

/** เม็ดข้าว/เกร็ดเล็กๆ กระจายในวงรี */
export function speckles(r: Rnd, n: number, cx: number, cy: number, rx: number, ry: number, fn: (x: number, y: number, r: Rnd) => string): string {
  let out = "";
  for (let i = 0; i < n; i++) {
    const [x, y] = inEllipse(r, cx, cy, rx, ry);
    out += fn(x, y, r);
  }
  return out;
}

export const grain = (x: number, y: number, r: Rnd): string =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(4 + r() * 1.5)}" ry="${f(2 + r() * 0.8)}" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})" fill="#fff" stroke="#e3dccb" stroke-width=".9"/>`;

/* ---------- องค์ประกอบร่วม ---------- */

const defs = (k: string): string => `<defs>
<filter id="${k}-blur" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
<linearGradient id="${k}-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ece5d6"/></linearGradient>
<radialGradient id="${k}-rice" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f6f2ea"/><stop offset="1" stop-color="#ddd5c2"/></radialGradient>
<linearGradient id="${k}-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd966"/><stop offset=".55" stop-color="#f4a92a"/><stop offset="1" stop-color="#d9811a"/></linearGradient>
<linearGradient id="${k}-fried" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6bd55"/><stop offset=".5" stop-color="#d98b25"/><stop offset="1" stop-color="#a8581a"/></linearGradient>
<radialGradient id="${k}-yolk" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffd23a"/><stop offset=".6" stop-color="#ff9f12"/><stop offset="1" stop-color="#e57a05"/></radialGradient>
<linearGradient id="${k}-cuke" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b7e07a"/><stop offset="1" stop-color="#4e9a2c"/></linearGradient>
<radialGradient id="${k}-tom" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ff6a52"/><stop offset="1" stop-color="#c91f1a"/></radialGradient>
</defs>`;

/** จานรี (มุมมองเฉียง) — ฐานของเมนูส่วนใหญ่ */
const plate = (k: string, cx = 200, cy = 206, rx = 184, ry = 70): string => `
<ellipse cx="${cx}" cy="${cy + 40}" rx="${rx * 0.86}" ry="${ry * 0.34}" fill="#000" opacity=".16"/>
<ellipse cx="${cx}" cy="${cy + 10}" rx="${rx}" ry="${ry}" fill="#c9bfa9"/>
<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${k}-plate)"/>
<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#d9d0bd" stroke-width="2"/>
<ellipse cx="${cx}" cy="${cy}" rx="${rx * 0.94}" ry="${ry * 0.92}" fill="none" stroke="#c1121f" stroke-width="2.2" opacity=".42"/>
<ellipse cx="${cx}" cy="${cy + 3}" rx="${rx * 0.76}" ry="${ry * 0.7}" fill="#f4efe4" stroke="#e2d9c6" stroke-width="2"/>
<ellipse cx="${cx}" cy="${cy + 10}" rx="${rx * 0.6}" ry="${ry * 0.5}" fill="#5a4020" opacity=".2" filter="url(#${k}-blur)"/>
<path d="M${cx - rx * 0.88} ${cy - ry * 0.28}C${cx - rx * 0.7} ${cy - ry * 0.78} ${cx - rx * 0.3} ${cy - ry * 0.95} ${cx + rx * 0.05} ${cy - ry * 0.97}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>`;

/** กองข้าวสวยพร้อมเม็ดข้าว */
function rice(k: string, cx: number, cy: number, w: number, h: number, seed: number): string {
  const r = rng(seed);
  return `<path d="M${cx - w} ${cy}C${cx - w} ${cy - h * 1.25} ${cx + w} ${cy - h * 1.25} ${cx + w} ${cy}C${cx + w * 0.7} ${cy + h * 0.22} ${cx - w * 0.7} ${cy + h * 0.22} ${cx - w} ${cy}Z" fill="url(#${k}-rice)" stroke="#d8d0bd" stroke-width="1.6"/>` +
    speckles(r, 46, cx, cy - h * 0.42, w * 0.82, h * 0.6, grain) +
    `<path d="M${cx - w * 0.55} ${cy - h * 0.62}C${cx - w * 0.3} ${cy - h * 0.95} ${cx + w * 0.1} ${cy - h * 1.0} ${cx + w * 0.3} ${cy - h * 0.92}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>`;
}

const cucumber = (k: string, x: number, y: number, s = 1): string => `
<g transform="translate(${x} ${y}) scale(${s})">
<ellipse cx="0" cy="4" rx="22" ry="11" fill="#2d6a1c"/>
<ellipse cx="0" cy="0" rx="22" ry="11" fill="url(#${k}-cuke)" stroke="#3f8523" stroke-width="1.5"/>
<ellipse cx="0" cy="0" rx="15.5" ry="7.5" fill="#e9f7c8" opacity=".9"/>
<g fill="#cfe89b"><ellipse cx="-6" cy="-1" rx="2.2" ry="1.2"/><ellipse cx="1" cy="2" rx="2.2" ry="1.2"/><ellipse cx="6" cy="-1.5" rx="2.2" ry="1.2"/><ellipse cx="-1" cy="-3" rx="2" ry="1"/></g></g>`;

const tomato = (k: string, x: number, y: number, s = 1): string => `
<g transform="translate(${x} ${y}) scale(${s})">
<ellipse cx="0" cy="4" rx="21" ry="11" fill="#8f1511"/>
<ellipse cx="0" cy="0" rx="21" ry="11" fill="url(#${k}-tom)" stroke="#b5201b" stroke-width="1.5"/>
<ellipse cx="0" cy="0" rx="13" ry="6.2" fill="#ff8f7a" opacity=".75"/>
<g fill="#ffd0a8"><ellipse cx="-5" cy="0" rx="2" ry="1"/><ellipse cx="4" cy="-1" rx="2" ry="1"/><ellipse cx="0" cy="3" rx="2" ry="1"/></g></g>`;

const chili = (x: number, y: number, a: number, len = 40): string => `
<g transform="translate(${x} ${y}) rotate(${a})">
<path d="M0 0C${len * 0.4} -9 ${len * 0.85} -6 ${len} 4C${len * 0.8} 0 ${len * 0.4} 6 0 7Z" fill="#d7261e" stroke="#a0150f" stroke-width="1.3" stroke-linejoin="round"/>
<path d="M2 1C${len * 0.4} -5 ${len * 0.7} -3 ${len * 0.85} 1" fill="none" stroke="#ff7a68" stroke-width="2" stroke-linecap="round"/>
<path d="M0 0l-6 -4" stroke="#2f8f3a" stroke-width="3.5" stroke-linecap="round"/></g>`;

const leaf = (x: number, y: number, a: number, s = 1): string => `
<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">
<path d="M0 0C6 -16 24 -18 34 -4C24 12 6 14 0 0Z" fill="#2f9a3d" stroke="#1d6b27" stroke-width="1.3" stroke-linejoin="round"/>
<path d="M1 -1L31 -4" stroke="#8fd58c" stroke-width="1.6" stroke-linecap="round"/>
<path d="M12 -3l7 -7M20 -4l5 6" stroke="#8fd58c" stroke-width="1.1" stroke-linecap="round" opacity=".8"/></g>`;

/** ไอร้อน (ใส่ class steam ให้ CSS ทำแอนิเมชันได้) */
const steam = (x: number, y: number): string => `
<g class="steam" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55">
<path d="M${x} ${y}c-8 -10 8 -18 0 -30"/><path d="M${x + 22} ${y + 6}c-8 -10 8 -18 0 -30"/><path d="M${x - 22} ${y + 6}c-8 -10 8 -18 0 -30"/></g>`;

/** ก้อนทอดกรอบ: ผิวนูน + จุดกรอบสีเข้ม/อ่อน */
function crispy(k: string, cx: number, cy: number, rx: number, ry: number, seed: number, rot = 0): string {
  const r = rng(seed);
  const d = blob(cx, cy, rx, ry, r, 12, 0.1);
  let s = `<g transform="rotate(${rot} ${cx} ${cy})"><path d="${d}" fill="url(#${k}-fried)" stroke="#8d4512" stroke-width="2" stroke-linejoin="round"/>`;
  s += speckles(r, Math.round(rx * ry / 55), cx, cy, rx * 0.86, ry * 0.8, (x, y, q) =>
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2 + q() * 4)}" fill="#ffd27a" opacity="${f(0.35 + q() * 0.35)}"/>`);
  s += speckles(r, Math.round(rx * ry / 90), cx, cy, rx * 0.86, ry * 0.8, (x, y, q) =>
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.2 + q() * 2.2)}" fill="#7a3a10" opacity="${f(0.3 + q() * 0.3)}"/>`);
  s += `<path d="M${f(cx - rx * 0.6)} ${f(cy - ry * 0.35)}Q${f(cx - rx * 0.1)} ${f(cy - ry * 0.85)} ${f(cx + rx * 0.4)} ${f(cy - ry * 0.7)}" fill="none" stroke="#fff3c4" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>${spark(cx + rx * 0.35, cy - ry * 0.45, 0.8)}</g>`;
  return s;
}

/** ประกายมันวาว (ดาว 4 แฉก) */
const spark = (x: number, y: number, s = 1): string =>
  `<path d="M${f(x)} ${f(y - 9 * s)}Q${f(x + 1.6 * s)} ${f(y - 1.6 * s)} ${f(x + 9 * s)} ${f(y)}Q${f(x + 1.6 * s)} ${f(y + 1.6 * s)} ${f(x)} ${f(y + 9 * s)}Q${f(x - 1.6 * s)} ${f(y + 1.6 * s)} ${f(x - 9 * s)} ${f(y)}Q${f(x - 1.6 * s)} ${f(y - 1.6 * s)} ${f(x)} ${f(y - 9 * s)}Z" fill="#fff" opacity=".9"/>`;

/* ---------- เมนูแต่ละจาน ---------- */

const ART: Record<ArtKey, (k: string) => string> = {
  "omelet-rice": (k) => {
    const r = rng(11);
    const om = blob(215, 150, 126, 58, r, 12, 0.1);
    return svg(`${defs(k)}${plate(k)}${rice(k, 140, 176, 92, 74, 5)}
<path d="${om}" fill="url(#${k}-gold)" stroke="#c97a10" stroke-width="2.4" stroke-linejoin="round"/>
<path d="${blob(212, 146, 100, 40, r, 12, 0.1)}" fill="#ffe27f" opacity=".55"/>
${speckles(r, 34, 215, 150, 108, 44, (x, y, q) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.6 + q() * 3.2)}" fill="${q() > 0.5 ? "#fff6c9" : "#b8691a"}" opacity="${f(0.35 + q() * 0.4)}"/>`)}
<path d="M150 124C185 106 232 104 280 122" fill="none" stroke="#fff4b8" stroke-width="5" stroke-linecap="round" opacity=".7"/>
${cucumber(k, 318, 214, 1.05)}${tomato(k, 82, 224, 1)}${steam(150, 96)}`);
  },

  "fried-pork": (k) => {
    const slice = (x: number, y: number, a: number, seed: number): string => {
      const r = rng(seed);
      return `<g transform="translate(${x} ${y}) rotate(${a})">
<rect x="-62" y="-22" width="124" height="46" rx="20" fill="#8d4512"/>
<rect x="-62" y="-27" width="124" height="46" rx="20" fill="url(#${k}-fried)" stroke="#8d4512" stroke-width="2"/>
${speckles(r, 22, 0, -4, 50, 13, (px, py, q) => `<circle cx="${f(px)}" cy="${f(py)}" r="${f(1.5 + q() * 3)}" fill="${q() > 0.5 ? "#ffd27a" : "#7a3a10"}" opacity="${f(0.3 + q() * 0.35)}"/>`)}
<path d="M-48 -17Q-10 -30 40 -19" fill="none" stroke="#fff3c4" stroke-width="3.5" stroke-linecap="round" opacity=".6"/></g>`;
    };
    return svg(`${defs(k)}${plate(k)}${rice(k, 120, 166, 70, 56, 7)}${slice(236, 142, -8, 21)}${slice(200, 176, 6, 22)}${slice(262, 188, -3, 23)}${cucumber(k, 90, 226, 0.95)}${tomato(k, 330, 226, 0.95)}${steam(120, 118)}`);
  },

  "fried-chicken": (k) => {
    const drum = `<g transform="rotate(-14 276 160)">
<rect x="318" y="146" width="34" height="14" rx="7" fill="#f7f1e4" stroke="#d8cdb6" stroke-width="2"/>
<circle cx="354" cy="146" r="9" fill="#f7f1e4" stroke="#d8cdb6" stroke-width="2"/><circle cx="354" cy="162" r="9" fill="#f7f1e4" stroke="#d8cdb6" stroke-width="2"/>
${crispy(k, 268, 160, 62, 38, 31)}</g>`;
    return svg(`${defs(k)}${plate(k)}${rice(k, 96, 170, 62, 50, 9)}${crispy(k, 178, 150, 56, 40, 33, -10)}${drum}${cucumber(k, 150, 228, 0.9)}${tomato(k, 232, 232, 0.9)}${steam(98, 124)}`);
  },

  "basil-pork": (k) => {
    const r = rng(41);
    const pile = blob(250, 168, 104, 48, r, 12, 0.12);
    return svg(`${defs(k)}${plate(k)}${rice(k, 120, 172, 74, 58, 3)}
<path d="${pile}" fill="#5a2e17" stroke="#3a1c0c" stroke-width="2.2" stroke-linejoin="round"/>
${speckles(r, 64, 250, 168, 94, 38, (x, y, q) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(3 + q() * 4)}" ry="${f(2 + q() * 3)}" transform="rotate(${f(q() * 180)} ${f(x)} ${f(y)})" fill="${["#8c4a26", "#a8602f", "#6c3719"][Math.floor(q() * 3)]}"/>`)}
${leaf(214, 150, -30, 1.2)}${leaf(262, 140, 20, 1.15)}${leaf(300, 164, 55, 1)}${leaf(232, 178, 140, 0.9)}${leaf(276, 182, 190, 0.8)}
${chili(200, 168, 10, 36)}${chili(286, 152, -30, 34)}
<ellipse cx="116" cy="130" rx="60" ry="30" fill="#fff" stroke="#e6dfd0" stroke-width="2"/>
<path d="${blob(116, 128, 56, 28, r, 9, 0.1)}" fill="#fff" stroke="#efe7d4" stroke-width="2"/>
<circle cx="116" cy="126" r="19" fill="url(#${k}-yolk)"/><ellipse cx="109" cy="119" rx="6" ry="3.4" fill="#fff" opacity=".8" transform="rotate(-25 109 119)"/>
${steam(250, 112)}`);
  },

  mama: (k) => {
    const r = rng(77);
    let noodles = "";
    const cols = ["#e8a838", "#d98f22", "#f2bb52", "#c97a18"];
    for (let i = 0; i < 40; i++) {
      const [x, y] = inEllipse(r, 200, 150, 112, 46);
      const a = r() * Math.PI, l = 46 + r() * 40;
      const dx = Math.cos(a) * l, dy = Math.sin(a) * l * 0.4;
      noodles += `<path d="M${f(x - dx / 2)} ${f(y - dy / 2)}c${f(dx * 0.2)} ${f(-22 - r() * 14)} ${f(dx * 0.5)} ${f(26 + r() * 14)} ${f(dx)} ${f(dy)}" fill="none" stroke="${cols[i % 4]}" stroke-width="${f(6 + r() * 3)}" stroke-linecap="round"/>`;
    }
    return svg(`${defs(k)}${plate(k)}
<path d="${blob(200, 158, 128, 56, r, 12, 0.08)}" fill="#c97a18"/>
${noodles}
<path d="M120 138C160 112 240 110 282 136" fill="none" stroke="#ffe7a8" stroke-width="5" stroke-linecap="round" opacity=".55"/>
${speckles(r, 12, 200, 148, 100, 38, (x, y, q) => `<g><circle cx="${f(x)}" cy="${f(y)}" r="${f(5 + q() * 2)}" fill="none" stroke="#3f9d3a" stroke-width="3.2"/><circle cx="${f(x)}" cy="${f(y)}" r="2" fill="#bfe58a"/></g>`)}
${speckles(r, 9, 200, 150, 96, 34, (x, y, q) => `<rect x="${f(x)}" y="${f(y)}" width="${f(10 + q() * 6)}" height="${f(7 + q() * 4)}" rx="3" transform="rotate(${f(q() * 90)} ${f(x)} ${f(y)})" fill="#8a4a26"/>`)}
${chili(238, 142, -20, 30)}${leaf(170, 128, 200, 0.85)}${steam(200, 98)}
<g transform="rotate(-16 330 120)"><rect x="268" y="118" width="130" height="7" rx="3.5" fill="#d9a35a" stroke="#a8742c" stroke-width="1.2"/><rect x="268" y="132" width="130" height="7" rx="3.5" fill="#d9a35a" stroke="#a8742c" stroke-width="1.2"/></g>`);
  },

  "extra-rice": (k) => svg(`${defs(k)}
<defs><linearGradient id="${k}-bowl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9ed4ee"/><stop offset=".5" stop-color="#6cb4d8"/><stop offset="1" stop-color="#4c93b8"/></linearGradient></defs>
<ellipse cx="200" cy="268" rx="104" ry="14" fill="#000" opacity=".16"/>
<path d="M92 170h216c0 56-36 96-108 96S92 226 92 170Z" fill="url(#${k}-bowl)" stroke="#397491" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M112 190c10 36 38 60 88 62" fill="none" stroke="#d6f0fb" stroke-width="6" stroke-linecap="round" opacity=".7"/>
<path d="M118 214h164" stroke="#2f6683" stroke-width="2" opacity=".45"/>
<path d="M90 172c0-14 50-22 110-22s110 8 110 22" fill="#4c93b8"/>
${rice(k, 200, 168, 108, 90, 14)}
<ellipse cx="200" cy="168" rx="112" ry="14" fill="none" stroke="#397491" stroke-width="2" opacity=".0"/>
${steam(200, 78)}`),

  omelet: (k) => {
    const r = rng(52);
    return svg(`${defs(k)}${plate(k)}
<path d="${blob(200, 160, 146, 52, r, 12, 0.07)}" fill="#c97a10"/>
<path d="${blob(200, 152, 142, 50, r, 12, 0.07)}" fill="url(#${k}-gold)" stroke="#c97a10" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M62 160C120 190 280 190 338 160" fill="none" stroke="#d98a1c" stroke-width="3" stroke-linecap="round" opacity=".7"/>
${speckles(r, 40, 200, 150, 126, 40, (x, y, q) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.6 + q() * 3.4)}" fill="${q() > 0.5 ? "#fff6c9" : "#b8691a"}" opacity="${f(0.3 + q() * 0.4)}"/>`)}
<path d="M90 130C150 104 250 104 316 130" fill="none" stroke="#fff4b8" stroke-width="5" stroke-linecap="round" opacity=".75"/>
${chili(300, 216, -10, 24)}${steam(200, 96)}`);
  },

  "fried-egg": (k) => {
    const r = rng(63);
    return svg(`${defs(k)}${plate(k)}
<path d="${blob(200, 160, 122, 56, r, 11, 0.12)}" fill="#e6c27a"/>
<path d="${blob(200, 156, 116, 52, r, 11, 0.12)}" fill="#fff" stroke="#efdca8" stroke-width="3" stroke-linejoin="round"/>
<path d="M104 142C130 120 200 112 250 122" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
<path d="${blob(180, 150, 114, 46, r, 11, 0.1)}" fill="none" stroke="#f3e6bf" stroke-width="2" opacity=".8"/>
<circle cx="192" cy="150" r="36" fill="#e57a05" opacity=".25" transform="translate(4 6)"/>
<circle cx="192" cy="148" r="34" fill="url(#${k}-yolk)"/>
<ellipse cx="180" cy="136" rx="12" ry="6.4" fill="#fff" opacity=".85" transform="rotate(-28 180 136)"/>
<circle cx="296" cy="214" r="12" fill="#2f9a3d" opacity="0"/>${leaf(298, 218, -20, 0.7)}`);
  },

  "creamy-egg": (k) => {
    const r = rng(88);
    let curds = "";
    for (let i = 0; i < 16; i++) {
      const [x, y] = inEllipse(r, 200, 148, 98, 36);
      curds += `<path d="${blob(x, y, 24 + r() * 18, 14 + r() * 10, r, 8, 0.16)}" fill="#ffe36a" stroke="#e6b422" stroke-width="1.6"/>`;
    }
    return svg(`${defs(k)}${plate(k)}
<path d="${blob(200, 160, 124, 54, r, 12, 0.08)}" fill="#d9a21c"/>${curds}
<path d="M110 134C150 108 250 106 292 130" fill="none" stroke="#fffbd0" stroke-width="5" stroke-linecap="round" opacity=".8"/>
${speckles(r, 12, 200, 146, 96, 34, (x, y, q) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2 + q() * 2)}" fill="#3f9d3a" opacity=".85"/>`)}
${steam(200, 96)}`);
  },

  fries: (k) => {
    const r = rng(21);
    let sticks = "";
    for (let i = 0; i < 26; i++) {
      const x = 118 + i * 6.7 + r() * 5;
      const top = 50 + r() * 70, a = (r() - 0.5) * 22;
      const c = ["#ffd45a", "#f6b91e", "#ffe27f", "#e9a512"][i % 4];
      sticks += `<g transform="rotate(${f(a)} ${f(x)} 190)"><rect x="${f(x)}" y="${f(top)}" width="11" height="${f(200 - top)}" rx="3.5" fill="${c}" stroke="#c88a0d" stroke-width="1.2"/><rect x="${f(x + 2)}" y="${f(top + 3)}" width="2.4" height="${f(60 + r() * 40)}" rx="1.2" fill="#fff6c4" opacity=".7"/></g>`;
    }
    return svg(`${defs(k)}
<defs><linearGradient id="${k}-box" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e3262f"/><stop offset=".5" stop-color="#c8141e"/><stop offset="1" stop-color="#a50d17"/></linearGradient></defs>
<ellipse cx="200" cy="278" rx="98" ry="12" fill="#000" opacity=".18"/>
${sticks}
<path d="M110 168h180l-16 108H126Z" fill="url(#${k}-box)" stroke="#7d0a12" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M104 160h192l-3 18H107Z" fill="#e3262f" stroke="#7d0a12" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M128 186l12 84" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".28"/>
<ellipse cx="200" cy="226" rx="50" ry="26" fill="#ffc933" stroke="#7d0a12" stroke-width="2.4"/>
<ellipse cx="200" cy="226" rx="40" ry="19" fill="none" stroke="#e3262f" stroke-width="2.6" stroke-dasharray="4 5"/>
<path d="M174 218c8 -8 20 -10 30 -8" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>`);
  },

  meatball: (k) => {
    const ball = (cx: number, cy: number, s: number, seed: number): string => {
      const r = rng(seed);
      return `<circle cx="${cx}" cy="${cy + 5}" r="${s}" fill="#6e330e"/>
<circle cx="${cx}" cy="${cy}" r="${s}" fill="url(#${k}-fried)" stroke="#8d4512" stroke-width="2.4"/>
${speckles(r, 20, cx, cy, s * 0.8, s * 0.8, (x, y, q) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.4 + q() * 3)}" fill="${q() > 0.5 ? "#ffd27a" : "#7a3a10"}" opacity="${f(0.3 + q() * 0.35)}"/>`)}
<ellipse cx="${cx - s * 0.38}" cy="${cy - s * 0.44}" rx="${s * 0.34}" ry="${s * 0.17}" fill="#fff3c4" opacity=".7" transform="rotate(-35 ${cx - s * 0.38} ${cy - s * 0.44})"/>`;
    };
    return svg(`${defs(k)}
<ellipse cx="206" cy="270" rx="118" ry="13" fill="#000" opacity=".16"/>
<g transform="rotate(-24 200 150)"><rect x="40" y="143" width="330" height="9" rx="4.5" fill="#e8c88a" stroke="#b58a3c" stroke-width="1.6"/><path d="M360 143l30 4.5l-30 4.5Z" fill="#e8c88a" stroke="#b58a3c" stroke-width="1.4"/></g>
${ball(142, 196, 38, 5)}${ball(214, 150, 41, 6)}${ball(284, 100, 38, 7)}
<g fill="none" stroke="#c8141e" stroke-width="6" stroke-linecap="round" opacity=".9"><path d="M120 184c14 -10 28 -8 36 6"/><path d="M196 138c14 -10 30 -8 38 7"/><path d="M266 90c14 -10 28 -8 36 6"/></g>
<ellipse cx="318" cy="246" rx="52" ry="18" fill="#fff" stroke="#d9d0bd" stroke-width="2"/><ellipse cx="318" cy="244" rx="40" ry="12" fill="#c8141e"/><ellipse cx="308" cy="241" rx="14" ry="3.5" fill="#ff7a68" opacity=".7"/>`);
  },

  "chicken-skin": (k) => {
    const r = rng(99);
    let skins = "";
    for (let i = 0; i < 18; i++) {
      const [x, y] = inEllipse(r, 200, 160, 96, 56);
      const a = r() * 180, l = 40 + r() * 34;
      skins += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M${-l / 2} 0c${f(l * 0.2)} -22 ${f(l * 0.4)} 22 ${f(l * 0.5)} 0s${f(l * 0.3)} -20 ${f(l * 0.5)} 4" fill="none" stroke="#a8581a" stroke-width="17" stroke-linecap="round"/><path d="M${-l / 2} 0c${f(l * 0.2)} -22 ${f(l * 0.4)} 22 ${f(l * 0.5)} 0s${f(l * 0.3)} -20 ${f(l * 0.5)} 4" fill="none" stroke="#e39a2a" stroke-width="12" stroke-linecap="round"/><path d="M${-l / 2 + 2} -2c${f(l * 0.2)} -20 ${f(l * 0.4)} 18 ${f(l * 0.5)} -2" fill="none" stroke="#ffd47a" stroke-width="4" stroke-linecap="round" opacity=".8"/></g>`;
    }
    return svg(`${defs(k)}
<defs><linearGradient id="${k}-bag" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f1d9a8"/><stop offset="1" stop-color="#d9b676"/></linearGradient></defs>
<ellipse cx="200" cy="276" rx="104" ry="12" fill="#000" opacity=".16"/>
<path d="M104 164h192l-16 112H120Z" fill="url(#${k}-bag)" stroke="#a8803a" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M126 184l10 84" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".3"/>
<path d="M148 214l26 26M224 206l26 26" stroke="#c8141e" stroke-width="5" stroke-linecap="round" opacity=".55"/>
<g transform="translate(0 -26)">${skins}</g>
<path d="M98 166h204" stroke="#a8803a" stroke-width="3" stroke-linecap="round"/>
<path d="M104 164l-6 4M296 164l6 4" stroke="#a8803a" stroke-width="3" stroke-linecap="round"/>`);
  },
};

const cache = new Map<string, string>();

/** คืนค่า SVG ของเมนูตามคีย์ (cache ไว้) */
export function art(key: ArtKey): string {
  let s = cache.get(key);
  if (!s) {
    s = ART[key](key);
    cache.set(key, s);
  }
  return s;
}
