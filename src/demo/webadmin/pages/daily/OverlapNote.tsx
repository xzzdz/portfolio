"use client";

// กล่องเตือนวันซ้อน + ปุ่มไปแก้ (ss_overlap_note.dart) — ตั้งต้นย่อเหลือบรรทัดเดียว + [ดูวิธีแก้ ▾]
//   ⚠ ใช้วันซ้อนกัน · ต้องแก้ 1 ใบ · พื้นที่หนึ่งใช้ได้วันละ 1 สัญญา            [ดูวิธีแก้ ▾]
//   (A) กับ (B) ใช้วันเดียวกัน · 4 วัน · 5–27 ธ.ค.                [ไปทำ CC สัญญา A]
//   ถ้าสัญญา A เลิกใช้แล้ว ทำ CC ให้ว่างตั้งแต่ …

import { ChevronDown, ChevronUp, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { ccFreeFrom, type Booking, type OverlapFix } from "../../../sharedSpace";
import { useSsText } from "./text";
import { ss } from "./theme";
import { SsButton, SsLetter } from "./ui";
import type { SsState } from "./useSsState";

const CAP = 3;

export function OverlapNote({ fixes, st, onOpen }: { scope: string; fixes: OverlapFix[]; st: SsState; onOpen: (b: Booking) => void }) {
  const tx = useSsText();
  const { t } = tx;
  const [open, setOpen] = useState(false);
  if (!fixes.length) return null;
  const shown = fixes.slice(0, CAP);
  const more = fixes.length - shown.length;
  const L = st.letterOf;
  /** "สัญญา B" / "สัญญา A, B" / "สัญญา A, ใบเสนอราคา C" */
  const who = (bs: Booking[]) => {
    const kinds = new Set(bs.map((b) => tx.kindOf(b)));
    if (kinds.size === 1) return `${[...kinds][0]} ${bs.map(L).join(", ")}`;
    return bs.map((b) => `${tx.kindOf(b)} ${L(b)}`).join(", ");
  };
  const daysText = (days: string[]) => (days.length <= 3 ? days.map((d) => tx.date(d, false)).join(", ") : t("{n} วัน · {range}", { n: days.length, range: tx.range(days[0], days[days.length - 1], false) }));
  const advice = (f: OverlapFix) => {
    const tl = L(f.target);
    const o = who(f.others);
    if (f.act === "cc") return f.from < st.today ? t("ซ้อนกันตั้งแต่ {d} · ถ้าสัญญา {t} เลิกใช้แล้ว ทำ CC สัญญา {t}", { d: tx.date(f.from), t: tl }) : t("ถ้าสัญญา {t} เลิกใช้แล้ว ทำ CC ให้ว่างตั้งแต่ {d} (วันแรกที่{o} ใช้)", { t: tl, d: tx.date(f.from), o });
    if (f.act === "ccLate") return t("สัญญา {t} แจ้ง CC แล้ว แต่ว่างตั้งแต่ {free} ช้ากว่าวันที่{o} เริ่มใช้ ({d}) · แก้วัน CC หรือวันเริ่มของ{which}", { t: tl, free: tx.date(ccFreeFrom(f.target)!), o, d: tx.date(f.from), which: f.others.length > 1 ? t("ใบที่ซ้อน") : o });
    return t("ใบเสนอราคา {t} จองวันที่{o} ใช้อยู่ · ยกเลิกหรือเลื่อนวันใบเสนอราคา", { t: tl, o });
  };
  const label = (f: OverlapFix) => (f.act === "cc" ? t("ไปทำ CC สัญญา {t}", { t: L(f.target) }) : f.act === "ccLate" ? t("เปิดสัญญา {t}", { t: L(f.target) }) : t("เปิดใบเสนอราคา {t}", { t: L(f.target) }));
  return (
    <div className="rounded-[10px] border py-1.5 pl-3.5 pr-2" style={{ background: ss.warnSoft, borderColor: ss.warnBar }}>
      <div className="flex items-center">
        <TriangleAlert className="size-[18px] shrink-0" style={{ color: ss.warn }} />
        <span className="ml-1.5 min-w-0 flex-1" style={{ color: ss.warn }}>
          <b className="text-[14px]">{t("ใช้วันซ้อนกัน · ต้องแก้ {n} ใบ", { n: fixes.length })}</b>
          <span className="text-[13px]">{t(" · พื้นที่หนึ่งใช้ได้วันละ 1 สัญญา")}</span>
        </span>
        <SsButton kind="ghost" label={open ? t("ซ่อน") : t("ดูวิธีแก้")} icon={open ? ChevronUp : ChevronDown} onClick={() => setOpen(!open)} />
      </div>
      {open && (
        <div className="animate-[tl-pop_180ms_ease-out]">
          {shown.map((f) => (
            <div key={f.target.contractId} className="mb-0.5 mr-1 mt-1.5 flex items-center rounded-[8px] bg-white py-2 pl-2.5 pr-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <SsLetter letter={L(f.target)} size={20} quote={f.target.isQuote} status={st.statusOf(f.target)} />
                  <span className="text-[13.5px]">{t("กับ")}</span>
                  {f.others.map((o) => (
                    <SsLetter key={o.contractId} letter={L(o)} size={20} quote={o.isQuote} status={st.statusOf(o)} />
                  ))}
                  <span className="text-[13.5px] font-semibold">{t("ใช้วันเดียวกัน · {days}", { days: daysText(f.days) })}</span>
                </div>
                <div className="mt-[3px] text-[12.5px] leading-[1.4]" style={{ color: ss.muted }}>
                  {advice(f)}
                </div>
              </div>
              <span className="w-2.5" />
              <SsButton kind={f.act === "ccLate" ? "outline" : "primary"} danger={f.act !== "ccLate"} label={label(f)} onClick={() => onOpen(f.target)} />
            </div>
          ))}
          {more > 0 && (
            <div className="mt-2 text-[12.5px]" style={{ color: ss.warn }}>
              {t("และอีก {n} ใบ — ดูได้ในรายการสัญญา (ซ้อนกับ …)", { n: more })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
