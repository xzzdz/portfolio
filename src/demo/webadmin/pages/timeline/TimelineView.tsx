"use client";

// "ตารางเช่าตามช่วงเวลา" — มุมมองปฏิทินของหน้าพื้นที่เช่า (เดโม่ของฟีเจอร์ที่ทำในระบบจริง พ.ย. 2569)
//
//   [ โซน E · 10 ล็อก แสดงพร้อมกัน | 7 วัน | ■ เช่าอยู่ 5 ■ ใกล้หมดสัญญา 0 … ]
//   ┌ ภาพรวมการจอง / ตารางเช่าตามช่วงเวลา                       ✓ มีคนขาย □ มีสัญญา ไม่ได้ขาย ■ ว่าง ┐   ┌ แผงขวา ┐
//   │ โซน[▼] [รายสัปดาห์|กำหนดหลายวัน|รายเดือน] ‹ 1 ธ.ค. – 7 ธ.ค. › วันที่ขาย[▼]      ⟳ ตัวเลือกเพิ่มเติม │   │ ลอยทับ  │
//   │ พื้นที่เช่า          │ จ. 1/12 │ อ. 2/12 │ …   ← หัววัน/ชื่อล็อกล็อกไว้ตอนเลื่อน                    │   │ เต็มสูง │
//   └────────────────────────────────────────────────────────────────────────────────────┘   └────────┘

import { ChevronLeft, ChevronRight, Info, RotateCw, Search, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { isoWeekday } from "@/lib/format";
import type { AreaStatus } from "../../../data/types";
import { statusPalette } from "../../../shared/status";
import { useDemoStore } from "../../../store";
import { bookingsOf, isClosedDate, opensOn, sellingLocksOn, sellPresets, type TimelineRange } from "../../../timeline";
import { statusOrder } from "../../../selectors";
import { useAdmin } from "../../AdminContext";
import { TenantDrawer } from "../shared";
import { CcIcon, Chip, CountBadge, GroupsIcon, hatch, RepairBadge, Tick, tl, TlSelect, useDismiss } from "./parts";
import { useTlText } from "./text";
import { ContractDialog, PastContractDialog, RangeDialog, ShareDialog, WeekdayDialog } from "./TimelineDialogs";
import { HEAD_H, LEFT_W, ROW_H, TimelineGrid } from "./TimelineGrid";
import { TimelinePanel, type PanelAct } from "./TimelinePanel";
import { useTimelineState } from "./useTimelineState";

type Tip = { lines: string[]; x: number; y: number; below: boolean };

export function TimelineView({ initialZone, onZoneChange, height = 600 }: { initialZone: string; onZoneChange?: (zoneId: string) => void; height?: number }) {
  const st = useTimelineState(initialZone, onZoneChange);
  const tx = useTlText();
  const { t, d, overlay, modal, drawer, openModal, openDrawer, toast } = useAdmin();
  const areaById = tx.idx.areaById;
  const shareContracts = useDemoStore((s) => s.shareContracts);
  const root = useRef<HTMLDivElement>(null);
  const panelEl = useRef<HTMLElement>(null);
  const panMovedRef = useRef(false);
  const [tip, setTip] = useState<Tip | null>(null);
  const tipTimer = useRef<number | undefined>(undefined);
  const zone = st.zones.find((z) => z.id === st.view.zoneId);
  const zoneName = zone ? d(zone.name) : "-";
  const hasClosed = st.cols.some((c) => isClosedDate(st.market, c));

  // ── tooltip หลายบรรทัด (ชี้ค้าง 400ms) ──
  const onTip = (lines: string[], el: HTMLElement) => {
    window.clearTimeout(tipTimer.current);
    tipTimer.current = window.setTimeout(() => {
      const r = root.current;
      if (!r || !el.isConnected) return;
      const rr = r.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      // เดโม่ถูกย่อด้วย CSS zoom — แปลงพิกัดหน้าจอกลับเป็นพิกัดในกล่อง
      const scale = rr.width / r.offsetWidth || 1;
      const x = (er.left + er.width / 2 - rr.left) / scale;
      const top = (er.top - rr.top) / scale;
      const below = top < 120;
      setTip({ lines, x: Math.min(Math.max(x, 170), r.offsetWidth - 170), y: below ? (er.bottom - rr.top) / scale + 6 : top - 6, below });
    }, 400);
  };
  const onTipEnd = () => {
    window.clearTimeout(tipTimer.current);
    setTip(null);
  };
  useEffect(() => () => window.clearTimeout(tipTimer.current), []);

  // ── ปิดแผง : กดนอกแผงที่ไม่ใช่ช่องในตาราง / Esc (เฉพาะตอนไม่มีหน้าต่างอื่นเปิดทับ) ──
  const panelOpen = st.panel === "open";
  const closePanel = st.closePanel;
  useEffect(() => {
    if (!panelOpen || modal || drawer) return;
    let down: { x: number; y: number } | null = null;
    const outside = (target: EventTarget | null) => {
      const el = target as Element | null;
      if (!el || !(el instanceof Element)) return false;
      if (panelEl.current?.contains(el)) return false;
      return !el.closest("[data-tl-cell]") && !el.closest("[data-admin-layer]");
    };
    const onDown = (e: PointerEvent) => {
      down = outside(e.target) ? { x: e.clientX, y: e.clientY } : null;
    };
    const onUp = (e: PointerEvent) => {
      const start = down;
      down = null;
      // กดลง-ปล่อยไม่ขยับ (ไม่ใช่ลากเลื่อนตาราง) นอกแผง = ปิด
      if (start && !panMovedRef.current && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) closePanel();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closePanel();
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointerup", onUp, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [panelOpen, modal, drawer, closePanel]);

  // ── ปุ่มในแผง ──
  const act = (a: PanelAct) => {
    const sel = st.sel;
    const area = sel ? areaById.get(sel.areaId) : undefined;
    if (!sel || !area) return;
    const holders = bookingsOf(st.timeline, area.id);
    switch (a.kind) {
      case "new":
      case "quote": {
        const shared = holders.some((b) => b.shared && b.start <= sel.day && sel.day <= b.end) && !!a.days;
        openModal(<ContractDialog area={area} zoneName={zoneName} kind={a.kind === "quote" ? "quote" : "contract"} start={a.start ?? sel.day} days={a.days ?? (st.sellDays.length && st.sellDays.length < 7 ? st.sellDays : [])} shared={shared} onSaved={() => st.select(area.id, sel.day)} />);
        break;
      }
      case "share": {
        const owner = a.booking!;
        // แชร์ทั้งสายต่อสัญญา (ระบบหาสัญญาแรกของสายให้)
        const chain = holders.filter((b) => !b.isQuote && !b.shared && b.chainKey === owner.chainKey).sort((x, y) => (x.start < y.start ? -1 : 1));
        openModal(
          <ShareDialog
            area={area}
            owner={owner}
            chain={chain}
            onConfirm={() => {
              shareContracts(chain.map((b) => b.contractId));
              toast(t("แชร์พื้นที่แล้ว {n} สัญญา — เพิ่มผู้เช่าวัน{day}ได้เลย", { n: chain.length, day: tx.wdFull(isoWeekday(sel.day)) }), "success");
              st.select(area.id, sel.day);
            }}
          />,
        );
        break;
      }
      case "open": {
        const b = a.booking!;
        if (b.past || b.isQuote) openModal(<PastContractDialog booking={b} area={area} today={st.today} nearDays={st.timeline.nearDays} />);
        else openDrawer(<TenantDrawer contractId={b.contractId} />);
        break;
      }
    }
  };

  const openRange = () => {
    const [s, e] = st.view.range === "custom" && st.view.custom ? st.view.custom : [st.from, st.to];
    openModal(<RangeDialog start={s} end={e} today={st.today} onOk={(r) => st.setRange("custom", r)} />);
  };
  const setRange = (r: TimelineRange) => (r === "custom" ? openRange() : st.setRange(r));
  const openWeekdays = () => {
    const open = [1, 2, 3, 4, 5, 6, 7].filter((w) => opensOn(st.market, w));
    const now = st.sellDays;
    openModal(
      <WeekdayDialog
        initial={now.length ? now.filter((w) => open.includes(w)) : open}
        opensOn={(w) => opensOn(st.market, w)}
        selling={st.shown ? Object.fromEntries(open.map((w) => [w, sellingLocksOn(st.timeline, st.zoneAreas, w, st.from, st.to)])) : null}
        period={`${tx.date(st.from)} – ${tx.date(st.to)}`}
        onOk={(days) => st.setSell("custom", days)}
      />,
    );
  };

  const activeFilters: [string, string, () => void][] = [
    ...(st.filters.status ? [["status", `${t("สถานะ:")} ${tx.status(st.filters.status)}`, () => st.setStatus(null)] as [string, string, () => void]] : []),
    ...(st.filters.query.trim() ? [["query", `${t("ค้นหา")} "${st.filters.query.trim()}"`, () => st.setQuery("")] as [string, string, () => void]] : []),
    ...(st.filters.show !== "all" ? [["show", st.filters.show === "occupied" ? t("มีคนขาย") : t("ไม่มีคนขาย"), () => st.setShow("all")] as [string, string, () => void]] : []),
    ...(st.filters.sharedOnly ? [["shared", t("เฉพาะพื้นที่แชร์"), () => st.setSharedOnly(false)] as [string, string, () => void]] : []),
  ];

  const lockCount = st.shown ? st.rows.length : null;
  const sellItems = [...sellPresets.map((p) => ({ value: p.key, label: t(p.label) })), { value: "custom", label: t("กำหนดเอง...") }];
  const sellDisplay = st.filters.sellKey === "custom" ? `${t("กำหนดเอง:")} ${tx.daysLabel(st.sellDays)}` : (sellItems.find((i) => i.value === st.filters.sellKey)?.label ?? "");

  return (
    <div ref={root} className="relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80" style={{ height, background: tl.page, color: tl.text }}>
      {/* แถบบน : โซน · จำนวนล็อก | จำนวนวัน | ยอดตามสถานะ (กดเพื่อกรอง) */}
      <div className="shrink-0 border-b px-4 py-[5px]" style={{ background: tl.strip, borderColor: tl.line }}>
        <div className="flex min-h-[24px] flex-wrap items-center justify-center gap-y-1">
          <span className="text-[13px]" style={{ color: tl.muted }}>
            {zoneName} ·{" "}
          </span>
          {lockCount !== null && st.filtering && <span className="ml-1 text-[13px]">{tx.lang === "th" ? "แสดง" : "Showing"}</span>}
          <b className="ml-1 text-[14px]">{lockCount !== null ? t("{n} ล็อก", { n: lockCount }) : t("กำลังโหลด")}</b>
          <span className="ml-1.5 text-[13px]" style={{ color: st.filtering ? tl.muted : tl.text }}>
            {lockCount === null ? "" : st.filtering ? t("จาก {n} ล็อก", { n: st.zoneAreas.length }) : t("แสดงพร้อมกัน")}
          </span>
          <Sep />
          <span className="text-[12px]" style={{ color: tl.muted }}>
            {st.filters.sellKey === "all" ? t("{n} วัน", { n: st.cols.length }) : `${t("{n} วัน", { n: st.cols.length })} · ${tx.daysLabel(st.sellDays)}`}
          </span>
          {st.shown && (
            <>
              <Sep />
              <div className="flex flex-wrap items-center gap-0.5">
                {statusOrder.map((s) => (
                  <StatusTotal key={s} s={s} n={st.counts[s]} on={st.filters.status === s} label={tx.status(s)} onClick={() => st.setStatus(st.filters.status === s ? null : s)} />
                ))}
                <span
                  className="ml-1 grid place-items-center"
                  onPointerEnter={(e) =>
                    onTip(
                      [
                        t("นับตามวันที่แสดงในตาราง (เฉพาะวันที่ตลาดเปิด) และตัวกรองที่ใช้อยู่"),
                        t("เลือกวันที่ขาย เช่น เฉพาะวันพุธ = นับเฉพาะวันพุธ"),
                        t("ว่าง = ไม่มีสัญญา/ใบเสนอราคาถือล็อกเลยทุกวันที่แสดง"),
                        t("ล็อกที่เปลี่ยนสถานะกลางช่วง นับในทุกสถานะที่มี"),
                        t("กดสถานะ = แสดงเฉพาะสถานะนั้น / กดซ้ำ = ทั้งหมด"),
                      ],
                      e.currentTarget,
                    )
                  }
                  onPointerLeave={onTipEnd}
                >
                  <Info className="size-[15px]" style={{ color: tl.muted }} />
                </span>
              </div>
            </>
          )}
        </div>
        {activeFilters.length > 0 && st.shown && (
          <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
            <span className="text-[12px]" style={{ color: tl.muted }}>
              {t("กรองอยู่:")}
            </span>
            {activeFilters.map(([k, label, remove]) => (
              <button key={k} type="button" onClick={remove} title={t("เอาตัวกรองนี้ออก")} className="flex max-w-[220px] items-center gap-1 rounded-full border bg-white py-[2px] pl-2.5 pr-1.5 text-[12px] hover:bg-slate-50" style={{ borderColor: "#CFD2CC" }}>
                <span className="truncate">{label}</span>
                <X className="size-3.5 shrink-0" style={{ color: tl.muted }} />
              </button>
            ))}
            <button type="button" onClick={st.clearFilters} className="rounded-md px-1.5 py-0.5 text-[12px] font-semibold hover:bg-white" style={{ color: tl.greenDark }}>
              {t("ล้างทั้งหมด")}
            </button>
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 p-2.5">
        <div className="flex h-full flex-col overflow-hidden rounded-2xl border bg-white shadow-[0_2px_6px_rgba(0,0,0,0.06)]" style={{ borderColor: tl.line }}>
          {/* หัวการ์ด + คำอธิบายสัญลักษณ์ */}
          <div className="flex items-start gap-4 px-5 pb-3 pt-3.5">
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-semibold" style={{ color: tl.greenDark }}>
                {t("ภาพรวมการจอง")}
              </div>
              <div className="text-[20px] font-medium leading-snug">{t("ตารางเช่าตามช่วงเวลา")}</div>
              <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-[1.35]" style={{ color: tl.muted }}>
                {st.shown ? `${st.filtering ? t("แสดง {n} จาก {all} ล็อกของ{zone}ตามตัวกรอง", { n: st.rows.length, all: st.zoneAreas.length, zone: zoneName }) : t("แสดงครบ {n} ล็อกของ{zone}", { n: st.zoneAreas.length, zone: zoneName })} · ${t("ติ๊ก = วันที่มีคนขาย · สีชื่อล็อก = สถานะแบบผังพื้นที่ · กดช่องหรือชื่อล็อกเพื่อดูสัญญา")}` : t("เลือกโซนแล้วดูล็อกทั้งโซนในตารางเดียว")}
              </p>
            </div>
            <div className="flex max-w-[52%] flex-wrap items-center justify-end gap-x-3.5 gap-y-1.5 pt-1 text-[12.5px]">
              <Legend icon={<Tick size={15} />} label={t("มีคนขาย")} />
              <Legend icon={<span className="h-3.5 w-5 rounded-[3px] border-[1.2px] bg-white" style={{ borderColor: tl.idleBorder }} />} label={t("มีสัญญา ไม่ได้ขาย")} />
              <Legend icon={<span className="h-3.5 w-5 rounded-[3px]" style={{ background: tl.emptyBg }} />} label={t("ว่าง")} />
              <Legend icon={<CountBadge n={2} size={15} />} label={t("ขายหลายราย")} />
              <Legend icon={<CcIcon size={14} />} label={t("ยกเลิกล่วงหน้า")} />
              <Legend icon={<RepairBadge size={15} />} label={t("แจ้งซ่อม")} />
              <Legend icon={<GroupsIcon className="size-[15px]" />} label={t("พื้นที่แชร์")} />
              {hasClosed && <Legend icon={<span className="size-[13px] rounded-[3px] border" style={{ ...hatch, borderColor: tl.closedLine }} />} label={t("ตลาดปิด")} />}
            </div>
          </div>
          <div className="h-px shrink-0" style={{ background: tl.line }} />

          {/* แถบเครื่องมือ */}
          <div className="flex shrink-0 items-end gap-2 px-3.5 py-3">
            <div className="flex min-w-0 flex-1 flex-wrap items-end gap-x-3 gap-y-2.5">
              <TlSelect label={t("โซน")} value={st.view.zoneId} display={zoneName} width={150} items={st.zones.map((z) => ({ value: z.id, label: d(z.name) }))} onChange={st.setZone} searchHint={t("ค้นหาโซน")} emptyText={t("ไม่พบข้อมูล")} />
              <div className="flex h-10 items-center rounded-[10px] border p-1" style={{ background: tl.segBg, borderColor: tl.line }}>
                {(["week", "custom", "month"] as const).map((r) => (
                  <button key={r} type="button" onClick={() => setRange(r)} className={cn("h-full whitespace-nowrap rounded-[7px] px-2.5 text-[12.5px] font-semibold transition", st.view.range === r && "bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)]")} style={{ color: st.view.range === r ? tl.greenDark : tl.text }}>
                    {r === "week" ? t("รายสัปดาห์") : r === "custom" ? t("กำหนดหลายวัน") : t("รายเดือน")}
                  </button>
                ))}
              </div>
              <div className="flex items-center">
                <NavBtn label={t("ก่อนหน้า")} onClick={() => st.shift(-1)}>
                  <ChevronLeft className="size-5" />
                </NavBtn>
                <button type="button" onClick={st.view.range === "custom" ? openRange : st.goToday} title={st.view.range === "custom" ? t("กำหนดช่วงวันที่") : t("กลับไปวันนี้")} className="min-w-[138px] whitespace-nowrap rounded-md px-1.5 py-2 text-center text-[13px] font-semibold hover:bg-slate-50">
                  {tx.period(st.from, st.to)}
                </button>
                <NavBtn label={t("ถัดไป")} onClick={() => st.shift(1)}>
                  <ChevronRight className="size-5" />
                </NavBtn>
                <span className="w-1.5" />
                <NavBtn label={t("โหลดข้อมูลใหม่")} onClick={st.refresh}>
                  <RotateCw className={cn("size-[17px]", st.refreshing && "animate-spin")} />
                </NavBtn>
              </div>
              <TlSelect label={t("วันที่ขาย")} value={st.filters.sellKey} display={sellDisplay} width={140} items={sellItems} onChange={(v) => (v === "custom" ? openWeekdays() : st.setSell(v))} searchHint={t("ค้นหาวัน")} emptyText={t("ไม่พบวันที่ค้นหา")} />
            </div>
            <MoreOptions st={st} />
          </div>

          {/* ตาราง : ข้อมูลช่วงอื่นไม่แสดง — รอ = โครงตาราง / โหลดใหม่ช่วงเดิม = ตารางเดิมอยู่ + แถบโหลด */}
          <div className="relative flex min-h-0 flex-1 flex-col">
            {st.shown ? <TimelineGrid st={st} onTip={onTip} onTipEnd={onTipEnd} panMovedRef={panMovedRef} /> : <Skeleton />}
            {st.loading && (
              <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 overflow-hidden">
                <div className="h-full w-2/5 animate-[tl-progress_900ms_ease-in-out_infinite]" style={{ background: tl.green }} />
              </div>
            )}
          </div>
        </div>
      </div>

      {tip && (
        <div className="pointer-events-none absolute z-50 max-w-[340px] rounded-md bg-[#323232]/95 px-2.5 py-1.5 shadow-lg" style={{ left: tip.x, top: tip.y, transform: tip.below ? "translateX(-50%)" : "translate(-50%, -100%)" }}>
          {/* บรรทัดละข้อความ — แบบเดียวกับที่แก้ tooltip ภาษาไทยบน Flutter Web */}
          {tip.lines.map((l, i) => (
            <div key={i} className="whitespace-nowrap text-[12px] leading-[1.45] text-white">
              {l}
            </div>
          ))}
        </div>
      )}

      {overlay && st.panel !== "closed" && createPortal(<TimelinePanel st={st} onAct={act} panelRef={panelEl} />, overlay)}
    </div>
  );
}


function Sep() {
  return <span className="mx-2.5 h-3.5 w-px" style={{ background: "#CFD2CC" }} />;
}

function Legend({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap">
      {icon}
      {label}
    </span>
  );
}

function NavBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} title={label} aria-label={label} className="grid size-8 shrink-0 place-items-center rounded-lg border bg-white hover:bg-slate-50" style={{ borderColor: tl.toolBorder }}>
      {children}
    </button>
  );
}

/** ยอดตามสถานะ — กด = กรองเฉพาะสถานะนั้น (ที่เลือก = พื้นสีสถานะ) / ไม่มีเลย = ตัวจาง กดไม่ได้ */
function StatusTotal({ s, n, on, label, onClick }: { s: AreaStatus; n: number; on: boolean; label: string; onClick: () => void }) {
  const p = statusPalette[s];
  const none = n === 0;
  return (
    <button type="button" disabled={none && !on} onClick={onClick} className="flex items-center gap-1 rounded-full border px-2 py-px disabled:cursor-default" style={{ background: on ? p.bg : "transparent", borderColor: on ? p.fg : "transparent" }}>
      <span className="size-2.5 rounded-[2px] border-[1.5px]" style={{ background: none ? "transparent" : p.bg, borderColor: none ? "#BFC3BC" : p.fg }} />
      <span className="text-[12.5px]" style={{ color: none ? tl.muted : tl.text }}>
        {label}
      </span>
      <b className="text-[13.5px]" style={{ color: none ? tl.muted : p.strong }}>
        {n}
      </b>
    </button>
  );
}

/** โครงตารางตอนกำลังโหลดโซน/เดือน (แถวสูงเท่าของจริง) */
function Skeleton() {
  return (
    <div className="flex-1 overflow-hidden border-t" style={{ borderColor: tl.line }}>
      <div style={{ height: HEAD_H }} />
      {Array.from({ length: 14 }, (_, i) => (
        <div key={i} className="flex gap-7 px-3 py-[7px]" style={{ height: ROW_H }}>
          <div className="animate-pulse rounded" style={{ width: LEFT_W - 40, background: tl.emptyBg }} />
          <div className="flex-1 animate-pulse rounded" style={{ background: `${tl.emptyBg}B3`, animationDelay: `${i * 40}ms` }} />
        </div>
      ))}
    </div>
  );
}

/** ตัวเลือกเพิ่มเติม : ค้นหา / แสดงล็อก (ดูจากติ๊ก) / เฉพาะพื้นที่แชร์ */
function MoreOptions({ st }: { st: ReturnType<typeof useTimelineState> }) {
  const { t } = useAdmin();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useDismiss(open, box, () => setOpen(false));
  const n = st.activeOptionCount;
  return (
    <div ref={box} className="relative shrink-0">
      <button type="button" onClick={() => setOpen(!open)} className="flex h-10 items-center gap-1.5 rounded-lg border bg-white px-3 text-[13px] font-semibold hover:bg-slate-50" style={{ borderColor: n > 0 ? tl.green : tl.toolBorder }} aria-expanded={open}>
        {t("ตัวเลือกเพิ่มเติม")}
        {n > 0 && (
          <span className="grid size-[18px] place-items-center rounded-full text-[11px] font-bold text-white" style={{ background: tl.green }}>
            {n}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-40 w-[340px] animate-[tl-pop_140ms_ease-out] rounded-xl border bg-white px-4 pb-3 pt-3.5 shadow-2xl" style={{ borderColor: tl.line }}>
          <div className="mb-1.5 text-[12px] font-semibold" style={{ color: tl.muted }}>
            {t("ค้นหา")}
          </div>
          <label className="flex h-9 items-center gap-1.5 rounded-md border px-2 focus-within:border-[#7CB342]" style={{ borderColor: tl.line }}>
            <Search className="size-[18px] shrink-0" style={{ color: tl.muted }} />
            <input autoFocus value={st.queryInput} onChange={(e) => st.typeQuery(e.target.value)} placeholder={t("ชื่อล็อก ผู้เช่า ร้าน หรือเลขสัญญา")} className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-[12.5px] placeholder:text-[#6B7069]" />
          </label>
          <div className="mb-1.5 mt-3.5 text-[12px] font-semibold" style={{ color: tl.muted }}>
            {t("แสดงล็อก (ดูจากติ๊กในวันที่แสดง)")}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", t("ทั้งหมด")],
                ["occupied", t("มีคนขาย")],
                ["vacant", t("ไม่มีคนขาย")],
              ] as const
            ).map(([v, label]) => (
              <Chip key={v} label={label} on={st.filters.show === v} onClick={() => st.setShow(v)} />
            ))}
          </div>
          <button type="button" onClick={() => st.setSharedOnly(!st.filters.sharedOnly)} className="mt-3 flex w-full items-center gap-2 py-1 text-left text-[13px]">
            <span className="grid size-[18px] place-items-center rounded-[4px] border-[1.5px]" style={{ background: st.filters.sharedOnly ? tl.green : "#fff", borderColor: st.filters.sharedOnly ? tl.green : "#BFC3BC" }}>
              {st.filters.sharedOnly && <span className="block h-2 w-1 -translate-y-px rotate-45 border-b-2 border-r-2 border-white" />}
            </span>
            <Users className="size-4" style={{ color: tl.shared }} />
            {t("เฉพาะพื้นที่แชร์ (shared space)")}
          </button>
          <div className="mt-2.5 flex items-center border-t pt-2" style={{ borderColor: tl.line }}>
            <button type="button" disabled={n === 0} onClick={st.clearOptions} className="rounded-md px-2 py-1.5 text-[13px] disabled:opacity-60" style={{ color: n === 0 ? tl.muted : tl.greenDark }}>
              {t("ล้างตัวกรอง")}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="ml-auto rounded-md px-2 py-1.5 text-[13px] font-semibold hover:bg-slate-50">
              {t("ปิด")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
