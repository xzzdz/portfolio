"use client";

// ปฏิทินเดือนเดียว (เลือกวันยกเลิกล่วงหน้า / วันที่ในฟอร์มสัญญา / หน้าต่างพิมพ์) — 6 แถวเสมอ หน้าต่างไม่สูงๆ ต่ำๆ ตอนเปลี่ยนเดือน

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { addMonths, isoWeekday, parseISODate, toISODate } from "@/lib/format";
import { useAdmin } from "../AdminContext";

const thMonths = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
const enMonths = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const headsTh = ["จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส.", "อา."];
const headsEn = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export type CalColors = { accent: string; range: string; text: string; muted: string; line: string };
const defaults: CalColors = { accent: "#55862A", range: "#E5F1D6", text: "#1F2420", muted: "#6B7069", line: "#E7E9E4" };

export function MiniCalendar({ month, start, end, today, enabled, onPick, colors, className = "mt-2.5" }: { month: string; start: string; end: string; today: string; enabled: (d: string) => boolean; onPick: (d: string) => void; colors?: Partial<CalColors>; className?: string }) {
  const { lang } = useAdmin();
  const c = { ...defaults, ...colors };
  const [m, setM] = useState(() => toISODate(new Date(parseISODate(month).getFullYear(), parseISODate(month).getMonth(), 1)));
  const first = parseISODate(m);
  const lead = isoWeekday(m) - 1;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const title = lang === "th" ? `${thMonths[first.getMonth()]} ${first.getFullYear() + 543}` : `${enMonths[first.getMonth()]} ${first.getFullYear()}`;
  return (
    <div className={`${className} animate-[tl-pop_140ms_ease-out] rounded-[10px] border bg-white px-2 pb-2 pt-1.5`} style={{ borderColor: c.line }}>
      <div className="flex items-center">
        <button type="button" onClick={() => setM(addMonths(m, -1))} className="grid size-[30px] place-items-center rounded-md hover:bg-slate-100" aria-label="previous month">
          <ChevronLeft className="size-[18px]" />
        </button>
        <div className="flex-1 text-center text-[13px] font-semibold">{title}</div>
        <button type="button" onClick={() => setM(addMonths(m, 1))} className="grid size-[30px] place-items-center rounded-md hover:bg-slate-100" aria-label="next month">
          <ChevronRight className="size-[18px]" />
        </button>
      </div>
      <div className="mt-1 grid grid-cols-7 text-center text-[11px] leading-[1.6]" style={{ color: c.muted }}>
        {(lang === "th" ? headsTh : headsEn).map((h) => (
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
                background: edge ? c.accent : inRange ? c.range : undefined,
                color: edge ? "#fff" : ok ? c.text : "rgba(107,112,105,0.35)",
                fontWeight: edge ? 700 : 400,
                boxShadow: day === today && !edge ? `inset 0 0 0 1px ${c.accent}` : undefined,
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
