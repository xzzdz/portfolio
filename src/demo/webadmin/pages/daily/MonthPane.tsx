"use client";

// โหมดเดือน (ss_view_month.dart + ss_zone_month.dart + ss_month.dart)
//   ตารางทุกพื้นที่ (พื้นที่ × วันของเดือน) — ช่องที่มีคนใช้ = แดงสีเดียว / ว่าง = เขียวอ่อน / ซ้อน = เหลือง "!"
//   กดชื่อพื้นที่ หรือช่องที่มีคนใช้ = ปฏิทินเดือนของพื้นที่นั้นในกล่องเดิม ("‹ ทุกพื้นที่" กลับ)
//   ปฏิทินพื้นที่ : แผงซ้าย = สรุป + สัญญาในเดือนนี้ / ขวา = ปฏิทินเริ่มวันอาทิตย์เต็มความสูง

import { ChevronRight, Lock, Plus } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { daysBetween, isoWeekday, parseISODate, toISODate } from "@/lib/format";
import type { Area } from "../../../data/types";
import { activeEnd, cellFree, cellLocked, ccFreeFrom, cutByCc, isRenewal, maskOf, maskOfBooking, overlapLetters, WEEK_ORDER, type Booking, type DayCell } from "../../../sharedSpace";
import { ContractList } from "./ContractList";
import { AreaBar, AreaWarnings, Summary, type OnNew } from "./DetailPane";
import { findLabel } from "./SsView";
import { useSsText } from "./text";
import { hatch, mix, soft, ss, statusColor } from "./theme";
import { badgeTone, SsBadge, SsBone, SsLetter, SsNote, SsSlide, useTip } from "./ui";
import type { Row, SsState } from "./useSsState";

const PAST_FADE = 0.55;
const TAKEN = soft.dot("active");
const FREE = mix(ss.freeSoft, ss.free, 0.2);
const OVER = mix(ss.warnSoft, ss.warnBar, 0.35);
const takenFill = (past: boolean) => (past ? mix(TAKEN, "#FFFFFF", PAST_FADE) : TAKEN);
const freeFill = (past: boolean) => (past ? mix(FREE, "#FFFFFF", PAST_FADE) : FREE);
const ROW_H = 36;
const HEAD_H = 58;

export function MonthPane({ st, onOpen, onNew }: { st: SsState; onOpen: (b: Booking) => void; onNew: OnNew }) {
  const drill = st.areaMonth && (!!st.selected || !st.shown);
  return (
    <div className="relative h-full">
      {/* ตารางยังอยู่ข้างหลัง → "‹ ทุกพื้นที่" แล้วอยู่ตำแหน่งเลื่อนเดิม */}
      <div className="absolute inset-0" style={{ visibility: drill ? "hidden" : undefined }}>
        <SsSlide trigger={drill} dx={-12} className="h-full">
          <ZonePane st={st} onAdd={(a, d) => onNew(a, d)} />
        </SsSlide>
      </div>
      {drill && (
        <div className="absolute inset-0" style={{ background: ss.page }}>
          <SsSlide trigger="drill" dx={12} className="h-full">
            {st.selected ? <AreaMonthPane st={st} area={st.selected} onOpen={onOpen} onNew={onNew} /> : null}
          </SsSlide>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────── ตารางทุกพื้นที่ ───────────────────────────

function ZonePane({ st, onAdd }: { st: SsState; onAdd: (a: Area, day: string) => void }) {
  const tx = useSsText();
  const tip = useTip();
  const canAdd = !st.loading;
  const days = st.monthDays.filter((d) => !st.freeDays.length || st.freeDays.includes(isoWeekday(d)));
  const rows = st.rows;
  const grid = rows.map((r) => st.monthCells(r.area.id).filter((c) => days.includes(c.day)));
  const total = grid.length;
  const cols = st.freeDays.length ? `repeat(${days.length}, minmax(28px, 220px))` : `repeat(${days.length}, minmax(28px, 1fr))`;
  const template = `150px ${cols}`;
  if (st.shown && !rows.length)
    return (
      <div className="grid h-full place-items-center p-6 text-center text-[14px]" style={{ color: ss.muted }}>
        {st.filtering ? tx.t("ไม่มีพื้นที่ที่{status}วัน {days}", { status: findLabel(tx.t, st.findStatus), days: tx.daysLabel(maskOf(st.freeDays)) }) : tx.t("ไม่พบข้อมูล")}
      </div>
    );
  return (
    <div className="h-full px-4 py-3">
      <div className="thin-scroll h-full overflow-auto rounded-[10px] border bg-white" style={{ borderColor: ss.line }}>
        {/* หัววัน (ติดบน) */}
        <div className="sticky top-0 z-[2] grid" style={{ gridTemplateColumns: template, minWidth: "fit-content" }}>
          <div className="sticky left-0 z-[3] flex items-end border-b border-r pb-2 pl-3 pr-1.5" style={{ height: HEAD_H + 1, background: ss.panel, borderColor: ss.line }}>
            {st.shown ? (
              <span className="truncate text-[13px] font-semibold">{st.filtering ? tx.t("{n} จาก {m} พื้นที่", { n: rows.length, m: st.countRows }) : tx.t("{n} พื้นที่", { n: rows.length })}</span>
            ) : (
              <SsBone w={64} h={13} />
            )}
          </div>
          {days.map((d, i) => {
            const w = isoWeekday(d);
            const we = w >= 6;
            const isToday = d === st.today;
            const past = d < st.today;
            const free = grid.filter((c) => c[i] && cellFree(c[i])).length;
            const closed = grid.length > 0 && grid.every((c) => c[i] && !c[i].open);
            const wanted = st.freeDays.includes(w);
            const head = `${tx.dayFull(w)} ${tx.date(d)}`;
            return (
              <div
                key={d}
                className="flex flex-col items-center justify-between border-b px-px py-1.5"
                style={{ height: HEAD_H + 1, background: we ? ss.weekendHead : ss.panel, borderColor: ss.line }}
                {...tip(() => (!st.shown ? head : closed ? `${head}\n${tx.t("ตลาดปิด")}` : `${head}\n${tx.t("ว่าง {n} จาก {m} พื้นที่", { n: free, m: total })}${past ? tx.t(" (ผ่านไปแล้ว)") : ""}`))}
              >
                <span className="text-[11.5px]" style={{ color: wanted ? ss.accentText : we ? ss.weekendText : ss.muted, fontWeight: wanted ? 700 : 500 }}>
                  {tx.dayShort(w)}
                </span>
                <span className="grid size-6 place-items-center rounded-full text-[13px] font-semibold" style={{ background: isToday ? ss.today : undefined, color: isToday ? "#fff" : past ? ss.muted : ss.ink }}>
                  {Number(d.slice(8))}
                </span>
              </div>
            );
          })}
        </div>
        {st.shown
          ? rows.map((r, ri) => <GridRow key={r.area.id} st={st} row={r} cells={grid[ri]} template={template} canAdd={canAdd} onAdd={onAdd} />)
          : Array.from({ length: 14 }, (_, i) => (
              <div key={i} className="grid" style={{ gridTemplateColumns: template, minWidth: "fit-content", height: ROW_H }}>
                <div className="sticky left-0 flex items-center justify-between border-b border-r bg-white pl-3 pr-2" style={{ borderColor: ss.line }}>
                  <SsBone w={34} h={12} />
                  <SsBone w={46} h={10} />
                </div>
                {days.map((d) => (
                  <div key={d} className="border-b px-0.5 py-[5px]" style={{ background: isoWeekday(d) >= 6 ? ss.weekendSoft : undefined, borderColor: ss.line }}>
                    <SsBone h={26} r={5} />
                  </div>
                ))}
              </div>
            ))}
      </div>
    </div>
  );
}

function GridRow({ st, row, cells, template, canAdd, onAdd }: { st: SsState; row: Row; cells: DayCell[]; template: string; canAdd: boolean; onAdd: (a: Area, day: string) => void }) {
  const tx = useSsText();
  const { t } = tx;
  const tip = useTip();
  const a = row.area;
  const selected = a.id === st.selected?.id;
  const open = row.openDays;
  const freeDays = row.openDays - row.usedDays;
  const find = row.find ? `${findLabel(t, st.findStatus)} ${row.find.n}/${row.find.total} ${t("วัน")}` : undefined;
  const badgeText = open === 0 ? t("ปิด") : (find ?? tx.badge(row.badge));
  const shared = !find && row.badge.kind === "shared";
  const tone = find ? (row.find!.full ? "free" : "neutral") : open === 0 ? "neutral" : badgeTone(row.badge);
  const nameTip = () =>
    [
      `${t("พื้นที่ {code}", { code: a.name })} · ${t("{n} ตร.ม.", { n: a.sizeSqm })}`,
      find,
      shared ? t("พื้นที่แชร์แล้ว (SS) · มีผลพร้อมกัน {n} สัญญาในเดือนนี้ (ใช้โควตา {n} พื้นที่)", { n: (row.badge as { n: number }).n }) : row.holders.length ? t("พื้นที่ส่วนตัว (ยังไม่แชร์) · {n} สัญญาในเดือนนี้", { n: row.holders.length }) : null,
      open === 0 ? t("ตลาดไม่เปิดทั้งเดือน") : t("ว่าง {n} จาก {m} วันที่ตลาดเปิด", { n: freeDays, m: open }),
      row.overlapDays > 0 ? t("ซ้อนกัน {n} วัน", { n: row.overlapDays }) : null,
      "",
      t("กดเพื่อดูปฏิทินเดือนนี้ของ {code}", { code: a.name }),
    ]
      .filter((x) => x !== null && x !== undefined)
      .join("\n");
  return (
    <div className="grid" style={{ gridTemplateColumns: template, minWidth: "fit-content", height: ROW_H }}>
      <button
        type="button"
        onClick={() => st.openAreaMonth(a.id)}
        {...tip(nameTip)}
        className="sticky left-0 z-[1] flex items-center border-r pl-[9px] pr-2 text-left"
        style={{ background: selected ? ss.accentSoft : "#fff", borderLeft: `3px solid ${selected ? ss.accent : "transparent"}`, borderBottom: `0.6px solid ${ss.line}`, borderRightColor: ss.line }}
      >
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">{a.name}</span>
        <span className="ml-1 max-w-16 shrink-0 overflow-hidden">
          <SsBadge text={badgeText} tone={tone} className="max-w-16 truncate" />
        </span>
        <ChevronRight className="ml-0.5 size-[17px] shrink-0" style={{ color: selected ? ss.accent : ss.muted }} />
      </button>
      {cells.map((c) => (
        <div key={c.day} className="px-0.5 py-[5px]" style={{ background: isoWeekday(c.day) >= 6 ? ss.weekendSoft : undefined, borderBottom: `0.6px solid ${ss.line}` }}>
          <ZoneCell st={st} area={a} cell={c} onTap={!c.open ? undefined : cellFree(c) ? (canAdd ? () => onAdd(a, c.day) : undefined) : () => st.openAreaMonth(a.id, c.day)} />
        </div>
      ))}
    </div>
  );
}

function ZoneCell({ st, area, cell: c, onTap }: { st: SsState; area: Area; cell: DayCell; onTap?: () => void }) {
  const tx = useSsText();
  const { t } = tx;
  const tip = useTip();
  const head = `${area.name} · ${tx.dayShort(isoWeekday(c.day))} ${tx.date(c.day)}`;
  const message = () => {
    if (!c.open) return `${head}\n${t("ตลาดปิด")}`;
    if (!c.holders.length) {
      if (cellLocked(c)) return `${head}\n${t("ว่าง แต่พื้นที่ยังไม่ได้เปิดแชร์ (สัญญา {who} ใช้วันอื่น)", { who: c.locks.map((b) => b.no).join(", ") })}${onTap ? `\n\n${t("กดเพื่อเปิดแชร์พื้นที่ แล้วเพิ่มสัญญา")}` : ""}`;
      const free = c.past ? t("ว่าง (ผ่านไปแล้ว)") : t("ว่าง");
      return !onTap ? `${head}\n${free}\n\n${t("ทำสัญญาได้หลังโหลดข้อมูลเสร็จ")}` : c.past ? `${head}\n${free}\n\n${t("กดเพื่อทำสัญญาย้อนหลังเริ่มวันนี้")}` : `${head}\n${free}\n\n${t("กดเพื่อทำสัญญาเริ่มวันนี้")}`;
    }
    const first = c.holders[0];
    return [
      c.holders.length > 1 ? `${head}\n${t("ซ้อนกัน {n} ใบ (พื้นที่หนึ่งใช้ได้วันละ 1 สัญญา)", { n: c.holders.length })}` : head,
      ...c.holders.map((b) => `${tx.kindOf(b)} ${b.no} · ${tx.nameOf(b)}${b === first ? ` (${tx.status(st.statusOf(first))})` : ""}`),
      "",
      t("กดเพื่อดูปฏิทินเดือนนี้ของ {code}", { code: area.name }),
    ].join("\n");
  };
  let box: React.ReactNode;
  if (!c.open) box = <span className="block h-full rounded-[4px]" style={hatch} />;
  else if (c.holders.length <= 1) {
    const locked = cellLocked(c);
    box = (
      <span className="grid h-full place-items-center rounded-[4px] transition-colors duration-150" style={{ background: c.holders.length ? takenFill(c.past) : freeFill(c.past || locked) }}>
        {locked && <Lock className="size-3" style={{ color: ss.freeTextDim }} strokeWidth={2.2} />}
      </span>
    );
  } else
    box = (
      <span className="grid h-full place-items-center rounded-[4px] text-[12.5px] font-extrabold leading-none" style={{ background: mix(OVER, "#FFFFFF", c.past ? PAST_FADE : 0), color: mix(ss.warn, "#FFFFFF", c.past ? PAST_FADE : 0) }}>
        !
      </span>
    );
  return (
    <button type="button" onClick={onTap} disabled={!onTap} {...tip(message)} className="block h-[26px] w-full rounded-[4px] disabled:cursor-default">
      {box}
    </button>
  );
}

// ─────────────────────────── ปฏิทินพื้นที่ ───────────────────────────

const CAL_HEAD = 30;
const ROW_MIN = 72;
const ROW_FILL_MAX = 120;

function useHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setH(e.contentRect.height));
    ro.observe(el);
    setH(el.clientHeight);
    return () => ro.disconnect();
  }, []);
  return [ref, h] as const;
}

function AreaMonthPane({ st, area, onOpen, onNew }: { st: SsState; area: Area; onOpen: (b: Booking) => void; onNew: OnNew }) {
  const tx = useSsText();
  const canAdd = !st.loading;
  const row = st.rowOf(area.id);
  const cells = st.monthCells(area.id);
  const list = st.monthBookings(area.id);
  const [calRef, calH] = useHeight();
  const overlap = overlapLetters(cells, st.letterOf);
  const shownCells = st.freeDays.length ? cells.filter((c) => st.freeDays.includes(isoWeekday(c.day))) : cells;
  return (
    <div className="flex h-full flex-col px-5 pb-3.5 pt-3" style={{ background: ss.page }}>
      <AreaBar st={st} area={area} badge={row?.badge} back step onNew={canAdd ? () => onNew(area) : undefined} />
      <div className="mt-3 flex min-h-0 flex-1 gap-4">
        <div className="thin-scroll w-[30%] min-w-[280px] max-w-[380px] shrink-0 overflow-y-auto pb-1">
          <div className="[&>div:first-child]:!mt-0">
            <AreaWarnings st={st} area={area} scope="month" cells={cells} onOpen={onOpen} />
          </div>
          {(st.hitsOf(area.id) || st.notices(area).length > 0) && <div className="h-3.5" />}
          <Summary cells={shownCells} allFreeLabel={tx.t("ว่างทั้งเดือน")} panel />
          <div className="h-3.5" />
          {list.length ? (
            <ContractList key={`m-${area.id}-${st.month}`} st={st} title={tx.t("สัญญาในเดือนนี้")} list={list} overlap={overlap} dense onOpen={onOpen} />
          ) : (
            <SsNote tone="ss" body={`${tx.t("{month} ยังไม่มีสัญญาในพื้นที่นี้", { month: tx.monthTitle(st.month) })}${canAdd ? tx.t(" กดวันว่างเพื่อทำสัญญา") : ""}`} />
          )}
        </div>
        <div ref={calRef} className="thin-scroll min-w-0 flex-1 overflow-y-auto">
          <Calendar st={st} cells={cells} list={list} overlap={overlap} height={calH} onOpen={onOpen} onAdd={canAdd ? (d) => onNew(area, d) : undefined} />
        </div>
      </div>
    </div>
  );
}

function Calendar({ st, cells, list, overlap, height, onOpen, onAdd }: { st: SsState; cells: DayCell[]; list: Booking[]; overlap: Map<string, Set<string>>; height: number; onOpen: (b: Booking) => void; onAdd?: (day: string) => void }) {
  const tx = useSsText();
  const { t } = tx;
  const first = cells[0].day;
  const lead = isoWeekday(first) % 7;
  const n = Math.ceil((lead + cells.length) / 7) * 7;
  const cols = [0, 1, 2, 3, 4, 5, 6].filter((k) => !st.freeDays.length || st.freeDays.includes(WEEK_ORDER[k]));
  const inMonth = (i: number) => i - lead >= 0 && i - lead < cells.length;
  const weeks: number[] = [];
  for (let r = 0; r < n; r += 7) if (cols.some((k) => inMonth(r + k))) weeks.push(r);
  const rowMin = Math.min(ROW_FILL_MAX, Math.max(ROW_MIN, height > 0 ? (height - CAL_HEAD - 2) / weeks.length : ROW_MIN));

  // ป้ายข้างเลขวัน : "เริ่ม" / "เริ่ม (ต่อจาก A)" / "สิ้นสุด" / "สิ้นสุด (CC)" — เช่ารายวัน (< 7 วัน) ไม่มีป้าย
  const firstDay = new Map<string, string>();
  const lastDay = new Map<string, string>();
  for (const c of cells) {
    if (!c.open) continue;
    for (const h of c.holders) {
      if (!firstDay.has(h.contractId)) firstDay.set(h.contractId, c.day);
      lastDay.set(h.contractId, c.day);
    }
  }
  const m0 = cells[0].day;
  const m1 = cells[cells.length - 1].day;
  const tags = new Map<string, [Booking, string][]>();
  const tag = (d: string, b: Booking, s: string) => tags.set(d, [...(tags.get(d) ?? []), [b, s]]);
  for (const b of list) {
    const f = firstDay.get(b.contractId);
    const e = lastDay.get(b.contractId);
    if (!f || !e) continue;
    const cut = cutByCc(b);
    const daily = daysBetween(b.start, b.end) < 7;
    if (!daily && b.start >= m0 && b.start <= m1) {
      const p = st.renewPrevOf(b);
      tag(f, b, p ? t("เริ่ม (ต่อจาก {l})", { l: st.letterOf(p) }) : isRenewal(b) ? t("เริ่ม (ต่อสัญญา)") : t("เริ่ม"));
    }
    const ae = activeEnd(b);
    if ((cut || !daily) && ae >= m0 && ae <= m1) tag(e, b, cut ? t("สิ้นสุด (CC)") : t("สิ้นสุด"));
  }
  const chipTip = (b: Booking) => {
    const s = st.statusOf(b);
    const p = st.renewPrevOf(b);
    const cc = cutByCc(b) ? ccFreeFrom(b) : undefined;
    const o = overlap.get(b.contractId);
    return [
      [
        `${tx.kindOf(b)} ${st.letterOf(b)} · ${b.no} · ${tx.status(s)}`,
        tx.nameOf(b),
        t("ใช้วัน {days}", { days: tx.daysLabel(maskOfBooking(b)) }),
        `${tx.date(b.start)} – ${tx.date(b.end)}`,
        p && t("ต่อสัญญาจาก {l} · {no}", { l: st.letterOf(p), no: p.no }),
        !p && isRenewal(b) && b.prevNo && t("ต่อสัญญาจาก {no}", { no: b.prevNo }),
        cc && t("CC มีผล {d}", { d: tx.date(cc) }),
        cc && t("ใช้พื้นที่ถึง {d}", { d: tx.date(activeEnd(b)) }),
        o && o.size > 0 && t("ซ้อนกับ {letters} ในเดือนนี้", { letters: [...o].join(", ") }),
      ]
        .filter(Boolean)
        .join("\n"),
      t("กดเพื่อเปิด{kind}", { kind: tx.kindOf(b) }),
    ].join("\n\n");
  };
  const byDay = new Map(cells.map((c) => [c.day, c]));
  const p0 = parseISODate(first);
  return (
    <div className="overflow-hidden rounded-[12px] border bg-white" style={{ borderColor: ss.line }}>
      <div className="flex">
        {cols.map((k, i) => {
          const wd = WEEK_ORDER[k];
          return (
            <div key={k} className="flex flex-1 items-center px-2.5 text-[13px] font-semibold" style={{ height: CAL_HEAD, background: wd >= 6 ? ss.weekendHead : "#FAFBF9", color: wd >= 6 ? ss.weekendText : ss.muted, borderLeft: i ? `1px solid ${ss.line}` : undefined }}>
              {tx.dayShort(wd)}
            </div>
          );
        })}
      </div>
      {weeks.map((r) => (
        <div key={r} className="flex">
          {cols.map((k, i) => {
            const day = toISODate(new Date(p0.getFullYear(), p0.getMonth(), 1 - lead + r + k));
            const c = byDay.get(day);
            return (
              <div key={k} className="flex min-w-0 flex-1" style={{ borderTop: `1px solid ${ss.line}`, borderLeft: i ? `1px solid ${ss.line}` : undefined }}>
                {c ? <CalDay st={st} cell={c} rowMin={rowMin} tags={tags.get(day) ?? []} chipTip={chipTip} onOpen={onOpen} onAdd={onAdd} focused={day === st.focusDay} /> : <OutCell day={day} rowMin={rowMin} />}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function OutCell({ day, rowMin }: { day: string; rowMin: number }) {
  return (
    <div className="w-full px-2.5 pt-2 text-[13px] font-semibold leading-[1.5]" style={{ minHeight: rowMin, background: "#FBFBFA", color: ss.heldLine }}>
      {Number(day.slice(8))}
    </div>
  );
}

function CalDay({ st, cell: c, rowMin, tags, chipTip, onOpen, onAdd, focused }: { st: SsState; cell: DayCell; rowMin: number; tags: [Booking, string][]; chipTip: (b: Booking) => string; onOpen: (b: Booking) => void; onAdd?: (day: string) => void; focused: boolean }) {
  const tx = useSsText();
  const { t } = tx;
  const tip = useTip();
  const many = c.open && c.holders.length > 1;
  const w = isoWeekday(c.day);
  const isToday = c.day === st.today;
  const full = t("วัน{day} {date}", { day: tx.dayFull(w), date: tx.date(c.day) });
  const tagText = tags.length ? tags.map(([b, s]) => (many ? `${st.letterOf(b)} ${s}` : s)).join(" · ") : null;

  let main: React.ReactNode = null;
  if (!c.open)
    main = (
      <div className="grid flex-1 place-items-center">
        <span className="rounded-[5px] bg-white px-1.5 py-px text-[12px]" style={{ color: ss.muted }}>
          {t("ตลาดปิด")}
        </span>
      </div>
    );
  else if (!c.holders.length) {
    const add = !!onAdd;
    const lock = cellLocked(c);
    const dim = !add || lock;
    const ink = dim ? ss.freeTextDim : ss.freeText;
    const owner = c.locks.map((b) => `${st.letterOf(b)} (${b.no})`).join(", ");
    const box = (
      <span className="flex h-6 items-center justify-center rounded-[6px]" style={{ background: dim ? ss.freeCellDim : ss.freeSoft, border: `1.2px dashed ${dim ? ss.freeLineDim : ss.free}`, color: ink }}>
        {lock ? (
          <Lock className="size-[17px]" strokeWidth={2} />
        ) : (
          <>
            {add && <Plus className="size-4" strokeWidth={2.2} />}
            <span className="text-[13px] leading-[1.2]" style={{ fontWeight: add ? 600 : 400 }}>
              {t("ว่าง")}
            </span>
          </>
        )}
      </span>
    );
    const lockTip = t("ว่าง แต่พื้นที่ยังไม่ได้เปิดแชร์ · {full}\nสัญญา {owner} ใช้พื้นที่อยู่วันอื่น", { full, owner });
    main = add ? (
      <button type="button" onClick={() => onAdd!(c.day)} {...tip(lock ? `${lockTip}\n\n${t("กดเพื่อเปิดแชร์พื้นที่ แล้วเพิ่มสัญญา")}` : c.past ? t("ว่าง (ผ่านไปแล้ว) · {full}\n\nกดเพื่อทำสัญญาย้อนหลังเริ่มวันนั้น", { full }) : t("ว่าง · {full}\n\nกดเพื่อทำสัญญาเริ่มวันนั้น", { full }))} className="block w-full">
        {box}
      </button>
    ) : (
      <span {...tip(lock ? lockTip : c.past ? t("ผ่านไปแล้ว · ว่าง ({full})", { full }) : t("ว่าง {full}", { full }))}>{box}</span>
    );
  } else {
    const show = c.holders.slice(0, 2);
    const more = c.holders.length - show.length;
    main = (
      <div className="flex flex-col gap-1">
        {show.map((b) => {
          const s = st.statusOf(b);
          const sc = statusColor[s];
          return (
            <button key={b.contractId} type="button" onClick={() => onOpen(b)} {...tip(() => chipTip(b))} className="flex h-6 items-center rounded-[6px] pl-[3px] pr-[7px] text-left hover:brightness-[0.97]" style={{ background: soft.bg(s), border: b.isQuote ? `1.2px dashed ${sc.border}` : `1px solid ${soft.line(s)}` }}>
              <SsLetter letter={st.letterOf(b)} size={18} quote={b.isQuote} status={s} />
              <span className="ml-[5px] min-w-0 flex-1 truncate text-[12.5px] font-semibold leading-[1.2]" style={{ color: sc.fg }}>
                {tx.nameOf(b) || b.no}
              </span>
            </button>
          );
        })}
        {more > 0 && (
          <span className="text-[12px] font-bold" style={{ color: ss.warn }}>
            {t("+{n} สัญญา", { n: more })}
          </span>
        )}
      </div>
    );
  }
  return (
    <div
      className="relative flex w-full flex-col px-2 pb-2.5 pt-2"
      style={{ minHeight: rowMin, background: !c.open ? undefined : w >= 6 ? ss.weekendSoft : "#fff", ...(!c.open ? hatch : {}) }}
      {...(!c.open ? tip(t("ตลาดไม่เปิด {full}", { full })) : {})}
    >
      <div className="flex h-[22px] items-center">
        <span className="flex h-[22px] min-w-[22px] items-center justify-center rounded-full text-[13.5px] font-semibold leading-none" style={{ padding: isToday ? "0 7px" : "0 2px", background: isToday ? ss.today : undefined, color: isToday ? "#fff" : !c.open ? ss.muted : w >= 6 ? ss.weekendText : ss.ink }}>
          {Number(c.day.slice(8))}
        </span>
        {tagText ? (
          <span className="ml-1.5 min-w-0 flex-1 truncate text-[12px] leading-[1.2]" style={{ color: ss.muted }}>
            {tagText}
          </span>
        ) : (
          <span className="flex-1" />
        )}
        {many && (
          <button
            type="button"
            onClick={() => st.openWeekOf(c.day)}
            {...tip(() => [[t("ซ้อนกัน {n} สัญญา · {full}", { n: c.holders.length, full }), ...c.holders.map((h) => `${tx.kindOf(h)} ${st.letterOf(h)} · ${h.no} · ${tx.nameOf(h) || h.no}`)].join("\n"), t("วันเดียวกันใช้ได้สัญญาเดียว ต้อง CC หรือยกเลิกใบที่เกิน"), t("กดเพื่อไปดูสัปดาห์นี้")].join("\n\n"))}
            className="ml-1 grid size-[18px] place-items-center rounded-full text-[12px] font-bold leading-none text-white"
            style={{ background: ss.warnBar }}
          >
            !
          </button>
        )}
      </div>
      <div className="h-1.5" />
      <div style={{ opacity: c.past && c.open ? 0.55 : 1 }} className="flex flex-1 flex-col">
        {main}
      </div>
      {(focused || many) && <span className="pointer-events-none absolute inset-0" style={{ boxShadow: `inset 0 0 0 ${focused ? 2.5 : 2}px ${focused ? ss.accent : ss.warnBar}` }} />}
    </div>
  );
}

