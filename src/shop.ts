/**
 * ข้อมูลร้าน — แก้ไฟล์นี้ไฟล์เดียว ที่อื่นดึงไปใช้เอง
 * ช่องไหนเว้นว่าง ("") หรือ null เว็บจะซ่อน/แสดงแบบปิดใช้งานให้เอง (ไม่แสดงข้อมูลปลอม)
 */
export interface Shop {
  name: string;
  tagline: string;
  phone: string; // เช่น "0812345678"
  lineId: string; // เช่น "@myshop"
  facebook: string; // URL
  instagram: string; // URL
  address: string;
  mapQuery: string; // ชื่อร้าน/ที่อยู่ สำหรับ Google Maps เช่น "ร้านเรา เชียงใหม่"
  siteUrl: string; // โดเมนจริง สำหรับ OG/SEO เช่น "https://myshop.com"
  /** เวลาเปิด-ปิด "HH:MM" 24 ชม. index 0=อาทิตย์ … 6=เสาร์, null = หยุด */
  hours: ({ open: string; close: string } | null)[];
}

export const SHOP: Shop = {
  name: "ร้านเรา",
  tagline: "ข้าวจานเด็ด ผัดมาม่า ของทอดกรอบ ปรุงสดทุกออเดอร์",
  phone: "",
  lineId: "",
  facebook: "",
  instagram: "",
  address: "",
  mapQuery: "",
  siteUrl: "",
  hours: Array.from({ length: 7 }, () => null), // ใส่เวลาจริง เช่น { open: "10:00", close: "20:00" }
};

const DAYS = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
const mins = (s: string): number => +s.slice(0, 2) * 60 + +s.slice(3, 5);

/** เวลาปัจจุบันตามเขตเวลาไทย */
function bangkokNow(): { day: number; min: number } {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Bangkok", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const get = (t: string): string => p.find((x) => x.type === t)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, min: (+get("hour") % 24) * 60 + +get("minute") };
}

export const hoursConfigured = (): boolean => SHOP.hours.some((h) => h);

export function openStatus(): { open: boolean; text: string } | null {
  if (!hoursConfigured()) return null;
  const { day, min } = bangkokNow();
  const t = SHOP.hours[day];
  if (t && min >= mins(t.open) && min < mins(t.close)) return { open: true, text: `เปิดอยู่ • ปิด ${t.close} น.` };
  if (t && min < mins(t.open)) return { open: false, text: `ปิดอยู่ • เปิด ${t.open} น.` };
  for (let i = 1; i <= 7; i++) {
    const n = SHOP.hours[(day + i) % 7];
    if (n) return { open: false, text: `ปิดอยู่ • เปิด${i === 1 ? "พรุ่งนี้" : "วัน" + DAYS[(day + i) % 7]} ${n.open} น.` };
  }
  return { open: false, text: "ปิดอยู่" };
}

export const hoursRows = (): string[] => SHOP.hours.map((h, i) => `${DAYS[i]} ${h ? `${h.open}–${h.close} น.` : "หยุด"}`);

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** ใส่ข้อมูลร้านลงหน้าเว็บ */
export function initShop(): void {
  const q = (s: string): HTMLElement | null => document.querySelector<HTMLElement>(s);
  const tel = SHOP.phone.replace(/\D/g, "");
  const line = SHOP.lineId ? `https://line.me/R/ti/p/${encodeURIComponent(SHOP.lineId)}` : "";
  const map = SHOP.mapQuery || SHOP.address;

  // ปุ่มติดต่อ
  const act = q("#contactActions");
  if (act) {
    const b = (href: string, label: string, cls: string, ext = false): string =>
      href
        ? `<a class="btn ${cls}" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${label}</a>`
        : `<span class="btn ${cls} off" aria-disabled="true" title="ร้านยังไม่ได้ใส่ข้อมูล">${label}</span>`;
    act.innerHTML =
      b(tel ? `tel:${tel}` : "", "📞 โทรสั่งเลย", "") +
      b(line, "💬 แอด LINE", "line", true) +
      b(map ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(map)}` : "", "📍 นำทาง", "ghost", true);
  }

  // แผนที่
  const mapEl = q("#shopMap");
  if (mapEl) {
    if (map) mapEl.innerHTML = `<iframe title="แผนที่ร้าน" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(map)}&output=embed"></iframe>`;
    else mapEl.innerHTML = `<div class="map-ph"><svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 14c-18 0-32 14-32 32 0 24 32 58 32 58s32-34 32-58c0-18-14-32-32-32z" fill="#c1121f"/><circle cx="60" cy="46" r="12" fill="#fff4df"/></svg><p>แผนที่ร้านจะแสดงตรงนี้<br><small>ใส่ mapQuery ใน src/shop.ts</small></p></div>`;
  }

  // ฟุตเตอร์
  const info = q("#footInfo");
  if (info) {
    info.innerHTML = [
      SHOP.address ? `<li>${esc(SHOP.address)}</li>` : "",
      tel ? `<li><a href="tel:${tel}">${esc(SHOP.phone)}</a></li>` : "",
      SHOP.lineId ? `<li>LINE: ${esc(SHOP.lineId)}</li>` : "",
    ].join("") || "<li>ข้อมูลติดต่อกำลังเตรียม</li>";
  }
  const hrs = q("#footHours");
  if (hrs) hrs.innerHTML = hoursConfigured() ? hoursRows().map((r) => `<li>${r}</li>`).join("") : "<li>เวลาเปิด-ปิดกำลังเตรียม</li>";
  const soc = q("#socials");
  if (soc) {
    const items: [string, string, string][] = [[SHOP.facebook, "Facebook", "f"], [SHOP.instagram, "Instagram", "ig"], [line, "LINE", "L"]];
    soc.innerHTML = items.filter((i) => i[0]).map((i) => `<a href="${esc(i[0])}" target="_blank" rel="noopener" aria-label="${i[1]}">${i[2]}</a>`).join("");
    if (!soc.innerHTML) soc.parentElement?.setAttribute("hidden", "");
  }

  // สถานะเปิด/ปิด
  const badge = q("#openBadge");
  const paint = (): void => {
    const s = openStatus();
    document.querySelectorAll<HTMLElement>(".open-badge").forEach((el) => {
      if (!s) return void (el.hidden = true);
      el.hidden = false;
      el.classList.toggle("is-open", s.open);
      el.textContent = s.text;
    });
  };
  if (badge || document.querySelector(".open-badge")) {
    paint();
    setInterval(paint, 60000);
  }

  // JSON-LD (สร้างจากข้อมูลจริงที่กรอกเท่านั้น)
  const ld: Record<string, unknown> = { "@context": "https://schema.org", "@type": "Restaurant", name: SHOP.name, description: SHOP.tagline, servesCuisine: "Thai" };
  if (tel) ld.telephone = SHOP.phone;
  if (SHOP.address) ld.address = SHOP.address;
  if (SHOP.siteUrl) ld.url = SHOP.siteUrl;
  const s = document.createElement("script");
  s.type = "application/ld+json";
  s.textContent = JSON.stringify(ld);
  document.head.appendChild(s);
}
