// มุมมองรายวัน V2 "Shared Space" ของหน้าพื้นที่เช่า — ตรรกะล้วน ไม่มี UI
// พอร์ตจากระบบจริง (Flutter Web) lib/ChaoArea/Daily_View/v2 : ss_rules.dart / ss_overlap_rules.dart / ss_view_model.dart
//   เป้าหมาย : 1 พื้นที่ ใน 1 วัน มีได้ 1 สัญญา / หลายสัญญาใช้พื้นที่เดียวกันได้ถ้าวันในสัปดาห์ไม่ซ้ำ
//   weekday mask 7 บิต เรียงแบบ Carbon (อา. = บิต 0 .. ส. = บิต 6) ค่า 127 = ทุกวัน
//   active end   วันสุดท้ายที่ใช้พื้นที่ = min(end, cc_date − 1) — วัน CC คือวันแรกที่พื้นที่ว่าง
//   ทับกัน       พื้นที่เดียวกัน + ช่วง [start, active end] ทับกัน + maskA & maskB ≠ 0 (เฉพาะวันที่มีจริงในช่วงที่ทับ)
//   แชร์พื้นที่   การแชร์เป็นของ "พื้นที่" — มีสัญญาส่วนตัวที่ขายไม่ครบทุกวันอยู่ = วันที่เหลือยังเพิ่มสัญญาไม่ได้ (แม่กุญแจ)
// สัปดาห์เริ่มวันอาทิตย์แบบปฏิทินไทยทุกจุด / ข้อมูลยังใช้ 1 = จันทร์ … 7 = อาทิตย์

import { addDays, daysBetween, isoWeekday, parseISODate, toISODate } from "@/lib/format";
import type { L } from "@/lib/i18n";
import type { AreaStatus, Contract, DemoData, Market } from "./data/types";
import type { DemoIndex } from "./selectors";

// ─────────────────────────── สัญญาของพื้นที่ ───────────────────────────

/** สัญญา/ใบเสนอราคา 1 ใบบนพื้นที่ 1 พื้นที่ */
export type Booking = {
  /** id ของสัญญาใน store (สัญญาปัจจุบัน หรือประวัติ) */
  contractId: string;
  areaId: string;
  no: string;
  customerId: string;
  start: string;
  end: string;
  /** 1 = จันทร์ … 7 = อาทิตย์ — ว่าง = ทุกวัน */
  days: number[];
  shared: boolean;
  isQuote: boolean;
  /** ใบเสนอราคาที่รับมัดจำแล้ว */
  deposit: boolean;
  ccDate?: string;
  ccNote?: L;
  /** สัญญา/ใบเสนอราคาที่พื้นที่ผูกอยู่ตอนนี้ */
  current: boolean;
  /** สายต่อสัญญา : สัญญาแรกของสาย / ลำดับในสาย / ทั้งสายกี่ใบ / ใบที่ต่อมาจาก */
  chainKey: string;
  chainNo: number;
  chainCount: number;
  prevNo?: string;
};

/** สัญญาของทุกพื้นที่จาก store — สัญญาปัจจุบัน + ใบเสนอราคา + ประวัติ (สายต่อสัญญาคิดจาก prevId) */
export function buildBookings(data: Pick<DemoData, "contracts" | "pastContracts">, idx: Pick<DemoIndex, "contractByArea">) {
  const all = [...data.contracts, ...data.pastContracts];
  const byId = new Map(all.map((c) => [c.id, c]));
  const rootOf = (c: Contract) => {
    let cur = c;
    let depth = 1;
    const seen = new Set<string>();
    while (cur.prevId && byId.has(cur.prevId) && !seen.has(cur.prevId)) {
      seen.add(cur.prevId);
      cur = byId.get(cur.prevId)!;
      depth++;
    }
    return { root: cur.id, depth };
  };
  const chainLen = new Map<string, number>();
  const chainInfo = new Map<string, { root: string; depth: number }>();
  for (const c of all) {
    if (c.kind !== "contract") continue;
    const info = rootOf(c);
    chainInfo.set(c.id, info);
    chainLen.set(info.root, Math.max(chainLen.get(info.root) ?? 1, info.depth));
  }
  const past = new Set(data.pastContracts.map((c) => c.id));
  const byArea = new Map<string, Booking[]>();
  for (const c of all) {
    const chain = chainInfo.get(c.id) ?? { root: c.id, depth: 1 };
    for (const areaId of c.areaIds) {
      const list = byArea.get(areaId) ?? [];
      list.push({
        contractId: c.id,
        areaId,
        no: c.no,
        customerId: c.customerId,
        start: c.start,
        end: c.end,
        days: c.days ?? [],
        shared: !!c.shared,
        isQuote: c.kind !== "contract",
        deposit: c.kind === "quoteDeposit",
        ccDate: c.cancelDate,
        ccNote: c.cancelNote,
        current: !past.has(c.id) && idx.contractByArea.get(areaId)?.id === c.id,
        chainKey: chain.root,
        chainNo: chain.depth,
        chainCount: chainLen.get(chain.root) ?? 1,
        prevNo: c.prevId ? byId.get(c.prevId)?.no : undefined,
      });
      byArea.set(areaId, list);
    }
  }
  return byArea;
}

// ─────────────────────────── วันในสัปดาห์ (mask) ───────────────────────────

/** ทุกวัน (สัญญาปกติ) */
export const ALL_DAYS = 127;

/** บิตของวัน [weekday] (1 = จันทร์ … 7 = อาทิตย์) ตาม Carbon (อา. = บิต 0) */
export const ssBit = (weekday: number) => 1 << weekday % 7;

/** วันขาย 1..7 → mask (ว่าง / ครบ 7 วัน = 127) */
export function maskOf(days: Iterable<number>) {
  let m = 0;
  for (const d of days) m |= ssBit(d);
  return m === 0 ? ALL_DAYS : m;
}

export const maskOfBooking = (b: Booking) => maskOf(b.days);

/** mask → วัน 1..7 เรียง จ. → อา. (ลำดับของข้อมูล/ตรรกะ) */
export const daysOf = (mask: number) => [1, 2, 3, 4, 5, 6, 7].filter((d) => (mask & ssBit(d)) !== 0);

/** ลำดับวันบนจอทุกจุด : อาทิตย์ก่อนแบบปฏิทินไทย */
export const WEEK_ORDER = [7, 1, 2, 3, 4, 5, 6];

/** mask → วัน เรียงแบบบนจอ อา. → ส. */
export const daysShown = (mask: number) => WEEK_ORDER.filter((d) => (mask & ssBit(d)) !== 0);

export const bitCount = (mask: number) => daysOf(mask).length;

/** สัญญา SS = ไม่ได้ใช้ครบ 7 วัน */
export const isPartial = (mask: number) => (mask & ALL_DAYS) !== ALL_DAYS;

/** สัปดาห์ (อา. – ส.) ที่มีวัน [day] */
export function ssWeekOf(day: string): [string, string] {
  const s = addDays(day, -(isoWeekday(day) % 7));
  return [s, addDays(s, 6)];
}

/** OR บิตของทุกวันใน [from]..[to] — ยาว 7 วันขึ้นไป = 127 */
export function rangeMask(from: string, to: string) {
  const n = daysBetween(from, to) + 1;
  if (n <= 0) return 0;
  if (n >= 7) return ALL_DAYS;
  let m = 0;
  for (let i = 0; i < n; i++) m |= ssBit(isoWeekday(addDays(from, i)));
  return m;
}

export const firstOfMonth = (day: string) => `${day.slice(0, 7)}-01`;
export function lastOfMonth(day: string) {
  const d = parseISODate(day);
  return toISODate(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}
export function shiftMonth(month: string, n: number) {
  const d = parseISODate(month);
  return toISODate(new Date(d.getFullYear(), d.getMonth() + n, 1));
}
export const yearOf = (day: string) => Number(day.slice(0, 4));
export const isWeekend = (day: string) => isoWeekday(day) >= 6;

export function daysIn(from: string, to: string) {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

// ─────────────────────────── ช่วงที่สัญญาใช้พื้นที่ ───────────────────────────

/** วันสุดท้ายที่สัญญายังใช้พื้นที่ = min(end, cc_date − 1) */
export function activeEnd(b: Booking) {
  if (!b.ccDate) return b.end;
  const last = addDays(b.ccDate, -1);
  return last < b.end ? last : b.end;
}

/** สัญญานี้ถูก CC ก่อนครบสัญญา (มีช่วงที่ถูกตัดทิ้ง = เส้นประในมุมมองทั้งปี) */
export const cutByCc = (b: Booking) => !!b.ccDate && activeEnd(b) < b.end;

/** วันแรกที่พื้นที่ว่างหลัง CC (= cc_date) */
export const ccFreeFrom = (b: Booking) => (b.ccDate ? addDays(activeEnd(b), 1) : undefined);

/** ช่วงที่สัญญามีผล / null = ไม่เคยมีผล (CC ก่อนวันเริ่ม) */
export function activeRange(b: Booking): [string, string] | null {
  const e = activeEnd(b);
  return e < b.start ? null : [b.start, e];
}

/** สัญญามีผลในวัน [day] (ดูช่วงวันที่อย่างเดียว) — ใช้นับโควตา */
export function effectiveOn(b: Booking, day: string) {
  const r = activeRange(b);
  return !!r && day >= r[0] && day <= r[1];
}

/** สัญญาถือพื้นที่วัน [day] (มีผล + เป็นวันที่สัญญาเลือก) */
export const holdsOn = (b: Booking, day: string) => effectiveOn(b, day) && (maskOfBooking(b) & ssBit(isoWeekday(day))) !== 0;

// ─────────────────────────── แชร์พื้นที่ ───────────────────────────

/** สัญญาส่วนตัวที่ใช้ไม่ครบทุกวัน (พื้นที่ยังไม่แชร์ วันที่เหลือจึงยังเพิ่มสัญญาไม่ได้) */
export const isPrivatePartial = (b: Booking) => !b.isQuote && !b.shared && isPartial(maskOfBooking(b));

/** วัน [day] ว่างแต่พื้นที่ยังไม่แชร์ → สัญญาส่วนตัวที่ใช้พื้นที่อยู่ (ไม่ได้ขายวันนั้น) / [] = ไม่ติด */
export const privateLocks = (list: Booking[], day: string) => list.filter((b) => isPrivatePartial(b) && effectiveOn(b, day) && !holdsOn(b, day));

/** พื้นที่ยังไม่แชร์ในช่วง : สัญญาส่วนตัวที่ใช้อยู่ + วันในสัปดาห์ที่ติด */
export function privateIn(list: Booking[], from: string, to: string) {
  const out: { booking: Booking; mask: number }[] = [];
  for (const b of list) {
    if (!isPrivatePartial(b)) continue;
    const r = activeRange(b);
    if (!r || r[0] > to || r[1] < from) continue;
    const s = r[0] > from ? r[0] : from;
    const e = r[1] < to ? r[1] : to;
    const m = rangeMask(s, e) & ~maskOfBooking(b) & ALL_DAYS;
    if (m !== 0) out.push({ booking: b, mask: m });
  }
  return out;
}

/** สัญญาที่ชนกับช่วงใหม่ + วันที่ชน (ผลของ maskA & maskB) */
export type Clash = { booking: Booking; mask: number; until: string };

/**
 * ตรวจทับกัน (ฟังก์ชันเดียวที่ใช้ทั้ง CC และ SS) — เฉพาะวันที่มีอยู่จริงในช่วงที่ทับ
 * เช่น สัญญาเดิม CC มีผลศุกร์ 20 สัญญาใหม่เริ่มพุธ 18 ทับกันแค่ พ. พฤ. → เลือกวันจันทร์ได้
 */
export function clashes(existing: Booking[], from: string, to: string, mask: number) {
  const out: Clash[] = [];
  if (to < from || mask === 0) return out;
  for (const b of existing) {
    const r = activeRange(b);
    if (!r || r[0] > to || r[1] < from) continue;
    const s = r[0] > from ? r[0] : from;
    const e = r[1] < to ? r[1] : to;
    const m = mask & maskOfBooking(b) & rangeMask(s, e);
    if (m !== 0) out.push({ booking: b, mask: m, until: activeEnd(b) });
  }
  return out.sort((a, b) => (a.booking.start === b.booking.start ? a.booking.no.localeCompare(b.booking.no) : a.booking.start < b.booking.start ? -1 : 1));
}

/** วันเริ่มที่เร็วสุด ≥ [from] ที่ใช้วัน [mask] ได้ยาวเท่าช่วงเดิมโดยไม่ชนใคร / null = หาไม่เจอ */
export function earliestFree(existing: Booking[], from: string, to: string, mask: number) {
  const len = daysBetween(from, to);
  let s = from;
  for (let i = 0; i < 60; i++) {
    const c = clashes(existing, s, addDays(s, len), mask);
    if (!c.length) return s;
    let last = c[0].until;
    for (const x of c) if (x.until > last) last = x.until;
    s = addDays(last, 1);
  }
  return null;
}

/** โควตาที่ใช้ ณ วัน [day] : สัญญา/ใบเสนอราคาที่มีผลวันนั้น (1 สัญญา = 1 พื้นที่) */
export const quotaUsedOn = (all: Booking[], day: string) => all.filter((b) => effectiveOn(b, day)).length;

/** ชื่อเรียกสัญญาในพื้นที่ : A, B, C … (ตามวันเริ่ม) */
export function ssLetter(i: number) {
  let n = i;
  let s = "";
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

const byStart = (x: Booking, y: Booking) => (x.start === y.start ? x.no.localeCompare(y.no) : x.start < y.start ? -1 : 1);

/** สัญญาของพื้นที่เรียงตามวันเริ่ม (ตัดที่ไม่เคยมีผล) — สายต่อสัญญาเดียวกันอยู่ติดกันเสมอ */
export function ssSorted(list: Booking[]) {
  const groups = new Map<string, Booking[]>();
  for (const b of list) {
    if (!activeRange(b)) continue;
    const k = b.isQuote ? `q|${b.contractId}` : `c|${b.chainKey}`;
    groups.set(k, [...(groups.get(k) ?? []), b]);
  }
  const ordered = [...groups.values()].map((g) => g.sort(byStart)).sort((x, y) => byStart(x[0], y[0]));
  return ordered.flat();
}

/** รายการสัญญาล่าสุดก่อน — สายเดียวกันยังติดกัน / เริ่มวันเดียวกัน = สัญญาก่อนใบเสนอราคา */
export function ssNewestFirst(list: Booking[]) {
  const newer = (x: Booking, y: Booking) => {
    if (x.start !== y.start) return x.start > y.start ? -1 : 1;
    if (x.isQuote !== y.isQuote) return x.isQuote ? 1 : -1;
    return y.no.localeCompare(x.no);
  };
  const groups = new Map<string, Booking[]>();
  for (const b of list) {
    const k = b.isQuote ? `q|${b.contractId}` : `c|${b.chainKey}`;
    groups.set(k, [...(groups.get(k) ?? []), b]);
  }
  return [...groups.values()]
    .map((g) => g.sort(newer))
    .sort((x, y) => newer(x[0], y[0]))
    .flat();
}

/** ใบที่แถว i ต่อมาจาก (แถวก่อนหน้าในสายเดียวกัน) — [list] ต้องเรียงด้วย ssSorted แล้ว */
export const renewPrevList = (list: Booking[]) => list.map((b, i) => (i > 0 && !b.isQuote && !list[i - 1].isQuote && b.chainKey === list[i - 1].chainKey ? list[i - 1] : null));

export const isRenewal = (b: Booking) => !b.isQuote && (b.chainNo > 1 || !!b.prevNo);

/** ประเภทการเช่าที่ส่งต่อให้หน้าทำสัญญา */
export type RentUnit = "day" | "month" | "year";
export const RENT_UNITS: RentUnit[] = ["day", "month", "year"];

/** วันสิ้นสุดจากวันเริ่ม + ประเภท + อายุสัญญา — สูตรเดียวกับหน้าทำสัญญา */
export function termEnd(start: string, unit: RentUnit, count: number) {
  const n = Math.max(1, count);
  const d = parseISODate(start);
  if (unit === "day") return addDays(start, n - 1);
  if (unit === "month") return toISODate(new Date(d.getFullYear(), d.getMonth() + n, d.getDate() - 1));
  return toISODate(new Date(d.getFullYear() + n, d.getMonth(), d.getDate() - 1));
}

/** ช่วง → ประเภท + อายุสัญญา (ครบปีพอดี = รายปี / ครบเดือนพอดี = รายเดือน / อื่น ๆ = รายวัน) */
export function termOf(start: string, end: string): [RentUnit, number] {
  for (let n = 1; n <= 10; n++) if (termEnd(start, "year", n) === end) return ["year", n];
  for (let n = 1; n <= 120; n++) if (termEnd(start, "month", n) === end) return ["month", n];
  return ["day", daysBetween(start, end) + 1];
}

/** สัญญาที่มีผลพร้อมกันมากสุดในช่วง (สัญญาที่ต่อกันเป็นช่วง ๆ = 1) */
export function maxConcurrent(list: Booking[], from: string, to: string) {
  const spans: [string, string][] = [];
  for (const b of list) {
    const r = activeRange(b);
    if (!r) continue;
    const s = r[0] < from ? from : r[0];
    const e = r[1] > to ? to : r[1];
    if (e >= s) spans.push([s, e]);
  }
  let best = 0;
  for (const [s] of spans) best = Math.max(best, spans.filter((x) => x[0] <= s && x[1] >= s).length);
  return best;
}

/**
 * พื้นที่เปิดแชร์แล้วในช่วง = มีสัญญาที่ shared + ไม่มีสัญญาส่วนตัวใช้พื้นที่ช่วงเดียวกับใบที่แชร์
 * + ใบที่เริ่มล่าสุดในช่วงต้องแชร์ (ใบที่แชร์หมดไปแล้ว ใบใหม่เดี่ยว ๆ = กลับเป็นส่วนตัว)
 */
export function areaShared(list: Booking[], from: string, to: string) {
  const spans: [Booking, string, string][] = [];
  for (const b of list) {
    if (b.isQuote) continue;
    const r = activeRange(b);
    if (!r) continue;
    const s = r[0] < from ? from : r[0];
    const e = r[1] > to ? to : r[1];
    if (e >= s) spans.push([b, s, e]);
  }
  const shared = spans.filter((x) => x[0].shared);
  if (!shared.length) return false;
  for (const p of spans) {
    if (p[0].shared) continue;
    if (shared.some((x) => p[1] <= x[2] && x[1] <= p[2])) return false;
  }
  return spans.reduce((a, b) => (b[1] > a[1] ? b : a))[0].shared;
}

/** ป้ายพื้นที่ : ว่าง / n สัญญา (ส่วนตัว) / SS ×N (แชร์แล้ว N = มีผลพร้อมกันมากสุด) */
export type SpaceBadge = { kind: "free" } | { kind: "closed" } | { kind: "private"; n: number } | { kind: "shared"; n: number };

export function spaceBadge(holders: Booking[], from: string, to: string): SpaceBadge {
  if (!holders.length) return { kind: "free" };
  if (!areaShared(holders, from, to)) return { kind: "private", n: holders.length };
  return { kind: "shared", n: Math.max(1, maxConcurrent(holders, from, to)) };
}

// ─────────────────────────── สถานะ (สีเดียวกับการ์ดหน้าพื้นที่) ───────────────────────────

/** สัญญาที่สิ้นสุด [end] : ถึงวันสิ้นสุดแล้ว = หมดสัญญา / ถึง end − window แล้ว = ใกล้หมด / นอกนั้น = เช่าอยู่ */
export function statusOfBooking(b: Booking, today: string, window: number): AreaStatus {
  if (b.isQuote) return b.deposit ? "quoteDeposit" : "quote";
  if (today >= b.end) return "expired";
  if (today >= addDays(b.end, -window)) return "nearExpire";
  return "active";
}

// ─────────────────────────── ตลาด / วันในช่วง ───────────────────────────

export const opensOn = (m: Market, weekday: number) => m.openDays.length === 0 || m.openDays.includes(weekday);
export const isMarketOpen = (m: Market, day: string) => opensOn(m, isoWeekday(day)) && !m.closedDates.includes(day);

/** 1 วันของพื้นที่ */
export type DayCell = {
  day: string;
  /** สัญญาที่ใช้พื้นที่วันนี้ (ปกติ 0–1 / ข้อมูลเดิมที่ซ้อนกันได้มากกว่า 1) */
  holders: Booking[];
  /** พื้นที่ยังไม่เปิดแชร์ : สัญญาส่วนตัวที่ใช้พื้นที่อยู่ (ไม่ได้ขายวันนี้) */
  locks: Booking[];
  open: boolean;
  /** ผ่านไปแล้ว (ช่องจาง — ว่างก็ยังกดทำสัญญาย้อนหลังได้) */
  past: boolean;
};

export const cellFree = (c: DayCell) => c.open && c.holders.length === 0;
export const cellLocked = (c: DayCell) => c.open && c.holders.length === 0 && c.locks.length > 0;

export function cellsOf(list: Booking[], days: string[], market: Market, today: string): DayCell[] {
  return days.map((day) => ({
    day,
    holders: list.filter((b) => holdsOn(b, day)),
    locks: privateLocks(list, day),
    open: isMarketOpen(market, day),
    past: day < today,
  }));
}

/** สัญญา → ตัวอักษรของใบอื่นที่ใช้วันเดียวกัน (วันที่ตลาดเปิด) ในช่วง [cells] */
export function overlapLetters(cells: DayCell[], letter: (b: Booking) => string) {
  const out = new Map<string, Set<string>>();
  for (const c of cells) {
    if (!c.open || c.holders.length < 2) continue;
    for (const h of c.holders) {
      const set = out.get(h.contractId) ?? new Set<string>();
      c.holders.filter((o) => o.contractId !== h.contractId).forEach((o) => set.add(letter(o)));
      out.set(h.contractId, set);
    }
  }
  return out;
}

// ─────────────────────────── วันซ้อน + ทางแก้ ───────────────────────────

export type OverlapAct = "cc" | "ccLate" | "quote";
export type OverlapFix = { target: Booking; others: Booking[]; days: string[]; from: string; act: OverlapAct };

/** วันแรกที่ [a] กับ [b] ใช้พื้นที่วันเดียวกัน / null = ไม่ซ้อน */
export function firstSharedDay(a: Booking, b: Booking) {
  const ra = activeRange(a);
  const rb = activeRange(b);
  if (!ra || !rb) return null;
  const m = maskOfBooking(a) & maskOfBooking(b);
  if (m === 0) return null;
  let d = ra[0] > rb[0] ? ra[0] : rb[0];
  const end = ra[1] < rb[1] ? ra[1] : rb[1];
  for (let i = 0; i < 7 && d <= end; i++) {
    if ((m & ssBit(isoWeekday(d))) !== 0) return d;
    d = addDays(d, 1);
  }
  return null;
}

/** ใบเสนอราคา ชน สัญญา = แก้ที่ใบเสนอราคา / สัญญา ชน สัญญา = ใบที่เริ่มก่อน */
function pickTarget(a: Booking, b: Booking, letter: (b: Booking) => string): [Booking, Booking] {
  if (a.isQuote !== b.isQuote) return a.isQuote ? [a, b] : [b, a];
  let c = a.start === b.start ? 0 : a.start < b.start ? -1 : 1;
  if (c === 0) c = letter(a).localeCompare(letter(b));
  const first = c <= 0 ? a : b;
  const later = c <= 0 ? b : a;
  return a.isQuote ? [later, first] : [first, later];
}

/** ใบที่ควรแก้ (จากทุกคู่ที่ใช้วันเดียวกันใน [cells]) เรียงตามวันแรกที่ซ้อนในช่วงที่ดู */
export function overlapFixes(cells: DayCell[], letter: (b: Booking) => string): OverlapFix[] {
  const pairs = new Map<string, [Booking, Booking, string[]]>();
  for (const c of cells) {
    if (!c.open || c.holders.length < 2) continue;
    const hs = c.holders;
    for (let i = 0; i < hs.length; i++)
      for (let j = i + 1; j < hs.length; j++) {
        const [a, b] = hs[i].contractId <= hs[j].contractId ? [hs[i], hs[j]] : [hs[j], hs[i]];
        const key = `${a.contractId}|${b.contractId}`;
        const p = pairs.get(key) ?? [a, b, []];
        p[2].push(c.day);
        pairs.set(key, p);
      }
  }
  const byTarget = new Map<string, { target: Booking; others: Booking[]; days: Set<string>; from: string }>();
  for (const [a, b, days] of pairs.values()) {
    const [target, other] = pickTarget(a, b, letter);
    const from = firstSharedDay(a, b) ?? days[0];
    const g = byTarget.get(target.contractId);
    if (!g) byTarget.set(target.contractId, { target, others: [other], days: new Set(days), from });
    else {
      g.others.push(other);
      days.forEach((d) => g.days.add(d));
      if (from < g.from) g.from = from;
    }
  }
  return [...byTarget.values()]
    .map((g) => ({
      target: g.target,
      others: g.others.sort((x, y) => letter(x).localeCompare(letter(y))),
      days: [...g.days].sort(),
      from: g.from,
      act: (g.target.isQuote ? "quote" : g.target.ccDate ? "ccLate" : "cc") as OverlapAct,
    }))
    .sort((x, y) => (x.days[0] === y.days[0] ? letter(x.target).localeCompare(letter(y.target)) : x.days[0] < y.days[0] ? -1 : 1));
}

// ─────────────────────────── ฟอร์มสัญญาใหม่ ───────────────────────────

/** สภาพของวันในฟอร์ม */
export type DayKind = "free" | "held" | "private" | "outOfRange" | "closed";
export type DayState = { weekday: number; kind: DayKind; clashes: Clash[]; selected: boolean };

/** ทางแก้ของใบที่ติด — ห้ามบอกให้ "ไปทำ CC" กับใบที่ CC แล้ว หรือใบที่ยังไม่เริ่ม */
export type Fix = "cc" | "ccDone" | "quote" | "later";

/** เหตุที่ยังไปต่อไม่ได้ (เรียงตามที่ต้องแก้ก่อน) */
export type Block = "none" | "badRange" | "noDay" | "closed" | "outOfRange" | "clash" | "private" | "quotaFull";

export type FormState = { start: string; end: string; unit: RentUnit; count: number; mask: number; inspected: number | null };

export function formDays(f: FormState, existing: Booking[], market: Market): DayState[] {
  const rm = rangeMask(f.start, f.end);
  const pm = privateIn(existing, f.start, f.end).reduce((m, p) => m | p.mask, 0);
  return [1, 2, 3, 4, 5, 6, 7].map((w) => {
    const bit = ssBit(w);
    const cs = clashes(existing, f.start, f.end, bit);
    const kind: DayKind = !opensOn(market, w) ? "closed" : (rm & bit) === 0 ? "outOfRange" : cs.length ? "held" : (pm & bit) !== 0 ? "private" : "free";
    return { weekday: w, kind, clashes: cs, selected: (f.mask & bit) !== 0 };
  });
}

export const freeMaskOf = (days: DayState[]) => days.reduce((m, d) => (d.kind === "free" ? m | ssBit(d.weekday) : m), 0);

export function fixOf(c: Clash, start: string): Fix {
  if (c.booking.start > start) return "later";
  if (c.booking.isQuote) return "quote";
  return c.booking.ccDate ? "ccDone" : "cc";
}

/** วันสิ้นสุดที่ไม่ทับใบที่ติด (ทุกใบเริ่มทีหลังวันเริ่ม) = วันก่อนใบแรกเริ่ม / null = มีใบที่ใช้อยู่ตั้งแต่วันเริ่ม */
export function endBeforeOf(cs: Clash[], start: string) {
  let e: string | null = null;
  for (const c of cs) {
    if (fixOf(c, start) !== "later") return null;
    const d = addDays(c.booking.start, -1);
    if (e === null || d < e) e = d;
  }
  return e;
}

export function formBlock(f: FormState, days: DayState[], existing: Booking[], quotaOk: boolean): Block {
  if (f.end < f.start) return "badRange";
  if (f.mask === 0) {
    const noFree = !days.some((d) => d.kind === "free");
    const hasPrivate = days.some((d) => d.kind === "private");
    return noFree && hasPrivate ? "private" : "noDay";
  }
  const sel = days.filter((d) => d.selected);
  if (sel.some((d) => d.kind === "closed")) return "closed";
  if (sel.some((d) => d.kind === "outOfRange")) return "outOfRange";
  if (clashes(existing, f.start, f.end, f.mask).length) return "clash";
  if (sel.some((d) => d.kind === "private")) return "private";
  if (!quotaOk) return "quotaFull";
  return "none";
}
