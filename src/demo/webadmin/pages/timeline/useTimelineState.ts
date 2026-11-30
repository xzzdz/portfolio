"use client";

// ViewModel ของตารางเช่าตามช่วงเวลา : โซน / ช่วงวันที่ / วันที่ขาย / ตัวกรอง / การโหลด / ช่องที่เลือก
// คงเงื่อนไขของระบบจริง :
//   - ข้อมูลผูกกับ "โซน + เดือนที่โหลด" (dataKey) — ตาราง/แผง/ปุ่มใช้ได้เฉพาะเมื่อตรงกับช่วงที่เลือกอยู่ (wantKey)
//   - คำขอเก่าที่ตอบกลับทีหลังถูกทิ้งด้วยเลขคำขอ / เลื่อนสัปดาห์ในเดือนเดิมไม่ต้องดึงใหม่

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AreaStatus } from "../../../data/types";
import { useDemoStore } from "../../../store";
import { buildTimeline, columns, isMarketOpen, isSharedIn, loadWindow, monthOf, occupantsOn, sellKeyOf, sellPresets, shiftRange, statusCounts, statusesIn, weekOf, type TimelineRange } from "../../../timeline";
import { useDemoIndex } from "../../../useIndex";
import { useAdmin } from "../../AdminContext";

export type TlShow = "all" | "occupied" | "vacant";

type View = { zoneId: string; range: TimelineRange; anchor: string; custom: [string, string] | null };
type Filters = { sellKey: string; sellCustom: number[]; query: string; show: TlShow; sharedOnly: boolean; status: AreaStatus | null };
type Memo = { view: View; filters: Filters; loaded: string[] };

export type TlSelection = { areaId: string; day: string; seq: number };

const windowOf = (v: View): [string, string] => (v.range === "week" ? weekOf(v.anchor) : v.range === "month" ? monthOf(v.anchor) : (v.custom ?? weekOf(v.anchor)));

/** ชุดข้อมูลที่ช่วงที่เลือกต้องใช้ — โหลดทีละโซนทีละเดือน */
const keyOf = (v: View) => {
  const [ws, we] = loadWindow(...windowOf(v));
  return `${v.zoneId}|${ws}|${we}`;
};

export function useTimelineState(initialZone: string, onZoneChange?: (zoneId: string) => void) {
  const { recall, remember } = useAdmin();
  const [saved] = useState(() => recall("timeline") as Memo | undefined);
  const today = useDemoStore((s) => s.today);
  const areas = useDemoStore((s) => s.areas);
  const zones = useDemoStore((s) => s.zones);
  const contracts = useDemoStore((s) => s.contracts);
  const pastContracts = useDemoStore((s) => s.pastContracts);
  const market = useDemoStore((s) => s.market);
  const idx = useDemoIndex();

  // โซนด้านบนเปลี่ยนแล้วกลับมา → ใช้โซนด้านบน / ไม่งั้นค่าที่จำไว้
  const [view, setView] = useState<View>(() => (saved ? { ...saved.view, zoneId: initialZone } : { zoneId: initialZone, range: "week", anchor: today, custom: null }));
  const [filters, setFilters] = useState<Filters>(() => saved?.filters ?? { sellKey: "all", sellCustom: [], query: "", show: "all", sharedOnly: false, status: null });
  const [queryInput, setQueryInput] = useState(filters.query);
  const [loaded, setLoaded] = useState<Set<string>>(() => new Set(saved?.loaded ?? []));
  const [refreshing, setRefreshing] = useState(false);
  const [panel, setPanel] = useState<"open" | "closing" | "closed">("closed");
  const [sel, setSel] = useState<TlSelection | null>(null);
  const req = useRef(0);
  const typing = useRef<number | undefined>(undefined);
  const refreshTimer = useRef<number | undefined>(undefined);

  const [from, to] = windowOf(view);
  const wantKey = keyOf(view);
  const shown = loaded.has(wantKey);
  const loading = !shown || refreshing;

  // จำค่าไว้ตอนออกไปหน้าอื่นแล้วกลับมา
  useEffect(() => {
    remember("timeline", { view, filters, loaded: [...loaded] } satisfies Memo);
  }, [remember, view, filters, loaded]);

  // โหลดโซน/เดือนที่ยังไม่มี — ผลของคำขอที่ไม่ใช่ล่าสุดถูกทิ้ง
  useEffect(() => {
    if (loaded.has(wantKey)) return;
    const id = ++req.current;
    const timer = window.setTimeout(
      () => {
        if (id !== req.current) return;
        setLoaded((prev) => new Set(prev).add(wantKey));
      },
      300 + Math.round(Math.random() * 360),
    );
    return () => window.clearTimeout(timer);
  }, [wantKey, loaded]);

  useEffect(
    () => () => {
      window.clearTimeout(typing.current);
      window.clearTimeout(refreshTimer.current);
    },
    [],
  );

  const timeline = useMemo(() => buildTimeline({ contracts, pastContracts, market, today }, idx), [contracts, pastContracts, market, today, idx]);

  const sellDays = filters.sellKey === "custom" ? filters.sellCustom : (sellPresets.find((p) => p.key === filters.sellKey)?.days ?? []);
  const sellDaysKey = sellDays.join(",");
  const cols = useMemo(() => columns(from, to, sellDays, market), [from, to, sellDaysKey, market]); // eslint-disable-line react-hooks/exhaustive-deps

  const zoneAreas = useMemo(() => areas.filter((a) => a.zoneId === view.zoneId), [areas, view.zoneId]);

  // แถวที่ผ่านตัวกรองทุกตัวยกเว้นสถานะ = ฐานของยอดตามสถานะในแถบสรุป
  const q = filters.query.trim().toLowerCase();
  const baseRows = useMemo(
    () =>
      zoneAreas.filter((a) => {
        if (filters.sharedOnly && !isSharedIn(timeline, a.id, from, to)) return false;
        if (q) {
          const hit =
            a.name.toLowerCase().includes(q) ||
            a.code.toLowerCase().includes(q) ||
            (timeline.byArea.get(a.id) ?? []).some((b) => {
              if (b.start > to || b.end < from) return false;
              const c = idx.customerById.get(b.customerId);
              return [b.no, c?.shop.th, c?.shop.en, c?.name.th, c?.name.en].some((v) => v?.toLowerCase().includes(q));
            });
          if (!hit) return false;
        }
        if (filters.show !== "all") {
          // นับจากติ๊ก (มีคนขาย) — วันปิดพิเศษไม่นับ
          const busy = cols.some((d) => isMarketOpen(market, d) && occupantsOn(timeline, a.id, d).length > 0);
          if (filters.show === "occupied" && !busy) return false;
          if (filters.show === "vacant" && busy) return false;
        }
        return true;
      }),
    [zoneAreas, filters.sharedOnly, filters.show, q, timeline, from, to, cols, market, idx],
  );
  const rows = useMemo(() => (filters.status ? baseRows.filter((a) => statusesIn(timeline, a.id, cols).has(filters.status!)) : baseRows), [baseRows, filters.status, timeline, cols]);
  const counts = useMemo(() => statusCounts(timeline, baseRows, cols), [timeline, baseRows, cols]);

  const activeOptionCount = (q ? 1 : 0) + (filters.show !== "all" ? 1 : 0) + (filters.sharedOnly ? 1 : 0);
  const filtering = filters.status !== null || activeOptionCount > 0;

  // ── เหตุการณ์ ──

  const closePanel = useCallback(() => setPanel((p) => (p === "open" ? "closing" : p)), []);

  /** เปลี่ยนโซน/ช่วง — ข้อมูลของช่วงใหม่ยังไม่มา = ปิดแผง (สัญญา/ปุ่มในแผงเป็นของช่วงเก่า) */
  const changeView = (next: View) => {
    setView(next);
    if (next.zoneId !== view.zoneId || !loaded.has(keyOf(next))) closePanel();
  };

  const setZone = (zoneId: string) => {
    if (zoneId === view.zoneId) return;
    changeView({ ...view, zoneId });
    onZoneChange?.(zoneId);
  };
  const shift = (dir: number) => changeView({ ...view, ...shiftRange(view.range, view.anchor, view.custom, dir) });
  const setRange = (range: TimelineRange, picked?: [string, string]) => {
    if (range === "custom") {
      if (!picked) return;
      changeView({ ...view, range, custom: picked });
    } else {
      // เปลี่ยนจากหลายวันกลับมา ให้อยู่ที่วันแรกของช่วงเดิม
      changeView({ ...view, range, anchor: view.range === "custom" && view.custom ? view.custom[0] : view.anchor });
    }
  };
  const goToday = () => changeView({ ...view, range: view.range === "custom" ? "week" : view.range, anchor: today });

  const setSell = (key: string, days?: number[]) => {
    if (key === "custom") {
      if (!days) return;
      setFilters((f) => ({ ...f, sellCustom: days, sellKey: sellKeyOf(days, market) }));
    } else setFilters((f) => ({ ...f, sellKey: key }));
  };
  const setStatus = (status: AreaStatus | null) => setFilters((f) => ({ ...f, status }));
  const setShow = (show: TlShow) => setFilters((f) => ({ ...f, show }));
  const setSharedOnly = (sharedOnly: boolean) => setFilters((f) => ({ ...f, sharedOnly }));
  /** คำค้นจากปุ่ม/ป้ายตัวกรอง — กรองทันที */
  const setQuery = (query: string) => {
    window.clearTimeout(typing.current);
    setQueryInput(query);
    setFilters((f) => ({ ...f, query }));
  };
  /** พิมพ์ค้นหา : รอหยุดพิมพ์ 200ms ค่อยกรอง (โซนละหลายร้อยล็อกในระบบจริง) */
  const typeQuery = (query: string) => {
    setQueryInput(query);
    window.clearTimeout(typing.current);
    typing.current = window.setTimeout(() => setFilters((f) => ({ ...f, query })), 200);
  };
  const clearOptions = () => {
    window.clearTimeout(typing.current);
    setQueryInput("");
    setFilters((f) => ({ ...f, query: "", show: "all", sharedOnly: false }));
  };
  const clearFilters = () => {
    clearOptions();
    setStatus(null);
  };

  /** กดโหลดใหม่ : ตารางเดิมยังอยู่ (ข้อมูลยังเป็นของช่วงนี้) แค่มีแถบโหลดด้านบน */
  const refresh = () => {
    setRefreshing(true);
    window.clearTimeout(refreshTimer.current);
    refreshTimer.current = window.setTimeout(() => setRefreshing(false), 450 + Math.round(Math.random() * 350));
  };

  /** เลือกช่องล็อก [areaId] วัน [day] — ยังไม่มีข้อมูลของช่วงนี้ = เปิดแผงไม่ได้ */
  const select = (areaId: string, day: string) => {
    if (!shown) return false;
    setSel((s) => ({ areaId, day, seq: (s?.seq ?? 0) + 1 }));
    setPanel("open");
    return true;
  };

  return {
    today,
    zones,
    market,
    timeline,
    view,
    from,
    to,
    cols,
    sellDays,
    filters,
    queryInput,
    shown,
    loading,
    refreshing,
    rows,
    zoneAreas,
    counts,
    activeOptionCount,
    filtering,
    panel,
    sel,
    setZone,
    shift,
    setRange,
    goToday,
    setSell,
    setStatus,
    setShow,
    setSharedOnly,
    setQuery,
    typeQuery,
    clearOptions,
    clearFilters,
    refresh,
    select,
    closePanel,
    panelClosed: () => setPanel((p) => (p === "closing" ? "closed" : p)),
  };
}

export type TimelineState = ReturnType<typeof useTimelineState>;
