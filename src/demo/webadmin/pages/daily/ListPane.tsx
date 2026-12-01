"use client";

// รายการพื้นที่ทางซ้าย + ช่องเล็กรายสัปดาห์ / รายเดือน (ss_view_list.dart)

import type { AreaStatus } from "../../../data/types";
import { maskOf, ssBit, WEEK_ORDER } from "../../../sharedSpace";
import { DIM_DAY, findLabel } from "./SsView";
import { useSsText } from "./text";
import { hatch, mix, soft, ss, STATUS_ORDER, statusColor } from "./theme";
import { badgeTone, SsBadge, SsBone, SsButton, useTip } from "./ui";
import type { Row, SsState } from "./useSsState";

const MINI = 13;
const MINI_MONTH = 9;
const YEAR_W = MINI_MONTH * 12 + 2 * 11;

export function ListPane({ st }: { st: SsState }) {
  const tx = useSsText();
  const year = st.mode === "year";
  const waiting = !st.shown;
  return (
    <div className="flex h-full flex-col bg-white">
      {/* จำนวนพื้นที่ + หัวช่องเล็ก */}
      <div className="flex items-center px-4 pb-2 pt-2.5">
        <div className="min-w-0 flex-1">{st.shown ? <CountText st={st} /> : <SsBone w={64} h={13} />}</div>
        {(waiting || st.rows.length > 0) && (
          <>
            {year ? (
              <span className="flex justify-between text-[11.5px] font-medium" style={{ width: YEAR_W, color: ss.muted }}>
                <span>{tx.monShort[0]}</span>
                <span>{tx.monShort[11]}</span>
              </span>
            ) : (
              <span className="flex">
                {WEEK_ORDER.map((w) => {
                  const wanted = st.freeDays.includes(w);
                  return (
                    <span key={w} className="text-center text-[11.5px]" style={{ width: MINI + 3, color: wanted ? ss.accentText : ss.muted, fontWeight: wanted ? 700 : 500 }}>
                      {tx.mini(w)}
                    </span>
                  );
                })}
              </span>
            )}
            <span className="w-[76px] shrink-0" />
          </>
        )}
      </div>
      <div className="h-px" style={{ background: ss.line }} />
      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto">
        <Body st={st} />
      </div>
    </div>
  );
}

export function CountText({ st }: { st: SsState }) {
  const { t } = useSsText();
  const n = st.rows.length;
  return (
    <span className="truncate text-[13px] font-semibold" style={{ color: ss.muted }}>
      {st.filtering ? t("{n} จาก {m} พื้นที่", { n, m: st.countRows }) : t("{n} พื้นที่", { n })}
    </span>
  );
}

function Body({ st }: { st: SsState }) {
  const empty = <EmptyState st={st} skeleton={<ListSkeleton year={st.mode === "year"} />} />;
  if (!st.shown || st.rows.length === 0) return empty;
  return (
    <>
      {st.rows.map((r) => (
        <SpaceRow key={r.area.id} st={st} row={r} />
      ))}
    </>
  );
}

/** กำลังโหลด / ไม่มีพื้นที่ (ตามคำค้น / ตัวกรอง) */
export function EmptyState({ st, skeleton }: { st: SsState; skeleton: React.ReactNode }) {
  const tx = useSsText();
  const { t } = tx;
  if (!st.shown) return <>{skeleton}</>;
  if (st.filtering && st.countRows > 0)
    return (
      <div className="grid h-full place-items-center p-6 text-center">
        <div>
          {(st.freeCheckDates.length === 0
            ? [t("ช่วงนี้ไม่มีวัน {days} ให้ตรวจ", { days: tx.daysLabel(maskOf(st.freeDays)) }), t("(ผ่านไปแล้ว หรือตลาดปิด)")]
            : [t("ไม่มีพื้นที่ที่{status}วัน {days}", { status: findLabel(t, st.findStatus), days: tx.daysLabel(maskOf(st.freeDays)) })]
          ).map((l) => (
            <div key={l} className="text-[14px]" style={{ color: ss.muted }}>
              {l}
            </div>
          ))}
          <div className="mt-3">
            <SsButton label={t("ล้างตัวกรอง")} onClick={st.clearFreeFilter} />
          </div>
        </div>
      </div>
    );
  return (
    <div className="grid h-full place-items-center p-6 text-center text-[14px]" style={{ color: ss.muted }}>
      {t("ไม่พบข้อมูล")}
    </div>
  );
}

/** ป้ายท้ายแถว : กำลังหาพื้นที่ = "ว่าง 3/4 วัน" (ครบ = เขียว) / ไม่งั้น ว่าง / n สัญญา / SS ×N */
export function useRowBadge() {
  const tx = useSsText();
  return (row: Row, st: SsState): [string, ReturnType<typeof badgeTone>] =>
    row.find ? [`${findLabel(tx.t, st.findStatus)} ${row.find.n}/${row.find.total} ${tx.t("วัน")}`, row.find.full ? "free" : "neutral"] : [tx.badge(row.badge), badgeTone(row.badge)];
}

function SpaceRow({ st, row }: { st: SsState; row: Row }) {
  const tx = useSsText();
  const tip = useTip();
  const rowBadge = useRowBadge();
  const a = row.area;
  const selected = a.id === st.selected?.id;
  const [badge, tone] = rowBadge(row, st);
  const freeDays = st.mode === "week" ? [1, 2, 3, 4, 5, 6, 7].filter((w) => (row.openMask & ~row.heldMask & ssBit(w)) !== 0).length : 0;
  return (
    <button
      type="button"
      onClick={() => st.select(a.id)}
      className="flex h-14 w-full items-center px-4 text-left transition-colors duration-150 hover:brightness-[0.985]"
      style={{ background: selected ? ss.accentSoft : "#fff", borderLeft: `3px solid ${selected ? ss.accent : "transparent"}`, borderBottom: `0.6px solid ${ss.line}` }}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-semibold">{a.name}</span>
        <span className="block text-[13px]" style={{ color: ss.muted }}>
          {tx.t("{n} ตร.ม.", { n: a.sizeSqm })}
        </span>
      </span>
      {st.mode === "year" && row.months.length === 12 ? (
        <YearUse row={row} year={st.year} />
      ) : (
        <span className="flex" {...tip(freeDays === 0 ? tx.t("สัปดาห์นี้ไม่มีวันว่าง") : tx.t("สัปดาห์นี้ว่าง {n} วัน", { n: freeDays }))}>
          {WEEK_ORDER.map((w) => {
            const holder = row.dayHolder.get(w);
            return <MiniDay key={w} open={(row.openMask & ssBit(w)) !== 0} held={holder ? st.statusOf(holder) : undefined} wanted={st.freeDays.includes(w)} dim={st.freeDays.length > 0 && !st.freeDays.includes(w)} />;
          })}
        </span>
      )}
      <span className="flex w-[76px] shrink-0 justify-end pl-1.5">
        <SsBadge text={badge} tone={tone} className="max-w-full truncate" />
      </span>
    </button>
  );
}

function MiniDay({ open, held, wanted, dim }: { open: boolean; held?: AreaStatus; wanted: boolean; dim: boolean }) {
  return (
    <span className="mx-[1.5px] flex flex-col items-center transition-opacity duration-150" style={{ opacity: dim ? DIM_DAY : 1 }}>
      {!open ? (
        <span className="block overflow-hidden rounded-[3px]" style={{ width: MINI, height: MINI, ...hatch }} />
      ) : (
        <span className="block rounded-[3px] border transition-colors duration-150" style={{ width: MINI, height: MINI, background: held ? soft.dot(held) : ss.freeSoft, borderColor: held ? mix("#FFFFFF", statusColor[held].border, 0.85) : ss.free }} />
      )}
      <span className="mt-0.5 block h-0.5 rounded-[1px]" style={{ width: MINI, background: wanted ? ss.accent : "transparent" }} />
    </span>
  );
}

/** ทั้งปี : 12 ช่อง ม.ค. → ธ.ค. เติมสีสถานะจากล่างตามสัดส่วนวันที่มีคนใช้ */
function YearUse({ row, year }: { row: Row; year: number }) {
  const tx = useSsText();
  const tip = useTip();
  const total: Partial<Record<AreaStatus, number>> = {};
  row.monthStatus.forEach((m) => Object.entries(m).forEach(([s, n]) => (total[s as AreaStatus] = (total[s as AreaStatus] ?? 0) + (n ?? 0))));
  const message = () =>
    [
      tx.t("ปี {y}", { y: tx.yearOf(year) }),
      ...(row.openDays === 0
        ? [tx.t("ตลาดไม่เปิดทั้งปี")]
        : [tx.t("ใช้ {used} จาก {open} วันที่ตลาดเปิด", { used: row.usedDays, open: row.openDays }), ...STATUS_ORDER.filter((s) => (total[s] ?? 0) > 0).map((s) => `· ${tx.status(s)} ${tx.t("{n} วัน", { n: total[s]! })}`), tx.t("ว่าง {n} วัน", { n: row.openDays - row.usedDays })]),
    ].join("\n");
  return (
    <span className="flex gap-0.5" {...tip(message)}>
      {row.months.map(([used, open], m) => (
        <MiniMonth key={m} used={used} open={open} byStatus={row.monthStatus[m] ?? {}} />
      ))}
    </span>
  );
}

function MiniMonth({ used, open, byStatus }: { used: number; open: number; byStatus: Partial<Record<AreaStatus, number>> }) {
  if (open === 0) return <span className="block rounded-[2.5px]" style={{ width: MINI_MONTH, height: MINI, ...hatch }} />;
  const parts = STATUS_ORDER.filter((s) => (byStatus[s] ?? 0) > 0).map((s) => [s, byStatus[s]!] as const);
  const free = Math.max(0, open - used);
  let most: AreaStatus | undefined;
  for (const [s, n] of parts) if (!most || n > byStatus[most]!) most = s;
  const line = free > 0 || !most ? ss.free : mix("#FFFFFF", statusColor[most].border, 0.85);
  return (
    <span className="flex flex-col overflow-hidden rounded-[2.5px] border" style={{ width: MINI_MONTH, height: MINI, background: ss.freeSoft, borderColor: line }}>
      {free > 0 && <span style={{ flex: free }} />}
      {[...parts].reverse().map(([s, n]) => (
        <span key={s} style={{ flex: n, background: soft.dot(s) }} />
      ))}
    </span>
  );
}

function ListSkeleton({ year }: { year: boolean }) {
  return (
    <div>
      {Array.from({ length: 14 }, (_, i) => (
        <div key={i} className="flex h-14 items-center px-4" style={{ borderLeft: "3px solid transparent", borderBottom: `0.6px solid ${ss.line}` }}>
          <span className="flex-1">
            <SsBone w={38} h={13} />
            <SsBone w={54} h={10} className="mt-[7px]" />
          </span>
          {year ? (
            <span className="flex gap-0.5">
              {Array.from({ length: 12 }, (_, m) => (
                <SsBone key={m} w={MINI_MONTH} h={MINI} r={2.5} />
              ))}
            </span>
          ) : (
            <span className="flex">
              {Array.from({ length: 7 }, (_, w) => (
                <SsBone key={w} w={MINI} h={MINI} r={3} style={{ margin: "0 1.5px 4px" }} />
              ))}
            </span>
          )}
          <span className="flex w-[76px] justify-end">
            <SsBone w={52} h={22} r={99} />
          </span>
        </div>
      ))}
    </div>
  );
}
