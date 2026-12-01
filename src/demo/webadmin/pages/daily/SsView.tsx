"use client";

// มุมมองรายวัน V2 "Shared Space" — แบบเดียวกับ ss_view.dart ของระบบจริง
//   ┌ [สัปดาห์|เดือน|ทั้งปี]  ‹ 29 พ.ย. – 5 ธ.ค. 2569 ›  สัปดาห์นี้ ····· [หาพื้นที่ว่าง ▾] [▬ โควตา 9/11 ▾] (?) ⟳ ┐
//   ├ 12 พื้นที่   อา จ อ พ พฤ ศ ส ┬ พื้นที่ S2  SS ×2                                [+ สัญญาใหม่] ┤
//   │ S1  □□□□□□□  ว่าง           │ 3 วันว่าง จาก 7 วัน · พื้นที่แชร์แล้ว …                          │
//   │ S2  □■■■■□□  SS ×2          │ อา.  จ.  อ.  พ.  พฤ.  ศ.  ส. / สัญญาในสัปดาห์นี้                │
//   └──────────────────────────────┴────────────────────────────────────────────────────────────────┘
//   เดือน = ตารางพื้นที่ × วัน เต็มกล่อง → กดชื่อพื้นที่ = ปฏิทินเดือนของพื้นที่นั้น / ทั้งปี = 12 ช่องรายเดือน + timeline

import { CalendarCheck, CircleHelp, Info, Minus, Plus, RotateCw, X } from "lucide-react";
import { useMemo } from "react";
import type { Area } from "../../../data/types";
import { maskOf, WEEK_ORDER, type Booking, type RentUnit } from "../../../sharedSpace";
import { useAdmin } from "../../AdminContext";
import { DetailPane } from "./DetailPane";
import { ContractFormModal } from "./ContractForm";
import { HowTo, Legend, ZoneLegend } from "./Legend";
import { ListPane } from "./ListPane";
import { MonthPane } from "./MonthPane";
import { useSsText } from "./text";
import { ss } from "./theme";
import { SsArrow, SsBadge, SsBone, SsButton, SsDropButton, SsDropdown, SsSegment, SsSlide, TipLayer, useTip } from "./ui";
import { FREE_WEEK_OPTIONS, useSsState, type FindStatus, type Mode, type SsState } from "./useSsState";

export type NewContract = (area: Area, start: string, days: number[], term: [RentUnit, number]) => void;

export function SsView({ zoneId, query, height, onOpenContract, onNewContract, onShareArea }: { zoneId: string; query: string; height: number; onOpenContract: (b: Booking) => void; onNewContract: NewContract; onShareArea: (owner: Booking) => Promise<boolean> }) {
  const st = useSsState(zoneId, query);
  const { openModal } = useAdmin();

  // วันเริ่มของปุ่ม "+ สัญญาใหม่" : ดูสัปดาห์/เดือนข้างหน้าอยู่ = วันแรกของช่วงนั้น / ไม่งั้นวันนี้
  const defaultStart = st.mode === "week" && st.weekStart > st.today ? st.weekStart : st.mode === "month" && st.month > st.today ? st.month : st.today;
  const openForm = (a: Area, day?: string) =>
    openModal(
      <ContractFormModal
        area={a}
        day={day}
        defaultStart={defaultStart}
        presetDays={st.dayFilter ? st.freeDays : []}
        quotaUsed={st.quotaUsed}
        quotaLimit={st.quotaLimit}
        onQuota={st.setQuotaLimit}
        onProceed={onNewContract}
        onOpenContract={onOpenContract}
        onShare={onShareArea}
      />,
      { w: 580, top: true },
    );

  return (
    <TipLayer className="flex flex-col overflow-hidden rounded-[10px]" style={{ height, background: ss.page, color: ss.ink }}>
      <Toolbar st={st} />
      <div className="h-px shrink-0" style={{ background: ss.line }} />
      <div className="relative min-h-0 flex-1">
        {/* เปลี่ยนมุมมอง = เลื่อนขึ้นสั้น ๆ แบบทึบ */}
        <SsSlide trigger={st.mode} dx={0} dy={8} className="absolute inset-0">
          {st.mode === "month" ? (
            <MonthPane st={st} onOpen={onOpenContract} onNew={openForm} />
          ) : (
            <div className="flex h-full">
              <div className="h-full w-[min(360px,32%)] shrink-0">
                <ListPane st={st} />
              </div>
              <div className="w-px shrink-0" style={{ background: ss.line }} />
              <div className="min-w-0 flex-1">
                {/* เลือกพื้นที่อื่น = ฝั่งรายละเอียดเลื่อนเข้าสั้น ๆ แบบทึบ */}
                <SsSlide trigger={st.selected?.id ?? "none"} dx={10} className="h-full">
                  <DetailPane st={st} onOpen={onOpenContract} onNew={openForm} />
                </SsSlide>
              </div>
            </div>
          )}
        </SsSlide>
        {/* โหลดใหม่ทั้งที่เห็นข้อมูลอยู่ : แถบบางทับเนื้อหา (ไม่ดันลง) */}
        {st.reloading && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] overflow-hidden" style={{ background: "#D9DBF5" }}>
            <div className="h-full w-2/5 animate-[tl-progress_900ms_ease-in-out_infinite]" style={{ background: ss.accent }} />
          </div>
        )}
      </div>
    </TipLayer>
  );
}

// ─────────────────────────── แถบเครื่องมือ ───────────────────────────

/** [สัปดาห์|เดือน|ทั้งปี]  ‹ ช่วงที่ดู ›  [สัปดาห์นี้] ······ [หาพื้นที่ว่าง ▾] [โควตา ▾]  (?) ⟳ */
function Toolbar({ st }: { st: SsState }) {
  const tx = useSsText();
  const { t } = tx;
  return (
    <div className="flex shrink-0 items-center justify-between bg-white py-2.5 pl-4 pr-2">
      <div className="flex min-w-0 items-center">
        <SsSegment<Mode> values={["week", "month", "year"]} labels={[t("สัปดาห์"), t("เดือน"), t("ทั้งปี")].map((x) => x.charAt(0).toUpperCase() + x.slice(1))} value={st.mode} onChange={st.setMode} />
        <span className="w-5" />
        <PeriodNav st={st} />
      </div>
      <div className="flex items-center">
        {st.shown ? (
          <>
            <span className="w-3" />
            <div className="max-w-[260px]">
              <FreeDrop st={st} />
            </div>
            <span className="w-2" />
            <div className="max-w-[200px]">
              <QuotaDrop st={st} />
            </div>
          </>
        ) : (
          <span className="ml-3 flex gap-2">
            <SsBone w={120} h={34} r={9} />
            <SsBone w={141} h={34} r={9} />
          </span>
        )}
        <span className="w-2" />
        <LegendDrop st={st} />
        <Reload st={st} />
      </div>
    </div>
  );
}

/** ‹ ช่วงที่ดู › [สัปดาห์นี้ / เดือนนี้ / ปีนี้] — ดูช่วงปัจจุบันอยู่ = ซ่อนปุ่มแต่กันที่ไว้ (ลูกศรไม่ขยับ) */
function PeriodNav({ st }: { st: SsState }) {
  const tx = useSsText();
  const { t } = tx;
  const [label, prev, next, nowLabel, isNow, shift, now] =
    st.mode === "week"
      ? [tx.range(st.weekStart, st.weekEnd), t("สัปดาห์ก่อน"), t("สัปดาห์ถัดไป"), t("สัปดาห์นี้"), st.isThisWeek, st.shiftWeek, st.thisWeek]
      : st.mode === "month"
        ? [tx.monthTitle(st.month), t("เดือนก่อน"), t("เดือนถัดไป"), t("เดือนนี้"), st.isThisMonth, st.shiftMonth, st.thisMonth]
        : [t("ปี {y}", { y: tx.yearOf(st.year) }), t("ปีก่อน"), t("ปีถัดไป"), t("ปีนี้"), st.isThisYear, st.shiftYear, st.thisYear];
  return (
    <div className="flex items-center">
      <SsArrow dir="left" onClick={() => shift(-1)} tip={prev} />
      <span className="w-2" />
      <span className="min-w-[150px] whitespace-nowrap text-center text-[15px] font-semibold">{label}</span>
      <span className="w-2" />
      <SsArrow dir="right" onClick={() => shift(1)} tip={next} />
      <span className="w-2" />
      <span className={isNow ? "invisible" : undefined}>
        <SsButton label={nowLabel} onClick={isNow ? undefined : now} />
      </span>
    </div>
  );
}

function Reload({ st }: { st: SsState }) {
  const tip = useTip();
  const { t } = useAdmin();
  return (
    <button type="button" onClick={st.loading ? undefined : st.reload} aria-label={t("โหลดข้อมูลใหม่")} {...tip(t("โหลดข้อมูลใหม่"))} className="grid size-10 place-items-center rounded-full hover:bg-black/[0.04]">
      <RotateCw className="size-5" style={{ color: ss.muted }} strokeWidth={2.2} />
    </button>
  );
}

/** ปุ่ม (?) วิธีใช้และคำอธิบายสี — เนื้อหาตามมุมมองที่ดูอยู่ */
function LegendDrop({ st }: { st: SsState }) {
  const tx = useSsText();
  const { t } = tx;
  const tip = useTip();
  const [name, howTo, legend] =
    st.mode === "week"
      ? [t("สัปดาห์"), [t("กดพื้นที่ทางซ้าย = ดูว่าวันไหนใครใช้"), t('กดช่อง "ว่าง" = ทำสัญญาเริ่มวันนั้น'), t("กดช่องที่มีคนใช้ = เปิดสัญญา"), t("‹ › บนแถบเครื่องมือ = สัปดาห์ก่อน / ถัดไป")], <Legend key="w" kind="week" />]
      : st.mode === "year"
        ? [t("ทั้งปี"), [t("กดพื้นที่ทางซ้าย = ดูสัญญาทั้งปีของพื้นที่นั้น"), t("แถบเรียงตามวันเริ่ม (A = ใบที่เริ่มก่อน) · กดแถบ = เปิดสัญญา"), t("รายการด้านล่างเรียงล่าสุดก่อน")], <Legend key="y" kind="year" />]
        : st.areaMonth
          ? [t("ปฏิทินเดือน"), [t("กดวันว่าง = ทำสัญญาเริ่มวันนั้น (วันที่ผ่านไปแล้วทำย้อนหลังได้)"), t("กดป้ายสัญญาในช่อง = เปิดสัญญา"), t('กด "!" ที่วันซ้อน = ไปหน้าสัปดาห์ของวันนั้น'), t("‹ › พื้นที่ = ดูพื้นที่ก่อนหน้า / ถัดไป · ‹ ทุกพื้นที่ = กลับตาราง")], <Legend key="m" kind="month" />]
          : [t("ตารางทุกพื้นที่"), [t("กดช่องว่าง = ทำสัญญา"), t("กดชื่อพื้นที่หรือช่องที่มีคนใช้ = ดูปฏิทินของพื้นที่นั้น")], <ZoneLegend key="z" />];
  return (
    <SsDropdown
      width={360}
      alignRight
      button={(open, toggle) => (
        <button type="button" onClick={toggle} aria-label={t("วิธีใช้และคำอธิบายสี")} {...tip(t("วิธีใช้และคำอธิบายสี"))} className="grid size-10 place-items-center rounded-full" style={{ background: open ? ss.accentSoft : undefined }}>
          <CircleHelp className="size-[21px]" style={{ color: open ? ss.accent : ss.muted }} strokeWidth={2} />
        </button>
      )}
      panel={() => (
        <div className="px-4 pb-4 pt-3.5">
          <div className="text-[14px] font-bold">{t("วิธีใช้และคำอธิบายสี · {name}", { name: name as string })}</div>
          <div className="mt-3">
            <HowTo lines={howTo as string[]} />
          </div>
          <div className="my-3 h-px" style={{ background: ss.line }} />
          {legend}
        </div>
      )}
    />
  );
}

// ─────────────────────────── โควตา ───────────────────────────

function QuotaDrop({ st }: { st: SsState }) {
  const { t } = useAdmin();
  const used = st.quotaUsed;
  const limit = st.quotaLimit;
  const left = limit - used;
  const ratio = Math.min(1, Math.max(0, used / limit));
  const barColor = left <= 0 ? ss.bad : left <= 2 ? ss.warnBar : ss.accent;
  return (
    <SsDropdown
      width={300}
      alignRight
      button={(open, toggle) => (
        <SsDropButton open={open} onClick={toggle}>
          <span className="mr-2 h-1.5 w-[22px] shrink-0 overflow-hidden rounded-full" style={{ background: ss.held }}>
            <span className="block h-full" style={{ width: `${ratio * 100}%`, background: barColor }} />
          </span>
          <span className="truncate whitespace-nowrap">
            <span className="text-[13px]" style={{ color: ss.muted }}>
              {t("โควตา")}{" "}
            </span>
            <b className="text-[13.5px]" style={{ color: left <= 0 ? ss.bad : left <= 2 ? ss.warn : ss.ink }}>
              {used}/{limit}
            </b>
          </span>
        </SsDropButton>
      )}
      panel={() => <QuotaPanel st={st} />}
    />
  );
}

function QuotaPanel({ st }: { st: SsState }) {
  const { t } = useAdmin();
  const tip = useTip();
  const used = st.quotaUsed;
  const limit = st.quotaLimit;
  const left = limit - used;
  const barColor = left <= 0 ? ss.bad : left <= 2 ? ss.warnBar : ss.accent;
  return (
    <div className="px-3.5 py-3">
      <div className="flex items-end">
        <div className="flex min-w-0 flex-1 items-end">
          <span className="text-[20px] font-bold leading-[1.1]">
            {used} / {limit}
          </span>
          <span className="mb-px ml-1.5 truncate text-[13.5px]" style={{ color: ss.muted }}>
            {t("พื้นที่ที่ใช้งาน")}
          </span>
        </div>
        <span className="ml-1.5" {...tip(t("โควตาพื้นที่ของโซน\nนับสัญญาที่มีผลวันนี้ในโซนนี้\n(1 สัญญา = 1 พื้นที่)\n\nตัวเลขโควตายังเป็นตัวอย่าง ยังไม่ต่อระบบจริง"))}>
          <SsBadge text={t("โควตาตัวอย่าง")} tone="neutral" />
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full" style={{ background: ss.held }}>
        <div className="h-full transition-[width] duration-200" style={{ width: `${Math.min(100, (used / limit) * 100)}%`, background: barColor }} />
      </div>
      <div className="mt-2 flex items-center">
        <span className={`flex-1 text-[13px] ${left <= 2 ? "font-semibold" : ""}`} style={{ color: left <= 2 ? ss.warn : ss.muted }}>
          {left <= 0 ? t("โควตาเต็ม ทำสัญญาเพิ่มไม่ได้") : left <= 2 ? t("ใกล้เต็ม เหลืออีก {n} พื้นที่ก่อนถึงโควตา", { n: left }) : t("เหลืออีก {n} พื้นที่", { n: left })}
        </span>
        <Step label={t("ลดโควตาตัวอย่าง")} onClick={limit > 1 ? () => st.setQuotaLimit(limit - 1) : undefined} icon="minus" />
        <span className="w-1" />
        <Step label={t("เพิ่มโควตาตัวอย่าง")} onClick={() => st.setQuotaLimit(limit + 1)} icon="plus" />
      </div>
    </div>
  );
}

function Step({ label, onClick, icon }: { label: string; onClick?: () => void; icon: "minus" | "plus" }) {
  const tip = useTip();
  const Icon = icon === "minus" ? Minus : Plus;
  return (
    <button type="button" onClick={onClick} disabled={!onClick} aria-label={label} {...tip(label)} className="grid size-[26px] place-items-center rounded-[6px] border hover:bg-black/[0.03] disabled:cursor-default" style={{ borderColor: ss.line }}>
      <Icon className="size-[15px]" style={{ color: onClick ? ss.muted : ss.heldLine }} />
    </button>
  );
}

// ─────────────────────────── หาพื้นที่ว่าง ───────────────────────────

/** วันที่ไม่ได้เลือกในหาพื้นที่ (หน้าสัปดาห์ไม่ซ่อน แค่จาง) */
export const DIM_DAY = 0.3;

function FreeDrop({ st }: { st: SsState }) {
  const tx = useSsText();
  const { t } = tx;
  const tip = useTip();
  const on = st.dayFilter;
  const found = st.rows.length;
  const status = findLabel(t, st.findStatus);
  return (
    <SsDropdown
      width={330}
      alignRight
      button={(open, toggle) => (
        <SsDropButton
          open={open}
          onClick={toggle}
          active={on}
          trailing={
            on ? (
              <button type="button" onClick={st.clearFreeFilter} aria-label={t("ล้างตัวกรอง")} {...tip(t("ล้างตัวกรอง"))} className="mr-0.5 grid size-7 place-items-center rounded-full hover:bg-black/[0.05]">
                <X className="size-4" style={{ color: ss.accentText }} strokeWidth={2.4} />
              </button>
            ) : undefined
          }
        >
          <CalendarCheck className="mr-1.5 size-[17px] shrink-0" style={{ color: on ? ss.accentText : ss.muted }} />
          {on ? (
            <span className="truncate whitespace-nowrap text-[13.5px] font-semibold" style={{ color: ss.accentText }}>
              {tx.daysLabel(maskOf(st.freeDays))} ·{" "}
              {st.filtering ? (
                <b style={{ color: found > 0 ? ss.freeText : ss.bad }}>
                  {status} · {t("พบ {n}", { n: found })}
                </b>
              ) : (
                status
              )}
            </span>
          ) : (
            <span className="truncate whitespace-nowrap text-[13.5px] font-semibold">{t("หาพื้นที่ว่าง")}</span>
          )}
        </SsDropButton>
      )}
      panel={() => <FreeFilter st={st} />}
    />
  );
}

export const findLabel = (t: (s: string) => string, s: FindStatus) => (s === "free" ? t("ว่าง") : s === "used" ? t("มีคนใช้") : t("ทุกพื้นที่"));

/** แผงหาพื้นที่ : วงกลมเลือกวันแบบตั้งปลุก (อา. → ส.) + แสดง ทุกพื้นที่ / ว่าง / มีคนใช้ + ตลอดกี่สัปดาห์ */
function FreeFilter({ st }: { st: SsState }) {
  const tx = useSsText();
  const { t } = tx;
  const tip = useTip();
  const on = st.dayFilter;
  const rowFilter = st.filtering;
  const dates = st.freeCheckDates;
  const found = st.rows.length;
  const full = st.rows.filter((r) => r.find?.full).length;
  const days = tx.daysLabel(maskOf(st.freeDays));
  const statusText = findLabel(t, st.findStatus);
  const rangeLabel = useMemo(() => freeRangeLabel(st, tx), [st, tx]);
  return (
    <div className="px-3.5 pb-3.5 pt-1.5">
      <div className="flex h-8 items-center">
        <CalendarCheck className="mr-1.5 size-[17px]" style={{ color: on ? ss.accentText : ss.muted }} />
        <span className="text-[13.5px] font-semibold">{t("หาพื้นที่ว่าง")}</span>
        <span
          className="ml-1"
          {...tip(t('หาพื้นที่ตามวัน\nเลือกวันที่ต้องการ (เช่น ศ. ส.) เลือกได้หลายวัน\nตารางจะแสดงเฉพาะวันนั้น (หน้าสัปดาห์: วันอื่นจางลง)\n\nแสดง "ว่าง" / "มีคนใช้" = เหลือพื้นที่ที่ตรงอย่างน้อย 1 วัน\nตรงครบทุกวันอยู่บนสุด ป้ายบอกว่าตรงกี่วัน\n"ทุกพื้นที่" = ไม่ซ่อนพื้นที่\n\nหาที่ว่างไม่นับวันที่ผ่านไปแล้ว / ตลาดปิดพิเศษไม่นับ'))}
        >
          <Info className="size-[15px]" style={{ color: ss.muted }} />
        </span>
        <span className="ml-2 min-w-0 flex-1 truncate text-[12.5px]" style={{ color: ss.muted }}>
          {on ? "" : t("เลือกวันที่ต้องการ")}
        </span>
        {on && (
          <button type="button" onClick={st.clearFreeFilter} className="rounded-[6px] px-2 py-1 text-[13px] font-semibold hover:bg-black/[0.04]" style={{ color: ss.accentText }}>
            {t("ล้าง")}
          </button>
        )}
      </div>
      <div className="mt-0.5 flex">
        {WEEK_ORDER.map((w) => {
          const selected = st.freeDays.includes(w);
          const enabled = st.market.openDays.length === 0 || st.market.openDays.includes(w);
          return (
            <span key={w} className="flex flex-1 justify-center">
              <button
                type="button"
                disabled={!enabled}
                onClick={() => st.toggleFreeDay(w)}
                {...tip(!enabled ? t("ตลาดไม่เปิดวัน{day}", { day: tx.dayFull(w) }) : selected ? t("วัน{day} · เลือกอยู่ (ตารางแสดงวันนี้)\n\nกดอีกครั้งเพื่อเอาออก", { day: tx.dayFull(w) }) : t("วัน{day}\n\nกดเพื่อดูเฉพาะวัน{day}", { day: tx.dayFull(w) }))}
                className="grid size-9 place-items-center rounded-full border text-[12.5px]"
                style={{ background: selected ? ss.accent : enabled ? "#fff" : ss.panel, borderColor: selected ? ss.accent : ss.line, color: !enabled ? ss.heldLine : selected ? "#fff" : ss.ink, fontWeight: selected ? 700 : 500, textDecoration: enabled ? undefined : "line-through" }}
              >
                {tx.dayShort(w)}
              </button>
            </span>
          );
        })}
      </div>
      {on && (
        <>
          <div className="mt-2.5 flex flex-wrap items-center gap-1">
            <span className="mr-0.5 text-[13px]" style={{ color: ss.muted }}>
              {t("แสดง")}
            </span>
            {(["all", "free", "used"] as FindStatus[]).map((s) => (
              <Seg key={s} label={findLabel(t, s)} selected={st.findStatus === s} onClick={() => st.setFindStatus(s)} />
            ))}
          </div>
          {rowFilter && st.mode === "week" && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1">
              <span className="mr-0.5 text-[13px]" style={{ color: ss.muted }}>
                {t("ตลอด")}
              </span>
              {FREE_WEEK_OPTIONS.map((n) => (
                <Seg key={n} label={t("{n} สัปดาห์", { n })} selected={st.freeWeeks === n} onClick={() => st.setFreeWeeks(n)} />
              ))}
            </div>
          )}
          <div className="mt-2 text-[12.5px]" style={{ color: ss.muted }}>
            {!rowFilter ? (
              <>
                <div>{st.mode === "week" ? t("แสดงทุกพื้นที่ วันอื่นจางลง") : t("แสดงทุกพื้นที่ เฉพาะวัน {days}", { days })}</div>
                <div>{t('เลือก "ว่าง" หรือ "มีคนใช้" เพื่อหาพื้นที่')}</div>
              </>
            ) : (
              <>
                <div>{t("ช่วงที่ตรวจ {range} ({n} วัน)", { range: rangeLabel, n: dates.length })}</div>
                <div className="mt-0.5">
                  {dates.length === 0 ? (
                    t("ไม่มีวันให้ตรวจในช่วงนี้ (ผ่านไปแล้ว หรือตลาดปิด)")
                  ) : (
                    <>
                      <b className="text-[13px]" style={{ color: found > 0 ? ss.freeText : ss.bad }}>
                        {t("พบ {n} พื้นที่", { n: found })}
                      </b>
                      {t(" ที่{status}วัน {days}", { status: statusText, days })}
                      {dates.length > 1 && t(" อย่างน้อย 1 วัน")}
                      {found > 0 && dates.length > 1 && t(" · ครบทุกวัน {n} พื้นที่", { n: full })}
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** ช่วงที่ตรวจแบบที่คนอ่านเข้าใจ (ไม่บอก "ทั้งเดือน" ถ้าไม่ได้ตรวจทั้งเดือน) */
export function freeRangeLabel(st: SsState, tx: ReturnType<typeof useSsText>) {
  const [f, to] = st.freeRange;
  const [p0, p1] = st.findPeriod;
  if (f > to) return tx.t("ช่วงนี้");
  if (f === st.today && p0 < st.today) return tx.t("ตั้งแต่วันนี้ ถึง {d}", { d: tx.date(to) });
  const whole = f === p0 && to === p1;
  if (st.mode === "month" && whole) return tx.t("ทั้งเดือน {range}", { range: tx.range(f, to) });
  if (st.mode === "year" && whole) return tx.t("ทั้งปี {y}", { y: tx.yearOf(st.year) });
  return tx.range(f, to);
}

function Seg({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="rounded-full border px-2.5 py-1 text-[12.5px]" style={{ background: selected ? ss.accentSoft : "#fff", borderColor: selected ? ss.accent : ss.line, color: selected ? ss.accentText : ss.ink, fontWeight: selected ? 600 : 400 }}>
      {label}
    </button>
  );
}
