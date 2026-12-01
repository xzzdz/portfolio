"use client";

// ฟอร์มสัญญาใหม่ (wireframe 01) + สถานะที่ทำไม่ได้ (05) — ss_contract_form.dart + ss_form_model.dart
//   สัญญาใหม่ · พื้นที่ S2                                                [SS]
//   วันเริ่ม [1 ธ.ค. 2569  เปลี่ยน 📅]   วันสิ้นสุด [31 ธ.ค. 2569  เปลี่ยน 📅]
//   ประเภทการเช่า [รายวัน|รายเดือน|รายปี]  − 1 เดือน +
//   วันที่ใช้พื้นที่                                     ว่างในช่วงนี้ 3 จาก 7 วัน
//   [อา.][จ. ติด A][อ. ติด A][พ. ติด B][พฤ. ติด B][ศ.][ส.]  — กดวันที่ติด = บอกว่าติดอะไร ถึงเมื่อไร + ทางแก้
//   (กล่องสรุป : พื้นที่แชร์แล้ว … +1 โควตา / เลือกอย่างน้อย 1 วัน / ติดสัญญา A → [ไปทำ CC สัญญา A] / โควตาเต็ม)
// ฟอร์มนี้ไม่บันทึกเอง : ผ่านแล้วส่งวันเริ่ม + วันที่เลือก + ประเภท/อายุสัญญาให้หน้าทำสัญญา

import { CalendarDays, Lock, Minus, Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { daysBetween, isoWeekday, parseISODate, toISODate } from "@/lib/format";
import type { Area } from "../../../data/types";
import {
  areaShared,
  bitCount,
  buildBookings,
  clashes as clashesOf,
  daysOf,
  daysShown,
  earliestFree,
  endBeforeOf,
  fixOf,
  formBlock,
  formDays,
  freeMaskOf,
  isPartial,
  maskOfBooking,
  privateIn,
  RENT_UNITS,
  ccFreeFrom,
  ssBit,
  ssLetter,
  ssSorted,
  termEnd,
  termOf,
  WEEK_ORDER,
  type Booking,
  type Clash,
  type DayState,
  type FormState,
  type RentUnit,
} from "../../../sharedSpace";
import { useDemoStore } from "../../../store";
import { useDemoIndex } from "../../../useIndex";
import { useAdmin } from "../../AdminContext";
import { useAreaSubtitle } from "./DetailPane";
import { useSsText } from "./text";
import { hatch, ss } from "./theme";
import { SsArrow, SsBadge, SsButton, SsNote, SsSegment, TipLayer, useTip } from "./ui";

export type FormProps = {
  area: Area;
  /** กดช่องว่างวันนั้น / ไม่มี = ปุ่ม "+ สัญญาใหม่" */
  day?: string;
  /** วันเริ่มตอนกดปุ่ม "+ สัญญาใหม่" (ดูสัปดาห์/เดือนข้างหน้าอยู่ = วันแรกของช่วงนั้น) */
  defaultStart: string;
  /** วันที่เลือกในหาพื้นที่ (เลือกให้เลย) */
  presetDays: number[];
  quotaUsed: number;
  quotaLimit: number;
  onQuota: (limit: number) => void;
  onProceed: (area: Area, start: string, days: number[], term: [RentUnit, number]) => void;
  onOpenContract: (b: Booking) => void;
  onShare: (owner: Booking) => Promise<boolean>;
};

export function ContractFormModal(props: FormProps) {
  return (
    <TipLayer className="flex max-h-full min-h-0 flex-col">
      <Form {...props} />
    </TipLayer>
  );
}

function Form({ area, day, defaultStart, presetDays, quotaUsed, quotaLimit: limit0, onQuota, onProceed, onOpenContract, onShare }: FormProps) {
  const tx = useSsText();
  const { t } = tx;
  const { closeModal } = useAdmin();
  const idx = useDemoIndex();
  const contracts = useDemoStore((s) => s.contracts);
  const pastContracts = useDemoStore((s) => s.pastContracts);
  const market = useDemoStore((s) => s.market);
  const today = useDemoStore((s) => s.today);
  const tickets = useDemoStore((s) => s.tickets);
  const existing = useMemo(() => ssSorted(buildBookings({ contracts, pastContracts }, idx).get(area.id) ?? []), [contracts, pastContracts, idx, area.id]);
  const letter = (b: Booking) => {
    const i = existing.findIndex((x) => x.contractId === b.contractId);
    return i < 0 ? "?" : ssLetter(i);
  };
  const who = (b: Booking) => (letter(b) === "?" ? b.no : `${letter(b)} (${b.no})`);
  const short = (b: Booking) => (letter(b) === "?" ? b.no : letter(b));

  const [f, setF] = useState<FormState>(() => {
    const start = day ?? defaultStart;
    const end = termEnd(start, "month", 1);
    const [unit, count] = termOf(start, end);
    const base: FormState = { start, end, unit, count, mask: 0, inspected: null };
    const mask = day ? ssBit(isoWeekday(day)) : presetDays.length ? presetDays.reduce((m, d) => m | ssBit(d), 0) : freeMaskOf(formDays(base, existing, market));
    return { ...base, mask };
  });
  const [limit, setLimit] = useState(limit0);
  const [picker, setPicker] = useState<"start" | "end" | null>(null);
  const [sharing, setSharing] = useState(false);
  const [pickAfterShare, setPickAfterShare] = useState(false);

  const days = formDays(f, existing, market);
  const quotaAfter = quotaUsed + 1;
  const block = formBlock(f, days, existing, quotaAfter <= limit);
  const shared = areaShared(existing, f.start, f.end);
  const freeCount = days.filter((d) => d.kind === "free").length;
  const dayCount = days.filter((d) => d.kind === "free" || d.kind === "held" || d.kind === "private").length;
  const privates = privateIn(existing, f.start, f.end);
  const owners = privates.map((p) => p.booking);
  const repair = tickets.some((tk) => tk.areaId === area.id && tk.status !== "done") || area.maintenance > 0;
  // เปิดแชร์แล้ว : ยังไม่ได้เลือกวัน = เลือกวันว่างให้ (แบบตอนเปิดฟอร์ม)
  if (pickAfterShare && owners.length === 0) {
    setPickAfterShare(false);
    if (f.mask === 0) setF({ ...f, mask: freeMaskOf(days) });
  }

  // ── การกด ──
  const pickFreeIfNone = (next: FormState) => (next.mask === 0 ? { ...next, mask: freeMaskOf(formDays(next, existing, market)) } : next);
  const setStart = (d: string) => setF({ ...f, start: d, end: termEnd(d, f.unit, f.count), inspected: null });
  const setEnd = (d: string) => {
    const end = d < f.start ? f.start : d;
    const [unit, count] = termOf(f.start, end);
    setF({ ...f, end, unit, count, inspected: null });
  };
  const setUnit = (u: RentUnit) => {
    if (u === f.unit) return;
    const count = u === "day" ? daysBetween(f.start, f.end) + 1 : 1;
    setF({ ...f, unit: u, count, end: termEnd(f.start, u, count), inspected: null });
  };
  const setCount = (n: number) => {
    const max = f.unit === "day" ? 3650 : f.unit === "month" ? 120 : 10;
    const v = Math.min(max, Math.max(1, n));
    if (v === f.count) return;
    setF({ ...f, count: v, end: termEnd(f.start, f.unit, v), inspected: null });
  };
  const tapDay = (w: number) => {
    const d = days[w - 1];
    const bit = ssBit(w);
    if (d.selected) setF({ ...f, mask: f.mask & ~bit, inspected: null });
    else if (d.kind === "free") setF({ ...f, mask: f.mask | bit, inspected: null });
    else setF({ ...f, inspected: f.inspected === w ? null : w });
  };
  const moveTo = (d: string) => setF(pickFreeIfNone({ ...f, start: d, end: termEnd(d, f.unit, f.count), inspected: null }));
  const endBefore = (d: string) => {
    const end = d < f.start ? f.start : d;
    const [unit, count] = termOf(f.start, end);
    setF(pickFreeIfNone({ ...f, end, unit, count, inspected: null }));
  };
  const open = (b: Booking) => {
    closeModal();
    onOpenContract(b);
  };
  const share = async () => {
    if (!owners.length) return;
    setSharing(true);
    const ok = await onShare(owners[0]);
    setSharing(false);
    if (ok) setPickAfterShare(true);
  };

  return (
    <>
      {/* หัว */}
      <div className="flex items-start pb-3.5 pl-5 pr-2 pt-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center">
            <span className="truncate text-[18px] font-bold">{t("สัญญาใหม่ · พื้นที่ {code}", { code: area.name })}</span>
            {shared && (
              <TipSpan text={t("พื้นที่แชร์แล้ว (SS)\nสัญญาใหม่ใช้พื้นที่ร่วมกับสัญญาเดิมได้ คนละวัน")} className="ml-2">
                <SsBadge text="SS" />
              </TipSpan>
            )}
          </div>
          <div className="mt-0.5 text-[13.5px]" style={{ color: ss.muted }}>
            <FormSub area={area} />
          </div>
        </div>
        <button type="button" onClick={closeModal} aria-label={t("ปิด")} className="grid size-10 place-items-center rounded-full hover:bg-black/[0.04]">
          <X className="size-6" style={{ color: ss.muted }} />
        </button>
      </div>
      <div className="h-px" style={{ background: ss.line }} />
      {/* เนื้อ */}
      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <div className="grid grid-cols-2 gap-3">
          <DateField label={t("วันเริ่ม")} value={f.start} open={picker === "start"} onToggle={() => setPicker(picker === "start" ? null : "start")} min={`${Number(today.slice(0, 4)) - 1}-01-01`} max={`${Number(today.slice(0, 4)) + 5}-12-31`} onPick={(d) => (setStart(d), setPicker(null))} />
          <DateField label={t("วันสิ้นสุด")} value={f.end} open={picker === "end"} onToggle={() => setPicker(picker === "end" ? null : "end")} min={f.start} max={`${Number(today.slice(0, 4)) + 5}-12-31`} onPick={(d) => (setEnd(d), setPicker(null))} />
        </div>
        <div className="mt-3 text-[14px] font-semibold">{t("ประเภทการเช่า")}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-3">
          <SsSegment<RentUnit> values={RENT_UNITS} labels={[t("รายวัน"), t("รายเดือน"), t("รายปี")]} value={f.unit} onChange={setUnit} />
          <span className="flex items-center">
            <StepBtn icon="minus" onClick={f.count > 1 ? () => setCount(f.count - 1) : undefined} />
            <span className="w-[76px] text-center text-[14.5px] font-bold">{`${f.count} ${f.unit === "day" ? t("วัน") : f.unit === "month" ? t("เดือน") : t("ปี")}`}</span>
            <StepBtn icon="plus" onClick={() => setCount(f.count + 1)} />
          </span>
        </div>
        <div className="mt-1 text-[12.5px]" style={{ color: ss.muted }}>
          {t("ระยะ {n} วัน · เปลี่ยนวันเริ่มแล้ววันสิ้นสุดเลื่อนตามอายุสัญญา", { n: daysBetween(f.start, f.end) + 1 })}
        </div>
        <div className="mt-4 flex items-center">
          <span className="text-[14px] font-semibold">{t("วันที่ใช้พื้นที่")}</span>
          <span className="ml-3 min-w-0 flex-1 truncate text-right text-[13px]" style={{ color: ss.muted }}>
            {t("ว่างในช่วงนี้ {n} จาก {m} วัน", { n: freeCount, m: dayCount })}
          </span>
        </div>
        <div className="mt-2 flex gap-1.5">
          {WEEK_ORDER.map((w) => (
            <DayChip key={w} d={days[w - 1]} inspected={f.inspected === w} letter={letter} onTap={() => tapDay(w)} />
          ))}
        </div>
        <div className="mt-1 flex flex-wrap">
          <SsButton kind="ghost" label={t("เลือกวันว่างทั้งหมด")} onClick={freeCount === 0 ? undefined : () => setF({ ...f, mask: freeMaskOf(days), inspected: null })} />
          <SsButton kind="ghost" label={t("ล้าง")} onClick={f.mask === 0 ? undefined : () => setF({ ...f, mask: 0, inspected: null })} />
        </div>
        <div className="mt-2">
          <Status
            f={f}
            days={days}
            existing={existing}
            block={block}
            areaName={area.name}
            shared={shared}
            owners={owners}
            quota={{ used: quotaUsed, limit, after: quotaAfter }}
            who={who}
            short={short}
            letter={letter}
            today={today}
            sharing={sharing}
            onShare={share}
            onOpen={open}
            onMove={moveTo}
            onEndBefore={endBefore}
            onDropConflicts={() => setF({ ...f, mask: days.reduce((m, d) => (d.selected && d.kind !== "free" ? m & ~ssBit(d.weekday) : m), f.mask), inspected: null })}
            onCloseInspect={() => setF({ ...f, inspected: null })}
            onQuotaAdd={() => {
              setLimit(limit + 1);
              onQuota(limit + 1);
            }}
          />
        </div>
        {repair && (
          <div className="mt-2">
            <SsNote tone="warn" body={t("พื้นที่นี้มีแจ้งซ่อมค้างอยู่ ตรวจสอบก่อนทำสัญญา")} />
          </div>
        )}
      </div>
      <div className="h-px" style={{ background: ss.line }} />
      {/* ท้าย */}
      <div className="flex items-center gap-3 pb-3.5 pl-5 pr-4 pt-3">
        <span className="min-w-0 flex-1 text-[13px]" style={{ color: ss.muted }}>
          {t("ขั้นต่อไปกรอกผู้เช่าและค่าเช่าในหน้าทำสัญญา (วันขาย ประเภทการเช่า อายุสัญญา วันเริ่ม–วันสิ้นสุด ใส่ให้แล้ว)")}
        </span>
        <SsButton
          kind="primary"
          label={t("ถัดไป: กรอกสัญญา")}
          onClick={
            block === "none"
              ? () => {
                  closeModal();
                  onProceed(area, f.start, isPartial(f.mask) ? daysOf(f.mask) : [], [f.unit, f.count]);
                }
              : undefined
          }
        />
        <SsButton label={t("ยกเลิก")} onClick={closeModal} />
      </div>
    </>
  );
}

function FormSub({ area }: { area: Area }) {
  const sub = useAreaSubtitle(area);
  // หัวฟอร์ม : โซน · ขนาด (ไม่มีค่าเช่า)
  return <>{sub.split(" · ").slice(0, 2).join(" · ")}</>;
}

function TipSpan({ text, className, children }: { text: string; className?: string; children: React.ReactNode }) {
  const tip = useTip();
  return (
    <span className={className} {...tip(text)}>
      {children}
    </span>
  );
}

function StepBtn({ icon, onClick }: { icon: "minus" | "plus"; onClick?: () => void }) {
  const Icon = icon === "minus" ? Minus : Plus;
  return (
    <button type="button" onClick={onClick} disabled={!onClick} className="grid size-[34px] place-items-center rounded-[8px] border bg-white hover:bg-[#F7F8F6] disabled:cursor-default" style={{ borderColor: ss.line }}>
      <Icon className="size-5" style={{ color: onClick ? ss.ink : ss.heldLine }} />
    </button>
  );
}

function DateField({ label, value, open, onToggle, onPick, min, max }: { label: string; value: string; open: boolean; onToggle: () => void; onPick: (d: string) => void; min: string; max: string }) {
  const tx = useSsText();
  return (
    <div className="relative">
      <div className="text-[14px] font-semibold">{label}</div>
      <button type="button" onClick={onToggle} className="mt-1.5 flex h-11 w-full items-center rounded-[8px] border bg-white pl-3 pr-2.5 hover:bg-[#FAFBF9]" style={{ borderColor: open ? ss.accent : ss.line }}>
        <span className="min-w-0 flex-1 truncate text-center text-[15px] font-semibold">{tx.date(value)}</span>
        <span className="ml-1.5 text-[13px] font-semibold" style={{ color: ss.accentText }}>
          {tx.t("เปลี่ยน")}
        </span>
        <CalendarDays className="ml-1 size-[18px]" style={{ color: ss.accentText }} />
      </button>
      {open && <DatePop value={value} min={min} max={max} onPick={onPick} />}
    </div>
  );
}

/** ปฏิทินเลือกวัน (แทน showDatePicker ของ Flutter) — เริ่มวันอาทิตย์ */
function DatePop({ value, min, max, onPick }: { value: string; min: string; max: string; onPick: (d: string) => void }) {
  const tx = useSsText();
  const [m, setM] = useState(`${value.slice(0, 7)}-01`);
  const p = parseISODate(m);
  const lead = isoWeekday(m) % 7;
  const n = new Date(p.getFullYear(), p.getMonth() + 1, 0).getDate();
  const shift = (k: number) => setM(toISODate(new Date(p.getFullYear(), p.getMonth() + k, 1)));
  return (
    <div className="absolute left-0 top-full z-30 mt-1.5 w-[300px] rounded-[12px] border bg-white p-3 shadow-[0_8px_24px_rgba(0,0,0,0.16)]" style={{ borderColor: ss.line, animation: "ss-reveal 200ms cubic-bezier(0.33,1,0.68,1) both" }}>
      <div className="flex items-center">
        <SsArrow dir="left" size={30} onClick={() => shift(-1)} />
        <span className="flex-1 text-center text-[14px] font-semibold">{tx.monthTitle(m)}</span>
        <SsArrow dir="right" size={30} onClick={() => shift(1)} />
      </div>
      <div className="mt-2 grid grid-cols-7 text-center text-[12px]" style={{ color: ss.muted }}>
        {WEEK_ORDER.map((w) => (
          <span key={w}>{tx.dayShort(w)}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-y-0.5">
        {Array.from({ length: lead + n }, (_, i) => {
          if (i < lead) return <span key={i} />;
          const d = toISODate(new Date(p.getFullYear(), p.getMonth(), i - lead + 1));
          const ok = d >= min && d <= max;
          const sel = d === value;
          return (
            <button key={i} type="button" disabled={!ok} onClick={() => onPick(d)} className="mx-auto grid size-8 place-items-center rounded-full text-[13px] disabled:cursor-default" style={{ background: sel ? ss.accent : undefined, color: sel ? "#fff" : ok ? ss.ink : ss.heldLine, fontWeight: sel ? 700 : 400 }}>
              {i - lead + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DayChip({ d, inspected, letter, onTap }: { d: DayState; inspected: boolean; letter: (b: Booking) => string; onTap: () => void }) {
  const tx = useSsText();
  const { t } = tx;
  const tip = useTip();
  const free = d.kind === "free";
  const sel = d.selected && free;
  const conflict = d.selected && d.kind !== "free";
  const [bg, fg, border] = conflict ? [ss.badSoft, ss.bad, ss.bad] : sel ? [ss.accent, "#fff", ss.accent] : free ? ["#fff", ss.ink, ss.line] : [ss.held, ss.muted, ss.held];
  const letters = [...new Set(d.clashes.map((c) => letter(c.booking)).filter((l) => l !== "?"))];
  const sub = d.kind === "held" ? (letters.length ? t("ติด {l}", { l: letters.join(",") }) : t("ติดสัญญา")) : d.kind === "outOfRange" ? t("นอกช่วง") : d.kind === "closed" ? t("ตลาดปิด") : null;
  const day = t("วัน{day}", { day: tx.dayFull(d.weekday) });
  const message = () => {
    if (d.kind === "free") return d.selected ? t("{day} · เลือกแล้ว\n\nกดอีกครั้งเพื่อเอาออก", { day }) : t("{day} · ว่าง\n\nกดเพื่อเลือก", { day });
    if (d.kind === "held") {
      const one = (c: Clash) => `${letter(c.booking) === "?" ? "" : `${letter(c.booking)} `}(${c.booking.no}) ${t("ถึง {d}", { d: tx.date(c.until) })}`;
      return d.clashes.length === 1 ? t("{day}ติดสัญญา\n{one}\n\nกดเพื่อดูวิธีแก้", { day, one: one(d.clashes[0]) }) : t("{day}ติด {n} สัญญา\n{list}\n\nกดเพื่อดูวิธีแก้", { day, n: d.clashes.length, list: d.clashes.map(one).join("\n") });
    }
    if (d.kind === "private") return t("{day}ว่าง แต่พื้นที่ยังไม่ได้เปิดแชร์\n\nกดเพื่อเปิดแชร์พื้นที่", { day });
    if (d.kind === "outOfRange") return t("ช่วงสัญญานี้ไม่มี{day}", { day });
    return t("ตลาดไม่เปิด{day}", { day });
  };
  return (
    <button type="button" onClick={onTap} {...tip(message)} className="relative flex h-[50px] min-w-0 flex-1 flex-col items-center justify-center overflow-hidden rounded-[8px] hover:brightness-[0.98]" style={{ background: bg, color: fg, boxShadow: `inset 0 0 0 ${inspected || conflict ? 1.8 : 1}px ${inspected ? ss.bad : border}`, ...(d.kind === "closed" ? hatch : {}) }}>
      <span className="text-[14.5px] leading-[1.15]" style={{ fontWeight: sel || conflict ? 700 : 500 }}>
        {tx.dayShort(d.weekday)}
      </span>
      {d.kind === "private" && <Lock className="mt-px size-[15px]" style={{ color: ss.ink }} strokeWidth={2.2} />}
      {sub && (
        <span className="max-w-full truncate px-1 text-[12.5px] font-semibold leading-[1.15]" style={{ color: d.kind === "held" ? ss.ink : fg }}>
          {sub}
        </span>
      )}
    </button>
  );
}

type StatusProps = {
  f: FormState;
  days: DayState[];
  existing: Booking[];
  block: ReturnType<typeof formBlock>;
  areaName: string;
  shared: boolean;
  owners: Booking[];
  quota: { used: number; limit: number; after: number };
  who: (b: Booking) => string;
  short: (b: Booking) => string;
  letter: (b: Booking) => string;
  today: string;
  sharing: boolean;
  onShare: () => void;
  onOpen: (b: Booking) => void;
  onMove: (d: string) => void;
  onEndBefore: (d: string) => void;
  onDropConflicts: () => void;
  onCloseInspect: () => void;
  onQuotaAdd: () => void;
};

/** กล่องสรุป / เหตุที่ทำไม่ได้ + ทางแก้ — ห้ามบอกให้ "ไปทำ CC" กับใบที่ CC แล้ว / ใบที่ยังไม่เริ่ม */
function Status(p: StatusProps) {
  const tx = useSsText();
  const { t } = tx;
  const { f, days, existing } = p;
  const fullDays = (mask: number) => daysShown(mask).map(tx.dayFull).join(" ");
  const when = (c: Clash) => (fixOf(c, f.start) === "later" ? t("ที่เริ่ม {d}", { d: tx.date(c.booking.start) }) : t("ถึง {d}", { d: tx.date(c.until) }));
  const openBtn = (c: Clash, key?: string) => {
    const b = c.booking;
    const fx = fixOf(c, f.start);
    if (fx === "cc") return <SsButton key={key} kind="primary" danger label={t("ไปทำ CC สัญญา {x}", { x: p.short(b) })} onClick={() => p.onOpen(b)} />;
    if (fx === "quote") return <SsButton key={key} kind="primary" danger label={t("เปิดใบเสนอราคา {x}", { x: p.short(b) })} onClick={() => p.onOpen(b)} />;
    if (fx === "ccDone") return <SsButton key={key} label={t("เปิดสัญญา {x}", { x: p.short(b) })} onClick={() => p.onOpen(b)} />;
    return null;
  };
  const moveBtn = (e: string | null, primary = false) => (!e || e === f.start ? null : <SsButton key="move" kind={primary ? "primary" : "outline"} label={t("เลื่อนไปเริ่ม {d}", { d: tx.date(e) })} onClick={() => p.onMove(e)} />);
  const endBtn = (e: string | null) => (e ? <SsButton key="end" kind="primary" label={t("สิ้นสุด {d}", { d: tx.date(e) })} onClick={() => p.onEndBefore(e)} /> : null);
  const advice = (cs: Clash[], earliest: string | null, moveNote = ""): [string[], React.ReactNode[]] => {
    const c = cs[0];
    const b = c.booking;
    const fx = fixOf(c, f.start);
    const mv = moveBtn(earliest, fx === "ccDone");
    if (fx === "later") {
      const e = endBeforeOf(cs, f.start);
      return [[t("ช่วงที่เลือก (ถึง {end}) ยาวไปทับ{kind} {x}", { end: tx.date(f.end), kind: tx.kindOf(b), x: p.short(b) }), ...(e ? [t("ให้สัญญานี้สิ้นสุด {d} หรือเลือกวันอื่น", { d: tx.date(e) })] : [])], [endBtn(e)]];
    }
    if (fx === "ccDone")
      return [[t("สัญญา {x} แจ้ง CC แล้ว ว่างตั้งแต่ {d} ไม่ต้องทำ CC ซ้ำ", { x: p.short(b), d: tx.date(ccFreeFrom(b)!) }), ...(mv && earliest ? [t("เลื่อนวันเริ่มเป็น {d}{note}", { d: tx.date(earliest), note: moveNote })] : [])], [mv, openBtn(c)]];
    if (fx === "quote") return [[t("พื้นที่ถูกจองด้วยใบเสนอราคา ยกเลิกใบเสนอราคาก่อนถ้าจะใช้วันนี้"), ...(mv && earliest ? [t("หรือเริ่มได้เร็วสุด {d}{note}", { d: tx.date(earliest), note: moveNote })] : [])], [openBtn(c), mv]];
    return [[t("ถ้าจะใช้วันนี้ ต้อง CC สัญญา {x} ก่อน", { x: p.who(b) }), ...(mv && earliest ? [t("หรือเริ่มได้เร็วสุด {d}{note}", { d: tx.date(earliest), note: moveNote })] : [])], [openBtn(c), mv]];
  };
  const privateNote = (day?: string, extra?: React.ReactNode) => (
    <SsNote
      tone="warn"
      title={day ? t("{day}ว่าง แต่พื้นที่ {code} ยังไม่ได้เปิดแชร์", { day, code: p.areaName }) : t("พื้นที่ {code} ยังไม่ได้เปิดแชร์", { code: p.areaName })}
      body={[...p.owners.map((b) => t("สัญญา {who} ใช้อยู่เฉพาะ {days}", { who: p.who(b), days: tx.daysLabel(maskOfBooking(b)) })), t('กด "เปิดแชร์พื้นที่" ครั้งเดียว แล้วเพิ่มสัญญาในวันที่ว่างได้')].join("\n")}
      actions={
        <>
          <SsButton kind="primary" label={p.sharing ? t("กำลังเปิดแชร์…") : t("เปิดแชร์พื้นที่")} onClick={p.sharing || !p.owners.length ? undefined : p.onShare} />
          {extra}
        </>
      }
    />
  );

  // กดวันที่ใช้ไม่ได้ → บอกว่าติดอะไร ถึงเมื่อไร + ทางออก
  if (f.inspected !== null) {
    const d = days[f.inspected - 1];
    const day = t("วัน{day}", { day: tx.dayFull(d.weekday) });
    const close = <SsButton key="close" kind="ghost" label={t("ปิด")} onClick={p.onCloseInspect} />;
    if (d.kind === "held") {
      const cs = d.clashes;
      const e = earliestFree(existing, f.start, f.end, ssBit(d.weekday));
      if (cs.length === 1) {
        const [text, actions] = advice(cs, e, t(" (ระยะเท่าเดิม)"));
        return <SsNote tone="bad" title={t("{day}ติด{kind} {who} {when}", { day, kind: tx.kindOf(cs[0].booking), who: p.who(cs[0].booking), when: when(cs[0]) })} body={text.join("\n")} actions={<>{[...actions, close]}</>} />;
      }
      const endAt = endBeforeOf(cs, f.start);
      const todo = cs.filter((x) => ["cc", "quote"].includes(fixOf(x, f.start)));
      const mv = endAt === null ? moveBtn(e, !todo.length) : null;
      return (
        <SsNote
          tone="bad"
          title={t("{day}ติด {n} สัญญา", { day, n: cs.length })}
          body={[
            ...cs.map((x) => `• ${p.who(x.booking)}${x.booking.isQuote ? t(" (ใบเสนอราคา)") : ""} ${when(x)}${fixOf(x, f.start) === "ccDone" ? t(" · แจ้ง CC แล้ว") : ""}`),
            endAt ? t("ให้สัญญานี้สิ้นสุด {d} หรือเลือกวันอื่น", { d: tx.date(endAt) }) : todo.length === 1 ? (todo[0].booking.isQuote ? t("ถ้าจะใช้วันนี้ ต้องยกเลิกใบเสนอราคา {x} ก่อน", { x: p.who(todo[0].booking) }) : t("ถ้าจะใช้วันนี้ ต้อง CC สัญญา {x} ก่อน", { x: p.who(todo[0].booking) })) : todo.length > 1 ? t("ถ้าจะใช้วันนี้ ต้อง CC ให้ครบทั้ง {n} สัญญา", { n: todo.length }) : "",
            mv && e ? t("{or}เริ่มได้เร็วสุด {d} (ระยะเท่าเดิม)", { or: todo.length ? t("หรือ") : "", d: tx.date(e) }) : "",
          ]
            .filter(Boolean)
            .join("\n")}
          actions={<>{[endBtn(endAt), !todo.length && mv, ...cs.map((x, i) => openBtn(x, `o${i}`)), todo.length > 0 && mv, close]}</>}
        />
      );
    }
    if (d.kind === "private") return privateNote(day, close);
    if (d.kind === "outOfRange") return <SsNote tone="bad" title={t("ช่วงสัญญานี้ไม่มี{day}", { day })} body={t("วันที่เลือกต้องมีอยู่จริงในช่วงสัญญา ขยายวันสิ้นสุดถ้าจะใช้วันนี้")} actions={close} />;
    if (d.kind === "closed") return <SsNote tone="warn" title={t("ตลาดไม่เปิด{day}", { day })} actions={close} />;
    return null;
  }

  switch (p.block) {
    case "badRange":
      return <SsNote tone="bad" body={t("วันสิ้นสุดต้องไม่ก่อนวันเริ่ม")} />;
    case "noDay": {
      const freeCount = days.filter((d) => d.kind === "free").length;
      const heldMask = days.reduce((m, d) => (d.kind === "held" ? m | ssBit(d.weekday) : m), 0);
      const rc = freeCount === 0 ? clashesOf(existing, f.start, f.end, heldMask) : [];
      if (!rc.length) return <SsNote tone="warn" body={t("เลือกอย่างน้อย 1 วัน")} />;
      let best: string | null = null;
      for (const d of days) {
        if (d.kind !== "held") continue;
        const e = earliestFree(existing, f.start, f.end, ssBit(d.weekday));
        if (e && (!best || e < best)) best = e;
      }
      const [text, actions] = advice(rc, best);
      const one = rc.length === 1 ? rc[0] : null;
      return (
        <SsNote
          tone="bad"
          title={one ? t("ทุกวันในช่วงนี้ติด{kind} {who} {when}", { kind: tx.kindOf(one.booking), who: p.who(one.booking), when: when(one) }) : t("ทุกวันในช่วงนี้ติด {n} รายการ", { n: rc.length })}
          body={[...(one ? [] : rc.map((c) => `• ${t("วัน{days}", { days: fullDays(c.mask) })} ${tx.kindOf(c.booking)} ${p.who(c.booking)} ${when(c)}`)), ...text].join("\n")}
          actions={<>{actions}</>}
        />
      );
    }
    case "closed":
    case "outOfRange": {
      const bad = WEEK_ORDER.filter((w) => {
        const d = days[w - 1];
        return d.selected && d.kind !== "free" && (d.kind === "outOfRange" || d.kind === "closed");
      });
      return <SsNote tone="bad" title={t("วันที่เลือกต้องมีอยู่จริงในช่วงสัญญา")} body={t("ช่วง {from} – {to} ไม่มีวัน{days} เอาวันนั้นออก หรือขยายวันสิ้นสุด", { from: tx.date(f.start), to: tx.date(f.end), days: bad.map(tx.dayFull).join(" ") })} />;
    }
    case "clash": {
      const cs = clashesOf(existing, f.start, f.end, f.mask);
      const lines = cs.map((c) => t("วัน{days}ติด{kind} {who} {when}", { days: fullDays(c.mask & f.mask), kind: tx.kindOf(c.booking), who: p.who(c.booking), when: when(c) }));
      const [text, actions] = advice(cs, earliestFree(existing, f.start, f.end, f.mask));
      return <SsNote tone="bad" title={lines[0]} body={[...lines.slice(1), ...text].join("\n")} actions={<>{[...actions, <SsButton key="drop" label={t("เอาวันที่ติดออก")} onClick={p.onDropConflicts} />]}</>} />;
    }
    case "private":
      return privateNote();
    case "quotaFull":
      return <SsNote tone="warn" title={t("โควตาเต็ม {used} / {limit}", { used: p.quota.used, limit: p.quota.limit })} body={t("สัญญานี้ใช้พื้นที่เพิ่ม +1 ต้องเพิ่มโควตาก่อนบันทึก (ตัวเลขโควตาเป็นตัวอย่าง)")} actions={<SsButton kind="primary" label={t("เพิ่มโควตา")} onClick={p.onQuotaAdd} />} />;
    default: {
      const n = bitCount(f.mask);
      const days = tx.daysLabel(f.mask);
      const q = { after: p.quota.after, limit: p.quota.limit };
      return (
        <SsNote
          tone="ss"
          body={
            p.shared
              ? t("พื้นที่แชร์แล้ว สัญญานี้ใช้ {n} วัน ({days}) ร่วมกับสัญญาเดิม · นับเป็นพื้นที่เพิ่ม +1 (ใช้ {after} / {limit})", { n, days, ...q })
              : isPartial(f.mask)
                ? t("สัญญานี้ใช้ {n} วัน ({days}) เป็นพื้นที่ส่วนตัว ถ้าจะให้ร้านอื่นใช้วันที่เหลือ ต้องเปิดแชร์พื้นที่ก่อน · นับเป็นพื้นที่เพิ่ม +1 (ใช้ {after} / {limit})", { n, days, ...q })
                : t("สัญญาปกติ ใช้ทุกวัน · นับเป็นพื้นที่เพิ่ม +1 (ใช้ {after} / {limit})", q)
          }
        />
      );
    }
  }
}

