"use client";

// วันขายสองชั้นที่เข้ารหัสกลับด้านกัน — กดสลับบิตแล้วดูผลที่ถูก เทียบกับการอ่านด้วยกติกาเดียวกัน
//   ตลาด  c_rental_data.d1..d7 : d1 = อาทิตย์ … d7 = เสาร์, 1 = เปิด
//   สัญญา c_contract.d1..d7    : d1 = จันทร์ … d7 = อาทิตย์, 0 = ขาย

import { Check, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n";

const thShort = ["จ", "อ", "พ", "พฤ", "ศ", "ส", "อา"];
const enShort = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
// ชื่อวันของบิต d1..d7 ในแต่ละตาราง (index ของ thShort/enShort)
const marketBitDay = [6, 0, 1, 2, 3, 4, 5];
const contractBitDay = [0, 1, 2, 3, 4, 5, 6];

/** แปลงเป็นเซตวัน 0 = จันทร์ … 6 = อาทิตย์ (ครบ 7 วันหรือไม่มีเลย = ทุกวัน) */
function decode(bits: number[], dayOf: number[], on: number) {
  const days = bits.flatMap((b, i) => (b === on ? [dayOf[i]] : []));
  return days.length === 0 || days.length === 7 ? [0, 1, 2, 3, 4, 5, 6] : days;
}

export function WeekdayDecoder({ locale }: { locale: Locale }) {
  const th = locale === "th";
  const names = th ? thShort : enShort;
  const [market, setMarket] = useState([0, 1, 1, 1, 1, 1, 1]); // ปิดวันอาทิตย์
  const [contract, setContract] = useState([1, 1, 0, 1, 1, 0, 1]); // ขายพุธ + เสาร์
  const flip = (list: number[], set: (v: number[]) => void, i: number) => set(list.map((b, k) => (k === i ? 1 - b : b)));

  const open = decode(market, marketBitDay, 1);
  const sells = decode(contract, contractBitDay, 0);
  // อ่านทั้งสองชุดแบบ "d1 = จันทร์, 1 = ใช่"
  const naiveOpen = decode(market, contractBitDay, 1);
  const naiveSells = decode(contract, contractBitDay, 1);

  return (
    <div className="grid gap-5 rounded-[24px] border border-line bg-white p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-5">
        <Bits
          title={th ? "ตลาดเปิดวันไหน" : "Market opening days"}
          field="c_rental_data.d1 – d7"
          rule={th ? "d1 = อาทิตย์ · 1 = เปิด" : "d1 = Sunday · 1 = open"}
          bits={market}
          labels={marketBitDay.map((d) => names[d])}
          onFlip={(i) => flip(market, setMarket, i)}
        />
        <Bits
          title={th ? "สัญญาขายวันไหน" : "Contract selling days"}
          field="c_contract.d1 – d7"
          rule={th ? "d1 = จันทร์ · 0 = ขาย" : "d1 = Monday · 0 = sells"}
          bits={contract}
          labels={contractBitDay.map((d) => names[d])}
          onFlip={(i) => flip(contract, setContract, i)}
        />
        <p className="text-[13px] leading-relaxed text-mute">{th ? "กดตัวเลขเพื่อสลับค่า — ตารางขวาคือสิ่งที่ผู้ใช้จะเห็น" : "Click a digit to flip it — the right side is what the user sees."}</p>
      </div>
      <div className="space-y-4">
        <Week names={names} open={open} sells={sells} title={th ? "แปลงตามกติกาของแต่ละตาราง" : "Decoded with each table's own rule"} tone="ok" />
        <Week names={names} open={naiveOpen} sells={naiveSells} title={th ? "ถ้าอ่านทั้งสองชุดด้วยกติกาเดียวกัน" : "If both are read with one rule"} tone="bad" compare={{ open, sells }} />
        <p className="text-[13px] leading-relaxed text-mute">
          {th ? "คอลัมน์ที่หายไป = ตลาดไม่เปิดวันนั้น (ไม่ต้องมีคอลัมน์) · ติ๊ก = วันที่สัญญาขาย · กรอบแดง = ต่างจากที่ถูก" : "A missing column = the market doesn't open that day · tick = a selling day · red outline = differs from the correct result"}
        </p>
      </div>
    </div>
  );
}

function Bits({ title, field, rule, bits, labels, onFlip }: { title: string; field: string; rule: string; bits: number[]; labels: string[]; onFlip: (i: number) => void }) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <div className="text-[15px] font-semibold text-ink">{title}</div>
        <code className="font-mono text-[11.5px] text-mute">{field}</code>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1.5">
        {bits.map((b, i) => (
          <button key={i} type="button" onClick={() => onFlip(i)} className="group rounded-xl border border-line bg-paper/60 py-2 text-center transition hover:border-ink/30" aria-label={`d${i + 1} = ${b}`}>
            <div className="font-mono text-[10.5px] text-mute">d{i + 1}</div>
            <div className="font-mono text-[20px] font-semibold leading-tight text-ink group-hover:text-sapphire-600">{b}</div>
            <div className="text-[11px] text-ink-2">{labels[i]}</div>
          </button>
        ))}
      </div>
      <div className="mt-1.5 font-mono text-[11.5px] text-mute">{rule}</div>
    </div>
  );
}

function Week({ names, open, sells, title, tone, compare }: { names: string[]; open: number[]; sells: number[]; title: string; tone: "ok" | "bad"; compare?: { open: number[]; sells: number[] } }) {
  return (
    <div className={cn("rounded-2xl border p-4", tone === "ok" ? "border-emerald-200 bg-emerald-50/50" : "border-red-200 bg-red-50/40")}>
      <div className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
        <span className={cn("grid size-5 place-items-center rounded-full text-white", tone === "ok" ? "bg-emerald-600" : "bg-red-600")}>{tone === "ok" ? <Check className="size-3.5" strokeWidth={3} /> : <X className="size-3.5" strokeWidth={3} />}</span>
        {title}
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1.5">
        {names.map((n, d) => {
          const isOpen = open.includes(d);
          const tick = isOpen && sells.includes(d);
          const wrong = compare && (isOpen !== compare.open.includes(d) || tick !== (compare.open.includes(d) && compare.sells.includes(d)));
          return (
            <div key={n} className={cn("rounded-lg border bg-white p-1 text-center", wrong ? "border-red-500 ring-2 ring-red-200" : "border-line", !isOpen && "border-dashed bg-transparent opacity-60")}>
              <div className="text-[11px] font-semibold text-ink-2">{n}</div>
              <div className={cn("mt-1 grid h-7 place-items-center rounded-md", isOpen ? (tick ? "bg-[#E5F1D6]" : "bg-[#F1F2F0]") : "")}>
                {isOpen ? tick ? <span className="grid size-[18px] place-items-center rounded-full bg-[#7CB342]"><Check className="size-3 text-white" strokeWidth={3.2} /></span> : null : <span className="text-[10px] text-mute">—</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
