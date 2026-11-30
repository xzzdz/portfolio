"use client";

// ชิ้นส่วนย่อยของตารางเช่าตามช่วงเวลา — สี/ไอคอน/ปุ่ม/หน้าต่าง/เมนูเลือก ชุดเดียวกับหน้าจริง

import { Check, ChevronDown, Minus, Search, Users, Wrench, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { ChainRow } from "../../../timeline";

/** สีของหน้านี้ (โทนเขียวตามดีไซน์ของระบบจริง) */
export const tl = {
  green: "#7CB342",
  greenDark: "#55862A",
  occBg: "#E5F1D6",
  occBorder: "#BCD99A",
  emptyBg: "#F1F2F0",
  idleBorder: "#CDD3C6",
  headLeft: "#EEF3E8",
  weekendHead: "#F7F1E5",
  weekendBody: "#FBF8F2",
  line: "#E7E9E4",
  text: "#1F2420",
  muted: "#6B7069",
  page: "#F7F8F6",
  strip: "#F2F3F1",
  segBg: "#EEF0EC",
  shared: "#4F46E5",
  sharedSoft: "#E0E7FF",
  closedBg: "#F6F3F2",
  closedLine: "#E6DCD9",
  closedText: "#A2584A",
  cancel: "#C0392B",
  ring: "#1F2937",
  toolBorder: "#D5D8D2",
} as const;

/** ลายเส้นทแยงของวัน "ตลาดปิด" */
export const hatch: CSSProperties = {
  backgroundColor: tl.closedBg,
  backgroundImage: `repeating-linear-gradient(135deg, ${tl.closedLine} 0 1px, transparent 1px 7px)`,
};

export function GroupsIcon({ className, style }: { className?: string; style?: CSSProperties }) {
  // ไอคอนพื้นที่แชร์ (สีครามชุดเดียวกับป้าย "พื้นที่แชร์" หน้าสัญญา)
  return <Users className={className} style={{ color: tl.shared, ...style }} strokeWidth={2.4} aria-hidden />;
}

/** ไอคอน CC แบบการ์ดหน้าพื้นที่ (สัญญาแจ้งยกเลิกล่วงหน้า) */
export function CcIcon({ size = 15 }: { size?: number }) {
  return (
    <span className="inline-grid shrink-0 place-items-center rounded-[3px] font-bold leading-none text-white" style={{ width: size + 3, height: size - 2, fontSize: size * 0.52, background: tl.ring }} aria-label="CC">
      CC
    </span>
  );
}

/** ไอคอนแจ้งซ่อมแบบการ์ดหน้าพื้นที่ (วงกลมแดง + ประแจ) */
export function RepairBadge({ size = 16 }: { size?: number }) {
  return (
    <span className="inline-grid shrink-0 place-items-center rounded-full bg-red-600" style={{ width: size, height: size }}>
      <Wrench className="text-white/90" style={{ width: size * 0.58, height: size * 0.58 }} />
    </span>
  );
}

/** วงกลมตัวเลข = ผู้เช่าที่ขายวันเดียวกันหลายราย (พื้นที่แชร์) */
export function CountBadge({ n, size = 17 }: { n: number; size?: number }) {
  return (
    <span className="inline-grid shrink-0 place-items-center rounded-full font-bold leading-none text-white" style={{ width: size, height: size, fontSize: size * 0.62, background: tl.greenDark }}>
      {n}
    </span>
  );
}

/** ติ๊กเขียว = วันนั้นมีคนขาย */
export function Tick({ size = 17 }: { size?: number }) {
  return (
    <span className="inline-grid shrink-0 place-items-center rounded-full" style={{ width: size, height: size, background: tl.green }}>
      <Check className="text-white" strokeWidth={3.2} style={{ width: size * 0.62, height: size * 0.62 }} />
    </span>
  );
}

export function Pill({ children, fg, bg, icon: Icon, className }: { children: ReactNode; fg: string; bg: string; icon?: LucideIcon | typeof GroupsIcon; className?: string }) {
  return (
    <span className={cn("inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[12px] font-medium leading-tight", className)} style={{ color: fg, background: bg, borderColor: `${fg}4D` }}>
      {Icon && <Icon className="size-3.5 shrink-0" style={{ color: fg }} />}
      <span className="truncate">{children}</span>
    </span>
  );
}

/** ชิปเลือกได้ (แสดงล็อก / ช่วงลัด) */
export function Chip({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[12.5px] leading-none transition"
      style={{ background: on ? tl.occBg : "#fff", borderColor: on ? tl.green : tl.line, color: on ? tl.greenDark : tl.text, fontWeight: on ? 600 : 400 }}
    >
      {on && <Check className="size-3.5" />}
      {label}
    </button>
  );
}

/** ช่องติ๊ก : true / null (บางวัน) / false — disabled = วันที่ตลาดไม่เปิด */
export function CheckBox({ value, disabled }: { value: boolean | null; disabled?: boolean }) {
  const on = value !== false;
  return (
    <span
      className="grid size-[18px] shrink-0 place-items-center rounded-[4px] border-[1.5px] transition-colors"
      style={{ background: disabled ? tl.emptyBg : on ? tl.greenDark : "#fff", borderColor: disabled ? tl.line : on ? tl.greenDark : "#BFC3BC" }}
    >
      {!disabled && on && (value === null ? <Minus className="size-3.5 text-white" strokeWidth={3} /> : <Check className="size-3.5 text-white" strokeWidth={3} />)}
    </span>
  );
}

export type TlAction = { label: string; onClick?: () => void; outlined?: boolean };

export function TlButton({ action, height = 36, className }: { action: TlAction; height?: number; className?: string }) {
  const enabled = !!action.onClick;
  return (
    <button
      type="button"
      disabled={!enabled}
      onClick={action.onClick}
      className={cn("inline-flex items-center justify-center truncate rounded-lg border px-3.5 text-[13px] font-semibold transition disabled:cursor-not-allowed", action.outlined ? "hover:bg-slate-50" : "hover:brightness-110", className)}
      style={{
        height,
        background: action.outlined ? "#fff" : enabled ? tl.greenDark : tl.emptyBg,
        borderColor: action.outlined || !enabled ? tl.toolBorder : tl.greenDark,
        color: !enabled ? "rgba(107,112,105,0.6)" : action.outlined ? tl.text : "#fff",
      }}
    >
      {action.label}
    </button>
  );
}

/** หน้าต่าง : หัวไม่มีไอคอน, เนื้อหาเลื่อนได้, แถบล่าง ข้อมูลซ้าย-ปุ่มขวา (แบบ _DvDialog) */
export function TlDialog({ title, children, footerInfo, actions }: { title: string; children: ReactNode; footerInfo?: string; actions: TlAction[] }) {
  return (
    <div className="flex max-h-full flex-col px-[22px] pb-4 pt-5" style={{ color: tl.text }}>
      <div className="text-[17px] font-bold leading-snug">{title}</div>
      <div className="thin-scroll mt-4 min-h-0 flex-1 overflow-y-auto">{children}</div>
      <div className="mt-[18px] flex items-center gap-2 border-t pt-3" style={{ borderColor: tl.line }}>
        <span className="min-w-0 flex-1 truncate text-[11.5px]" style={{ color: tl.muted }}>
          {footerInfo}
        </span>
        {actions.map((a) => (
          <TlButton key={a.label} action={a} />
        ))}
      </div>
    </div>
  );
}

/** ช่องค้นหาแบบเดียวกันทุกที่ (เมนูโซน / วันที่ขาย / หน้าต่างเลือกวัน) — โฟกัสทันที */
export function TlSearch({ value, onChange, placeholder, autoFocus = true }: { value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean }) {
  return (
    <label className="flex h-[34px] items-center gap-1.5 rounded-lg border bg-white px-2 focus-within:border-[#7CB342]" style={{ borderColor: tl.line }}>
      <Search className="size-4 shrink-0" style={{ color: tl.muted }} />
      <input autoFocus={autoFocus} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-[#6B7069]" />
    </label>
  );
}

/** ปิดเมื่อกดนอกกล่อง / กด Esc */
export function useDismiss(open: boolean, ref: React.RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("keydown", key, true);
    };
  }, [open, ref, close]);
}

/**
 * ช่องเลือกแบบมีช่องค้นหาด้านบน (DESIGN.md §8.2 ของระบบจริง : dropdown ทุกตัวต้องค้นหาได้ สูงไม่เกิน 250)
 * กรอบเทาแบบปุ่มอื่นในแถบเครื่องมือ — ไม่ใช้สีเขียว เพราะเขียว = มีคนขายในตาราง
 */
export function TlSelect({ label, value, display, items, onChange, width, searchHint, emptyText }: { label: string; value: string; display: string; items: { value: string; label: string }[]; onChange: (v: string) => void; width: number; searchHint: string; emptyText: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpen(false);
    setQ("");
  };
  useDismiss(open, box, close);
  const list = items.filter((it) => it.label.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div ref={box} className="relative">
      <div className="mb-[3px] text-[10.5px] leading-tight" style={{ color: tl.muted }}>
        {label}
      </div>
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        className="flex h-[38px] items-center gap-1 rounded-md border bg-white pl-3 pr-2 text-left text-[13px] font-semibold"
        style={{ width, borderColor: open ? tl.green : tl.toolBorder, color: tl.text }}
        aria-expanded={open}
      >
        <span className="min-w-0 flex-1 truncate">{display}</span>
        <ChevronDown className={cn("size-5 shrink-0 transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute left-0 top-[calc(100%+2px)] z-40 animate-[tl-pop_140ms_ease-out] overflow-hidden rounded-lg border bg-white shadow-xl" style={{ width: Math.max(width, 200), borderColor: "#BFC3BC" }}>
          <div className="px-2 pb-1 pt-2">
            <TlSearch value={q} onChange={setQ} placeholder={searchHint} />
          </div>
          <ul className="thin-scroll max-h-[250px] overflow-y-auto py-1">
            {list.length === 0 && (
              <li className="px-3 py-2.5 text-[12.5px]" style={{ color: tl.muted }}>
                {emptyText}
              </li>
            )}
            {list.map((it) => (
              <li key={it.value}>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    onChange(it.value);
                  }}
                  className="flex h-[34px] w-full items-center gap-2 px-3 text-left text-[13px] hover:bg-[#F4F7F0]"
                  style={{ fontWeight: it.value === value ? 600 : 400, color: tl.text }}
                >
                  <span className="min-w-0 flex-1 truncate">{it.label}</span>
                  {it.value === value && <Check className="size-4 shrink-0" style={{ color: tl.greenDark }} />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** เส้นสายต่อสัญญาของ 1 แถว แบบวงเล็บ [ : บนสุดของสาย ┌ / กลาง ├ / ล่างสุด └ + เส้นของสายอื่นที่ผ่าน */
export function ChainCell({ row, lanes }: { row: ChainRow; lanes: number }) {
  const laneW = 10;
  const stub = 8;
  const gap = 6;
  const line = "#9EA694";
  const x = (l: number) => laneW * l + laneW / 2 + 1 - 0.8;
  const cy = `calc((100% - ${gap}px) / 2)`;
  const n = row.node;
  return (
    <div className="relative shrink-0" style={{ width: lanes * laneW + stub }} aria-hidden>
      {row.through.map((l) => (
        <span key={l} className="absolute inset-y-0 w-[1.6px]" style={{ left: x(l), background: line }} />
      ))}
      {n !== null && row.up && row.down && (
        <>
          <span className="absolute inset-y-0 w-[1.6px]" style={{ left: x(n), background: line }} />
          <span className="absolute right-0 h-[1.6px]" style={{ left: x(n), top: cy, background: line }} />
        </>
      )}
      {n !== null && row.down && !row.up && <span className="absolute bottom-0 right-0 rounded-tl-[5px] border-l-[1.6px] border-t-[1.6px]" style={{ left: x(n), top: cy, borderColor: line }} />}
      {n !== null && row.up && !row.down && <span className="absolute right-0 top-0 rounded-bl-[5px] border-b-[1.6px] border-l-[1.6px]" style={{ left: x(n), height: `calc(${cy} + 1.6px)`, borderColor: line }} />}
    </div>
  );
}
