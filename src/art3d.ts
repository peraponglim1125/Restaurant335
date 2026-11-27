/**
 * ภาพอาหารแบบ 3 มิติสำหรับหมุน 360° — มองจากด้านบนเป็น "ชั้นๆ" (layer)
 * แต่ละชั้นคือ SVG 1 แผ่น วางซ้อนกันตามความสูง (z) ด้วย CSS 3D แล้วหมุนทั้งชุดรอบแกนตั้ง
 * ทำให้ได้ทรงนูน มีมุมด้านข้าง และหมุนได้จริงทุกมุม โดยไม่ต้องใช้ไลบรารีเสริม
 *
 * ทุก layer ใช้ viewBox 0 0 400 400 จานอยู่กึ่งกลาง (200,200) รัศมี ~170
 */

import { blob, f, grain, inEllipse, rng, speckles, type ArtKey, type Rnd } from "./art";

export interface Part {
  name: string;
  note: string;
  layers: Layer[];
}

export interface Layer {
  z: number; // ความสูงจากโต๊ะ (หน่วยเดียวกับ viewBox)
  svg: string;
  blur?: number; // ใช้กับเงา
}

/* ---------- เครื่องมือ ---------- */
const hex = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number): string => {
  const A = hex(a), B = hex(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const S = (inner: string): string => `<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

/** โปรไฟล์ทรงกลม/โดม: รัศมีที่ความสูง t (0..1) ลดลงแบบครึ่งวงกลม ถึงขั้นต่ำ min */
const round = (min: number) => (t: number): number => min + (1 - min) * Math.sqrt(Math.max(0, 1 - t * t));

interface DomeOpts {
  cx: number; cy: number; rx: number; ry: number;
  seed: number; n: number; z0: number; dz: number;
  lo: string; hi: string;
  rot?: number; profile?: (t: number) => number; shrink?: number; power?: number; jit?: number; sides?: number; lift?: number;
  detail?: (i: number, n: number, s: number, r: Rnd) => string;
}

/** โดมนูน = ซ้อนรูปทรงอิสระหลายชั้นที่เล็กลงเรื่อยๆ (เหมือนเส้นชั้นความสูง) */
function dome(o: DomeOpts): Layer[] {
  const out: Layer[] = [];
  for (let i = 0; i < o.n; i++) {
    const t = o.n === 1 ? 0 : i / (o.n - 1);
    const s = o.profile ? o.profile(t) : 1 - (o.shrink ?? 0.55) * Math.pow(t, o.power ?? 0.75);
    const d = blob(o.cx, o.cy - t * (o.lift ?? 0), o.rx * s, o.ry * s, rng(o.seed), o.sides ?? 11, o.jit ?? 0.09);
    const fill = mix(o.lo, o.hi, t);
    let inner = `<path d="${d}" fill="${fill}" stroke="${mix(fill, "#000000", 0.3)}" stroke-width="1.5" stroke-linejoin="round"/>`;
    if (o.detail) inner += o.detail(i, o.n, s, rng(o.seed + i * 13 + 1));
    if (o.rot) inner = `<g transform="rotate(${o.rot} ${o.cx} ${o.cy})">${inner}</g>`;
    out.push({ z: o.z0 + i * o.dz, svg: S(inner) });
  }
  return out;
}

/** แผ่นทรงสี่เหลี่ยมมน (หมูทอด ฯลฯ) ซ้อนเป็นก้อนหนา */
function slab(cx: number, cy: number, w: number, h: number, rot: number, seed: number, z0: number, n: number, dz: number, lo: string, hi: string, top?: (r: Rnd) => string): Layer[] {
  const out: Layer[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const s = 1 - 0.1 * t * t;
    const fill = mix(lo, hi, t);
    let inner = `<rect x="${f(cx - (w * s) / 2)}" y="${f(cy - (h * s) / 2)}" width="${f(w * s)}" height="${f(h * s)}" rx="${f(h * 0.4)}" fill="${fill}" stroke="${mix(fill, "#000000", 0.3)}" stroke-width="1.5"/>`;
    if (i === n - 1 && top) inner += top(rng(seed));
    out.push({ z: z0 + i * dz, svg: S(`<g transform="rotate(${rot} ${cx} ${cy})">${inner}</g>`) });
  }
  return out;
}

const dots = (r: Rnd, n: number, cx: number, cy: number, rx: number, ry: number, c1: string, c2: string, rmin = 1.6, rmax = 4): string =>
  speckles(r, n, cx, cy, rx, ry, (x, y, q) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rmin + q() * (rmax - rmin))}" fill="${q() > 0.5 ? c1 : c2}" opacity="${f(0.35 + q() * 0.4)}"/>`);

/* ---------- ฐานร่วม ---------- */

const shadow = (r = 188, cx = 200, cy = 206): Layer => ({ z: 0, blur: 14, svg: S(`<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r}" fill="#2a0508" opacity=".42"/>`) });

/** จานกลม (มีความหนาขอบ) */
const plate = (r = 172): Layer[] => {
  const L: Layer[] = [shadow(r + 14)];
  for (let i = 0; i < 4; i++) {
    L.push({ z: 1 + i * 1.8, svg: S(`<circle cx="200" cy="200" r="${r - i * 2}" fill="${mix("#b5aa92", "#e6dfcf", i / 3)}"/>`) });
  }
  L.push({
    z: 8.5,
    svg: S(`<circle cx="200" cy="200" r="${r - 6}" fill="#fff" stroke="#d9d0bd" stroke-width="2"/>
<circle cx="200" cy="200" r="${(r - 6) * 0.74}" fill="#f4efe4" stroke="#e2d9c6" stroke-width="2.5"/>
<path d="M${200 - (r - 18)} 188A${r - 18} ${r - 18} 0 0 1 188 ${200 - (r - 18)}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".95"/>`),
  });
  return L;
};

const riceDome = (cx: number, cy: number, rx: number, ry: number, seed: number, z0 = 10): Layer[] =>
  dome({
    cx, cy, rx, ry, seed, n: 10, z0, dz: 3.4, lo: "#d6cdb8", hi: "#ffffff", profile: round(0.42),
    detail: (i, n, s, r) => (i >= n - 4 ? speckles(r, 20 + i, cx, cy, rx * s * 0.82, ry * s * 0.82, grain) : ""),
  });

const slice = (cx: number, cy: number, kind: "cuke" | "tom", z = 10): Layer[] => {
  const outer = kind === "cuke" ? "#3d8a22" : "#b5201b";
  const inner = kind === "cuke" ? "#e6f6c4" : "#ff7a66";
  const seeds = kind === "cuke" ? "#cfe89b" : "#ffd0a8";
  return [
    { z, svg: S(`<circle cx="${cx}" cy="${cy}" r="25" fill="${mix(outer, "#000000", 0.35)}"/>`) },
    {
      z: z + 3,
      svg: S(`<circle cx="${cx}" cy="${cy}" r="25" fill="${outer}"/><circle cx="${cx}" cy="${cy}" r="18.5" fill="${inner}"/>
<g fill="${seeds}"><ellipse cx="${cx - 7}" cy="${cy - 2}" rx="3" ry="1.6"/><ellipse cx="${cx + 7}" cy="${cy - 4}" rx="3" ry="1.6"/><ellipse cx="${cx}" cy="${cy + 7}" rx="3" ry="1.6"/><ellipse cx="${cx + 2}" cy="${cy - 9}" rx="2.4" ry="1.3"/></g>`),
    },
  ];
};

const leafTop = (x: number, y: number, a: number, s = 1): string =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 0C8 -20 30 -22 42 -5C30 14 8 16 0 0Z" fill="#2f9a3d" stroke="#1d6b27" stroke-width="1.5" stroke-linejoin="round"/><path d="M2 -1L38 -5" stroke="#9fe19a" stroke-width="2" stroke-linecap="round"/><path d="M14 -3l8 -9M24 -5l6 8" stroke="#9fe19a" stroke-width="1.3" stroke-linecap="round" opacity=".85"/></g>`;

const chiliTop = (x: number, y: number, a: number, len = 46): string =>
  `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0C${len * 0.4} -10 ${len * 0.85} -7 ${len} 5C${len * 0.8} 0 ${len * 0.4} 7 0 8Z" fill="#d7261e" stroke="#a0150f" stroke-width="1.5" stroke-linejoin="round"/><path d="M3 1C${len * 0.4} -5 ${len * 0.7} -3 ${len * 0.85} 1" fill="none" stroke="#ff8a76" stroke-width="2.4" stroke-linecap="round"/><path d="M0 0l-7 -5" stroke="#2f8f3a" stroke-width="4" stroke-linecap="round"/></g>`;

/** ไข่ดาว: ไข่ขาวเรียบ + ไข่แดงนูน */
function friedEgg(cx: number, cy: number, rw: number, rh: number, yolkR: number, seed: number, z0: number): Layer[] {
  const wh = [0, 1].map((i) => {
    const d = blob(cx, cy, rw - i * 3, rh - i * 3, rng(seed), 10, 0.14);
    return { z: z0 + i * 2, svg: S(`<path d="${d}" fill="${i ? "#ffffff" : "#e6c27a"}" stroke="${i ? "#f1e2b4" : "#b8873a"}" stroke-width="2"/>`) };
  });
  const yolk = dome({
    cx: cx - 6, cy: cy - 4, rx: yolkR, ry: yolkR, seed: seed + 2, n: 7, z0: z0 + 4, dz: 3.2, lo: "#e57a05", hi: "#ffd23a", profile: round(0.2), sides: 12, jit: 0.02,
    detail: (i, n) => (i === n - 1 ? `<ellipse cx="${cx - 12}" cy="${cy - 11}" rx="${yolkR * 0.26}" ry="${yolkR * 0.14}" fill="#fff" opacity=".85" transform="rotate(-30 ${cx - 12} ${cy - 11})"/>` : ""),
  });
  return [...wh, ...yolk];
}

/** ก้อนทอดกรอบ (ไก่ ฯลฯ) */
const crispyPiece = (cx: number, cy: number, rx: number, ry: number, seed: number, rot: number, z0 = 10): Layer[] =>
  dome({
    cx, cy, rx, ry, seed, n: 8, z0, dz: 4, lo: "#8d4512", hi: "#f2b552", rot, shrink: 0.42, jit: 0.1, sides: 12,
    detail: (i, n, s, r) =>
      i >= n - 3
        ? dots(r, 24, cx, cy, rx * s * 0.8, ry * s * 0.8, "#ffd98a", "#7a3a10", 2, 5)
        : "",
  });

/* ---------- เมนู ---------- */

/* ---------- เมนูที่แยกชิ้นส่วนได้ (ใช้ใน exploded view) ---------- */
const top1 = (cx: number, cy: number, rot: number) => (r: Rnd) =>
  `<g transform="rotate(${rot} ${cx} ${cy})">${dots(r, 22, cx, cy, 46, 14, "#ffd98a", "#7a3a10", 1.6, 4.2)}<path d="M${cx - 44} ${cy - 10}Q${cx} ${cy - 22} ${cx + 44} ${cy - 10}" fill="none" stroke="#fff3c4" stroke-width="4" stroke-linecap="round" opacity=".6"/></g>`;

const strands = (n: number, R: number, seed: number, cols: string[]): string => {
  const q = rng(seed);
  let o = "";
  for (let i = 0; i < n; i++) {
    const [x, y] = inEllipse(q, 200, 205, R, R * 0.92);
    const a = q() * Math.PI * 2, l = 70 + q() * 60;
    const dx = Math.cos(a) * l, dy = Math.sin(a) * l;
    o += `<path d="M${f(x - dx / 2)} ${f(y - dy / 2)}c${f(dx * 0.2 - dy * 0.35)} ${f(dy * 0.2 + dx * 0.35)} ${f(dx * 0.7 + dy * 0.3)} ${f(dy * 0.7 - dx * 0.3)} ${f(dx)} ${f(dy)}" fill="none" stroke="${cols[i % cols.length]}" stroke-width="${f(7 + q() * 3)}" stroke-linecap="round"/>`;
  }
  return o;
};

const PLATE: Part = { name: "จานเปล่า", note: "จานเซรามิกใบโปรด ร้อนๆ พร้อมเสิร์ฟ", layers: [] };

const PARTS: Partial<Record<ArtKey, () => Part[]>> = {
  "omelet-rice": () => [
    { ...PLATE, layers: plate() },
    { name: "ข้าวสวยร้อนๆ", note: "ข้าวหอมมะลิหุงใหม่ทุกรอบ ปั้นเป็นก้อนกลมๆ", layers: riceDome(135, 190, 90, 82, 5) },
    {
      name: "ไข่เจียวหมูสับ",
      note: "ตีไข่ฟูๆ ผสมหมูสับ ทอดน้ำมันร้อนจัดจนพองกรอบ",
      layers: dome({
        cx: 218, cy: 208, rx: 124, ry: 84, seed: 11, n: 12, z0: 10, dz: 3.8, lo: "#c97a10", hi: "#ffdf70", rot: -12, shrink: 0.5, jit: 0.07, sides: 12,
        detail: (i, n, s, r) => (i >= n - 4 ? dots(r, 22, 218, 208, 112 * s, 74 * s, "#fff6c9", "#b8691a", 1.8, 4.6) : ""),
      }),
    },
    { name: "มะเขือเทศ & แตงกวา", note: "ผักสดข้างจาน ตัดเลี่ยนให้กินได้เพลิน", layers: [...slice(98, 306, "tom"), ...slice(318, 296, "cuke")] },
  ],

  "fried-pork": () => [
    { ...PLATE, layers: plate() },
    { name: "ข้าวสวยร้อนๆ", note: "ข้าวหอมมะลิหุงใหม่ทุกรอบ", layers: riceDome(128, 168, 80, 72, 7) },
    {
      name: "หมูทอดกรอบ",
      note: "หมูหมักสูตรเฉพาะ ทอดจนกรอบนอกนุ่มใน",
      layers: [
        ...slab(258, 168, 128, 52, -16, 21, 10, 6, 4.6, "#8d4512", "#e6a847", top1(258, 168, -16)),
        ...slab(240, 232, 128, 52, 6, 22, 10, 6, 4.6, "#8d4512", "#e6a847", top1(240, 232, 6)),
        ...slab(290, 292, 112, 46, -4, 23, 10, 6, 4.6, "#8d4512", "#e6a847", top1(290, 292, -4)),
      ],
    },
    { name: "ผักข้างจาน", note: "แตงกวาและมะเขือเทศสดๆ", layers: [...slice(100, 300, "cuke"), ...slice(150, 328, "tom")] },
  ],

  "fried-chicken": () => [
    { ...PLATE, layers: plate() },
    { name: "ข้าวสวยร้อนๆ", note: "ข้าวหอมมะลิหุงใหม่ทุกรอบ", layers: riceDome(112, 160, 72, 66, 9) },
    {
      name: "ไก่ทอดกรอบ",
      note: "เนื้อไก่หมักสูตรเฉพาะ เคลือบแป้งกรอบฟู",
      layers: [
        ...crispyPiece(246, 150, 74, 50, 31, -18),
        ...crispyPiece(214, 252, 72, 50, 33, 14),
        { z: 12, svg: S(`<g transform="rotate(14 214 252)"><rect x="272" y="244" width="62" height="16" rx="8" fill="#f1ead8" stroke="#cfc3a8" stroke-width="2"/><circle cx="338" cy="242" r="11" fill="#f1ead8" stroke="#cfc3a8" stroke-width="2"/><circle cx="338" cy="262" r="11" fill="#f1ead8" stroke="#cfc3a8" stroke-width="2"/></g>`) },
        { z: 16, svg: S(`<g transform="rotate(14 214 252)"><rect x="276" y="246" width="40" height="5" rx="2.5" fill="#fff" opacity=".8"/></g>`) },
      ],
    },
    { name: "ผักข้างจาน", note: "แตงกวาและมะเขือเทศสดๆ", layers: [...slice(318, 150, "cuke"), ...slice(120, 312, "tom")] },
  ],

  "basil-pork": () => {
    const pile = dome({
      cx: 262, cy: 244, rx: 100, ry: 74, seed: 41, n: 10, z0: 10, dz: 4, lo: "#3a1c0c", hi: "#8c4a26", shrink: 0.5, jit: 0.1, sides: 12,
      detail: (i, n, s, r) =>
        i >= n - 4
          ? speckles(r, 30, 262, 244, 92 * s * 0.8, 66 * s * 0.8, (x, y, q) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(3 + q() * 4)}" ry="${f(2 + q() * 3)}" transform="rotate(${f(q() * 180)} ${f(x)} ${f(y)})" fill="${["#a8602f", "#8c4a26", "#c07840"][Math.floor(q() * 3)]}"/>`)
          : "",
    });
    const top = 10 + 9 * 4 + 4;
    return [
      { ...PLATE, layers: plate() },
      { name: "ข้าวสวยร้อนๆ", note: "ข้าวหอมมะลิหุงใหม่ทุกรอบ", layers: riceDome(118, 190, 78, 72, 3) },
      { name: "หมูผัดซอส", note: "ผัดไฟแรงจนหอมกระทะ ซอสเข้าเนื้อ", layers: pile },
      {
        name: "ใบกะเพรา & พริก",
        note: "กะเพราสดโรยหน้า พริกสด หอมฉุนถึงใจ",
        layers: [{ z: top, svg: S(`${leafTop(230, 232, -30, 1.2)}${leafTop(284, 214, 25, 1.1)}${leafTop(300, 258, 70, 1)}${leafTop(246, 270, 150, 0.95)}${chiliTop(222, 250, 8, 40)}${chiliTop(300, 226, -35, 36)}`) }],
      },
      { name: "ไข่ดาว", note: "ไข่ดาวกรอบขอบ ไข่แดงเยิ้มๆ", layers: friedEgg(268, 112, 62, 44, 22, 61, 10) },
    ];
  },

  mama: () => {
    const cols = ["#e8a838", "#d98f22", "#f2bb52", "#c97a18"];
    return [
      { ...PLATE, layers: plate() },
      {
        name: "เส้นมาม่าผัด",
        note: "ผัดไฟแรง เส้นนุ่มเคลือบซอสทั่วเส้น",
        layers: [
          ...dome({ cx: 200, cy: 205, rx: 134, ry: 124, seed: 77, n: 6, z0: 10, dz: 4, lo: "#a8650f", hi: "#d98f22", shrink: 0.18, jit: 0.07, sides: 14 }),
          { z: 36, svg: S(strands(26, 104, 1, cols)) },
          { z: 46, svg: S(strands(22, 84, 2, cols)) },
          { z: 56, svg: S(strands(18, 62, 3, cols) + dots(rng(5), 10, 200, 205, 50, 46, "#fff1b8", "#b8691a", 1.5, 3)) },
        ],
      },
      {
        name: "เครื่อง & ผัก",
        note: "ต้นหอม เนื้อสัตว์ชิ้นพอดีคำ พริกสด",
        layers: [
          {
            z: 66,
            svg: S(
              speckles(rng(9), 14, 200, 205, 70, 66, (x, y, q) => `<g><circle cx="${f(x)}" cy="${f(y)}" r="${f(6 + q() * 2)}" fill="none" stroke="#3f9d3a" stroke-width="3.6"/><circle cx="${f(x)}" cy="${f(y)}" r="2.2" fill="#bfe58a"/></g>`) +
                speckles(rng(10), 8, 200, 205, 66, 62, (x, y, q) => `<rect x="${f(x)}" y="${f(y)}" width="${f(12 + q() * 6)}" height="${f(8 + q() * 4)}" rx="3.5" transform="rotate(${f(q() * 90)} ${f(x)} ${f(y)})" fill="#8a4a26" stroke="#5a2e17" stroke-width="1.2"/>`) +
                chiliTop(210, 190, -20, 40),
            ),
          },
        ],
      },
    ];
  },
};

const flat = (k: ArtKey): Layer[] => (PARTS[k] ? PARTS[k]!().flatMap((p) => p.layers) : []);

/** ชิ้นส่วนของเมนู (เรียงจากล่างขึ้นบน) สำหรับ exploded view — undefined ถ้าไม่รองรับ */
export function parts(key: ArtKey): Part[] | undefined {
  return PARTS[key]?.();
}

const BUILD: Record<ArtKey, () => Layer[]> = {
  "omelet-rice": () => flat("omelet-rice"),
  "fried-pork": () => flat("fried-pork"),
  "fried-chicken": () => flat("fried-chicken"),
  "basil-pork": () => flat("basil-pork"),
  mama: () => flat("mama"),
  "extra-rice": () => {
    const wall: Layer[] = [shadow(150)];
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      wall.push({ z: 1 + i * 3.4, svg: S(`<circle cx="200" cy="200" r="${f(96 + t * 30)}" fill="${mix("#2f6f90", "#9ed4ee", t)}" stroke="${mix("#2f6f90", "#000000", 0.2)}" stroke-width="1.5"/>`) });
    }
    wall.push({ z: 36, svg: S(`<circle cx="200" cy="200" r="126" fill="#b9e3f6" stroke="#6cb4d8" stroke-width="3"/><circle cx="200" cy="200" r="112" fill="#2f6683"/><path d="M100 150A112 112 0 0 1 150 100" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>`) });
    return [...wall, ...riceDome(200, 200, 112, 112, 14, 37)];
  },

  omelet: () => [
    ...plate(),
    ...dome({
      cx: 200, cy: 206, rx: 142, ry: 92, seed: 52, n: 11, z0: 10, dz: 3.8, lo: "#c97a10", hi: "#ffdf70", rot: -6, shrink: 0.5, jit: 0.06, sides: 12,
      detail: (i, n, s, r) => (i >= n - 4 ? dots(r, 26, 200, 206, 126 * s, 80 * s, "#fff6c9", "#b8691a", 1.8, 4.8) : ""),
    }),
    { z: 56, svg: S(chiliTop(250, 300, -10, 34) + leafTop(120, 120, -40, 0.8)) },
  ],

  "fried-egg": () => [...plate(), ...friedEgg(196, 206, 132, 90, 40, 63, 10)],

  "creamy-egg": () => {
    const L: Layer[] = [
      ...plate(),
      ...dome({ cx: 200, cy: 206, rx: 136, ry: 90, seed: 88, n: 3, z0: 10, dz: 3, lo: "#c28f10", hi: "#e8b829", shrink: 0.06, jit: 0.07, sides: 12 }),
    ];
    const r = rng(33);
    for (let i = 0; i < 12; i++) {
      const [x, y] = inEllipse(r, 200, 206, 88, 54);
      L.push(
        ...dome({ cx: x, cy: y, rx: 34 + r() * 18, ry: 24 + r() * 14, seed: 200 + i, n: 4, z0: 18 + (i % 3) * 3, dz: 4, lo: "#e6b422", hi: "#fff07a", shrink: 0.4, jit: 0.16, sides: 9 }),
      );
    }
    L.push({
      z: 46,
      svg: S(speckles(rng(8), 16, 200, 206, 100, 62, (x, y, q) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(3 + q() * 2)}" ry="${f(2 + q())}" transform="rotate(${f(q() * 180)} ${f(x)} ${f(y)})" fill="#3f9d3a"/>`)),
    });
    return L;
  },

  fries: () => {
    const L: Layer[] = [shadow(160)];
    for (let i = 0; i < 5; i++) {
      const c = mix("#8a0c14", "#e3262f", i / 4);
      L.push({ z: 1 + i * 3.4, svg: S(`<rect x="82" y="82" width="236" height="236" rx="26" fill="${c}" stroke="${mix(c, "#000000", 0.3)}" stroke-width="1.5"/>`) });
    }
    L.push({ z: 20, svg: S(`<rect x="78" y="78" width="244" height="244" rx="28" fill="#e3262f" stroke="#7d0a12" stroke-width="2.5"/><rect x="96" y="96" width="208" height="208" rx="18" fill="#5c060c"/>`) });
    const colors = ["#ffd45a", "#f6b91e", "#ffe27f", "#e9a512"];
    const tier = (seed: number, count: number, z: number): Layer => {
      const q = rng(seed);
      let o = "";
      for (let i = 0; i < count; i++) {
        const x = 108 + q() * 168, y = 108 + q() * 168, a = q() * 90;
        const c = colors[i % 4];
        o += `<g transform="rotate(${f(a)} ${f(x)} ${f(y)})"><rect x="${f(x)}" y="${f(y)}" width="15" height="15" rx="3" fill="${c}" stroke="#c88a0d" stroke-width="1.4"/><rect x="${f(x + 3)}" y="${f(y + 3)}" width="5" height="5" rx="1.5" fill="#fff6c4" opacity=".75"/></g>`;
      }
      return { z, svg: S(o) };
    };
    L.push(tier(1, 30, 26), tier(2, 26, 38), tier(3, 22, 50), tier(4, 16, 62), tier(5, 10, 72));
    // แท่งที่นอนทแยง
    L.push({
      z: 80,
      svg: S(`<g transform="rotate(-24 200 190)"><rect x="140" y="182" width="120" height="15" rx="4" fill="#ffd45a" stroke="#c88a0d" stroke-width="1.4"/><rect x="144" y="185" width="100" height="4" rx="2" fill="#fff6c4" opacity=".7"/></g><g transform="rotate(38 210 220)"><rect x="150" y="214" width="110" height="15" rx="4" fill="#f6b91e" stroke="#c88a0d" stroke-width="1.4"/></g>`),
    });
    return L;
  },

  meatball: () => {
    const ball = (cx: number, cy: number, r: number, seed: number): Layer[] =>
      dome({
        cx, cy, rx: r, ry: r, seed, n: 10, z0: 16, dz: 4.4, lo: "#6e330e", hi: "#f2b552", profile: round(0.18), sides: 14, jit: 0.025,
        detail: (i, n, s, q) => (i >= n - 4 ? dots(q, 12, cx, cy, r * s * 0.8, r * s * 0.8, "#ffd98a", "#7a3a10", 1.6, 3.6) : ""),
      });
    return [
      ...plate(),
      { z: 12, svg: S(`<g transform="rotate(-38 200 200)"><rect x="34" y="194" width="320" height="12" rx="6" fill="#d9b06a" stroke="#a8742c" stroke-width="1.6"/><path d="M354 194l24 6l-24 6Z" fill="#d9b06a" stroke="#a8742c" stroke-width="1.4"/></g>`) },
      ...ball(122, 276, 44, 5),
      ...ball(200, 200, 47, 6),
      ...ball(280, 124, 44, 7),
      { z: 62, svg: S(`<g fill="none" stroke="#c8141e" stroke-width="7" stroke-linecap="round" opacity=".9"><path d="M104 262c14 -10 30 -9 38 5"/><path d="M180 186c14 -10 32 -9 40 6"/><path d="M262 110c14 -10 30 -9 38 5"/></g>`) },
      // ถ้วยน้ำจิ้ม
      { z: 10, svg: S(`<circle cx="318" cy="304" r="44" fill="#fff" stroke="#d9d0bd" stroke-width="2"/><circle cx="318" cy="304" r="33" fill="#c8141e"/><ellipse cx="308" cy="294" rx="14" ry="5" fill="#ff8a76" opacity=".7"/>`) },
    ];
  },

  "chicken-skin": () => {
    const L: Layer[] = [shadow(166)];
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      L.push({ z: 1 + i * 3.2, svg: S(`<circle cx="200" cy="200" r="${f(120 + t * 34)}" fill="${mix("#8a6428", "#e8cf94", t)}" stroke="${mix("#8a6428", "#000000", 0.2)}" stroke-width="1.5"/>`) });
    }
    L.push({ z: 28, svg: S(`<circle cx="200" cy="200" r="156" fill="#f2dfae" stroke="#c9a65a" stroke-width="3"/><circle cx="200" cy="200" r="136" fill="#7a5a22"/>`) });
    const tier = (seed: number, count: number, R: number, z: number): Layer => {
      const q = rng(seed);
      let o = "";
      for (let i = 0; i < count; i++) {
        const [x, y] = inEllipse(q, 200, 200, R, R);
        const a = q() * 360, l = 54 + q() * 40;
        const p = `M${f(-l / 2)} 0c${f(l * 0.2)} -26 ${f(l * 0.4)} 26 ${f(l * 0.5)} 0s${f(l * 0.3)} -24 ${f(l * 0.5)} 5`;
        o += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="${p}" fill="none" stroke="#8d4512" stroke-width="21" stroke-linecap="round"/><path d="${p}" fill="none" stroke="#e39a2a" stroke-width="15" stroke-linecap="round"/><path d="${p}" fill="none" stroke="#ffd47a" stroke-width="4.5" stroke-linecap="round" opacity=".85" transform="translate(-1 -3)"/></g>`;
      }
      return { z, svg: S(o) };
    };
    L.push(tier(1, 14, 104, 34), tier(2, 12, 90, 46), tier(3, 10, 74, 58), tier(4, 8, 56, 70), tier(5, 5, 34, 82));
    return L;
  },
};

const cache = new Map<ArtKey, Layer[]>();

/** รายการ layer ของเมนู (เรียงจากล่างขึ้นบน) */
export function layers(key: ArtKey): Layer[] {
  let l = cache.get(key);
  if (!l) {
    l = BUILD[key]().sort((a, b) => a.z - b.z);
    cache.set(key, l);
  }
  return l;
}
