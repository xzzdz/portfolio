// ตรรกะของ "ตารางเช่าตามช่วงเวลา" ในหน้าพื้นที่เช่า — ไม่มี UI
// แถว = ล็อก, คอลัมน์ = วัน, ช่อง = ล็อกนั้นวันนั้นมีคนขาย / มีสัญญาแต่ไม่ได้ขาย / ว่าง
// พอร์ตกติกาจาก daily_view_models.dart ของระบบจริง (Flutter Web) ให้ผลตรงกัน :
//   - วันขายมี 2 ชั้น : ตลาดเปิดวันไหน (คอลัมน์) และสัญญาขายวันไหน (ติ๊ก)
//   - พื้นที่แชร์ : ล็อกเดียววันเดียวมีผู้เช่าได้หลายราย
//   - สัญญาปัจจุบันที่หมดแล้วแต่ยังไม่ปิด ยังผูกล็อกไว้ (ทำสัญญาใหม่ทับไม่ได้)

import { addDays, addMonths, daysBetween, isoWeekday, parseISODate, toISODate } from "@/lib/format";
import type { L } from "@/lib/i18n";
import type { Area, AreaStatus, Contract, DemoData, Market } from "./data/types";
import type { DemoIndex } from "./selectors";

export type TimelineRange = "week" | "custom" | "month";

/** สัญญา/ใบเสนอราคา 1 ใบบนล็อก 1 ล็อก */
export type Booking = {
  /** id ของสัญญาใน store (สัญญาปัจจุบัน หรือประวัติ) */
  contractId: string;
  areaId: string;
  no: string;
  customerId: string;
  start: string;
  end: string;
  /** 1 = จันทร์ … 7 = อาทิตย์ — ว่าง = ขายทุกวัน */
  days: number[];
  shared: boolean;
  isQuote: boolean;
  /** ใบเสนอราคาที่รับมัดจำแล้ว */
  deposit: boolean;
  ccDate?: string;
  ccNote?: L;
  /** สัญญา/ใบเสนอราคาที่ล็อกผูกอยู่ตอนนี้ (สีบนผังพื้นที่มาจากใบนี้) */
  current: boolean;
  /** สัญญาที่จบและปิดไปแล้ว */
  past: boolean;
  /** สัญญาแรกของสายต่อสัญญา — ใบในสายเดียวกันได้ค่าเดียวกัน */
  chainKey: string;
  chainNo: number;
  chainCount: number;
  prevNo?: string;
};

export type Timeline = {
  byArea: Map<string, Booking[]>;
  market: Market;
  today: string;
  nearDays: number;
};

export const sellsOn = (b: Booking, weekday: number) => b.days.length === 0 || b.days.includes(weekday);

/** วันสุดท้ายที่ใช้พื้นที่จริง : แจ้งยกเลิกล่วงหน้าก่อนครบสัญญา = วันยกเลิก */
export const effectiveEnd = (b: Booking) => (b.ccDate && b.ccDate < b.end ? b.ccDate : b.end);

/** สัญญาถือล็อกในวันนั้น (อยู่ในช่วงสัญญา ไม่สนว่าขายหรือไม่) */
export const holds = (b: Booking, day: string) => b.start <= day && day <= effectiveEnd(b);

/** ล็อกถูกใช้ขายวันนั้น (อยู่ในช่วงสัญญา + เป็นวันขาย) */
export const occupies = (b: Booking, day: string) => holds(b, day) && sellsOn(b, isoWeekday(day));

export const isRenewal = (b: Booking) => !b.isQuote && (b.chainNo > 1 || !!b.prevNo);

export const opensOn = (m: Market, weekday: number) => m.openDays.length === 0 || m.openDays.includes(weekday);
export const isClosedDate = (m: Market, day: string) => m.closedDates.includes(day);
export const isMarketOpen = (m: Market, day: string) => opensOn(m, isoWeekday(day)) && !isClosedDate(m, day);

/** สถานะ/สีของสัญญา — สูตรเดียวกับผังพื้นที่ (ครบสัญญาแล้ว = หมด, เหลือไม่เกิน nearDays = ใกล้หมด) */
export function bookingStatus(b: Booking, today: string, nearDays: number): AreaStatus {
  if (b.isQuote) return b.deposit ? "quoteDeposit" : "quote";
  if (b.end < today) return "expired";
  if (daysBetween(today, b.end) <= nearDays) return "nearExpire";
  return "active";
}

/** สถานะในแผงรายละเอียด : ถึงวันยกเลิกล่วงหน้าแล้วแต่ยังไม่ปิดสัญญา = หมดสัญญาแล้วจริง */
export function panelStatus(b: Booking, today: string, nearDays: number): AreaStatus {
  if (!b.isQuote && b.ccDate && b.ccDate < b.end && today >= b.ccDate) return "expired";
  return bookingStatus(b, today, nearDays);
}

/** สร้างสัญญาของทุกล็อกจาก store — สัญญาปัจจุบัน + ใบเสนอราคา + ประวัติ (คิดสายต่อสัญญาจาก prevId) */
export function buildTimeline(data: Pick<DemoData, "contracts" | "pastContracts" | "market" | "today">, idx: DemoIndex): Timeline {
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
        past: past.has(c.id),
        chainKey: chain.root,
        chainNo: chain.depth,
        chainCount: chainLen.get(chain.root) ?? 1,
        prevNo: c.prevId ? byId.get(c.prevId)?.no : undefined,
      });
      byArea.set(areaId, list);
    }
  }
  return { byArea, market: data.market, today: data.today, nearDays: data.market.nearExpireDays };
}

export const bookingsOf = (tl: Timeline, areaId: string) => tl.byArea.get(areaId) ?? [];
export const occupantsOn = (tl: Timeline, areaId: string, day: string) => bookingsOf(tl, areaId).filter((b) => occupies(b, day));
export const holdersOn = (tl: Timeline, areaId: string, day: string) => bookingsOf(tl, areaId).filter((b) => holds(b, day));
export const statusOf = (tl: Timeline, b: Booking) => bookingStatus(b, tl.today, tl.nearDays);

/**
 * วันนั้นไม่มีสัญญา/ใบเสนอราคาถือล็อก แต่ล็อกยังผูกกับสัญญาปัจจุบันที่จบไปแล้ว (ยังไม่ปิด)
 * หรือใบเสนอราคาที่ยังจองอยู่ — สัญญามาก่อนใบเสนอราคา / null = ไม่ผูก
 */
export function boundOn(tl: Timeline, areaId: string, day: string): Booking | null {
  const list = bookingsOf(tl, areaId);
  if (list.some((b) => holds(b, day))) return null;
  let quote: Booking | null = null;
  for (const b of list) {
    if (!b.current || !(effectiveEnd(b) < day)) continue;
    if (!b.isQuote) return b;
    quote ??= b;
  }
  return quote;
}

export type CellInfo = {
  closed: boolean;
  /** ขายวันนี้ */
  on: Booking[];
  /** ถือล็อกแต่ไม่ได้ขายวันนี้ */
  idle: Booking[];
  /** ไม่มีใครถือ แต่ล็อกยังผูกอยู่ */
  bound: Booking | null;
  /** เจ้าของช่อง : ขาย > ถือแต่ไม่ขาย > ผูกอยู่ */
  owners: Booking[];
};

export function cellInfo(tl: Timeline, areaId: string, day: string): CellInfo {
  if (isClosedDate(tl.market, day)) return { closed: true, on: [], idle: [], bound: null, owners: [] };
  const on = occupantsOn(tl, areaId, day);
  const idle = on.length ? [] : holdersOn(tl, areaId, day);
  const bound = on.length || idle.length ? null : boundOn(tl, areaId, day);
  return { closed: false, on, idle, bound, owners: on.length ? on : idle.length ? idle : bound ? [bound] : [] };
}

export const isSharedIn = (tl: Timeline, areaId: string, from: string, to: string) => bookingsOf(tl, areaId).some((b) => b.shared && b.start <= to && effectiveEnd(b) >= from);

/**
 * สถานะของล็อกในวันที่แสดง (เฉพาะวันที่ตลาดเปิด) ตามที่ช่องในตารางแสดง —
 * ล็อกที่เปลี่ยนสถานะกลางช่วงได้หลายสถานะ / ไม่มีใครถือหรือผูกเลยทุกวัน = ว่าง
 */
export function statusesIn(tl: Timeline, areaId: string, cols: string[]): Set<AreaStatus> {
  const out = new Set<AreaStatus>();
  let open = false;
  for (const d of cols) {
    if (!isMarketOpen(tl.market, d)) continue;
    open = true;
    const holders = holdersOn(tl, areaId, d);
    if (holders.length) {
      holders.forEach((b) => out.add(statusOf(tl, b)));
      continue;
    }
    const bound = boundOn(tl, areaId, d);
    if (bound) out.add(statusOf(tl, bound));
  }
  if (open && out.size === 0) out.add("vacant");
  return out;
}

/** ยอดล็อกตามสถานะในวันที่แสดง — แบบตัวกรองร้านค้าออนไลน์ : ตัวเลข = จำนวนแถวที่จะเห็นถ้ากดสถานะนั้น */
export function statusCounts(tl: Timeline, areas: Area[], cols: string[]) {
  const out: Record<AreaStatus, number> = { active: 0, nearExpire: 0, expired: 0, quote: 0, quoteDeposit: 0, vacant: 0 };
  for (const a of areas) statusesIn(tl, a.id, cols).forEach((s) => out[s]++);
  return out;
}

/** ล็อกที่มีคนขายในวัน [weekday] ของช่วงที่ดู (ตัวเลขท้ายแถวในหน้าต่างเลือกวันที่ขาย) */
export function sellingLocksOn(tl: Timeline, areas: Area[], weekday: number, from: string, to: string) {
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) if (isoWeekday(d) === weekday && isMarketOpen(tl.market, d)) days.push(d);
  if (!days.length) return 0;
  return areas.filter((a) => days.some((d) => occupantsOn(tl, a.id, d).length > 0)).length;
}

// ─────────────────────────── ช่วงวันที่ / คอลัมน์ ───────────────────────────

/** วันจันทร์ - อาทิตย์ของสัปดาห์ที่มี [iso] */
export function weekOf(iso: string): [string, string] {
  const start = addDays(iso, 1 - isoWeekday(iso));
  return [start, addDays(start, 6)];
}

/** วันที่ 1 - วันสุดท้ายของเดือนที่มี [iso] */
export function monthOf(iso: string): [string, string] {
  const d = parseISODate(iso);
  return [toISODate(new Date(d.getFullYear(), d.getMonth(), 1)), toISODate(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
}

/** ช่วงที่ "โหลด" ตามช่วงที่ดู : ขยายเป็นทั้งเดือน — เลื่อนสัปดาห์ในเดือนเดิมไม่ต้องดึงใหม่ */
export const loadWindow = (from: string, to: string): [string, string] => [monthOf(from)[0], monthOf(to)[1]];

/** คอลัมน์วันจาก from..to : เฉพาะวันที่ตลาดเปิดและอยู่ในวันที่ขายที่เลือก (วันปิดพิเศษยังอยู่ — แสดงเป็น "ปิด") */
export function columns(from: string, to: string, sellDays: number[], market: Market) {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const wd = isoWeekday(d);
    if (opensOn(market, wd) && (sellDays.length === 0 || sellDays.includes(wd))) out.push(d);
  }
  return out;
}

export function shiftRange(range: TimelineRange, anchor: string, custom: [string, string] | null, dir: number) {
  if (range === "week") return { anchor: addDays(anchor, 7 * dir), custom };
  if (range === "month") return { anchor: addMonths(monthOf(anchor)[0], dir), custom };
  const [s, e] = custom ?? weekOf(anchor);
  const len = daysBetween(s, e) + 1;
  return { anchor, custom: [addDays(s, len * dir), addDays(e, len * dir)] as [string, string] };
}

/** "กำหนดหลายวัน" ดูได้ไม่เกินกี่วัน (ล็อกหลายร้อยแถว × คอลัมน์ ต้องไม่หน่วง) */
export const MAX_CUSTOM_DAYS = 62;

/** ความกว้างช่องวันอย่างน้อย — จอกว้างกว่านี้ยืดให้เต็ม แต่ไม่เกิน 240 */
export const minColWidth: Record<TimelineRange, number> = { week: 96, custom: 60, month: 44 };

/** ตัวเลือก "วันที่ขาย" สำเร็จรูป — "กำหนดเอง" เลือกเองในหน้าต่าง */
export const sellPresets: { key: string; label: string; days: number[] }[] = [
  { key: "all", label: "ทุกวัน", days: [] },
  { key: "d1", label: "เฉพาะวันจันทร์", days: [1] },
  { key: "d3", label: "เฉพาะวันพุธ", days: [3] },
  { key: "d3d6", label: "วันพุธ + เสาร์", days: [3, 6] },
  { key: "d6d7", label: "เสาร์ + อาทิตย์", days: [6, 7] },
];

/** วันที่เลือกในหน้าต่าง → ตัวเลือกในเมนู : ครบทุกวันที่ตลาดเปิด/ไม่เลือก = ทุกวัน, ตรงกับชุดสำเร็จรูป = ชุดนั้น */
export function sellKeyOf(days: number[], market: Market) {
  const open = [1, 2, 3, 4, 5, 6, 7].filter((d) => opensOn(market, d));
  if (days.length === 0 || open.every((d) => days.includes(d))) return "all";
  const hit = sellPresets.find((p) => p.days.length > 0 && p.days.length === days.length && p.days.every((d) => days.includes(d)));
  return hit?.key ?? "custom";
}

export const weekShort = ["จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส.", "อา."];
export const weekFull = ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"];
export const weekShortEn = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const weekFullEn = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// ─────────────────────────── เส้นสายต่อสัญญา ───────────────────────────

/** เส้นสายต่อสัญญาของ 1 แถวในรายการสัญญาของล็อก */
export type ChainRow = {
  /** ช่อง (lane) ที่มีจุดของแถวนี้ / null = ไม่มีใบอื่นในสายเดียวกันในรายการ */
  node: number | null;
  /** มีเส้นขึ้นไปหาใบที่ต่อจากใบนี้ (ใหม่กว่า อยู่บน) / ลงไปหาใบที่ใบนี้ต่อมา (เก่ากว่า อยู่ล่าง) */
  up: boolean;
  down: boolean;
  /** ช่องที่เส้นของสายอื่นผ่านแถวนี้ไปเฉยๆ */
  through: number[];
};

/**
 * เส้นเชื่อมสายต่อสัญญาแบบประวัติ git (`git log --graph`) สำหรับรายการที่เรียงล่าสุดก่อน :
 * สายที่มีตั้งแต่ 2 ใบในรายการ = 1 ช่อง ลากจากใบบนสุดถึงใบล่างสุดของสาย,
 * สายที่ช่วงแถวไม่ทับกันใช้ช่องเดียวกันได้ / ใบเสนอราคาไม่อยู่ในสาย
 */
export function chainLayout(list: Booking[]): { lanes: number; rows: ChainRow[] } {
  const groups = new Map<string, number[]>();
  list.forEach((b, i) => {
    if (b.isQuote) return;
    groups.set(b.chainKey, [...(groups.get(b.chainKey) ?? []), i]);
  });
  const comps = [...groups.values()].filter((g) => g.length > 1).sort((x, y) => x[0] - y[0]);
  const laneEnd: number[] = [];
  const laneOf = new Map<number, number>();
  const spans: [number, number, number][] = [];
  for (const g of comps) {
    let lane = laneEnd.findIndex((end) => end < g[0]);
    if (lane < 0) {
      lane = laneEnd.length;
      laneEnd.push(g[g.length - 1]);
    } else laneEnd[lane] = g[g.length - 1];
    g.forEach((i) => laneOf.set(i, lane));
    spans.push([lane, g[0], g[g.length - 1]]);
  }
  return {
    lanes: laneEnd.length,
    rows: list.map((_, i) => {
      const lane = laneOf.get(i);
      const mine = lane === undefined ? undefined : spans.find((s) => s[0] === lane && s[1] <= i && i <= s[2]);
      return {
        node: lane ?? null,
        up: !!mine && i > mine[1],
        down: !!mine && i < mine[2],
        through: spans.filter((s) => s[0] !== lane && s[1] < i && i < s[2]).map((s) => s[0]),
      };
    }),
  };
}
