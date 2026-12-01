"use client";

// ชิ้น UI ของมุมมองรายวัน V2 — แบบเดียวกับ ss_style_widgets.dart (ป้าย กล่องข้อความ ปุ่ม ตัวเลือก tooltip dropdown)

import { ChevronDown, ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { AreaStatus } from "../../../data/types";
import type { SpaceBadge } from "../../../sharedSpace";
import { motion, ss, statusColor } from "./theme";

export type Tone = "ss" | "neutral" | "free" | "warn" | "bad";

const toneColor: Record<Tone, [string, string]> = {
  ss: [ss.accentSoft, ss.accentText],
  neutral: [ss.held, ss.muted],
  free: [ss.freeSoft, ss.freeText],
  warn: [ss.warnSoft, ss.warn],
  bad: [ss.badSoft, ss.bad],
};

/** สีป้ายพื้นที่ : ว่าง = เขียว / SS ×N = indigo / n สัญญา (ส่วนตัว) / ปิด = เทา */
export const badgeTone = (b: SpaceBadge): Tone => (b.kind === "free" ? "free" : b.kind === "shared" ? "ss" : "neutral");

/** ป้ายเล็ก เช่น SS ×2 / 1 สัญญา / ว่าง */
export function SsBadge({ text, tone = "ss", className }: { text: string; tone?: Tone; className?: string }) {
  const [bg, fg] = toneColor[tone];
  return (
    <span className={cn("inline-block whitespace-nowrap rounded-[5px] px-[7px] py-[2px] text-[12.5px] font-semibold leading-[1.3]", className)} style={{ background: bg, color: fg, boxShadow: tone === "free" ? `inset 0 0 0 1px ${ss.free}b3` : undefined }}>
      {text}
    </span>
  );
}

/** กล่องข้อความ (SS = น้ำเงิน / เตือน = เหลือง / ทำไม่ได้ = แดง) + ปุ่มทางออก — หลายบรรทัด = บรรทัดละแถว */
export function SsNote({ tone, title, body, actions }: { tone: Tone; title?: string; body?: string; actions?: ReactNode }) {
  const [bg, fg] = toneColor[tone];
  return (
    <div className="w-full rounded-[8px] px-3 py-2.5" style={{ background: bg, color: fg }}>
      {title?.split("\n").map((l, i) => (
        <div key={i} className="text-[14px] font-semibold">
          {l}
        </div>
      ))}
      {body && (
        <div className={cn(title && "mt-0.5")}>
          {body.split("\n").map((l, i) => (l ? <div key={i} className="text-[13.5px] leading-[1.45]">{l}</div> : <div key={i} className="h-2" />))}
        </div>
      )}
      {actions && <div className="mt-2.5 flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export type ButtonKind = "primary" | "outline" | "ghost";

export function SsButton({ label, onClick, kind = "outline", icon: Icon, danger, className, title }: { label: string; onClick?: () => void; kind?: ButtonKind; icon?: LucideIcon; danger?: boolean; className?: string; title?: string }) {
  const enabled = !!onClick;
  const main = danger ? ss.bad : ss.accent;
  const [bg, fg, border] =
    kind === "primary" ? [enabled ? main : ss.held, enabled ? "#fff" : ss.muted, enabled ? main : ss.heldLine] : kind === "outline" ? ["#fff", enabled ? ss.ink : ss.muted, ss.line] : ["transparent", enabled ? ss.accentText : ss.muted, "transparent"];
  return (
    <button
      type="button"
      disabled={!enabled}
      onClick={onClick}
      title={title}
      className={cn("inline-flex min-w-0 items-center rounded-[8px] border py-[8px] text-[14px] font-semibold transition-[filter,background-color] disabled:cursor-default", kind === "ghost" ? "px-2 hover:bg-[#4F46E50f]" : "px-3.5", enabled && kind !== "ghost" && "hover:brightness-[0.96]", className)}
      style={{ background: bg, color: fg, borderColor: border }}
    >
      {Icon && <Icon className="mr-1.5 size-[17px] shrink-0" strokeWidth={2.4} />}
      <span className="truncate">{label}</span>
    </button>
  );
}

/** ปุ่มสลับแบบ pill (สัปดาห์ | เดือน | ทั้งปี) */
export function SsSegment<T extends string>({ values, labels, value, onChange }: { values: T[]; labels: string[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-[9px] border p-[3px]" style={{ background: ss.panel, borderColor: ss.line }}>
      {values.map((v, i) => (
        <button
          key={v}
          type="button"
          onClick={() => v !== value && onChange(v)}
          className="whitespace-nowrap rounded-[7px] px-3 py-[6px] text-[13.5px] font-semibold"
          style={{ background: v === value ? ss.ink : "transparent", color: v === value ? "#fff" : ss.muted, transition: `background-color ${motion.fast}ms ease-out, color ${motion.fast}ms ease-out` }}
        >
          {labels[i]}
        </button>
      ))}
    </div>
  );
}

/** ปุ่มลูกศร ‹ › */
export function SsArrow({ dir, onClick, tip, size = 34 }: { dir: "left" | "right"; onClick?: () => void; tip?: string; size?: number }) {
  const Icon = dir === "left" ? ChevronLeft : ChevronRight;
  const tipProps = useTip();
  return (
    <button type="button" onClick={onClick} disabled={!onClick} aria-label={tip} {...(tip ? tipProps(tip) : {})} className="grid shrink-0 place-items-center rounded-[8px] border bg-white hover:bg-[#F7F8F6] disabled:cursor-default" style={{ width: size, height: size, borderColor: ss.line }}>
      <Icon className="size-5" style={{ color: ss.ink }} strokeWidth={2.2} />
    </button>
  );
}

/** ตัวอักษรสัญญาในวงกลม (A, B, C …) — ใบเสนอราคา = วงขาวขอบสี */
export function SsLetter({ letter, size = 22, quote, status }: { letter: string; size?: number; quote?: boolean; status?: AreaStatus }) {
  const c = status ? statusColor[status].head : ss.ink;
  return (
    <span className="inline-grid shrink-0 place-items-center rounded-full font-bold leading-none" style={{ width: size, height: size, fontSize: size * 0.52, background: quote ? "#fff" : c, color: quote ? c : "#fff", boxShadow: quote ? `inset 0 0 0 1.6px ${c}` : undefined }}>
      {letter}
    </span>
  );
}

/** ป้ายสถานะสัญญา (สี/คำเดียวกับปุ่มสถานะหน้าพื้นที่) */
export function SsStatusBadge({ status, label }: { status: AreaStatus; label: string }) {
  const c = statusColor[status];
  return (
    <span className="inline-block max-w-full truncate whitespace-nowrap rounded-[5px] px-[7px] py-[2px] text-[12.5px] font-semibold leading-[1.3]" style={{ background: c.bg, color: c.fg }}>
      {label}
    </span>
  );
}

/** กล่องเทาตอนรอโหลด (skeleton) */
export function SsBone({ w, h = 12, r = 6, className, style }: { w?: number | string; h?: number; r?: number; className?: string; style?: CSSProperties }) {
  return <span className={cn("block animate-[ss-pulse_1.4s_ease-in-out_infinite]", className)} style={{ width: w, height: h, borderRadius: r, background: ss.held, ...style }} />;
}

// ─────────────────────────── dropdown ───────────────────────────

/** ปุ่มที่กดแล้วเปิดแผงลงใต้ปุ่ม — กดนอกแผง / Esc = ปิด / ปุ่มอยู่ใกล้ขอบขวา = แผงชิดขวา */
export function SsDropdown({ button, panel, width = 320, alignRight }: { button: (open: boolean, toggle: () => void) => ReactNode; panel: () => ReactNode; width?: number; alignRight?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div ref={box} className="relative">
      {button(open, () => setOpen(!open))}
      {open && (
        <div className={cn("absolute top-full z-40 mt-1.5 max-h-[70vh] overflow-y-auto rounded-[12px] border bg-white shadow-[0_8px_24px_rgba(0,0,0,0.16)]", alignRight ? "right-0" : "left-0")} style={{ width, borderColor: ss.line, animation: `ss-reveal ${motion.base}ms cubic-bezier(0.33,1,0.68,1) both` }}>
          {panel()}
        </div>
      )}
    </div>
  );
}

/** หน้าตาปุ่มเปิดแผง : กรอบขาว (เปิดอยู่ / มีค่าที่เลือก = indigo อ่อน) + ลูกศร ▾ */
export function SsDropButton({ open, onClick, active, trailing, children }: { open: boolean; onClick: () => void; active?: boolean; trailing?: ReactNode; children: ReactNode }) {
  const hot = open || active;
  return (
    <div className="flex h-[34px] min-w-0 items-center overflow-hidden rounded-[8px] border" style={{ background: active ? ss.accentSoft : "#fff", borderColor: hot ? "#A29EF0" : ss.line }}>
      <button type="button" onClick={onClick} className="flex h-full min-w-0 items-center pl-2.5 hover:bg-black/[0.03]" style={{ paddingRight: trailing ? 2 : 6 }}>
        <span className="flex min-w-0 items-center">{children}</span>
        {!trailing && <ChevronDown className="ml-0.5 size-[19px] shrink-0 transition-transform duration-150" style={{ color: hot ? ss.accentText : ss.muted, transform: open ? "rotate(180deg)" : undefined }} />}
      </button>
      {trailing}
    </div>
  );
}

// ─────────────────────────── tooltip ───────────────────────────

type Tip = { text: string; x: number; y: number; below: boolean };
type TipApi = { show: (text: string, el: HTMLElement) => void; hide: () => void };
const TipCtx = createContext<TipApi | null>(null);

/**
 * Tooltip ของมุมมองนี้ (SsTip) : ย่อหน้าคั่นด้วยบรรทัดว่าง บรรทัดแรกของแต่ละย่อหน้า = หัวข้อตัวหนา
 * ย่อหน้าสุดท้ายบรรทัดเดียว = คำแนะนำสีจาง · รอ 350ms ก่อนโผล่ · กว้างสุด 340
 */
export function TipLayer({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const [tip, setTip] = useState<Tip | null>(null);
  const show = useCallback((text: string, el: HTMLElement) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const r = root.current;
      if (!r || !el.isConnected) return;
      const rr = r.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      // เดโม่ถูกย่อด้วย CSS zoom — แปลงพิกัดหน้าจอกลับเป็นพิกัดในกล่อง
      const scale = rr.width / r.offsetWidth || 1;
      const x = (er.left + er.width / 2 - rr.left) / scale;
      const bottom = (er.bottom - rr.top) / scale;
      const below = bottom + 140 < r.offsetHeight;
      setTip({ text, x: Math.min(Math.max(x, 180), r.offsetWidth - 180), y: below ? bottom + 6 : (er.top - rr.top) / scale - 6, below });
    }, 350);
  }, []);
  const hide = useCallback(() => {
    window.clearTimeout(timer.current);
    setTip(null);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const blocks = tip?.text.trim().split("\n\n") ?? [];
  return (
    <TipCtx.Provider value={{ show, hide }}>
      <div ref={root} className={cn("relative", className)} style={style}>
        {children}
        {tip && (
          <div className="pointer-events-none absolute z-[60] max-w-[340px] rounded-[8px] px-3 py-[9px] shadow-lg" style={{ left: tip.x, top: tip.y, transform: tip.below ? "translateX(-50%)" : "translate(-50%, -100%)", background: "rgba(37,42,38,0.95)" }}>
            {blocks.map((block, i) => {
              const lines = block.split("\n");
              const hint = blocks.length > 1 && i === blocks.length - 1 && lines.length === 1;
              return (
                <div key={i} className={cn(i > 0 && "mt-2")}>
                  {lines.map((l, j) => {
                    const head = !hint && j === 0 && (lines.length > 1 || blocks.length > 1);
                    return (
                      <div key={j} className={cn("whitespace-nowrap leading-[1.45]", hint ? "text-[12.5px]" : head ? "text-[13.5px] font-semibold" : "text-[13px]")} style={{ color: hint ? "#B9BFB6" : head ? "#fff" : "#E4E7E2" }}>
                        {l}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </TipCtx.Provider>
  );
}

/** props สำหรับชิ้นที่มี tooltip : {...tip("ข้อความ")} — ข้อความเป็นฟังก์ชันได้ (สร้างตอนชี้เท่านั้น) */
export function useTip() {
  const api = useContext(TipCtx);
  return (text: string | (() => string)) => ({
    onPointerEnter: (e: React.PointerEvent<HTMLElement>) => api?.show(typeof text === "function" ? text() : text, e.currentTarget),
    onPointerLeave: () => api?.hide(),
    onPointerDown: () => api?.hide(),
  });
}

/** เลื่อนเข้าสั้น ๆ แบบทึบ ทุกครั้งที่ [trigger] เปลี่ยน (SsSlide — ไม่จาง ไม่ซ้อน) */
export function SsSlide({ trigger, dx = 10, dy = 0, children, className }: { trigger: unknown; dx?: number; dy?: number; children: ReactNode; className?: string }) {
  return (
    <div key={String(trigger)} className={className} style={{ animation: `ss-slide ${motion.slide}ms cubic-bezier(0.61,1,0.88,1) both`, ["--ss-dx" as string]: `${dx}px`, ["--ss-dy" as string]: `${dy}px` }}>
      {children}
    </div>
  );
}
