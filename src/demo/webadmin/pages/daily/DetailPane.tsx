"use client";

// รายละเอียดพื้นที่ : หัวพื้นที่ + ข้อความเตือน + สัปดาห์ / ทั้งปี (ss_view_detail.dart + ss_view_week.dart)

import { ChevronLeft, Lock, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { isoWeekday } from "@/lib/format";
import type { Area } from "../../../data/types";
import { activeEnd, areaShared, cellLocked, isPartial, isPrivatePartial, maskOf, maskOfBooking, maxConcurrent, overlapFixes, overlapLetters, WEEK_ORDER, type Booking, type DayCell, type SpaceBadge } from "../../../sharedSpace";
import { useDemoIndex } from "../../../useIndex";
import { useAdmin } from "../../AdminContext";
import { ContractList } from "./ContractList";
import { OverlapNote } from "./OverlapNote";
import { DIM_DAY, freeRangeLabel, findLabel } from "./SsView";
import { useSsText, type SsText } from "./text";
import { hatch, soft, ss, statusColor } from "./theme";
import { YearTimeline } from "./Timeline";
import { badgeTone, SsArrow, SsBadge, SsBone, SsButton, SsLetter, SsNote, useTip } from "./ui";
import type { SsState } from "./useSsState";

export type OnNew = (a: Area, day?: string) => void;

/** หัวพื้นที่ ชิ้นเดียวทุกมุมมอง : [‹ ทุกพื้นที่ │] พื้นที่ S2 [SS ×2] โซน · ขนาด · ค่าเช่า ····· [‹ พื้นที่ 2 จาก 12 ›] [+ สัญญาใหม่] */
export function AreaBar({ st, area, badge, onNew, back, step }: { st: SsState; area: Area; badge?: SpaceBadge; onNew?: () => void; back?: boolean; step?: boolean }) {
  const tx = useSsText();
  const tip = useTip();
  const sub = useAreaSubtitle(area);
  return (
    <div className="flex items-center">
      {back && (
        <>
          <SsButton label={tx.t("ทุกพื้นที่")} icon={ChevronLeft} onClick={st.closeAreaMonth} />
          <span className="mx-3.5 h-6 w-px" style={{ background: ss.line }} />
        </>
      )}
      <div className="flex min-w-0 flex-1 items-center">
        <span className="max-w-[240px] shrink-0 truncate text-[19px] font-bold">{tx.t("พื้นที่ {code}", { code: area.name })}</span>
        {badge && badge.kind !== "free" && (
          <span className="ml-2 shrink-0" {...tip(tx.badgeTip(badge))}>
            <SsBadge text={tx.badge(badge)} tone={badgeTone(badge)} />
          </span>
        )}
        <span className="ml-3 min-w-0 truncate text-[13.5px]" style={{ color: ss.muted }} {...tip(sub)}>
          {sub}
        </span>
      </div>
      {step && (
        <>
          <span className="w-3" />
          <AreaStep st={st} />
        </>
      )}
      <span className="w-3" />
      <SsButton label={tx.t("สัญญาใหม่")} icon={Plus} kind="primary" onClick={onNew} />
    </div>
  );
}

/** โซน · ขนาด · ค่าเช่า */
export function useAreaSubtitle(area: Area) {
  const tx = useSsText();
  const { d } = useAdmin();
  const idx = useDemoIndex();
  const zone = idx.zoneById.get(area.zoneId);
  const zoneName = zone ? d(zone.name).replace(/^(โซน|Zone)\s*/, "") : "-";
  return [tx.t("โซน {zone}", { zone: zoneName }), tx.t("ขนาด {size}", { size: tx.t("{n} ตร.ม.", { n: area.sizeSqm }) }), tx.t("ค่าเช่า {rent}", { rent: tx.money(area.rate) })].join(" · ");
}

/** ‹ พื้นที่ 2 จาก 12 › — พื้นที่นี้ไม่ตรงตัวกรอง = "ไม่ตรงเงื่อนไข · พบ 5" และ ‹ › ไปพื้นที่ที่ตรงใกล้สุด */
export function AreaStep({ st }: { st: SsState }) {
  const tx = useSsText();
  const [i, n] = st.areaPos();
  const out = i < 0;
  if (out && !st.filtering) return null;
  const prev = st.areaAt(-1);
  const next = st.areaAt(1);
  const what = out ? tx.t("พื้นที่ที่ตรงเงื่อนไข") : tx.t("พื้นที่");
  const arrow = (dir: "left" | "right", to: Area | null) => (
    <span style={{ opacity: to ? 1 : 0.4 }}>
      <SsArrow dir={dir} onClick={to ? () => st.stepTo(to.id) : undefined} tip={to ? `${what}${dir === "left" ? tx.t("ก่อนหน้า") : tx.t("ถัดไป")} · ${to.name}` : out ? tx.t("ไม่มี{what}ทาง{dir}", { what, dir: dir === "left" ? tx.t("ก่อนหน้า") : tx.t("ถัดไป") }) : tx.t("สุดรายการแล้ว")} />
    </span>
  );
  return (
    <span className="flex shrink-0 items-center">
      {arrow("left", prev)}
      <span className="mx-2.5 whitespace-nowrap text-[13.5px]" style={{ color: ss.muted }}>
        {out ? tx.t("ไม่ตรงเงื่อนไข · พบ {n}", { n }) : tx.t("พื้นที่ {i} จาก {n}", { i: i + 1, n })}
      </span>
      {arrow("right", next)}
    </span>
  );
}

export function DetailPane({ st, onOpen, onNew }: { st: SsState; onOpen: (b: Booking) => void; onNew: OnNew }) {
  const tx = useSsText();
  const a = st.selected;
  if (!st.shown) return <DetailSkeleton year={st.mode === "year"} />;
  if (!a)
    return (
      <div className="grid h-full place-items-center text-[14px]" style={{ color: ss.muted }}>
        {tx.t("เลือกพื้นที่ทางซ้าย เพื่อดูว่าวันไหนใครใช้")}
      </div>
    );
  const canAdd = !st.loading;
  const row = st.rowOf(a.id);
  const year = st.mode === "year";
  const cells = year ? st.yearCells(a.id) : st.weekCells(a.id);
  return (
    <div className="thin-scroll h-full overflow-y-auto px-5 pb-6 pt-4">
      <AreaBar st={st} area={a} badge={row?.badge} onNew={canAdd ? () => onNew(a) : undefined} />
      <AreaWarnings st={st} area={a} scope={year ? "year" : "week"} cells={cells} onOpen={onOpen} />
      <div className="h-4" />
      {year ? <YearSection st={st} area={a} cells={cells} onOpen={onOpen} /> : <WeekSection st={st} area={a} cells={cells} canAdd={canAdd} onOpen={onOpen} onAdd={(d) => onNew(a, d)} />}
    </div>
  );
}

/** ใต้หัวพื้นที่ ลำดับเดียวกันทุกมุมมอง : กำลังหาพื้นที่ → ข้อความเตือนของพื้นที่ → กล่องวันซ้อน (ทางแก้) */
export function AreaWarnings({ st, area, scope, cells, onOpen, gap = 10 }: { st: SsState; area: Area; scope: "week" | "month" | "year"; cells: DayCell[]; onOpen: (b: Booking) => void; gap?: number }) {
  const items = useAreaWarnings(st, area, scope, cells, onOpen);
  return (
    <>
      {items.map((n, i) => (
        <div key={i} style={{ marginTop: gap }}>
          {n}
        </div>
      ))}
    </>
  );
}

export function useAreaWarnings(st: SsState, area: Area, scope: "week" | "month" | "year", cells: DayCell[], onOpen: (b: Booking) => void): ReactNode[] {
  const tx = useSsText();
  const fixes = overlapFixes(cells, st.letterOf);
  const find = findNote(st, area, tx);
  return [
    ...(find ? [<SsNote key="find" tone={find.hit ? "ss" : "neutral"} body={find.text} />] : []),
    ...st.notices(area).map((n, i) => <SsNote key={`n${i}`} tone="warn" body={n.kind === "repair" ? (n.note ? tx.t("มีแจ้งซ่อมค้าง: {note}", { note: tx.th ? n.note : tx.t(n.note) }) : tx.t("มีแจ้งซ่อมค้างอยู่")) : tx.t("สัญญา {cid} หมดแล้วแต่ยังไม่ปิดสัญญา", { cid: n.no! })} />),
    ...(fixes.length ? [<OverlapNote key={`overlap-${area.id}`} scope={scope} fixes={fixes} st={st} onOpen={onOpen} />] : []),
  ];
}

/** กำลังหาพื้นที่ (ว่าง / มีคนใช้) : พื้นที่ที่เปิดอยู่ตรงกี่วัน */
function findNote(st: SsState, area: Area, tx: SsText) {
  const h = st.hitsOf(area.id);
  if (!h) return null;
  const [n, total] = h;
  const { t } = tx;
  const days = t("วัน {days}", { days: tx.daysLabel(maskOf(st.freeDays)) });
  const status = findLabel(t, st.findStatus);
  const range = freeRangeLabel(st, tx);
  const where = st.mode === "month" ? t("กด ‹ › ไปพื้นที่ที่ตรงเงื่อนไข") : t("ไม่อยู่ในรายการทางซ้าย");
  const text =
    total === 0
      ? t("ช่วงนี้ไม่มี{days} ให้ตรวจ (ผ่านไปแล้ว หรือตลาดปิด)", { days })
      : n === total
        ? t("พื้นที่นี้{status}ครบทุก{days} ({total} วัน) · {range}", { status, days, total, range })
        : n > 0
          ? t("พื้นที่นี้{status}{days} {n} จาก {total} วัน · {range}", { status, days, n, total, range })
          : t("พื้นที่นี้ไม่มี{days} ที่{status} · {range} · {where}", { days, status, range, where });
  return { text, hit: n > 0 };
}

// ─────────────────────────── สรุปช่วงที่ดู ───────────────────────────

/** "13 วันว่าง จาก 30 วัน · ตลาดปิด 4 วัน · ซ้อนกัน 2 วัน · [note] · ว่างทั้งเดือน (ศ.)(ส.)" */
export function Summary({ cells, allFreeLabel, panel, note }: { cells: DayCell[]; allFreeLabel?: string; panel?: boolean; note?: ReactNode }) {
  const tx = useSsText();
  const { t } = tx;
  const open = cells.filter((c) => c.open).length;
  const used = cells.filter((c) => c.open && c.holders.length).length;
  const over = cells.filter((c) => c.open && c.holders.length > 1).length;
  const closed = cells.length - open;
  const free = open - used;
  const seen = new Set<number>();
  const busy = new Set<number>();
  for (const c of cells) {
    if (!c.open) continue;
    seen.add(isoWeekday(c.day));
    if (c.holders.length) busy.add(isoWeekday(c.day));
  }
  const allFree = allFreeLabel ? WEEK_ORDER.filter((d) => seen.has(d) && !busy.has(d)) : [];
  const head = (
    <span className="inline-flex items-baseline whitespace-nowrap">
      <span className="text-[24px] font-bold leading-[1.2]" style={{ color: free > 0 ? ss.freeText : ss.muted }}>
        {free}
      </span>
      <span className="ml-1.5 text-[14px] font-semibold">{t("วันว่าง")}</span>
      <span className="ml-1.5 text-[13.5px]" style={{ color: ss.muted }}>
        {open === 0 ? t("· ตลาดไม่เปิด") : t("จาก {n} วัน", { n: open })}
      </span>
    </span>
  );
  const closedText = (
    <span className="text-[13.5px]" style={{ color: ss.muted }}>
      {panel ? t("ตลาดปิด {n} วัน", { n: closed }) : t("· ตลาดปิด {n} วัน", { n: closed })}
    </span>
  );
  const overText = (
    <span className="text-[13.5px] font-semibold" style={{ color: ss.warn }}>
      {t("ซ้อนกัน {n} วัน", { n: over })}
    </span>
  );
  const chips = allFree.map((d) => (
    <span key={d} className="rounded-full border px-[9px] py-[2px] text-[12.5px] font-semibold" style={{ background: ss.freeSoft, borderColor: "#BBE0B8", color: ss.freeText }}>
      {tx.dayShort(d)}
    </span>
  ));
  const allFreeRow = (
    <span className="inline-flex items-start">
      <span className="mt-0.5 whitespace-nowrap text-[13.5px]" style={{ color: ss.muted }}>
        {allFreeLabel}
      </span>
      <span className="ml-2 flex flex-wrap gap-1.5">{chips}</span>
    </span>
  );
  if (panel)
    return (
      <div className="flex flex-col items-start">
        {head}
        {closed > 0 && open > 0 && <div className="mt-0.5">{closedText}</div>}
        {over > 0 && <div className="mt-1">{overText}</div>}
        {note && <div className="mt-1">{note}</div>}
        {allFree.length > 0 && <div className="mt-2.5">{allFreeRow}</div>}
      </div>
    );
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
      {head}
      {closed > 0 && open > 0 && closedText}
      {over > 0 && overText}
      {note}
      {allFree.length > 0 && allFreeRow}
    </div>
  );
}

/** ข้อความท้ายบรรทัดสรุปหน้าสัปดาห์ : พื้นที่แชร์แล้วหรือยัง + ทำสัญญาเพิ่มได้ไหม */
export function shareNoteText(holders: Booking[], from: string, to: string, overlap: boolean, tx: SsText) {
  const { t } = tx;
  if (!holders.length) return t('ยังไม่มีใครใช้ · กดช่อง "ว่าง" เพื่อทำสัญญา');
  const n = maxConcurrent(holders, from, to);
  const first = holders[0];
  const m = maskOfBooking(first);
  if (areaShared(holders, from, to)) {
    if (n >= 2) return overlap ? t("พื้นที่แชร์แล้ว · {n} สัญญา มีผลพร้อมกัน · ใช้โควตา {n} พื้นที่", { n }) : t("พื้นที่แชร์แล้ว · {n} สัญญา ใช้คนละวัน · ใช้โควตา {n} พื้นที่", { n });
    if (holders.length >= 2) return t("พื้นที่แชร์แล้ว · {n} สัญญา ใช้ต่อกันคนละช่วง", { n: holders.length });
    return isPartial(m) ? t("พื้นที่แชร์แล้ว · 1 สัญญา ใช้ {days} · วันที่เหลือเพิ่มสัญญาได้เลย", { days: tx.daysLabel(m) }) : t("พื้นที่แชร์แล้ว · 1 สัญญา ใช้ทุกวัน · ทำสัญญาเพิ่มไม่ได้");
  }
  if (n >= 2) return t("{n} สัญญา มีผลพร้อมกัน แต่พื้นที่ยังไม่แชร์ · ต้องเปิดแชร์พื้นที่", { n });
  if (holders.length >= 2) return t("{n} สัญญา ใช้ต่อกันคนละช่วง · พื้นที่ส่วนตัว", { n: holders.length });
  if (!isPartial(m)) return t("1 สัญญา ใช้ทุกวัน · ทำสัญญาเพิ่มไม่ได้");
  return isPrivatePartial(first) ? t("1 สัญญา ใช้ {days} · พื้นที่ยังไม่แชร์ ต้องเปิดแชร์ก่อนเพิ่มสัญญา", { days: tx.daysLabel(m) }) : t("1 สัญญา ใช้ {days} · วันที่เหลือทำสัญญาเพิ่มได้", { days: tx.daysLabel(m) });
}

// ─────────────────────────── สัปดาห์ ───────────────────────────

/** สัปดาห์ : สรุป → ตาราง 7 วัน → สัญญาในสัปดาห์นี้ */
function WeekSection({ st, area, cells, canAdd, onOpen, onAdd }: { st: SsState; area: Area; cells: DayCell[]; canAdd: boolean; onOpen: (b: Booking) => void; onAdd: (day: string) => void }) {
  const tx = useSsText();
  const holders = st.weekHolders(area.id);
  const over = cells.some((c) => c.open && c.holders.length > 1);
  const wanted = st.freeDays;
  return (
    <div>
      <Summary
        cells={cells}
        note={
          <span className="text-[13.5px]" style={{ color: ss.muted }}>
            · {shareNoteText(holders, st.weekStart, st.weekEnd, over, tx)}
          </span>
        }
      />
      <div className="mt-3 flex items-start gap-0.5">
        {cells.map((c) => (
          <div key={c.day} className="min-w-0 flex-1 rounded-[10px] px-0.5 pb-0.5 pt-1 transition-opacity duration-150" style={{ background: isoWeekday(c.day) >= 6 ? ss.weekendSoft : undefined, opacity: wanted.length && !wanted.includes(isoWeekday(c.day)) ? DIM_DAY : 1 }}>
            <DayHead day={c.day} today={st.today} />
            <div className="h-1.5" />
            <WeekDayCell st={st} cell={c} canAdd={canAdd} onOpen={onOpen} onAdd={() => onAdd(c.day)} />
          </div>
        ))}
      </div>
      {holders.length > 0 && (
        <div className="mt-[18px]">
          <ContractList key={`w-${area.id}-${st.weekStart}`} st={st} title={tx.t("สัญญาในสัปดาห์นี้")} list={holders} overlap={overlapLetters(cells, st.letterOf)} onOpen={onOpen} />
        </div>
      )}
    </div>
  );
}

function DayHead({ day, today }: { day: string; today: string }) {
  const tx = useSsText();
  const w = isoWeekday(day);
  const isToday = day === today;
  return (
    <div className="flex items-center justify-center whitespace-nowrap">
      <span className="text-[13px] font-semibold" style={{ color: w >= 6 ? ss.weekendText : ss.muted }}>
        {tx.dayShort(w)}
      </span>
      <span className="ml-1 rounded-full px-[5px] py-px text-[13px] font-semibold" style={{ background: isToday ? ss.today : undefined, color: isToday ? "#fff" : ss.ink }}>
        {Number(day.slice(8))}
      </span>
    </div>
  );
}

function WeekDayCell({ st, cell: c, canAdd, onOpen, onAdd }: { st: SsState; cell: DayCell; canAdd: boolean; onOpen: (b: Booking) => void; onAdd: () => void }) {
  const tx = useSsText();
  const { t } = tx;
  const tip = useTip();
  const full = `${tx.dayFull(isoWeekday(c.day))} ${tx.date(c.day)}`;
  const H = 104;
  if (!c.open)
    return (
      <div className="grid place-items-center overflow-hidden rounded-[8px] text-[12.5px]" style={{ height: H, color: ss.muted, ...hatch }} {...tip(t("ตลาดไม่เปิด {full}", { full }))}>
        {t("ตลาดปิด")}
      </div>
    );
  if (!c.holders.length) {
    const lock = cellLocked(c);
    const dim = !canAdd || c.past || lock;
    const ink = dim ? ss.freeTextDim : ss.freeText;
    const owner = c.locks.map((b) => `${st.letterOf(b)} (${b.no})`).join(", ");
    const lockTip = t("ว่าง แต่พื้นที่ยังไม่ได้เปิดแชร์ · {full}\nสัญญา {owner} ใช้พื้นที่อยู่วันอื่น", { full, owner });
    const message = !canAdd ? (lock ? lockTip : c.past ? t("ผ่านไปแล้ว ({full})", { full }) : t("ว่าง {full}", { full })) : lock ? `${lockTip}\n\n${t("กดเพื่อเปิดแชร์พื้นที่ แล้วเพิ่มสัญญา")}` : c.past ? t("ว่าง (ผ่านไปแล้ว) · {full}\n\nกดเพื่อทำสัญญาย้อนหลังเริ่มวันนั้น", { full }) : t("ทำสัญญาวัน{full}", { full });
    return (
      <button
        type="button"
        disabled={!canAdd}
        onClick={onAdd}
        {...tip(message)}
        className="flex w-full flex-col items-center justify-center rounded-[8px] transition-colors duration-150 disabled:cursor-default"
        style={{ height: H, background: dim ? ss.freeCellDim : ss.freeSoft, border: `${dim ? 1 : 1.5}px dashed ${dim ? ss.freeLineDim : ss.free}`, color: ink }}
      >
        {lock ? (
          <Lock className="size-[22px]" strokeWidth={2} />
        ) : (
          <>
            {canAdd && <Plus className="size-6" strokeWidth={2} />}
            <span className="text-[14px]" style={{ fontWeight: canAdd ? 600 : 400 }}>
              {t("ว่าง")}
            </span>
          </>
        )}
      </button>
    );
  }
  const b = c.holders[0];
  const many = c.holders.length > 1;
  const s = st.statusOf(b);
  const sc = statusColor[s];
  const message = () =>
    [
      ...c.holders.map((h) => [`${tx.kindOf(h)} ${st.letterOf(h)} · ${h.no} · ${tx.status(st.statusOf(h))}`, tx.nameOf(h), t("ใช้ถึง {d}", { d: tx.date(activeEnd(h)) })].filter(Boolean).join("\n")),
      t("กดเพื่อเปิด{kind}", { kind: tx.kindOf(b) }),
    ].join("\n\n");
  return (
    <button
      type="button"
      onClick={() => onOpen(b)}
      {...tip(message)}
      className="flex w-full flex-col items-center overflow-hidden rounded-[8px] px-1.5 pb-1.5 pt-[5px] text-center hover:brightness-[0.98]"
      style={{ height: H, background: many ? ss.warnSoft : soft.bg(s), border: `${many ? 1.5 : 1}px solid ${many ? ss.warnBar : soft.line(s)}`, borderTop: `4px solid ${many ? ss.warnBar : sc.border}` }}
    >
      <span className="flex max-w-full justify-center gap-0.5">
        {c.holders.slice(0, 3).map((h) => (
          <SsLetter key={h.contractId} letter={st.letterOf(h)} quote={h.isQuote} status={st.statusOf(h)} />
        ))}
      </span>
      <span className="mt-1 line-clamp-2 min-h-0 flex-1 text-[12.5px] font-semibold leading-[1.25]" style={{ color: many ? ss.warn : ss.ink }}>
        {many ? t("ซ้อนกัน {n} สัญญา", { n: c.holders.length }) : tx.nameOf(b)}
      </span>
      <span className="max-w-full truncate text-[12px]" style={{ color: b.isQuote ? sc.fg : ss.muted, fontWeight: b.isQuote ? 600 : 400 }}>
        {b.isQuote ? tx.status(s) : t("ถึง {d}", { d: tx.yy(activeEnd(b)) })}
      </span>
    </button>
  );
}

// ─────────────────────────── ทั้งปี ───────────────────────────

/** ทั้งปี : สรุป → แถบปี (เก่าอยู่บน) → สัญญาในปีนี้ (ล่าสุดก่อน) */
function YearSection({ st, area, cells, onOpen }: { st: SsState; area: Area; cells: DayCell[]; onOpen: (b: Booking) => void }) {
  const tx = useSsText();
  const list = st.yearBookings(area.id);
  return (
    <div>
      <Summary cells={cells} allFreeLabel={tx.t("ว่างทั้งปี")} />
      <div className="mt-3">
        <YearTimeline st={st} list={list} onOpen={onOpen} />
      </div>
      {list.length > 0 && (
        <div className="mt-[18px]">
          <ContractList key={`y-${area.id}-${st.year}`} st={st} title={tx.t("สัญญาในปีนี้")} list={list} overlap={overlapLetters(cells, st.letterOf)} cap={8} onOpen={onOpen} />
        </div>
      )}
    </div>
  );
}

function DetailSkeleton({ year }: { year: boolean }) {
  return (
    <div className="px-5 pt-4">
      <div className="flex items-center gap-3">
        <SsBone w={110} h={20} />
        <SsBone w={220} h={12} />
        <span className="flex-1" />
        <SsBone w={116} h={36} r={8} />
      </div>
      <SsBone w={260} h={22} className="mt-6" />
      <div className="mt-4 flex gap-0.5">
        {Array.from({ length: year ? 1 : 7 }, (_, i) => (
          <div key={i} className="flex-1 px-0.5">
            {!year && <SsBone w={40} h={14} className="mx-auto mb-2" />}
            <SsBone h={year ? 160 : 104} r={8} />
          </div>
        ))}
      </div>
    </div>
  );
}

