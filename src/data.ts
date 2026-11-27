import type { ArtKey } from "./art";

/* ------------------------------------------------------------------
 * ข้อมูลเมนู — แก้รายการอาหารที่นี่ที่เดียว
 *
 * ภาพอาหาร:
 *  - ตอนนี้ใช้ภาพวาดเวกเตอร์ (art.ts) และโมเดล 3 มิติหมุน 360° (art3d.ts) ผ่านช่อง art
 *  - เมื่อมีรูปถ่ายจริง:
 *      img:  "images/real/moo-tod.jpg"            → ใช้เป็นรูปปกในหน้าเว็บ
 *      spin: { dir: "images/real/moo-tod/", count: 24 } → ใช้ภาพหมุน 360° จริง
 *            (ถ่ายวนรอบจาน 24 รูป ตั้งชื่อ 01.jpg … 24.jpg ในโฟลเดอร์นั้น)
 *
 * ข้อมูลรายละเอียด (ส่วนประกอบ/สารก่อภูมิแพ้/เวลา) เป็นร่างตั้งต้น กรุณาแก้ให้ตรงกับสูตรของร้านจริง
 * ------------------------------------------------------------------ */
export type Category = "main" | "topping" | "snack";

export interface SpinSet {
  dir: string; // โฟลเดอร์ที่เก็บรูป ลงท้ายด้วย /
  count: number; // จำนวนรูปรอบจาน
  ext?: string; // นามสกุล (ค่าเริ่มต้น jpg)
}

export interface MenuItem {
  name: string;
  en: string;
  art: ArtKey;
  img?: string;
  spin?: SpinSet;
  blurb: string; // คำโปรยสั้น (การ์ด)
  desc: string; // คำอธิบายเต็ม (หน้ารายละเอียด)
  ingredients: string[];
  tags?: string[]; // ตัวเลือก เช่น ไก่/หมู
  spice: 0 | 1 | 2 | 3; // ระดับความเผ็ดมาตรฐาน
  time: string;
  allergens: string[];
  tip?: string;
  popular?: boolean;
}
export interface MenuSection {
  key: Category;
  title: string;
  items: MenuItem[];
}

export const MENU: MenuSection[] = [
  {
    key: "main",
    title: "เมนูหลัก",
    items: [
      {
        name: "ข้าวไข่เจียวหมูสับ", en: "Pork Omelet Rice", art: "omelet-rice", tags: ["อร่อย!"], popular: true,
        blurb: "ไข่เจียวฟูหอม ๆ สอดไส้หมูสับ ราดบนข้าวสวยร้อน ๆ",
        desc: "ไข่เจียวทอดไฟแรงจนฟูนุ่ม ขอบกรอบหอม สอดไส้หมูสับปรุงรสกลมกล่อม เสิร์ฟบนข้าวสวยร้อน ๆ พร้อมเครื่องเคียงสดใหม่",
        ingredients: ["ไข่ไก่", "หมูสับ", "ข้าวสวย", "น้ำปลา", "พริกไทย"],
        spice: 0, time: "ปรุงสด ราว 5–7 นาที", allergens: ["ไข่"],
        tip: "เพิ่มไข่ดาวหรือเพิ่มข้าวได้ในหมวดท็อปปิ้ง",
      },
      {
        name: "ข้าวหมูทอด", en: "Fried Pork Rice", art: "fried-pork", tags: ["ชิ้นพอดีคำ"], popular: true,
        blurb: "หมูทอดกรอบนอกนุ่มใน หั่นชิ้นพอดีคำ",
        desc: "หมูหมักกระเทียมพริกไทย ทอดจนเหลืองกรอบนอก นุ่มชุ่มฉ่ำด้านใน หั่นชิ้นพอดีคำ เสิร์ฟกับข้าวสวยและผักเคียง",
        ingredients: ["เนื้อหมู", "กระเทียม", "พริกไทย", "แป้งชุบทอด", "ข้าวสวย"],
        spice: 0, time: "ปรุงสด ราว 6–8 นาที", allergens: ["แป้งสาลี (แป้งชุบ)"],
        tip: "ทานคู่ไข่ดาวไข่แดงเยิ้ม เข้ากันที่สุด",
      },
      {
        name: "ข้าวไก่ทอด", en: "Fried Chicken Rice", art: "fried-chicken", tags: ["ไก่ไม่มีกระดูก", "น่องไก่"], popular: true,
        blurb: "ไก่ทอดเหลืองกรอบ เลือกได้ตามชอบ",
        desc: "ไก่ทอดเหลืองกรอบ เนื้อนุ่มชุ่มน้ำ เลือกได้ระหว่างไก่ไม่มีกระดูกหรือน่องไก่ เสิร์ฟพร้อมข้าวสวยร้อน ๆ",
        ingredients: ["เนื้อไก่ (ไม่มีกระดูก/น่อง)", "แป้งชุบทอด", "เครื่องเทศ", "ข้าวสวย"],
        spice: 0, time: "ปรุงสด ราว 7–9 นาที", allergens: ["แป้งสาลี (แป้งชุบ)"],
        tip: "เลือก “ไก่ไม่มีกระดูก” ถ้าอยากกินง่าย ไม่เลอะมือ",
      },
      {
        name: "ข้าวกะเพราหมูชิ้น", en: "Basil Pork Rice", art: "basil-pork", tags: ["หมูชิ้น", "หมูสับ"], popular: true,
        blurb: "กะเพราหอมฉุน เผ็ดจัดจ้าน ผัดไฟแรงทุกจาน",
        desc: "ผัดกะเพราไฟแรงจนหอมกลิ่นกระทะ ใบกะเพราสด พริกและกระเทียมทุบ เลือกหมูชิ้นหรือหมูสับ ราดบนข้าวสวยร้อน ๆ",
        ingredients: ["หมูชิ้น/หมูสับ", "ใบกะเพรา", "พริก", "กระเทียม", "ซอสปรุงรส", "ข้าวสวย"],
        spice: 3, time: "ปรุงสด ราว 5–6 นาที", allergens: ["ถั่วเหลือง", "หอย (ซอสหอยนางรม)"],
        tip: "บอกระดับความเผ็ดได้ตอนสั่ง ไม่เผ็ด/เผ็ดน้อย/เผ็ดมาก",
      },
      {
        name: "ผัดมาม่า", en: "Stir-fried Instant Noodles", art: "mama", tags: ["ไก่", "หมู"], popular: true,
        blurb: "เส้นมาม่าผัดเข้มข้น กลมกล่อมกับผักสด",
        desc: "เส้นมาม่าผัดไฟแรง เคลือบซอสเข้มข้นกลมกล่อม ใส่ผักสดและต้นหอม เลือกไก่หรือหมู",
        ingredients: ["บะหมี่กึ่งสำเร็จรูป", "ไก่/หมู", "ผักสด", "ต้นหอม", "ซอสปรุงรส"],
        spice: 1, time: "ปรุงสด ราว 4–5 นาที", allergens: ["แป้งสาลี (เส้น)", "ถั่วเหลือง"],
        tip: "ทานคู่ไข่ดาวหรือไข่ข้น อร่อยขึ้นอีกเท่าตัว",
      },
    ],
  },
  {
    key: "topping",
    title: "ท็อปปิ้ง",
    items: [
      {
        name: "เพิ่มข้าว", en: "Extra Rice", art: "extra-rice",
        blurb: "ข้าวสวยหอม ๆ เพิ่มความอิ่ม",
        desc: "ข้าวสวยร้อน ๆ หุงใหม่ เพิ่มความอิ่มให้ทุกเมนู",
        ingredients: ["ข้าวสวย"], spice: 0, time: "เสิร์ฟทันที", allergens: [],
      },
      {
        name: "ไข่เจียว", en: "Thai Omelet", art: "omelet",
        blurb: "ไข่เจียวฟูกรอบขอบ",
        desc: "ไข่เจียวทอดฟูกรอบขอบ นุ่มหอม เพิ่มได้กับทุกเมนู",
        ingredients: ["ไข่ไก่", "น้ำปลา", "น้ำมันพืช"], spice: 0, time: "ปรุงสด ราว 3–4 นาที", allergens: ["ไข่"],
      },
      {
        name: "ไข่ดาว", en: "Fried Egg", art: "fried-egg",
        blurb: "ไข่ดาวกรอบขอบ ไข่แดงเยิ้ม",
        desc: "ไข่ดาวทอดขอบกรอบ ไข่แดงเยิ้มพอดี เหมาะราดบนข้าวกะเพรา",
        ingredients: ["ไข่ไก่", "น้ำมันพืช"], spice: 0, time: "ปรุงสด ราว 2–3 นาที", allergens: ["ไข่"],
        tip: "แจ้งได้ถ้าชอบไข่แดงสุก",
      },
      {
        name: "ไข่ข้น", en: "Creamy Scrambled Egg", art: "creamy-egg",
        blurb: "ไข่ข้นนุ่มละมุน",
        desc: "ไข่ข้นนุ่มละมุน หอมเนย ไม่แห้ง โรยต้นหอมเล็กน้อย",
        ingredients: ["ไข่ไก่", "ต้นหอม", "เครื่องปรุง"], spice: 0, time: "ปรุงสด ราว 3 นาที", allergens: ["ไข่"],
      },
    ],
  },
  {
    key: "snack",
    title: "ทานเล่น",
    items: [
      {
        name: "เฟรนฟราย", en: "French Fries", art: "fries", popular: true,
        blurb: "มันฝรั่งทอดกรอบ ๆ ร้อน ๆ",
        desc: "มันฝรั่งแท่งทอดใหม่ กรอบนอกนุ่มใน โรยเกลือพอดี ร้อน ๆ ทุกกล่อง",
        ingredients: ["มันฝรั่ง", "เกลือ", "น้ำมันพืช"], spice: 0, time: "ปรุงสด ราว 4–5 นาที", allergens: [],
        tip: "ทานคู่ซอสมะเขือเทศหรือซอสพริก",
      },
      {
        name: "ลูกชิ้นทอด", en: "Fried Meatballs", art: "meatball", popular: true,
        blurb: "ลูกชิ้นทอดเสียบไม้ เคี้ยวเด้ง",
        desc: "ลูกชิ้นทอดเสียบไม้ ผิวกรอบ เนื้อเด้งหนึบ จิ้มน้ำจิ้มรสเด็ด",
        ingredients: ["ลูกชิ้น", "น้ำมันพืช", "น้ำจิ้ม"], spice: 1, time: "ปรุงสด ราว 3–4 นาที", allergens: ["ตรวจสอบสูตรลูกชิ้นกับร้าน"],
      },
      {
        name: "หนังไก่ทอด", en: "Crispy Chicken Skin", art: "chicken-skin",
        blurb: "หนังไก่ทอดกรอบ ๆ กินเพลินจนหมดถุง",
        desc: "หนังไก่ทอดกรอบฟู เคี้ยวเพลิน หอมมัน กินเล่นได้ทั้งวัน",
        ingredients: ["หนังไก่", "เกลือ", "น้ำมันพืช"], spice: 0, time: "ปรุงสด ราว 4–5 นาที", allergens: [],
      },
    ],
  },
];

export interface Dish extends MenuItem { category: Category }
export const DISHES: readonly Dish[] = MENU.flatMap((s) => s.items.map((i) => ({ ...i, category: s.key })));
export const CATEGORY_LABEL: Record<Category, string> = { main: "เมนูหลัก", topping: "ท็อปปิ้ง", snack: "ทานเล่น" };

export interface Feature { title: string; text: string; icon: string }
export const FEATURES: readonly Feature[] = [
  {
    title: "วัตถุดิบสดใหม่",
    text: "คัดเนื้อสัตว์ ไข่ และผักสดใหม่ทุกวัน",
    icon: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 38C10 20 22 10 40 8c0 18-10 30-26 30"/><path d="M10 38c6-10 14-16 22-20"/></svg>',
  },
  {
    title: "ปรุงสดทุกจาน",
    text: "ผัด ทอด ไฟแรง ร้อน ๆ ถึงมือคุณ",
    icon: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6c2 8 12 12 12 24a12 12 0 0 1-24 0c0-6 3-9 6-12 0 4 2 6 4 6 2-6 0-12 2-18z"/></svg>',
  },
  {
    title: "รสชาติจัดจ้าน",
    text: "เข้มข้น กลมกล่อม ติดใจทุกคำ",
    icon: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22h36a18 18 0 0 1-36 0z"/><path d="M16 12c0-3 3-3 3-6M24 12c0-3 3-3 3-6M32 12c0-3 3-3 3-6"/></svg>',
  },
  {
    title: "สั่งง่ายสะดวก",
    text: "แวะหน้าร้าน หรือสั่งผ่านแอปเดลิเวอรี่",
    icon: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="35" r="5"/><circle cx="36" cy="35" r="5"/><path d="M17 35h14l5-14h-8M28 21l-4-8h-6M10 22h10"/></svg>',
  },
];



/** รีวิวจากลูกค้าจริง — เว้นว่างไว้ ส่วนรีวิวจะถูกซ่อนเอง (อย่าใส่รีวิวปลอม) */
export interface Review { name: string; text: string; stars?: 1 | 2 | 3 | 4 | 5 }
export const REVIEWS: Review[] = [];
