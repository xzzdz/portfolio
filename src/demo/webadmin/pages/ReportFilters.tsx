"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { Zone } from "../../data/types";
import { useAdmin } from "../AdminContext";
import { CheckBox, useDismiss } from "./timeline/parts";

/**
 * โซนที่เลือกในหน้ารายงาน (#239) — เก็บเป็นข้อความตัวเดียวแบบระบบจริง หน้ารายงานเดิมจึงไม่ต้องเพิ่ม state
 * null = ยังไม่เลือก (ค้นหาไม่ได้) · "0" = ทั้งหมด (API ใช้เส้นทางเดิม) · "z-A" = โซนเดียว · "z-A,z-C" = หลายโซน (API แปลงเป็น IN)
 */
export type ZoneParam = string | null;
export const ZONE_ALL = "0";

export function parseZones(stored: ZoneParam): Set<string> {
  if (stored === null) return new Set();
  const parts = new Set(stored.split(",").map((s) => s.trim()).filter(Boolean));
  return parts.has(ZONE_ALL) ? new Set([ZONE_ALL]) : parts;
}

/** ชุดที่ติ๊ก → ค่าที่ส่ง (เรียงตามรายการโซน / ติ๊กครบทุกโซน = ทั้งหมด) */
export function zoneParam(sel: Set<string>, zones: Zone[]): ZoneParam {
  if (sel.has(ZONE_ALL)) return ZONE_ALL;
  const ids = zones.filter((z) => sel.has(z.id)).map((z) => z.id);
  if (!ids.length) return null;
  return ids.length === zones.length ? ZONE_ALL : ids.join(",");
}

export function zoneLabel(stored: ZoneParam, zones: Zone[], allLabel: string): string | null {
  const sel = parseZones(stored);
  if (sel.has(ZONE_ALL)) return allLabel;
  const codes = zones.filter((z) => sel.has(z.id)).map((z) => z.code);
  return codes.length ? codes.join(", ") : null;
}

/** แถวนี้อยู่ในโซนที่เลือกไหม (ทั้งหมด = ผ่านทุกแถว / ยังไม่เลือก = ไม่ผ่าน) */
export function zoneMatches(stored: ZoneParam, zoneIds: (string | undefined)[]) {
  const sel = parseZones(stored);
  return sel.has(ZONE_ALL) || zoneIds.some((z) => z !== undefined && sel.has(z));
}

/** กดโซนรายตัว — อยู่ในโหมด "ทั้งหมด" แล้วเอาโซนหนึ่งออก = เหลือโซนอื่นทุกโซน */
function toggleZone(sel: Set<string>, id: string, zones: Zone[]) {
  if (sel.has(ZONE_ALL)) return new Set(zones.map((z) => z.id).filter((z) => z !== id));
  const next = new Set(sel);
  if (!next.delete(id)) next.add(id);
  return next;
}

/** ช่องเลือกหลายโซน: ค้นหาได้ · "ทั้งหมด" ติ๊กได้ 3 สถานะ · แถบล่างบอกว่าเลือกไปกี่โซน */
export function ZonePicker({ value, onChange, zones, width = 230 }: { value: ZoneParam; onChange: (v: ZoneParam) => void; zones: Zone[]; width?: number }) {
  const { t, d } = useAdmin();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, box, close);

  const sel = parseZones(value);
  const all = sel.has(ZONE_ALL);
  const picked = all ? zones.length : sel.size;
  const label = zoneLabel(value, zones, t("ทั้งหมด"));
  const q = query.trim().toLowerCase();
  const list = q ? zones.filter((z) => [d(z.name), z.code].some((s) => s.toLowerCase().includes(q))) : zones;
  const emit = (next: Set<string>) => onChange(zoneParam(next, zones));

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          setQuery("");
        }}
        aria-expanded={open}
        aria-label={`${t("โซน")}: ${label ?? t("เลือกโซน")}`}
        title={label ?? undefined}
        className={cn("flex h-9 items-center gap-2 rounded-lg border bg-white pl-3 pr-2 text-[13px] transition", open ? "border-leaf-500 ring-1 ring-leaf-500/40" : "border-slate-300 hover:border-leaf-400")}
        style={{ width }}
      >
        <span className={cn("min-w-0 flex-1 truncate text-left", label ? "font-semibold text-slate-800" : "text-slate-400")}>{label ?? t("เลือกโซน")}</span>
        {!all && sel.size > 1 && <span className="shrink-0 rounded-full bg-leaf-100 px-2 text-[11.5px] font-semibold text-leaf-800">{t("{n} โซน", { n: sel.size })}</span>}
        <ChevronDown className={cn("size-[18px] shrink-0 transition-transform duration-150", open ? "rotate-180 text-leaf-700" : "text-slate-400")} />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-30 mt-1.5 w-[300px] animate-[tl-pop_160ms_ease-out] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_8px_24px_rgba(33,25,16,0.08),0_1px_4px_rgba(33,25,16,0.04)]">
          <div className="border-b border-slate-100 p-2">
            <label className="flex h-9 items-center gap-2 rounded-lg bg-slate-50 px-2.5 ring-1 ring-slate-200 focus-within:ring-leaf-500">
              <Search className="size-4 shrink-0 text-slate-400" />
              <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("ค้นหาโซน")} className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-slate-400" />
              {query && (
                <button type="button" onClick={() => setQuery("")} title={t("ล้างคำค้น")} aria-label={t("ล้างคำค้น")} className="grid size-6 place-items-center rounded-md text-slate-400 hover:bg-slate-200/60">
                  <X className="size-4" />
                </button>
              )}
            </label>
          </div>
          <div className="thin-scroll max-h-[240px] overflow-y-auto py-1">
            {!q && (
              <>
                <PickRow text={t("ทั้งหมด")} trailing={t("{n} โซน", { n: zones.length })} value={all ? true : sel.size ? null : false} bold onClick={() => emit(all ? new Set() : new Set([ZONE_ALL]))} />
                <div className="mx-3 my-1 h-px bg-slate-100" />
              </>
            )}
            {list.map((z) => (
              <PickRow key={z.id} text={d(z.name)} value={all || sel.has(z.id)} onClick={() => emit(toggleZone(sel, z.id, zones))} />
            ))}
            {list.length === 0 && (
              <div className="px-4 py-6 text-center text-[12.5px] text-slate-500">
                {t("ไม่พบโซนที่ตรงกับ “{q}”", { q: query.trim() })}
                <button type="button" onClick={() => setQuery("")} className="mt-1 block w-full font-semibold text-leaf-700 hover:underline">
                  {t("ล้างคำค้น")}
                </button>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-2">
            <span className={cn("min-w-0 flex-1 truncate text-[12px]", picked ? "text-slate-500" : "font-semibold text-red-600")}>
              {picked === 0 ? t("ยังไม่ได้เลือกโซน") : all ? t("เลือกทั้งหมด") : t("เลือกแล้ว {n} จาก {m} โซน", { n: picked, m: zones.length })}
              {picked > 0 && (
                <>
                  {" · "}
                  <button type="button" onClick={() => emit(new Set())} className="font-semibold text-leaf-700 hover:underline">
                    {t("ล้าง")}
                  </button>
                </>
              )}
            </span>
            <button type="button" onClick={close} className="h-8 shrink-0 rounded-lg bg-leaf-600 px-3.5 text-[12.5px] font-semibold text-white hover:bg-leaf-700">
              {t("เสร็จ")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PickRow({ text, trailing, value, bold, onClick }: { text: string; trailing?: string; value: boolean | null; bold?: boolean; onClick: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={value === null ? "mixed" : value} onClick={onClick} className="flex h-9 w-full items-center gap-2.5 px-3 text-left text-[13px] hover:bg-slate-50">
      <CheckBox value={value} />
      <span className={cn("min-w-0 flex-1 truncate", bold ? "font-semibold text-slate-800" : "text-slate-700")}>{text}</span>
      {trailing && <span className="shrink-0 text-[12px] text-slate-400">{trailing}</span>}
    </button>
  );
}

/**
 * ปุ่ม "ค้นหา" (#239): เขียวเมื่อเงื่อนไขครบ / เทา + เคอร์เซอร์ห้าม + บอกว่ายังขาดอะไร
 * (เดิมเขียวตลอด ผู้ใช้แยกไม่ออกว่ากดได้หรือยัง)
 */
export function SearchButton({ missing, onClick }: { missing: string[]; onClick: () => void }) {
  const { t } = useAdmin();
  const [tip, setTip] = useState(false);
  const ready = missing.length === 0;
  return (
    <span className="relative" onPointerEnter={() => setTip(true)} onPointerLeave={() => setTip(false)}>
      <button
        type="button"
        aria-disabled={!ready}
        onClick={() => ready && onClick()}
        className={cn("inline-flex h-9 w-[104px] items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold transition-colors duration-150", ready ? "bg-leaf-600 text-white shadow-sm hover:bg-leaf-700" : "cursor-not-allowed bg-slate-200 text-slate-500")}
      >
        <Search className="size-4" />
        {t("ค้นหา")}
      </button>
      {!ready && tip && (
        <span role="tooltip" className="pointer-events-none absolute left-1/2 top-full z-30 mt-2 -translate-x-1/2 animate-fade-in whitespace-nowrap rounded-md bg-slate-800 px-2.5 py-1.5 text-[12px] text-white shadow-lg">
          {t("กรุณาเลือก {items} ก่อนค้นหา", { items: missing.join(", ") })}
        </span>
      )}
    </span>
  );
}
