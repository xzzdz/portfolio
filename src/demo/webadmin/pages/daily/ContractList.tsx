"use client";

// รายการสัญญาใต้ตารางสัปดาห์ / ปฏิทินเดือน / ทั้งปี — ชิ้นเดียวกันทุกหน้า (ss_contract_list.dart)
//   ┌ สัญญาในสัปดาห์นี้ · 2 สัญญา ─────────────────────────────────────────┐
//   │ (B) CT69-044 [ใกล้หมดสัญญา] ขนมจีนแม่ศรี · ศรี ใจดี          [เปิดสัญญา ›] │
//   │     ขาย พ. พฤ. · 1 มิ.ย. – 31 ธ.ค. 2569 · ต่อจาก A · CC มีผล …           │
//   └──────────────────────────────────────────────────────────────────────┘
// เรียงล่าสุดก่อนแบบมุมมองกล่อง — ตัวอักษร A, B ไม่เปลี่ยน รายการจึงอ่านเป็น C, B, A
// dense = แผงซ้ายของปฏิทินเดือน (3 บรรทัด : เลขสัญญา + สถานะ / ใคร + วันขาย / ช่วงสัญญา)

import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { daysBetween } from "@/lib/format";
import { ccFreeFrom, cutByCc, isRenewal, maskOfBooking, ssNewestFirst, type Booking } from "../../../sharedSpace";
import { useSsText } from "./text";
import { motion, ss } from "./theme";
import { SsButton, SsLetter, SsStatusBadge } from "./ui";
import type { SsState } from "./useSsState";

export function ContractList({ st, title, list, overlap, cap, dense, onOpen }: { st: SsState; title: string; list: Booking[]; overlap: Map<string, Set<string>>; cap?: number; dense?: boolean; onOpen: (b: Booking) => void }) {
  const tx = useSsText();
  const { t } = tx;
  const [all, setAll] = useState(false);
  const sorted = ssNewestFirst(list);
  const folds = cap !== undefined && sorted.length > cap;
  const shown = folds && !all ? sorted.slice(0, cap) : sorted;
  const hidden = sorted.length - shown.length;

  const rest = (b: Booking) => {
    const p = st.renewPrevOf(b);
    const cc = cutByCc(b) ? ccFreeFrom(b) : undefined;
    return [b.isQuote && t("ใบเสนอราคา"), tx.whenText(b), p ? t("ต่อจาก {l}", { l: st.letterOf(p) }) : isRenewal(b) && t("ต่อสัญญา"), cc && t("CC มีผล {d}", { d: tx.date(cc, false) })].filter(Boolean).join(" · ");
  };
  const line = (b: Booking, text?: string, clamp?: boolean) => {
    const o = overlap.get(b.contractId);
    return (
      <span className={`block text-[13px] ${clamp ? "line-clamp-2" : ""}`} style={{ color: ss.muted }}>
        {o && o.size > 0 && (
          <span className="font-semibold" style={{ color: ss.warn }}>
            {t("ซ้อนกับ {letters} · ", { letters: [...o].join(", ") })}
          </span>
        )}
        {text ?? rest(b)}
      </span>
    );
  };
  const openBtn = (b: Booking) => (
    <span
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        onOpen(b);
      }}
      className="inline-flex shrink-0 items-center rounded-[8px] border bg-white py-[7px] pl-2.5 pr-[5px] text-[13.5px] font-semibold hover:bg-[#F7F8F6]"
      style={{ borderColor: ss.line, color: ss.accentText }}
    >
      {b.isQuote ? t("เปิดใบเสนอราคา") : t("เปิดสัญญา")}
      <ChevronRight className="ml-0.5 size-[18px]" />
    </span>
  );

  const row = (b: Booking) => {
    const s = st.statusOf(b);
    const name = [tx.shopOf(b), tx.tenantOf(b) !== tx.shopOf(b) && tx.tenantOf(b)].filter(Boolean).join(" · ");
    return (
      <button key={b.contractId} type="button" onClick={() => onOpen(b)} className="flex w-full items-center border-t px-3 py-2.5 text-left hover:bg-[#FAFBF9]" style={{ borderColor: ss.line }}>
        <SsLetter letter={st.letterOf(b)} size={26} quote={b.isQuote} status={s} />
        <span className="ml-2.5 min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="truncate text-[14px] font-bold">{b.no}</span>
            <SsStatusBadge status={s} label={tx.status(s)} />
            {name && (
              <span className="truncate text-[13.5px]" style={{ color: ss.muted }}>
                {name}
              </span>
            )}
          </span>
          <span className="mt-[3px] block">{line(b)}</span>
        </span>
        <span className="w-2" />
        {openBtn(b)}
      </button>
    );
  };

  const denseRow = (b: Booking) => {
    const s = st.statusOf(b);
    const name = tx.nameOf(b);
    const days = daysBetween(b.start, b.end);
    const daily = days >= 0 && days < 7;
    const who = [name, !daily && t("ขาย {days}", { days: tx.daysLabel(maskOfBooking(b)) })].filter(Boolean).join(" · ");
    const p = st.renewPrevOf(b);
    const cc = cutByCc(b) ? ccFreeFrom(b) : undefined;
    const restText = [b.isQuote && t("ใบเสนอราคา"), daily ? tx.whenText(b) : `${tx.yy(b.start)} – ${tx.yy(b.end)}`, p ? t("ต่อจาก {l}", { l: st.letterOf(p) }) : isRenewal(b) && t("ต่อสัญญา"), cc && t("CC มีผล {d}", { d: tx.date(cc, false) })].filter(Boolean).join(" · ");
    return (
      <button key={b.contractId} type="button" onClick={() => onOpen(b)} className="flex w-full items-start border-t pb-2.5 pl-2.5 pr-2 pt-[9px] text-left hover:bg-[#FAFBF9]" style={{ borderColor: ss.line }}>
        <span className="pt-1">
          <SsLetter letter={st.letterOf(b)} size={24} quote={b.isQuote} status={s} />
        </span>
        <span className="ml-[9px] min-w-0 flex-1">
          <span className="flex items-center">
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-[3px]">
              <span className="truncate text-[14px] font-bold">{b.no}</span>
              <SsStatusBadge status={s} label={tx.status(s)} />
            </span>
            <span className="w-1.5" />
            {openBtn(b)}
          </span>
          {who && <span className="mt-1 block truncate text-[13px] font-medium">{who}</span>}
          <span className="mt-0.5 block">{line(b, restText, true)}</span>
        </span>
      </button>
    );
  };

  return (
    <div className="overflow-hidden rounded-[12px] border bg-white" style={{ borderColor: ss.line }}>
      <div className="py-[9px] pr-3.5 text-[13.5px] font-semibold" style={{ background: ss.panel, paddingLeft: dense ? 12 : 14 }}>
        {t("{title} · {n} สัญญา", { title, n: list.length })}
      </div>
      <div style={{ transition: `height ${motion.base}ms` }}>{shown.map((b) => (dense ? denseRow(b) : row(b)))}</div>
      {folds && (
        <div className="border-t px-2 py-1" style={{ borderColor: ss.line }}>
          <SsButton kind="ghost" label={all ? t("ย่อรายการ") : t("ดูอีก {n} สัญญา", { n: hidden })} onClick={() => setAll(!all)} />
        </div>
      )}
    </div>
  );
}
