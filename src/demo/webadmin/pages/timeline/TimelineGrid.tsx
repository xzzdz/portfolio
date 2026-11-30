"use client";

// ตารางล็อก × วัน : หัววัน/ชื่อล็อกล็อกไว้ตอนเลื่อน, กดค้างลากเพื่อเลื่อน (ต้องขยับเกิน 6px ก่อน — คลิกแล้วมือสั่นยังเปิดช่องได้)

import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import { cn } from "@/lib/cn";
import { isoWeekday } from "@/lib/format";
import { statusPalette } from "../../../shared/status";
import { cellInfo, isClosedDate, isSharedIn, minColWidth, statusOf } from "../../../timeline";
import { useDemoStore } from "../../../store";
import { CcIcon, CountBadge, GroupsIcon, hatch, RepairBadge, Tick, tl } from "./parts";
import { useTlText } from "./text";
import type { TimelineState } from "./useTimelineState";

export const ROW_H = 30;
export const HEAD_H = 44;
export const LEFT_W = 216;
const PAN_SLOP = 6;

type Props = {
  st: TimelineState;
  onTip: (lines: string[], el: HTMLElement) => void;
  onTipEnd: () => void;
  /** ลากเลื่อนแล้วปล่อย ไม่นับเป็นการกดช่อง */
  panMovedRef: MutableRefObject<boolean>;
};

export function TimelineGrid({ st, onTip, onTipEnd, panMovedRef }: Props) {
  const tx = useTlText();
  const { t, idx } = tx;
  const tickets = useDemoStore((s) => s.tickets);
  const scroller = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [grabbing, setGrabbing] = useState(false);
  const pan = useRef<{ id: number; x: number; y: number; active: boolean } | null>(null);
  const { cols, rows, timeline, sel, today, from, to } = st;
  const panelOn = st.panel === "open";

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // เปลี่ยนช่วง/โซน/วันที่ขาย → กลับไปซ้ายสุด
  useEffect(() => {
    scroller.current?.scrollTo({ left: 0 });
  }, [from, to, st.view.zoneId, st.filters.sellKey]);

  // ยืดเต็มจอแต่ไม่เกิน 240 (กรองเหลือไม่กี่วัน ช่องจะไม่ยืดยาวเกิน)
  const colW = cols.length ? Math.min(240, Math.max(minColWidth[st.view.range], (width - LEFT_W) / cols.length)) : 0;
  const totalW = LEFT_W + colW * cols.length;

  // ── ลากเลื่อนตาราง (เมาส์ปุ่มซ้าย) ──
  const scaleOf = (el: HTMLElement) => el.getBoundingClientRect().width / el.offsetWidth || 1;
  const onPointerDown = (e: React.PointerEvent) => {
    const el = scroller.current;
    if (!el || e.pointerType !== "mouse" || e.button !== 0) return;
    const r = el.getBoundingClientRect();
    const scale = scaleOf(el);
    // กดที่แถบ scrollbar = ให้ scrollbar ลากเอง ไม่ลากซ้อน
    if ((e.clientX - r.left) / scale > el.clientWidth || (e.clientY - r.top) / scale > el.clientHeight) return;
    pan.current = { id: e.pointerId, x: e.clientX, y: e.clientY, active: false };
    panMovedRef.current = false;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const el = scroller.current;
    const p = pan.current;
    if (!el || !p || p.id !== e.pointerId) return;
    if (!p.active) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) <= PAN_SLOP) return;
      p.active = true;
      panMovedRef.current = true;
      setGrabbing(true);
      onTipEnd();
      el.setPointerCapture(e.pointerId);
    }
    const scale = scaleOf(el);
    el.scrollLeft -= (e.clientX - p.x) / scale;
    el.scrollTop -= (e.clientY - p.y) / scale;
    p.x = e.clientX;
    p.y = e.clientY;
  };
  const endPan = (e: React.PointerEvent) => {
    const p = pan.current;
    if (!p || p.id !== e.pointerId) return;
    pan.current = null;
    if (p.active) {
      setGrabbing(false);
      // click ของช่องมาหลัง pointerup ในรอบเดียวกัน → ล้างหลังจากนั้น
      window.setTimeout(() => (panMovedRef.current = false), 0);
    }
  };

  const tip = (lines: string[]) => (e: React.PointerEvent<HTMLElement>) => {
    if (pan.current?.active || e.pointerType !== "mouse") return;
    onTip(lines, e.currentTarget);
  };
  const pick = (areaId: string, day: string) => () => {
    if (panMovedRef.current) return;
    onTipEnd();
    st.select(areaId, day);
  };

  const selCids = new Set<string>();
  if (panelOn && sel) cellInfo(timeline, sel.areaId, sel.day).owners.forEach((b) => selCids.add(b.contractId));
  const dayForArea = cols.includes(today) || cols.length === 0 ? today : cols[0];

  if (rows.length === 0 || cols.length === 0) {
    return (
      <div className="grid flex-1 place-items-center border-t text-[13px]" style={{ borderColor: tl.line, color: tl.muted }}>
        {cols.length === 0 ? t("ช่วงนี้ไม่มีวันที่ขายที่เลือก") : st.zoneAreas.length === 0 ? t("โซนนี้ยังไม่มีล็อก") : t("ไม่พบล็อกตามตัวกรอง")}
      </div>
    );
  }

  return (
    <div
      ref={scroller}
      className={cn("thin-scroll relative min-h-0 flex-1 select-none overflow-auto border-t", grabbing && "cursor-grabbing")}
      style={{ borderColor: tl.line }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPan}
      onPointerCancel={endPan}
      onScroll={onTipEnd}
    >
      <div style={{ width: totalW }}>
        {/* หัววัน — ล็อกไว้ด้านบน */}
        <div className="sticky top-0 z-20 flex" style={{ height: HEAD_H }}>
          <div className="sticky left-0 z-30 flex shrink-0 items-center border-b border-r px-3 text-[15px] font-bold" style={{ width: LEFT_W, background: tl.headLeft, borderColor: tl.line, color: tl.text }}>
            {t("พื้นที่เช่า")}
          </div>
          {cols.map((d) => {
            const closed = isClosedDate(st.market, d);
            const wd = isoWeekday(d);
            const isToday = d === today;
            const dm = `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}`;
            return (
              <div
                key={d}
                className="flex shrink-0 flex-col items-center justify-center gap-0.5 border-b border-r"
                style={{ width: colW, background: closed ? tl.closedBg : wd >= 6 ? tl.weekendHead : "#fff", borderColor: tl.line }}
                onPointerEnter={closed ? tip([t("ตลาดปิด {day} {date} (วันปิดพิเศษ)", { day: tx.wdFull(wd), date: tx.date(d) })]) : undefined}
                onPointerLeave={onTipEnd}
              >
                <span className="text-[11.5px] font-semibold leading-tight" style={{ color: closed ? tl.closedText : isToday ? tl.greenDark : "#4B5049" }}>
                  {closed ? (tx.lang === "th" ? "ปิด" : "Closed") : tx.wdShort(wd)}
                </span>
                {isToday && !closed ? (
                  <span className="whitespace-nowrap rounded-full px-[5px] text-[10.5px] font-bold leading-[15px] text-white" style={{ background: tl.greenDark }}>
                    {dm}
                  </span>
                ) : (
                  <span className="text-[10.5px] leading-[15px]" style={{ color: closed ? tl.closedText : tl.muted }}>
                    {dm}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {rows.map((a) => {
          const status = idx.statusOfArea(a);
          const p = statusPalette[status];
          const current = idx.contractByArea.get(a.id);
          const customer = current ? idx.customerById.get(current.customerId) : undefined;
          const shared = isSharedIn(timeline, a.id, from, to);
          const cc = current?.kind === "contract" ? current.cancelDate : undefined;
          const ticket = a.maintenance > 0 ? tickets.find((tk) => tk.areaId === a.id && tk.status !== "done") : undefined;
          const leftSel = panelOn && sel?.areaId === a.id;
          return (
            <div key={a.id} data-row={a.name} className="flex border-b" style={{ height: ROW_H, borderColor: tl.line }}>
              {/* ชื่อล็อก : สีสถานะวันนี้แบบผังพื้นที่ + CC / แจ้งซ่อม / แชร์ */}
              <button
                type="button"
                data-tl-cell
                className="sticky left-0 z-10 flex shrink-0 items-center gap-1 border-r pr-2 text-left"
                style={{ width: LEFT_W, background: p.bg, borderColor: tl.line, boxShadow: leftSel ? `inset 0 0 0 2px ${tl.ring}` : undefined }}
                onClick={pick(a.id, dayForArea)}
                onPointerEnter={tip([
                  `${a.name} (${a.code}) · ${t("วันนี้{status}", { status: tx.status(status) })}`,
                  ...(current && customer ? [`${current.kind === "contract" ? t("สัญญา") : t("ใบเสนอราคา")} ${current.no} · ${tx.d(customer.shop)}`] : []),
                  ...(cc ? [`CC ${t("ยกเลิกล่วงหน้า")} ${tx.date(cc)}`] : []),
                  ...(ticket ? [`${t("แจ้งซ่อม:")} ${tx.d(ticket.title)} (${ticket.status === "inProgress" ? t("กำลังดำเนินการ") : t("รอดำเนินการ")})`] : []),
                  ...(shared ? [t("พื้นที่แชร์ — วันเดียวกันมีผู้เช่าได้หลายราย")] : []),
                  t("กดเพื่อดูเลขที่สัญญา/รายละเอียดด้านขวา"),
                ])}
                onPointerLeave={onTipEnd}
              >
                <span className="h-full w-1 shrink-0" style={{ background: p.fg }} />
                <span className="ml-1.5 flex min-w-0 flex-1 items-baseline gap-1">
                  <span className="truncate text-[13px] font-bold" style={{ color: tl.text }}>
                    {a.name}
                  </span>
                  <span className="truncate text-[11px]" style={{ color: tl.muted }}>
                    {a.code}
                  </span>
                </span>
                {shared && <GroupsIcon className="size-[15px] shrink-0" />}
                {cc && <CcIcon size={14} />}
                {ticket && <RepairBadge size={15} />}
                <span className="ml-1 max-w-[96px] truncate whitespace-nowrap text-[11px] font-semibold" style={{ color: p.strong }}>
                  {tx.status(status)}
                </span>
              </button>

              {cols.map((d) => {
                const c = cellInfo(timeline, a.id, d);
                const weekend = isoWeekday(d) >= 6;
                const box = "block h-full w-full rounded-[5px]";
                if (c.closed) {
                  return (
                    <div key={d} className="shrink-0 px-[2.5px] py-[3px]" style={{ width: colW }}>
                      <span className={cn(box, "border")} style={{ ...hatch, borderColor: tl.closedLine }} />
                    </div>
                  );
                }
                const selected = panelOn && sel?.areaId === a.id && sel.day === d;
                const sameContract = !selected && panelOn && sel?.areaId === a.id && c.owners.some((b) => selCids.has(b.contractId));
                const ring = selected ? `inset 0 0 0 2.2px ${tl.ring}` : sameContract ? `inset 0 0 0 1.4px ${tl.ring}66` : undefined;
                // ใบเสนอราคาที่ทับวันเดียวกับสัญญา ไม่นับเป็นคนขาย
                const sellers = c.on.filter((b) => !b.isQuote);
                const marks = sellers.length ? sellers : c.on;
                let lines: string[];
                let face: React.ReactNode;
                if (c.on.length) {
                  lines = [`${a.name} · ${tx.date(d)}`, ...c.on.flatMap((b) => [`${tx.docKind(b)} ${b.no} · ${tx.nameOf(b)}`, `· ${tx.status(statusOf(timeline, b))}${b.start === d ? ` · ${t("เริ่มวันนี้")}` : ""}${b.ccDate ? ` · CC ${tx.ccText(b)}` : ""}`])];
                  face = (
                    <span className={cn(box, "grid place-items-center border")} style={{ background: tl.occBg, borderColor: tl.occBorder, boxShadow: ring }}>
                      {marks.length > 1 ? <CountBadge n={marks.length} /> : <Tick />}
                    </span>
                  );
                } else if (c.owners.length) {
                  if (c.idle.length) {
                    const shared2 = c.idle.some((b) => b.shared);
                    lines = [`${a.name} · ${tx.date(d)} · ${t("ไม่มีคนขายวันนี้")}`, ...c.idle.map((b) => t("{no} ขาย {days} (ไม่ได้ขายวันนี้)", { no: b.no, days: tx.daysLabel(b.days) })), shared2 ? t("พื้นที่แชร์ — เพิ่มผู้เช่าวันนี้ได้") : t("พื้นที่ส่วนตัว — ต้องแชร์พื้นที่ก่อนถึงเพิ่มผู้เช่าได้")];
                  } else {
                    lines = [`${a.name} · ${tx.date(d)} · ${tx.status(statusOf(timeline, c.bound!))}`, tx.boundText(c.bound!)];
                  }
                  face = <span className={cn(box, "border-[1.2px] bg-white")} style={{ borderColor: tl.idleBorder, boxShadow: ring }} />;
                } else {
                  lines = [`${a.name} · ${tx.date(d)} · ${t("ว่าง")}`, t("กดเพื่อทำสัญญาหรือเสนอราคาวันนี้")];
                  face = <span className={box} style={{ background: tl.emptyBg, boxShadow: ring }} />;
                }
                return (
                  <div key={d} className="shrink-0 px-[2.5px] py-[3px]" style={{ width: colW, background: weekend ? tl.weekendBody : undefined }}>
                    <button type="button" data-tl-cell data-day={d} className="block h-full w-full cursor-pointer rounded-[5px] transition-transform hover:scale-[1.04] focus-visible:outline-2" onClick={pick(a.id, d)} onPointerEnter={tip(lines)} onPointerLeave={onTipEnd} aria-label={lines.join(" ")}>
                      {face}
                    </button>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
