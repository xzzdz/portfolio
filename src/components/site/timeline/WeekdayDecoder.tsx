"use client";

// weekday_mask ของ V2 — กดเลือกวันของสัญญา X และ Y แล้วดูผลของ maskX & maskY = วันที่ชน
//   บิตเรียงตาม Carbon dayOfWeek : อา. = บิต 0 … ส. = บิต 6 · 127 = ทุกวัน
//   ช่วงที่ทับกันสั้นกว่า 7 วัน → & กับ mask ของวันที่มีจริงในช่วงนั้นด้วย (ssRangeMask)

import { Check, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n";

/** บิต 0..6 = อา. จ. อ. พ. พฤ. ศ. ส. */
const thDay = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
const enDay = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ALL = 127;
/** ช่วงที่ทับกัน พ.–ศ. (3 วัน) */
const SHORT = (1 << 3) | (1 << 4) | (1 << 5);

const bin = (m: number) => m.toString(2).padStart(7, "0");
const days = (m: number, names: string[]) => names.filter((_, i) => m & (1 << i));

export function WeekdayDecoder({ locale }: { locale: Locale }) {
  const th = locale === "th";
  const names = th ? thDay : enDay;
  const [x, setX] = useState(0b0000110); // จ. อ. = 6
  const [y, setY] = useState(0b1111001); // พ.–อา. = 121
  const [short, setShort] = useState(false);
  const mx = x || ALL;
  const my = y || ALL;
  const hit = mx & my & (short ? SHORT : ALL);
  const flip = (m: number, i: number) => (m || ALL) ^ (1 << i);

  return (
    <div className="grid gap-5 rounded-[24px] border border-line bg-white p-5 sm:p-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="space-y-5">
        <MaskRow title={th ? "สัญญา X (เดิม)" : "Contract X (existing)"} mask={x} names={names} onFlip={(i) => setX(flip(x, i))} tone="#4F46E5" th={th} />
        <MaskRow title={th ? "สัญญา Y (ใหม่)" : "Contract Y (new)"} mask={y} names={names} onFlip={(i) => setY(flip(y, i))} tone="#E49E22" th={th} />
        <label className="flex cursor-pointer items-center gap-2.5 text-[13.5px] text-ink-2">
          <input type="checkbox" checked={short} onChange={(e) => setShort(e.target.checked)} className="size-4 accent-[#4F46E5]" />
          {th ? "ช่วงที่ทับกันมีแค่ 3 วัน (พ.–ศ.)" : "The periods overlap for only 3 days (Wed–Fri)"}
        </label>
        <p className="text-[13px] leading-relaxed text-mute">{th ? "กดวันเพื่อเลือก/เอาออก — ไม่เลือกเลย = ทุกวัน (127) เหมือนสัญญาเดิมที่ไม่มีวันขาย" : "Click a day to toggle it — nothing picked = every day (127), like old contracts with no selling days."}</p>
      </div>
      <div className="flex flex-col gap-3">
        <div className="rounded-2xl border border-line bg-paper/60 p-4 font-mono text-[13px] leading-[1.9] text-ink-2">
          <Line label="maskX" m={mx} />
          <Line label="maskY" m={my} />
          {short && <Line label="range" m={SHORT} />}
          <div className="my-1 h-px bg-line" />
          <Line label={short ? "X & Y & range" : "X & Y"} m={hit} strong />
        </div>
        <div className={cn("flex items-start gap-2.5 rounded-2xl border p-4 text-[14px] leading-relaxed", hit ? "border-red-200 bg-red-50/60 text-red-900" : "border-emerald-200 bg-emerald-50/60 text-emerald-900")}>
          {hit ? <X className="mt-0.5 size-4 shrink-0" strokeWidth={3} /> : <Check className="mt-0.5 size-4 shrink-0" strokeWidth={3} />}
          <span>
            {hit
              ? th
                ? `ชนวัน ${days(hit, names).join(" ")} — ผลของ & คือรายการวันที่ใช้ทำข้อความในฟอร์มได้เลย`
                : `Clash on ${days(hit, names).join(", ")} — the & result is the very list of days the form message shows`
              : th
                ? "ไม่ชน — ใช้พื้นที่เดียวกันได้คนละวัน (พื้นที่ต้องแชร์แล้ว)"
                : "No clash — they can share the space on different days (once the space is shared)"}
          </span>
        </div>
        {hit === 0 && short && (mx & my) !== 0 && <p className="text-[12.5px] leading-relaxed text-mute">{th ? "วันที่ซ้ำกันไม่มีอยู่จริงในช่วงที่ทับ จึงไม่นับว่าชน" : "The shared weekdays don't exist inside the overlap, so it isn't a clash."}</p>}
      </div>
    </div>
  );
}

function MaskRow({ title, mask, names, onFlip, tone, th }: { title: string; mask: number; names: string[]; onFlip: (i: number) => void; tone: string; th: boolean }) {
  // บนจอเรียง อา. → ส. แบบปฏิทินไทย (= บิต 0 → 6)
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <div className="text-[15px] font-semibold text-ink">{title}</div>
        <span className="font-mono text-[11.5px] text-mute">
          {mask || ALL} {mask === 0 || mask === ALL ? (th ? "= ทุกวัน" : "= every day") : (th ? "· น้อยกว่า 7 วัน = SS" : "· under 7 days = SS")}
        </span>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1.5">
        {names.map((n, i) => {
          const on = mask === 0 || !!(mask & (1 << i));
          return (
            <button key={n} type="button" onClick={() => onFlip(i)} className={cn("rounded-xl border py-2 text-center transition", on ? "text-white" : "border-line bg-paper/60 text-ink-2 hover:border-ink/30")} style={on ? { background: tone, borderColor: tone } : undefined} aria-pressed={on}>
              <div className="font-mono text-[10px] opacity-75">{1 << i}</div>
              <div className="text-[13px] font-semibold">{n}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Line({ label, m, strong }: { label: string; m: number; strong?: boolean }) {
  return (
    <div className={cn("flex items-center gap-3", strong && "font-semibold text-ink")}>
      <span className="w-[112px] shrink-0 text-mute">{label}</span>
      <span className="tracking-[0.18em]">{bin(m)}</span>
      <span className="ml-auto tabular-nums">= {m}</span>
    </div>
  );
}
