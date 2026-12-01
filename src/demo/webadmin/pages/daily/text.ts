// ข้อความของมุมมองรายวัน V2 — ประโยคไทยตรงกับระบบจริง (แปลอังกฤษผ่าน dict.ts)
// วันที่แบบไทย = พ.ศ. / อังกฤษ = ค.ศ. · สัปดาห์เริ่มวันอาทิตย์

import { parseISODate } from "@/lib/format";
import type { AreaStatus } from "../../../data/types";
import { statusLabelTh } from "../../../shared/status";
import { daysShown, isPartial, maskOfBooking, type Booking, type SpaceBadge } from "../../../sharedSpace";
import { useDemoIndex } from "../../../useIndex";
import { useAdmin } from "../../AdminContext";

const monthShortTh = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const monthShortEn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthFullTh = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
const monthFullEn = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** index = weekday − 1 (1 = จันทร์) */
const dayShortTh = ["จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส.", "อา."];
const dayShortEn = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const dayFullTh = ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"];
const dayFullEn = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
/** หัวช่องเล็กในรายการ */
const miniTh = ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"];
const miniEn = ["M", "T", "W", "T", "F", "S", "S"];

export function useSsText() {
  const { t, d, lang } = useAdmin();
  const idx = useDemoIndex();
  const th = lang === "th";
  const yearOf = (y: number) => (th ? y + 543 : y);
  const monShort = th ? monthShortTh : monthShortEn;

  const date = (iso: string, year = true) => {
    const p = parseISODate(iso);
    return `${p.getDate()} ${monShort[p.getMonth()]}${year ? ` ${yearOf(p.getFullYear())}` : ""}`;
  };
  /** 16–22 พ.ย. 2569 / 28 ธ.ค. 2569 – 3 ม.ค. 2570 */
  const range = (a: string, b: string, year = true) => {
    const pa = parseISODate(a);
    const pb = parseISODate(b);
    if (pa.getFullYear() !== pb.getFullYear()) return `${date(a, year)} – ${date(b, year)}`;
    if (pa.getMonth() !== pb.getMonth()) return `${date(a, false)} – ${date(b, year)}`;
    return `${pa.getDate()}–${pb.getDate()} ${monShort[pa.getMonth()]}${year ? ` ${yearOf(pa.getFullYear())}` : ""}`;
  };
  /** 31 ธ.ค. 69 (ปี 2 หลัก) */
  const yy = (iso: string) => {
    const p = parseISODate(iso);
    return `${p.getDate()} ${monShort[p.getMonth()]} ${yearOf(p.getFullYear()) % 100}`;
  };
  const monthTitle = (iso: string) => {
    const p = parseISODate(iso);
    return `${(th ? monthFullTh : monthFullEn)[p.getMonth()]} ${yearOf(p.getFullYear())}`;
  };
  const dayShort = (w: number) => (th ? dayShortTh : dayShortEn)[w - 1];
  const dayFull = (w: number) => (th ? dayFullTh : dayFullEn)[w - 1];
  const mini = (w: number) => (th ? miniTh : miniEn)[w - 1];
  const daysLabel = (mask: number) => (isPartial(mask) ? daysShown(mask).map(dayShort).join(" ") : t("ทุกวัน"));
  const status = (s: AreaStatus) => t(statusLabelTh[s]);
  const kindOf = (b: Booking) => (b.isQuote ? t("ใบเสนอราคา") : t("สัญญา"));
  const money = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  const shopOf = (b: Booking) => {
    const c = idx.customerById.get(b.customerId);
    return c ? d(c.shop) : "";
  };
  const tenantOf = (b: Booking) => {
    const c = idx.customerById.get(b.customerId);
    return c ? d(c.name) : "";
  };
  /** ชื่อร้าน ไม่มี = ชื่อผู้เช่า */
  const nameOf = (b: Booking) => shopOf(b) || tenantOf(b);

  const badge = (b: SpaceBadge) => (b.kind === "free" ? t("ว่าง") : b.kind === "closed" ? t("ปิด") : b.kind === "private" ? t("{n} สัญญา", { n: b.n }) : `SS ×${b.n}`);
  /** คำอธิบายป้ายพื้นที่ (tooltip หัวพื้นที่) */
  const badgeTip = (b: SpaceBadge) => {
    if (b.kind === "shared") return t("พื้นที่แชร์แล้ว (SS)\nมีผลพร้อมกัน {n} สัญญา · ใช้โควตา {n} พื้นที่\n\nเพิ่มสัญญาในวันที่ยังว่างได้เลย", { n: b.n });
    if (b.kind === "free" || b.kind === "closed") return badge(b);
    return t("พื้นที่ส่วนตัว (ยังไม่แชร์) · {badge}\n\nจะเพิ่มร้านอื่นในช่วงเดียวกัน ต้องเปิดแชร์พื้นที่ก่อน", { badge: badge(b) });
  };
  /** เช่าไม่ถึงสัปดาห์ (รายวัน) = วันที่ / ไม่งั้น "ขาย จ. อ. · ช่วงสัญญา" */
  const whenText = (b: Booking) => {
    const p = parseISODate(b.start);
    const days = Math.round((parseISODate(b.end).getTime() - p.getTime()) / 86_400_000);
    if (days >= 0 && days < 7) return days === 0 ? date(b.start, false) : range(b.start, b.end, false);
    return t("ขาย {days} · {range}", { days: daysLabel(maskOfBooking(b)), range: range(b.start, b.end) });
  };

  return { t, lang, th, date, range, yy, monthTitle, dayShort, dayFull, mini, daysLabel, status, kindOf, money, nameOf, shopOf, tenantOf, badge, badgeTip, whenText, yearOf, monShort };
}

export type SsText = ReturnType<typeof useSsText>;
