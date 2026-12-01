"use client";

// ชิ้น UI ของหน้าต่างพิมพ์/แชร์ (Print_Dialog/print_ui.dart) — โทน TT : ครีมอุ่น + เขียวเข้ม

import { Check, Loader2, Printer, TriangleAlert, X, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const TT = {
  background: "#F8F7F1",
  card: "#FFFFFE",
  fg: "#211910",
  muted: "#6F685C",
  mutedBg: "#F1EFE6",
  border: "#E2DED3",
  primary: "#185B37",
  success: "#349D62",
  successSoft: "#D2F6DD",
  warn: "#E49E22",
  warnSoft: "#FFECC1",
  warnFg: "#331F05",
  danger: "#D73431",
};

export function PrintHeader({ title, subtitle, onClose }: { title: string; subtitle?: string; onClose?: () => void }) {
  return (
    <div className="flex items-start pb-4 pl-6 pr-3.5 pt-[18px]">
      <div className="min-w-0 flex-1">
        <div className="text-[18px] font-semibold" style={{ color: TT.fg }}>
          {title}
        </div>
        {subtitle && (
          <div className="mt-1 text-[13.5px]" style={{ color: TT.muted }}>
            {subtitle}
          </div>
        )}
      </div>
      <button type="button" onClick={onClose} disabled={!onClose} className="grid size-9 place-items-center rounded-full hover:bg-black/5 disabled:opacity-40">
        <X className="size-5" style={{ color: TT.muted }} />
      </button>
    </div>
  );
}

export function PrintField({ label, trailing, children }: { label: string; trailing?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center">
        <span className="flex-1 text-[14px] font-semibold" style={{ color: TT.fg }}>
          {label}
        </span>
        {trailing}
      </div>
      {children}
    </div>
  );
}

export function ReadOnlyBox({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center rounded-[8px] border px-3 py-2 text-[15px]" style={{ background: TT.mutedBg, borderColor: TT.border, color: TT.fg }}>
      {children}
    </div>
  );
}

export function PrintSelect({ value, items, onChange }: { value: string; items: string[]; onChange: (v: string) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-11 w-full rounded-[8px] border bg-white px-3 text-center text-[15px] outline-none focus:border-[#185B37]" style={{ borderColor: TT.border, color: TT.fg }}>
      {items.map((i) => (
        <option key={i} value={i}>
          {i}
        </option>
      ))}
    </select>
  );
}

export function Notice({ text, tone = "warn" }: { text: string; tone?: "warn" | "ok" }) {
  return (
    <div className="flex items-start gap-2 rounded-[8px] px-3 py-2.5 text-[13.5px] leading-relaxed" style={{ background: tone === "warn" ? TT.warnSoft : TT.successSoft, color: tone === "warn" ? TT.warnFg : TT.success }}>
      {tone === "warn" ? <TriangleAlert className="mt-0.5 size-4 shrink-0" style={{ color: TT.warn }} /> : <Check className="mt-0.5 size-4 shrink-0" />}
      <span>{text}</span>
    </div>
  );
}

export function PrimaryButton({ label, icon: Icon = Printer, badge, loading, onClick }: { label: string; icon?: LucideIcon; badge?: string; loading?: boolean; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={!onClick || loading} className="inline-flex h-10 items-center gap-1.5 rounded-[8px] px-4 text-[14px] font-semibold text-white hover:brightness-110 disabled:opacity-60" style={{ background: TT.primary }}>
      {loading ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-4" />}
      {label}
      {badge && <span className="rounded-[5px] bg-white/20 px-1.5 text-[12px]">{badge}</span>}
    </button>
  );
}

export function OutlineButton({ label, onClick, className }: { label: string; onClick?: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={!onClick} className={cn("inline-flex h-10 items-center rounded-[8px] border bg-white px-4 text-[14px] font-semibold hover:bg-black/[0.03] disabled:opacity-50", className)} style={{ borderColor: TT.border, color: TT.fg }}>
      {label}
    </button>
  );
}

export function DialogFooter({ info, error, children }: { info?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <div className="border-t px-6 py-3.5" style={{ background: TT.background, borderColor: TT.border }}>
      {error && (
        <div className="mb-2.5 text-[13px]" style={{ color: TT.danger }}>
          {error}
        </div>
      )}
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 text-[13px]" style={{ color: TT.muted }}>
          {info}
        </span>
        {children}
      </div>
    </div>
  );
}
