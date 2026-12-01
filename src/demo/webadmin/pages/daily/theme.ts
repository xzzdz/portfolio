// สีของมุมมองรายวัน V2 — ค่าเดียวกับ ss_style_theme.dart ของระบบจริง
//   indigo = SS / ปุ่มหลัก / วันที่เลือก · เขียว = ว่าง · สถานะสัญญา = DvStatusColor
//   ช่อง/แถบที่มีคนใช้ = สีสถานะแบบอ่อน (soft) · เหลือง = โควตา/เตือน · แดงเข้ม = ทำไม่ได้

import type { AreaStatus } from "../../../data/types";

export const ss = {
  page: "#F7F8F6",
  card: "#FFFFFF",
  panel: "#F4F5F2",
  line: "#DDE1DA",
  ink: "#1F2420",
  /** ข้อความรอง (คอนทราสต์ ~7:1 บนขาว) */
  muted: "#545A52",
  accent: "#4F46E5",
  accentText: "#3730A3",
  accentSoft: "#E8EAFF",
  free: "#6FBF6B",
  freeSoft: "#EDF7EA",
  freeText: "#2F7D32",
  held: "#E9ECE6",
  heldLine: "#C9CFC4",
  freeCellDim: "#F6FBF5",
  freeLineDim: "#B7DDB4",
  freeTextDim: "#4E8A50",
  warn: "#8A5A00",
  warnSoft: "#FFF1D2",
  warnBar: "#E49E22",
  bad: "#B42318",
  badSoft: "#FDE8E6",
  today: "#185B37",
  weekend: "#F3ECDF",
  weekendSoft: "#FBF7EF",
  weekendHead: "#F7F1E5",
  weekendText: "#7A5524",
} as const;

/** สีของสถานะ : พื้น / สีเน้น / ตัวหนังสือ / หัวรายการ (ตัวหนังสือขาวบนสีนี้) */
export const statusColor: Record<AreaStatus, { bg: string; border: string; fg: string; head: string }> = {
  active: { bg: "#F9D2D2", border: "#E5484D", fg: "#B42318", head: "#DC2626" },
  nearExpire: { bg: "#FDDCAB", border: "#F59E0B", fg: "#92400E", head: "#C2410C" },
  expired: { bg: "#E1E4E9", border: "#9CA3AF", fg: "#4B5563", head: "#6B7280" },
  quote: { bg: "#D2E3FC", border: "#3B82F6", fg: "#1D4ED8", head: "#2563EB" },
  quoteDeposit: { bg: "#E6D5FB", border: "#A855F7", fg: "#7E22CE", head: "#9333EA" },
  vacant: { bg: "#E4F2E0", border: "#6FBF6B", fg: "#2F7D32", head: "#15803D" },
};

/** ผสมสี a → b ที่สัดส่วน t (Color.lerp) */
export function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

const W = "#FFFFFF";

/** สีสถานะแบบอ่อน : พื้นช่อง / เส้นขอบ / ช่องเล็กในรายการ */
export const soft = {
  bg: (s: AreaStatus) => mix(W, statusColor[s].bg, 0.55),
  line: (s: AreaStatus) => mix(W, statusColor[s].border, 0.45),
  dot: (s: AreaStatus) => mix(W, statusColor[s].border, 0.55),
};

/** ลำดับสถานะในคำอธิบายสี / ช่องเล็กรายเดือน */
export const STATUS_ORDER: AreaStatus[] = ["active", "nearExpire", "expired", "quote", "quoteDeposit"];

/** ลายทแยง (ตลาดไม่เปิด) — เส้นทุก 8px */
export const hatch = { backgroundImage: `repeating-linear-gradient(135deg, ${ss.heldLine} 0 1px, transparent 1px 8px)` };

/** ระยะเวลาเคลื่อนไหว (ss_motion.dart) */
export const motion = { fast: 160, base: 220, slide: 260 };
