"use client";

// หน้าต่างของตารางเช่าตามช่วงเวลา : กำหนดหลายวัน / เลือกวันที่ขาย / แชร์พื้นที่ / ทำสัญญา-เสนอราคา / ดูสัญญาที่ปิดแล้ว

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { addDays, addMonths, daysBetween, isoWeekday, money, parseISODate, toISODate } from "@/lib/format";
import type { L } from "@/lib/i18n";
import { walkInShops } from "../../../data/names";
import type { Area } from "../../../data/types";
import { useDemoStore } from "../../../store";
import { effectiveEnd, MAX_CUSTOM_DAYS, panelStatus, weekFull, weekFullEn, weekShort, weekShortEn, type Booking } from "../../../timeline";
import { useAdmin } from "../../AdminContext";
import { CheckBox, Chip, GroupsIcon, tl, TlDialog, TlSearch } from "./parts";
import { useTlText } from "./text";

const thMonths = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
const enMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// ─────────────────────────── กำหนดหลายวัน ───────────────────────────

/** กล่องวันเริ่ม / ถึงวันที่ กดแล้วปฏิทินเล็กเปิดใต้กล่อง + ปุ่มลัด 7/14/30 วัน (ไม่เกิน 62 วัน) */
export function RangeDialog({ start, end, today, onOk }: { start: string; end: string; today: string; onOk: (range: [string, string]) => void }) {
  const { t, closeModal } = useAdmin();
  const tx = useTlText();
  const [s, setS] = useState(start);
  const [e, setE] = useState(end);
  const [active, setActive] = useState<"start" | "end" | null>(null);
  const len = daysBetween(s, e) + 1;
  const valid = e >= s && len <= MAX_CUSTOM_DAYS;

  const pick = (day: string) => {
    if (active === "start") {
      setS(day);
      if (e < day || daysBetween(day, e) >= MAX_CUSTOM_DAYS) setE(addDays(day, 6));
      setActive("end"); // เลือกวันเริ่มแล้วต่อด้วยวันสิ้นสุดเลย
    } else {
      setE(day);
      setActive(null);
    }
  };
  const enabled = (day: string) => active !== "end" || (day >= s && daysBetween(s, day) < MAX_CUSTOM_DAYS);

  const box = (which: "start" | "end", label: string, value: string) => (
    <div className="min-w-0 flex-1">
      <div className="mb-1 text-[11.5px]" style={{ color: tl.muted }}>
        {label}
      </div>
      <button
        type="button"
        onClick={() => setActive(active === which ? null : which)}
        className="flex h-10 w-full items-center rounded-lg border bg-white px-3 text-left text-[13px] font-semibold"
        style={{ borderColor: active === which ? tl.green : tl.toolBorder, borderWidth: active === which ? 1.4 : 1 }}
      >
        <span className="flex-1">{tx.date(value)}</span>
        <CalendarDays className="size-4" style={{ color: active === which ? tl.greenDark : tl.muted }} />
      </button>
    </div>
  );

  return (
    <TlDialog
      title={t("กำหนดช่วงวันที่")}
      footerInfo={valid ? t("รวม {n} วัน", { n: len }) : t("เลือกได้ไม่เกิน {n} วัน", { n: MAX_CUSTOM_DAYS })}
      actions={[
        { label: t("ยกเลิก"), onClick: closeModal, outlined: true },
        {
          label: t("ตกลง"),
          onClick: valid
            ? () => {
                closeModal();
                onOk([s, e]);
              }
            : undefined,
        },
      ]}
    >
      <div className="flex gap-3">
        {box("start", t("วันเริ่ม"), s)}
        {box("end", t("ถึงวันที่"), e)}
      </div>
      {active && <MiniCalendar key={active} month={active === "start" ? s : e} start={s} end={e} today={today} enabled={enabled} onPick={pick} />}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {[7, 14, 30].map((n) => (
          <Chip
            key={n}
            label={t("{n} วัน", { n })}
            on={len === n}
            onClick={() => {
              setE(addDays(s, n - 1));
              setActive(null);
            }}
          />
        ))}
      </div>
    </TlDialog>
  );
}

/** ปฏิทินเดือนเดียว ไฮไลต์ช่วงที่เลือก — 6 แถวเสมอ หน้าต่างไม่สูงๆ ต่ำๆ ตอนเปลี่ยนเดือน */
export function MiniCalendar({ month, start, end, today, enabled, onPick }: { month: string; start: string; end: string; today: string; enabled: (d: string) => boolean; onPick: (d: string) => void }) {
  const { lang } = useAdmin();
  const [m, setM] = useState(() => toISODate(new Date(parseISODate(month).getFullYear(), parseISODate(month).getMonth(), 1)));
  const first = parseISODate(m);
  const lead = isoWeekday(m) - 1;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const title = lang === "th" ? `${thMonths[first.getMonth()]} ${first.getFullYear() + 543}` : `${enMonths[first.getMonth()]} ${first.getFullYear()}`;
  const heads = lang === "th" ? weekShort : weekShortEn;
  return (
    <div className="mt-2.5 animate-[tl-pop_140ms_ease-out] rounded-[10px] border px-2 pb-2 pt-1.5" style={{ borderColor: tl.line }}>
      <div className="flex items-center">
        <button type="button" onClick={() => setM(addMonths(m, -1))} className="grid size-[30px] place-items-center rounded-md hover:bg-slate-100" aria-label="previous month">
          <ChevronLeft className="size-[18px]" />
        </button>
        <div className="flex-1 text-center text-[13px] font-semibold">{title}</div>
        <button type="button" onClick={() => setM(addMonths(m, 1))} className="grid size-[30px] place-items-center rounded-md hover:bg-slate-100" aria-label="next month">
          <ChevronRight className="size-[18px]" />
        </button>
      </div>
      <div className="mt-1 grid grid-cols-7 text-center text-[11px] leading-[1.6]" style={{ color: tl.muted }}>
        {heads.map((h) => (
          <span key={h}>{h}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5">
        {Array.from({ length: 42 }, (_, i) => {
          const n = i - lead + 1;
          if (n < 1 || n > days) return <span key={i} className="h-8" />;
          const day = toISODate(new Date(first.getFullYear(), first.getMonth(), n));
          const edge = day === start || day === end;
          const inRange = day >= start && day <= end;
          const ok = enabled(day);
          return (
            <button
              key={i}
              type="button"
              disabled={!ok}
              onClick={() => onPick(day)}
              className="mx-auto grid h-[30px] w-full place-items-center rounded-md text-[12.5px] disabled:cursor-not-allowed"
              style={{
                background: edge ? tl.greenDark : inRange ? tl.occBg : undefined,
                color: edge ? "#fff" : ok ? tl.text : "rgba(107,112,105,0.35)",
                fontWeight: edge ? 700 : 400,
                boxShadow: day === today && !edge ? `inset 0 0 0 1px ${tl.green}` : undefined,
              }}
            >
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────── เลือกวันที่ขาย (กำหนดเอง) ───────────────────────────

/** แถวละวัน กดทั้งแถวเพื่อติ๊ก / แถว "ทุกวัน" ติ๊ก-ล้างทั้งหมด / ท้ายแถว = ล็อกที่มีคนขายวันนั้นในช่วงที่ดู */
export function WeekdayDialog({ initial, opensOn, selling, period, onOk }: { initial: number[]; opensOn: (wd: number) => boolean; selling: Record<number, number> | null; period: string; onOk: (days: number[]) => void }) {
  const { t, lang, closeModal } = useAdmin();
  const tx = useTlText();
  const [sel, setSel] = useState(() => new Set(initial));
  const [q, setQ] = useState("");
  const open = [1, 2, 3, 4, 5, 6, 7].filter(opensOn);
  const picked = open.filter((d) => sel.has(d));
  const all = picked.length === 0 ? false : picked.length === open.length ? true : null;
  const qq = q.trim().toLowerCase();
  const days = [1, 2, 3, 4, 5, 6, 7].filter((d) => !qq || [weekFull[d - 1], weekShort[d - 1], weekFullEn[d - 1], weekShortEn[d - 1]].some((w) => w.toLowerCase().includes(qq)));
  const toggle = (d: number) =>
    setSel((prev) => {
      const next = new Set(prev);
      if (next.has(d)) next.delete(d);
      else next.add(d);
      return next;
    });

  return (
    <TlDialog
      title={t("เลือกวันที่ขาย")}
      footerInfo={picked.length === 0 || picked.length === open.length ? t("แสดงทุกวัน") : t("แสดง {days}", { days: tx.daysLabel(picked) })}
      actions={[
        { label: t("ยกเลิก"), onClick: closeModal, outlined: true },
        {
          label: t("ตกลง"),
          onClick: () => {
            closeModal();
            onOk(picked);
          },
        },
      ]}
    >
      <TlSearch value={q} onChange={setQ} placeholder={t("ค้นหาวัน เช่น พุธ")} />
      <div className="mt-2.5 overflow-hidden rounded-[10px] border" style={{ borderColor: tl.line }}>
        <button type="button" onClick={() => setSel(all === true ? new Set() : new Set(open))} className="flex h-10 w-full items-center gap-3 px-3 text-left" style={{ background: tl.strip }}>
          <CheckBox value={all} />
          <span className="flex-1 text-[13.5px] font-semibold">{t("ทุกวัน")}</span>
          <span className="text-[12px]" style={{ color: tl.muted }}>
            {t("เลือก {n}/{all} วัน", { n: picked.length, all: open.length })}
          </span>
        </button>
        <div className="thin-scroll max-h-[250px] overflow-y-auto">
          {days.length === 0 && (
            <div className="grid h-11 place-items-center border-t text-[12.5px]" style={{ borderColor: tl.line, color: tl.muted }}>
              {t("ไม่พบวันที่ค้นหา")}
            </div>
          )}
          {days.map((d) => {
            const isOpen = opensOn(d);
            const on = isOpen && sel.has(d);
            const n = selling?.[d];
            return (
              <button key={d} type="button" disabled={!isOpen} onClick={() => toggle(d)} className="flex h-[34px] w-full items-center gap-3 border-t px-3 text-left disabled:cursor-not-allowed" style={{ borderColor: tl.line, background: on ? "#F4F7F0" : "#fff" }}>
                <CheckBox value={on} disabled={!isOpen} />
                <span className="flex-1 text-[13.5px]" style={{ fontWeight: on ? 600 : 400, color: isOpen ? tl.text : tl.muted }}>
                  {lang === "th" ? `วัน${weekFull[d - 1]}` : weekFullEn[d - 1]}
                </span>
                {!isOpen ? (
                  <span className="text-[12px]" style={{ color: tl.muted }}>
                    {t("ตลาดไม่เปิด")}
                  </span>
                ) : (
                  n !== undefined && (
                    <span className="text-[12px]" style={{ color: n === 0 ? tl.muted : tl.text }}>
                      {t("ขาย {n} ล็อก", { n })}
                    </span>
                  )
                )}
              </button>
            );
          })}
        </div>
      </div>
      {selling && (
        <p className="mt-2 text-[11.5px] leading-snug" style={{ color: tl.muted }}>
          {t("ตัวเลขท้ายแถว = ล็อกที่มีคนขายวันนั้น ช่วง {period}", { period })}
        </p>
      )}
    </TlDialog>
  );
}

// ─────────────────────────── แชร์พื้นที่ ───────────────────────────

/** เปลี่ยนสัญญาทั้งสายต่อสัญญาเป็นพื้นที่แชร์ แล้วเพิ่มผู้เช่ารายใหม่ในวันที่สัญญานี้ไม่ได้ขายได้ */
export function ShareDialog({ area, owner, chain, onConfirm }: { area: Area; owner: Booking; chain: Booking[]; onConfirm: () => void }) {
  const { t, closeModal } = useAdmin();
  const tx = useTlText();
  return (
    <TlDialog
      title={t("แชร์พื้นที่ {lock}", { lock: area.name })}
      footerInfo={t("แชร์ทั้งสาย {n} สัญญา", { n: chain.length })}
      actions={[
        { label: t("ยกเลิก"), onClick: closeModal, outlined: true },
        {
          label: t("แชร์พื้นที่"),
          onClick: () => {
            closeModal();
            onConfirm();
          },
        },
      ]}
    >
      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
        <Field label={t("สัญญา")} value={owner.no} />
        <Field label={t("ผู้เช่า")} value={tx.nameOf(owner)} />
        <Field label={t("ขาย")} value={tx.daysLabel(owner.days)} />
        <Field label={t("สายต่อสัญญา")} value={chain.map((b) => b.no).join(" → ")} />
      </div>
      <div className="mt-3.5 flex gap-2.5 rounded-lg px-3 py-2.5 text-[12.5px] leading-[1.45]" style={{ background: "#E0E7FF8C" }}>
        <GroupsIcon className="mt-0.5 size-4 shrink-0" />
        {t("สัญญานี้และสัญญาก่อนหน้าในสายต่อสัญญาจะเปลี่ยนเป็นพื้นที่แชร์ทั้งหมด (ระบบหาสัญญาแรกของสายให้) จากนั้นเพิ่มผู้เช่ารายใหม่ในวันที่สัญญานี้ไม่ได้ขายได้")}
      </div>
    </TlDialog>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[11.5px]" style={{ color: tl.muted }}>
        {label}
      </div>
      <div className="mt-0.5 text-[13px] leading-snug">{value}</div>
    </div>
  );
}

// ─────────────────────────── ทำสัญญา / เสนอราคา ───────────────────────────

/** ฟอร์มย่อ : ล็อก วันเริ่ม และวันขายมาจากช่องที่กดในตาราง (ระบบจริงส่งต่อให้ฟอร์มทำสัญญาเดิม) */
export function ContractDialog({ area, zoneName, kind: initialKind, start, days: initialDays, shared, onSaved }: { area: Area; zoneName: string; kind: "contract" | "quote"; start: string; days: number[]; shared: boolean; onSaved: (no: string) => void }) {
  const { t, d, lang, closeModal, staff, toast } = useAdmin();
  const tx = useTlText();
  const createContract = useDemoStore((s) => s.createContract);
  const contractsCount = useDemoStore((s) => s.contracts.length);
  const [kind, setKind] = useState(initialKind);
  const [suggest] = useState(() => walkInShops[contractsCount % walkInShops.length]);
  const [shop, setShop] = useState(d(suggest.shop));
  const [owner, setOwner] = useState(d(suggest.owner));
  const [months, setMonths] = useState(area.term === "daily" ? 3 : 12);
  const [days, setDays] = useState(() => new Set(initialDays));
  const end = addDays(addMonths(start, months), -1);
  const everyDay = days.size === 0 || days.size === 7;
  const toL = (value: string, original: L): L => (value === d(original) ? original : { th: value, en: value });
  const valid = shop.trim().length > 0 && owner.trim().length > 0;

  const save = () => {
    const c = createContract({
      areaId: area.id,
      kind,
      start,
      end,
      days: everyDay ? [] : [...days],
      shared,
      shop: toL(shop.trim(), suggest.shop),
      owner: toL(owner.trim(), suggest.owner),
      staff: staff.th,
    });
    closeModal();
    toast(t(kind === "quote" ? "บันทึกใบเสนอราคา {no} แล้ว" : "บันทึกสัญญา {no} แล้ว", { no: c.no }), "success");
    onSaved(c.no);
  };

  return (
    <TlDialog
      title={kind === "quote" ? t("เสนอราคา {lock}", { lock: area.name }) : t("ทำสัญญา {lock}", { lock: area.name })}
      footerInfo={`฿${money(area.rate)} / ${area.term === "daily" ? t("วัน") : t("เดือน")}`}
      actions={[
        { label: t("ยกเลิก"), onClick: closeModal, outlined: true },
        { label: kind === "quote" ? t("บันทึกใบเสนอราคา") : t("บันทึกสัญญา"), onClick: valid ? save : undefined },
      ]}
    >
      <div className="flex rounded-[10px] border p-1" style={{ background: tl.segBg, borderColor: tl.line }}>
        {(["contract", "quote"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setKind(k)} className={cn("h-8 flex-1 rounded-[7px] text-[13px] font-semibold transition", kind === k && "bg-white shadow-sm")} style={{ color: kind === k ? tl.greenDark : tl.text }}>
            {k === "contract" ? t("ทำสัญญา") : t("เสนอราคา")}
          </button>
        ))}
      </div>
      <div className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2.5">
        <Field label={t("พื้นที่")} value={`${area.name} · ${zoneName}`} />
        <Field label={t("ประเภทพื้นที่")} value={shared ? t("พื้นที่แชร์ (shared space)") : t("พื้นที่ส่วนตัว")} />
        <Field label={t("วันเริ่ม")} value={tx.date(start)} />
        <Field label={t("วันสิ้นสุด")} value={tx.date(end)} />
      </div>
      <div className="mt-3.5 grid grid-cols-2 gap-3">
        <Input label={t("ชื่อร้าน")} value={shop} onChange={setShop} />
        <Input label={t("ผู้ติดต่อ")} value={owner} onChange={setOwner} />
      </div>
      <div className="mt-3.5 text-[11.5px]" style={{ color: tl.muted }}>
        {t("ระยะสัญญา")}
      </div>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {[1, 3, 6, 12].map((n) => (
          <Chip key={n} label={n === 12 ? t("1 ปี") : t("{n} เดือน", { n })} on={months === n} onClick={() => setMonths(n)} />
        ))}
      </div>
      <div className="mt-3.5 flex items-baseline justify-between text-[11.5px]" style={{ color: tl.muted }}>
        <span>{t("วันขาย")}</span>
        <span>{everyDay ? t("ขายทุกวัน") : t("ขาย {days}", { days: tx.daysLabel([...days]) })}</span>
      </div>
      <div className="mt-1 flex gap-1">
        {[1, 2, 3, 4, 5, 6, 7].map((w) => {
          const on = days.has(w);
          return (
            <button
              key={w}
              type="button"
              onClick={() =>
                setDays((prev) => {
                  const next = new Set(prev);
                  if (next.has(w)) next.delete(w);
                  else next.add(w);
                  return next;
                })
              }
              className="h-8 flex-1 rounded-md border text-[12px] transition"
              style={{ background: on ? tl.occBg : "#fff", borderColor: on ? tl.occBorder : tl.line, color: on ? tl.greenDark : tl.muted, fontWeight: on ? 700 : 400 }}
            >
              {(lang === "th" ? weekShort : weekShortEn)[w - 1].replace(".", "")}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[11.5px] leading-snug" style={{ color: tl.muted }}>
        {t("ไม่เลือกวันไหนเลย = ขายทุกวัน · บันทึกแล้วตาราง ผังพื้นที่ และเครื่อง Handheld เห็นสัญญาใหม่ทันที")}
      </p>
    </TlDialog>
  );
}

function Input({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-[11.5px]" style={{ color: tl.muted }}>
        {label}
      </span>
      <input value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 h-9 w-full rounded-lg border bg-white px-2.5 text-[13px] outline-none focus:border-[#7CB342]" style={{ borderColor: tl.toolBorder }} />
    </label>
  );
}

// ─────────────────────────── สัญญาที่ปิดไปแล้ว ───────────────────────────

export function PastContractDialog({ booking, area, today, nearDays }: { booking: Booking; area: Area; today: string; nearDays: number }) {
  const { t, closeModal } = useAdmin();
  const tx = useTlText();
  return (
    <TlDialog title={`${tx.docKind(booking)} ${booking.no}`} footerInfo={booking.past ? t("สัญญาที่ปิดแล้ว — ดูอย่างเดียว") : undefined} actions={[{ label: t("ปิด"), onClick: closeModal }]}>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
        <Field label={t("พื้นที่")} value={area.name} />
        <Field label={t("สถานะ")} value={booking.past ? `${tx.status(panelStatus(booking, today, nearDays))} · ${t("ปิดแล้ว")}` : tx.status(panelStatus(booking, today, nearDays))} />
        <Field label={t("ผู้เช่า")} value={tx.nameOf(booking)} />
        <Field label={t("ช่วงสัญญา")} value={`${tx.date(booking.start)} – ${tx.date(effectiveEnd(booking))}`} />
        <Field label={t("วันขาย")} value={booking.isQuote ? "-" : tx.daysLabel(booking.days)} />
        <Field label={t("ประเภทพื้นที่")} value={booking.shared ? t("พื้นที่แชร์ (shared space)") : t("พื้นที่ส่วนตัว")} />
        {!booking.isQuote && <Field label={t("สายต่อสัญญา")} value={tx.chainText(booking)} />}
      </div>
    </TlDialog>
  );
}
