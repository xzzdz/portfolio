"use client";

// state ของมุมมองรายวัน V2 — พอร์ตจาก SsViewModel (ss_view_model.dart)
//   รายการพื้นที่ + โควตา / แถบรายสัปดาห์ / เดือน (ตารางทุกพื้นที่ → ปฏิทินพื้นที่) / timeline ทั้งปี
//   โหลดทีละโซน ทีละปี (สัปดาห์/เดือนในปีเดียวกันไม่โหลดใหม่) — เดโม่จำลองเวลารอ แล้วจำผลไว้
//   ค่าที่เลือกจำไว้ตอนออกไปหน้าอื่นแล้วกลับมา (เหมือน SsMemo)

import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, isoWeekday } from "@/lib/format";
import type { Area, AreaStatus } from "../../../data/types";
import {
  areaShared,
  buildBookings,
  cellFree,
  cellsOf,
  daysIn,
  effectiveOn,
  firstOfMonth,
  holdsOn,
  isMarketOpen,
  lastOfMonth,
  quotaUsedOn,
  renewPrevList,
  shiftMonth,
  spaceBadge,
  ssBit,
  ssLetter,
  ssSorted,
  ssWeekOf,
  statusOfBooking,
  yearOf,
  type Booking,
  type DayCell,
  type SpaceBadge,
} from "../../../sharedSpace";
import { useDemoStore } from "../../../store";
import { useDemoIndex } from "../../../useIndex";
import { useAdmin } from "../../AdminContext";

export type Mode = "week" | "month" | "year";
export type FindStatus = "all" | "free" | "used";
export const FREE_WEEK_OPTIONS = [1, 4, 12];

/** 1 แถวในรายการพื้นที่ */
export type Row = {
  area: Area;
  /** สัญญาที่ใช้พื้นที่อย่างน้อย 1 วันในช่วงที่ดู */
  holders: Booking[];
  /** สัปดาห์ : วันที่มีคนใช้ / ตลาดเปิด + สัญญาแรกของแต่ละวัน (สีช่องเล็ก) */
  heldMask: number;
  openMask: number;
  dayHolder: Map<number, Booking>;
  /** เดือน / ทั้งปี : วันที่ตลาดเปิด / มีคนใช้ (ซ้อนนับครั้งเดียว) / ซ้อนกัน */
  openDays: number;
  usedDays: number;
  overlapDays: number;
  /** ทั้งปี : (มีคนใช้, ตลาดเปิด) ของ ม.ค. … ธ.ค. + แยกตามสถานะ */
  months: [number, number][];
  monthStatus: Partial<Record<AreaStatus, number>>[];
  badge: SpaceBadge;
  /** กำลังหาพื้นที่ : ตรงกี่วันจากที่ตรวจ */
  find?: { n: number; total: number; full: boolean };
};

type Memo = { zone: string; selected?: string; mode: Mode; weekStart: string; month: string; year: number; quotaLimit?: number; freeDays: number[]; freeWeeks: number; findStatus: FindStatus; areaMonth: boolean };

const LOAD_MS = 420;
const NONE: Booking[] = [];
/** ข้อมูลที่โหลดแล้วต่อโซน+ปี (กลับไปดูช่วงที่เพิ่งดู = แสดงทันที ไม่ผ่าน skeleton) */
const loadedKeys = new Set<string>();

export function useSsState(zoneId: string, query: string) {
  const { recall, remember } = useAdmin();
  const idx = useDemoIndex();
  const today = useDemoStore((s) => s.today);
  const market = useDemoStore((s) => s.market);
  const allAreas = useDemoStore((s) => s.areas);
  const contracts = useDemoStore((s) => s.contracts);
  const pastContracts = useDemoStore((s) => s.pastContracts);
  const tickets = useDemoStore((s) => s.tickets);

  const memo = recall("ss-memo") as Memo | undefined;
  const [mode, setModeState] = useState<Mode>(memo?.mode ?? "week");
  const [weekStart, setWeekStart] = useState(memo?.weekStart ?? ssWeekOf(today)[0]);
  const [month, setMonth] = useState(memo?.month ?? firstOfMonth(today));
  const [year, setYear] = useState(memo?.year ?? yearOf(today));
  const [selectedId, setSelectedId] = useState<string | undefined>(memo?.zone === zoneId ? memo?.selected : undefined);
  const [areaMonth, setAreaMonth] = useState(memo?.areaMonth ?? false);
  const [focusDay, setFocusDay] = useState<string | null>(null);
  const [quotaLimitRaw, setQuotaLimit] = useState<number | undefined>(memo?.zone === zoneId ? memo?.quotaLimit : undefined);
  const [freeDays, setFreeDays] = useState<number[]>(memo?.freeDays ?? []);
  const [freeWeeks, setFreeWeeks] = useState(memo?.freeWeeks ?? 1);
  const [findStatus, setFindStatusState] = useState<FindStatus>(memo?.findStatus ?? "all");

  // ── โหลดทีละโซน ทีละปี ──
  const weekEnd = addDays(weekStart, 6);
  const windowKey = mode === "year" ? `${year}` : mode === "month" ? month.slice(0, 4) : `${weekStart.slice(0, 4)}-${weekEnd.slice(0, 4)}`;
  const wantKey = `${zoneId}|${windowKey}`;
  // เปลี่ยนช่วง/โซน : เคยโหลดแล้ว = แสดงเลย / ยังไม่เคย = รอ (skeleton) / กดโหลดใหม่ = ข้อมูลเดิมอยู่ + แถบโหลด
  const [, bump] = useState(0);
  const [reloading, setReloading] = useState(false);
  const shown = loadedKeys.has(wantKey);
  const req = useRef(0);
  useEffect(() => {
    if (shown && !reloading) return;
    const id = ++req.current;
    const timer = window.setTimeout(() => {
      if (id !== req.current) return; // คำขอเก่าที่มาทีหลัง = ทิ้ง
      loadedKeys.add(wantKey);
      setReloading(false);
      bump((x) => x + 1);
    }, LOAD_MS);
    return () => window.clearTimeout(timer);
  }, [wantKey, shown, reloading]);
  const loading = !shown || reloading;
  const reload = () => {
    for (const k of [...loadedKeys]) if (k !== wantKey) loadedKeys.delete(k);
    setReloading(true);
  };

  // ── ข้อมูลของโซน ──
  const bookingsByArea = useMemo(() => buildBookings({ contracts, pastContracts }, idx), [contracts, pastContracts, idx]);
  const zoneAreas = useMemo(() => allAreas.filter((a) => a.zoneId === zoneId), [allAreas, zoneId]);
  const sortedByArea = useMemo(() => new Map([...bookingsByArea].map(([id, list]) => [id, ssSorted(list)])), [bookingsByArea]);
  const bookingsOf = (areaId: string) => sortedByArea.get(areaId) ?? NONE;
  const letterOf = (b: Booking) => {
    const i = bookingsOf(b.areaId).findIndex((x) => x.contractId === b.contractId);
    return i < 0 ? "?" : ssLetter(i);
  };
  const nearDays = market.nearExpireDays;
  const statusOf = (b: Booking) => statusOfBooking(b, today, nearDays);
  const renewPrevOf = (b: Booking) => {
    const list = bookingsOf(b.areaId);
    const i = list.findIndex((x) => x.contractId === b.contractId);
    return i < 0 ? null : renewPrevList(list)[i];
  };

  const monthEnd = lastOfMonth(month);
  const weekDays = daysIn(weekStart, weekEnd);
  const monthDays = daysIn(month, monthEnd);
  const yearDays = daysIn(`${year}-01-01`, `${year}-12-31`);
  const weekCells = (areaId: string) => cellsOf(bookingsOf(areaId), weekDays, market, today);
  const monthCells = (areaId: string) => cellsOf(bookingsOf(areaId), monthDays, market, today);
  const yearCells = (areaId: string) => cellsOf(bookingsOf(areaId), yearDays, market, today);

  // ── หาพื้นที่ตามวัน ──
  const dayFilter = freeDays.length > 0;
  const freeKey = freeDays.join(",");
  const filtering = dayFilter && findStatus !== "all";
  const findPeriod: [string, string] = mode === "month" ? [month, monthEnd] : mode === "year" ? [`${year}-01-01`, `${year}-12-31`] : [weekStart, addDays(weekStart, 7 * freeWeeks - 1)];
  const freeRange: [string, string] = [findStatus !== "used" && findPeriod[0] < today ? today : findPeriod[0], findPeriod[1]];
  const freeCheckDates = dayFilter && findStatus !== "all" ? daysIn(freeRange[0], freeRange[1]).filter((d) => freeDays.includes(isoWeekday(d)) && isMarketOpen(market, d)) : [];

  const matchQuery = (a: Area, q: string) => {
    if (!q) return true;
    const has = (s?: string) => !!s && s.toLowerCase().includes(q);
    if (has(a.name) || has(a.code)) return true;
    return bookingsOf(a.id).some((b) => {
      const c = idx.customerById.get(b.customerId);
      return has(b.no) || has(c?.shop.th) || has(c?.shop.en) || has(c?.name.th) || has(c?.name.en);
    });
  };

  const rowOfArea = (a: Area): Row => {
    const base: Row = { area: a, holders: [], heldMask: 0, openMask: 0, dayHolder: new Map(), openDays: 0, usedDays: 0, overlapDays: 0, months: [], monthStatus: [], badge: { kind: "free" } };
    if (mode === "week") {
      for (const c of weekCells(a.id)) {
        const bit = ssBit(isoWeekday(c.day));
        if (c.open) base.openMask |= bit;
        if (c.holders.length) {
          base.heldMask |= bit;
          base.dayHolder.set(isoWeekday(c.day), c.holders[0]);
        }
        c.holders.forEach((h) => !base.holders.includes(h) && base.holders.push(h));
      }
      base.badge = spaceBadge(base.holders, weekStart, weekEnd);
    } else if (mode === "month") {
      for (const c of monthCells(a.id)) {
        if (!c.open) continue;
        base.openDays++;
        if (c.holders.length) base.usedDays++;
        if (c.holders.length > 1) base.overlapDays++;
        c.holders.forEach((h) => !base.holders.includes(h) && base.holders.push(h));
      }
      base.badge = spaceBadge(base.holders, month, monthEnd);
    } else {
      const list = bookingsOf(a.id);
      for (let m = 1; m <= 12; m++) {
        let open = 0;
        let used = 0;
        const count: Partial<Record<AreaStatus, number>> = {};
        const first = `${year}-${String(m).padStart(2, "0")}-01`;
        for (const d of daysIn(first, lastOfMonth(first))) {
          if (!isMarketOpen(market, d)) continue;
          open++;
          let head: Booking | undefined;
          for (const b of list) {
            if (!holdsOn(b, d)) continue;
            head ??= b;
            if (!base.holders.includes(b)) base.holders.push(b);
          }
          if (head) {
            used++;
            const s = statusOf(head);
            count[s] = (count[s] ?? 0) + 1;
          }
        }
        base.months.push([used, open]);
        base.monthStatus.push(count);
      }
      base.openDays = base.months.reduce((s, x) => s + x[1], 0);
      base.usedDays = base.months.reduce((s, x) => s + x[0], 0);
      base.badge = spaceBadge(base.holders, `${year}-01-01`, `${year}-12-31`);
    }
    return base;
  };

  const q = query.trim().toLowerCase();
  const { rows, matched, hits } = useMemo(() => {
    if (!shown) return { rows: [] as Row[], matched: [] as Area[], hits: new Map<string, number>() };
    const matched = zoneAreas.filter((a) => matchQuery(a, q));
    const hits = new Map<string, number>();
    let areas = matched;
    if (filtering) {
      const used = findStatus === "used";
      for (const a of matched) {
        const list = bookingsOf(a.id);
        hits.set(a.id, freeCheckDates.filter((d) => list.some((b) => holdsOn(b, d)) === used).length);
      }
      const order = new Map(matched.map((a, i) => [a.id, i]));
      areas = matched.filter((a) => hits.get(a.id)! > 0).sort((x, y) => hits.get(y.id)! - hits.get(x.id)! || order.get(x.id)! - order.get(y.id)!);
    }
    const rows = areas.map((a) => {
      const r = rowOfArea(a);
      if (filtering) r.find = { n: hits.get(a.id)!, total: freeCheckDates.length, full: hits.get(a.id) === freeCheckDates.length };
      return r;
    });
    return { rows, matched, hits };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, zoneAreas, q, mode, weekStart, month, year, freeKey, freeWeeks, findStatus, today, bookingsByArea, market]);

  // ยังไม่ได้เลือก / พื้นที่ที่เลือกไม่ตรงคำค้น → พื้นที่แรกของรายการ (แค่ไม่ตรงตัวกรองวัน = เปิดดูต่อ)
  const selected = shown ? (matched.find((a) => a.id === selectedId) ?? (rows[0]?.area || matched[0])) : undefined;
  const rowOf = (areaId: string) => rows.find((r) => r.area.id === areaId) ?? (zoneAreas.find((a) => a.id === areaId) ? rowOfArea(zoneAreas.find((a) => a.id === areaId)!) : undefined);

  // ── โควตา (ตัวเลขตัวอย่าง) ──
  const [w0, w1] = mode === "year" ? [`${year}-01-01`, `${year}-12-31`] : mode === "month" ? [`${month.slice(0, 4)}-01-01`, `${month.slice(0, 4)}-12-31`] : [`${weekStart.slice(0, 4)}-01-01`, `${weekEnd.slice(0, 4)}-12-31`];
  const quotaDay = today < w0 || today > w1 ? w0 : today;
  const zoneBookings = zoneAreas.flatMap((a) => bookingsOf(a.id));
  const quotaUsed = shown ? quotaUsedOn(zoneBookings, quotaDay) : 0;
  const quotaLimit = Math.max(1, quotaLimitRaw ?? quotaUsed + 2);

  // ── จำค่า ──
  useEffect(() => {
    remember("ss-memo", { zone: zoneId, selected: selected?.id, mode, weekStart, month, year, quotaLimit: quotaLimitRaw, freeDays, freeWeeks, findStatus, areaMonth } satisfies Memo);
  });

  const isThisWeek = weekStart === ssWeekOf(today)[0];
  const isThisMonth = month === firstOfMonth(today);
  const isThisYear = year === yearOf(today);

  const setMode = (m: Mode) => {
    if (m === mode) return;
    if (m === "year") setYear(mode === "month" ? yearOf(month) : yearOf(addDays(weekStart, 3)));
    if (m === "month") {
      if (mode === "week") setMonth(firstOfMonth(isThisWeek ? today : addDays(weekStart, 3)));
      else if (yearOf(month) !== year) setMonth(year === yearOf(today) ? firstOfMonth(today) : `${year}-01-01`);
    }
    if (m === "week") {
      const mid = addDays(weekStart, 3);
      if (mode === "month") {
        if (mid.slice(0, 7) !== month.slice(0, 7)) setWeekStart(ssWeekOf(isThisMonth ? today : `${month.slice(0, 7)}-04`)[0]);
      } else if (yearOf(mid) !== year) setWeekStart(ssWeekOf(year === yearOf(today) ? today : `${year}-01-04`)[0]);
    }
    setModeState(m);
    setAreaMonth(false);
    setFocusDay(null);
  };

  return {
    zoneId,
    today,
    market,
    mode,
    setMode,
    weekStart,
    weekEnd,
    weekDays,
    month,
    monthEnd,
    monthDays,
    year,
    shown,
    loading,
    reloading: reloading && shown,
    reload,
    rows,
    matched,
    hits,
    selected,
    select: (id: string) => setSelectedId(id),
    rowOf,
    countRows: matched.length,
    bookingsOf,
    letterOf,
    statusOf,
    renewPrevOf,
    weekCells,
    monthCells,
    yearCells,
    weekHolders: (areaId: string) => {
      const cells = weekCells(areaId);
      return bookingsOf(areaId).filter((b) => cells.some((c) => c.holders.includes(b)));
    },
    monthBookings: (areaId: string) => bookingsOf(areaId).filter((b) => b.start <= monthEnd && b.end >= month),
    yearBookings: (areaId: string) => bookingsOf(areaId).filter((b) => b.start <= `${year}-12-31` && b.end >= `${year}-01-01`),
    shiftWeek: (n: number) => setWeekStart(addDays(weekStart, 7 * n)),
    thisWeek: () => setWeekStart(ssWeekOf(today)[0]),
    isThisWeek,
    shiftMonth: (n: number) => {
      setMonth(shiftMonth(month, n));
      setFocusDay(null);
    },
    thisMonth: () => {
      setMonth(firstOfMonth(today));
      setFocusDay(null);
    },
    isThisMonth,
    shiftYear: (n: number) => setYear(year + n),
    thisYear: () => setYear(yearOf(today)),
    isThisYear,
    // ── เดือน : ตารางทุกพื้นที่ → ปฏิทินพื้นที่ ──
    areaMonth: areaMonth && mode === "month",
    focusDay,
    openAreaMonth: (id: string, day?: string) => {
      setSelectedId(id);
      setAreaMonth(true);
      setFocusDay(day ?? null);
    },
    closeAreaMonth: () => {
      setAreaMonth(false);
      setFocusDay(null);
    },
    openWeekOf: (day: string) => {
      setWeekStart(ssWeekOf(day)[0]);
      setModeState("week");
      setAreaMonth(false);
      setFocusDay(null);
    },
    /** ลำดับของพื้นที่ที่เลือกในรายการ — (-1, n) = ไม่อยู่ในรายการ */
    areaPos: (): [number, number] => [rows.findIndex((r) => r.area.id === selected?.id), rows.length],
    areaAt: (n: number): Area | null => {
      const i = rows.findIndex((r) => r.area.id === selected?.id);
      if (i >= 0) {
        const j = i + n;
        return j < 0 || j >= rows.length ? null : rows[j].area;
      }
      const k = matched.findIndex((a) => a.id === selected?.id);
      if (k < 0 || n === 0) return null;
      const ok = new Set(rows.map((r) => r.area.id));
      for (let j = k + Math.sign(n); j >= 0 && j < matched.length; j += Math.sign(n)) if (ok.has(matched[j].id)) return matched[j];
      return null;
    },
    stepTo: (id: string) => {
      setSelectedId(id);
      setFocusDay(null);
    },
    // ── หาพื้นที่ ──
    freeDays,
    toggleFreeDay: (w: number) => setFreeDays(freeDays.includes(w) ? freeDays.filter((x) => x !== w) : [...freeDays, w]),
    clearFreeFilter: () => setFreeDays([]),
    freeWeeks,
    setFreeWeeks,
    findStatus,
    setFindStatus: setFindStatusState,
    dayFilter,
    filtering,
    findPeriod,
    freeRange,
    freeCheckDates,
    hitsOf: (areaId: string): [number, number] | null => (filtering ? [hits.get(areaId) ?? 0, freeCheckDates.length] : null),
    // ── โควตา ──
    quotaUsed,
    quotaLimit,
    setQuotaLimit: (v: number) => setQuotaLimit(Math.max(1, v)),
    // ── อื่น ๆ ──
    notices: (a: Area) => {
      const out: { kind: "repair" | "unclosed"; note?: string; no?: string }[] = [];
      const ticket = tickets.find((tk) => tk.areaId === a.id && tk.status !== "done");
      if (ticket || a.maintenance > 0) out.push({ kind: "repair", note: ticket ? ticket.title.th : undefined });
      for (const b of bookingsOf(a.id)) if (b.current && !b.isQuote && b.end < today) out.push({ kind: "unclosed", no: b.no });
      return out;
    },
    areaSharedIn: (areaId: string, from: string, to: string) => areaShared(bookingsOf(areaId), from, to),
    effectiveOn,
    cellFree,
  };
}

export type SsState = ReturnType<typeof useSsState>;
export type { DayCell };
