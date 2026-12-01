"use client";

// Timeline ทั้งปีต่อพื้นที่ (ss_timeline.dart)
//   1 แถว = 1 สัญญา (A, B, C …) ช่วงที่ใช้พื้นที่ = แถบทึบ [start, active end]
//   ส่วนที่ถูก CC = กรอบประ + "CC มีผล …" / ใบเสนอราคา = กรอบประสีเข้ม
//   ต่อสัญญา : สายเดียวกันอยู่แถวติดกัน + วงเล็บรวมกลุ่มที่ช่องชื่อ + เส้นหัก ╰▶ จากใต้แถบใบเดิมไปหัวแถบใบใหม่

import { useLayoutEffect, useRef, useState } from "react";
import { addDays, daysBetween } from "@/lib/format";
import { activeEnd, ccFreeFrom, cutByCc, maskOfBooking, renewPrevList, type Booking } from "../../../sharedSpace";
import { useSsText } from "./text";
import { soft, ss, statusColor } from "./theme";
import { SsLetter, SsNote, useTip } from "./ui";
import type { SsState } from "./useSsState";

const LABEL = 150;
const LANE = 44;
const BRACKET = 14;
const INSET = 7;

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function YearTimeline({ st, list, onOpen }: { st: SsState; list: Booking[]; onOpen: (b: Booking) => void }) {
  const tx = useSsText();
  const { t } = tx;
  const [ref, width] = useWidth();
  const year = st.year;
  if (!list.length) return <SsNote tone="ss" body={t('ปี {y} ยังไม่มีสัญญาในพื้นที่นี้ กด "สัญญาใหม่" เพื่อทำสัญญา', { y: tx.yearOf(year) })} />;
  const prev = renewPrevList(list);
  const next = new Map<string, Booking>();
  prev.forEach((p, i) => p && next.set(p.contractId, list[i]));
  const linked = next.size > 0;
  const label = LABEL + (linked ? BRACKET : 0);
  const y0 = `${year}-01-01`;
  const y1 = `${year}-12-31`;
  const total = daysBetween(y0, y1) + 1;
  const pos = (d: string) => Math.min(1, Math.max(0, daysBetween(y0, d) / total));
  const w = Math.max(width, 760) - label;
  const x = (d: string) => pos(d) * w;
  return (
    <div ref={ref} className="thin-scroll overflow-x-auto">
      <div style={{ width: Math.max(width, 760) }}>
        {/* หัวเดือน */}
        <div className="flex h-[22px]">
          <span style={{ width: label }} />
          <div className="relative flex-1">
            {tx.monShort.map((m, i) => {
              const a = pos(`${year}-${String(i + 1).padStart(2, "0")}-01`);
              const b = i === 11 ? 1 : pos(`${year}-${String(i + 2).padStart(2, "0")}-01`);
              return (
                <span key={m} className="absolute inset-y-0 grid place-items-center text-[12.5px] font-semibold" style={{ left: `${a * 100}%`, width: `${(b - a) * 100}%`, color: ss.muted }}>
                  {m}
                </span>
              );
            })}
          </div>
        </div>
        <div className="relative mt-1">
          {list.map((b, i) => (
            <Lane key={b.contractId} st={st} b={b} label={label} indent={linked ? BRACKET : 0} prev={prev[i]} next={next.get(b.contractId) ?? null} x={x} onOpen={() => onOpen(b)} />
          ))}
          {linked && w > 0 && <RenewLinks year={year} list={list} prev={prev} left={label} x={x} />}
        </div>
      </div>
    </div>
  );
}

function Lane({ st, b, label, indent, prev, next, x, onOpen }: { st: SsState; b: Booking; label: number; indent: number; prev: Booking | null; next: Booking | null; x: (d: string) => number; onOpen: () => void }) {
  const tx = useSsText();
  const { t } = tx;
  const tip = useTip();
  const year = st.year;
  const y0 = `${year}-01-01`;
  const y1 = `${year}-12-31`;
  const mask = maskOfBooking(b);
  const name = tx.nameOf(b);
  const end = activeEnd(b);
  const cut = cutByCc(b);
  const ccFree = ccFreeFrom(b);
  const s = st.statusOf(b);
  const sc = statusColor[s];
  const letter = st.letterOf(b);
  const prevOut = !prev && !b.isQuote && !!b.prevNo;
  const nextOut = !next && !b.isQuote && b.chainNo > 0 && b.chainNo < b.chainCount;
  const message = () =>
    [
      [
        `${tx.kindOf(b)} ${letter} · ${b.no} · ${tx.status(s)}`,
        name,
        t("ใช้วัน {days}", { days: tx.daysLabel(mask) }),
        `${tx.date(b.start)} – ${tx.date(b.end)}`,
        prev && t("ต่อสัญญาจาก {l} · {no}", { l: st.letterOf(prev), no: prev.no }),
        prevOut && t("ต่อสัญญาจาก {no} (ปีก่อน)", { no: b.prevNo! }),
        next && t("ต่อสัญญาเป็น {l} · {no}", { l: st.letterOf(next), no: next.no }),
        nextOut && t("มีสัญญาต่อในปีถัดไป"),
        cut && ccFree && t("CC มีผล {d}", { d: tx.date(ccFree) }),
        cut && ccFree && t("ใช้พื้นที่ถึง {d}", { d: tx.date(end) }),
      ]
        .filter(Boolean)
        .join("\n"),
      t("กดเพื่อเปิด{kind}", { kind: tx.kindOf(b) }),
    ].join("\n\n");
  const s0 = b.start < y0 ? y0 : b.start;
  const e0 = end > y1 ? y1 : end;
  const hasBar = e0 >= s0 && b.start <= y1;
  const cs = !ccFree || ccFree < y0 ? y0 : ccFree;
  const ce = b.end > y1 ? y1 : b.end;
  const hasCut = cut && ce >= cs && cs <= y1;
  const barL = x(s0);
  const barW = Math.max(3, x(addDays(e0, 1)) - barL);
  const cutL = x(cs);
  const cutW = Math.max(3, x(addDays(ce, 1)) - cutL);
  return (
    <div className="flex" style={{ height: LANE }}>
      <div className="flex shrink-0 items-center" style={{ width: label }}>
        <span style={{ width: indent }} />
        <SsLetter letter={letter} size={24} quote={b.isQuote} status={s} />
        <span className="ml-2 min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-semibold">{b.no}</span>
          <span className="block truncate text-[12px]" style={{ color: ss.muted }}>
            {[b.isQuote && t("ใบเสนอราคา"), prev ? t("ต่อจาก {l}", { l: st.letterOf(prev) }) : prevOut && t("ต่อจากปีก่อน"), tx.daysLabel(mask)].filter(Boolean).join(" · ")}
          </span>
        </span>
      </div>
      <div className="relative flex-1">
        <div className="absolute inset-x-0 inset-y-1" style={{ background: ss.panel }} />
        {/* เส้นแบ่งเดือน */}
        {Array.from({ length: 12 }, (_, m) => (
          <span key={m} className="absolute inset-y-0 w-px" style={{ left: x(`${year}-${String(m + 1).padStart(2, "0")}-01`), background: ss.line }} />
        ))}
        <span className="absolute inset-y-0 right-0 w-px" style={{ background: ss.line }} />
        {hasCut && (
          <span className="absolute flex items-center overflow-hidden whitespace-nowrap rounded-[6px] bg-white px-2 text-[12px] font-semibold" style={{ left: cutL, width: cutW, top: INSET, bottom: INSET, border: `1.3px dashed ${ss.muted}`, color: ss.accentText }} {...tip(message)}>
            {cutW >= 70 && (ccFree ? t("CC มีผล {d}", { d: tx.date(ccFree, false) }) : t("ส่วนที่ถูก CC"))}
          </span>
        )}
        {hasBar && (
          <button type="button" onClick={onOpen} {...tip(message)} className="absolute flex items-center overflow-hidden rounded-[6px] px-2 text-left hover:brightness-[0.97]" style={{ left: barL, width: barW, top: INSET, bottom: INSET, background: soft.bg(s), border: b.isQuote ? `1.4px dashed ${sc.border}` : `1px solid ${sc.border}` }}>
            {barW >= 44 && (
              <span className="truncate text-[12.5px] font-semibold" style={{ color: sc.fg }}>
                {letter} · {name || b.no}
              </span>
            )}
          </button>
        )}
        {cut && ccFree && ccFree >= y0 && ccFree <= y1 && <span className="absolute inset-y-0 w-0.5" style={{ left: x(ccFree) - 1, background: ss.accent }} />}
        {st.today.slice(0, 4) === String(year) && <span className="absolute inset-y-0 w-[1.5px]" style={{ left: x(st.today), background: ss.today }} />}
      </div>
    </div>
  );
}

/** วงเล็บรวมสาย + เส้นหักจากใบเดิมไปใบใหม่ (วาดทับ ไม่รับการกด) */
function RenewLinks({ year, list, prev, left, x }: { year: number; list: Booking[]; prev: (Booking | null)[]; left: number; x: (d: string) => number }) {
  const paths: string[] = [];
  const dots: [number, number][] = [];
  const heads: string[] = [];
  // วงเล็บ : แถวที่ติดกันในสายเดียวกัน
  let i = 0;
  while (i < list.length) {
    let j = i;
    while (j + 1 < list.length && prev[j + 1]) j++;
    if (j > i) {
      const bx = 5;
      paths.push(`M${bx} ${i * LANE + LANE / 2}V${j * LANE + LANE / 2}`);
      for (let k = i; k <= j; k++) paths.push(`M${bx} ${k * LANE + LANE / 2}h6`);
    }
    i = j + 1;
  }
  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;
  const X = (d: string) => left + x(d);
  list.forEach((cur, k) => {
    const p = prev[k];
    if (!p) return;
    const pEnd = activeEnd(p);
    // ใบเดิมไม่มีแถบในปีที่ดู = เริ่มจากกลางแถวใบเดิมที่ขอบซ้าย
    const pVisible = pEnd >= yearStart && p.start <= yearEnd;
    const ps = X(p.start < yearStart ? yearStart : p.start);
    const pe = pVisible ? X(addDays(pEnd > yearEnd ? yearEnd : pEnd, 1)) : left;
    const sx = X(cur.start < yearStart ? yearStart : cur.start);
    const fromY = (k - 1) * LANE + (pVisible ? LANE - INSET : LANE / 2);
    const midY = k * LANE + LANE / 2;
    if (sx - left < 12) {
      paths.push(`M${left + 3} ${fromY}V${midY}`);
      return;
    }
    let vx = Math.min(pe, sx) - 10;
    vx = Math.max(vx, Math.max(ps + 3, left + 3));
    if (vx > sx - 8) vx = sx - 8;
    const r = Math.min(5, (sx - vx) / 2);
    const head = sx - 1;
    paths.push(`M${vx} ${fromY}V${midY - r}Q${vx} ${midY} ${vx + r} ${midY}H${head - 5}`);
    dots.push([vx, fromY]);
    heads.push(`M${head} ${midY}L${head - 6} ${midY - 4}L${head - 6} ${midY + 4}Z`);
  });
  return (
    <svg className="pointer-events-none absolute inset-0 overflow-visible" width="100%" height={list.length * LANE}>
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={ss.muted} strokeWidth={1.5} strokeLinecap="round" />
      ))}
      {dots.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={2.6} fill={ss.muted} />
      ))}
      {heads.map((d, i) => (
        <path key={i} d={d} fill={ss.muted} />
      ))}
    </svg>
  );
}
