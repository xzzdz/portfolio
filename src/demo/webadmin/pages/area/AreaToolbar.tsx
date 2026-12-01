"use client";

// แถบด้านบนของเมนูพื้นที่เช่า (area_toolbar.dart) : หัวข้อ, โซน, ค้นหา, ปุ่มสถานะ และตัวสลับมุมมอง
// หน้าตาแบบหน้าจอเดิมของระบบ (legacy) — กล่องเทา ช่องขาวขอบเทา ปุ่มสถานะ MenuTab

import { CalendarDays, ChevronDown, Clock, CircleSlash, FileText, LayoutGrid, Search, Store, Wallet, DoorOpen, X, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { AreaStatus } from "../../../data/types";
import { useAdmin } from "../../AdminContext";

export type AreaView = "grid" | "daily";
export type ZoneOption = { id: string; name: string };

/** ปุ่มสถานะ (kAreaStatusTabs) : ทั้งหมด / เช่าอยู่ / ใกล้หมดสัญญา / หมดสัญญา / เสนอราคา / เสนอราคา(มัดจำ) / ว่าง */
export const STATUS_TABS: [AreaStatus | "all", string, LucideIcon, string][] = [
  ["all", "ทั้งหมด", LayoutGrid, "#2563EB"],
  ["active", "เช่าอยู่", Store, "#DC2626"],
  ["nearExpire", "ใกล้หมดสัญญา", Clock, "#EA580C"],
  ["expired", "หมดสัญญา", CircleSlash, "#9D98A5"],
  ["quote", "เสนอราคา", FileText, "#2563EB"],
  ["quoteDeposit", "เสนอราคา(มัดจำ)", Wallet, "#7C3AED"],
  ["vacant", "ว่าง", DoorOpen, "#0D9488"],
];

export function AreaToolbar({
  zones,
  zoneName,
  onZone,
  query,
  onQuery,
  status,
  onStatus,
  view,
  onView,
}: {
  zones: ZoneOption[];
  zoneName: string;
  onZone: (id: string) => void;
  query: string;
  onQuery: (q: string) => void;
  /** null = ไม่มีปุ่มสถานะ (มุมมองรายวันไม่ใช้สีสถานะพื้นที่) */
  status: AreaStatus | "all" | null;
  onStatus: (s: AreaStatus | "all") => void;
  view: AreaView;
  onView: (v: AreaView) => void;
}) {
  const { t } = useAdmin();
  return (
    <div>
      <div className="w-fit min-w-[100px] whitespace-nowrap p-[5px] pt-3 text-center text-[16px] font-bold text-black">{t("พื้นที่เช่า")}</div>
      <div className="mt-2 rounded-[10px] p-1" style={{ background: "#CCCCC4" }}>
        <div className="flex items-center">
          <span className="flex-1 p-2 text-center text-[14px] font-bold text-black">{t("โซนพื้นที่เช่า:")}</span>
          <span className="flex-[2] p-2">
            <ZoneDropdown zones={zones} value={zoneName} onPick={onZone} />
          </span>
          <span className="flex-1 p-2 text-center text-[14px] font-bold text-black">{t("ค้นหา:")}</span>
          <span className="flex-[2] p-2">
            <span className="relative flex h-10 items-center rounded-[10px] border border-[#9E9E9E] bg-white">
              <input value={query} onChange={(e) => onQuery(e.target.value)} placeholder=" Search..." className="h-full min-w-0 flex-1 rounded-[10px] bg-transparent pl-3.5 text-[14px] text-black outline-none placeholder:text-black" />
              {query && (
                <button type="button" onClick={() => onQuery("")} title={t("ล้างคำค้น")} className="mr-1.5 grid size-7 place-items-center rounded-full hover:bg-black/5">
                  <X className="size-[18px]" />
                </button>
              )}
            </span>
          </span>
        </div>
      </div>
      <div className="mt-[5px] flex items-center">
        <div className="thin-scroll flex min-w-0 flex-[5] overflow-x-auto p-1">
          {status !== null &&
            STATUS_TABS.map(([s, label, Icon, color]) => {
              const on = s === status;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => onStatus(s)}
                  className="mx-1 my-0.5 flex h-8 shrink-0 items-center rounded-[7px] border px-2.5 text-[13px] shadow-[0_2px_5px_rgba(0,0,0,0.06)] transition-colors"
                  style={{ background: on ? "#374151" : "#fff", color: on ? "#fff" : "#374151", borderColor: on ? "#374151" : "#E5E7EB" }}
                >
                  <Icon className="size-4" style={{ color: on ? "#fff" : color }} />
                  <span className="ml-[5px] whitespace-nowrap">{t(label)}</span>
                </button>
              );
            })}
        </div>
        <div className="flex flex-[2] items-center justify-end">
          <span className="p-2 text-[14px] font-bold text-black">{t("มุมมอง :")}</span>
          <ViewSwitcher view={view} onView={onView} />
        </div>
      </div>
    </div>
  );
}

/** ตัวสลับมุมมอง (SlideSwitcher) : ตาราง / ตารางเช่าตามช่วงเวลา — ปุ่มละ 30 */
function ViewSwitcher({ view, onView }: { view: AreaView; onView: (v: AreaView) => void }) {
  const { t } = useAdmin();
  const views: [AreaView, LucideIcon, string][] = [
    ["grid", LayoutGrid, t("ตาราง")],
    ["daily", CalendarDays, t("ตารางเช่าตามช่วงเวลา")],
  ];
  const i = views.findIndex((v) => v[0] === view);
  return (
    <span className="relative m-2 flex h-[30px] rounded-[8px] p-0.5" style={{ width: 30 * views.length + 4, background: "#9E9E9E" }}>
      <span className="absolute inset-y-0.5 w-[30px] rounded-[7px] bg-white shadow transition-transform duration-300 ease-out" style={{ transform: `translateX(${i * 30}px)` }} />
      {views.map(([v, Icon, label]) => (
        <button key={v} type="button" onClick={() => onView(v)} title={label} aria-label={label} className="relative grid w-[30px] place-items-center">
          <Icon className="size-[18px]" style={{ color: v === view ? "#0D47A1" : "#000" }} strokeWidth={2.2} />
        </button>
      ))}
    </span>
  );
}

/** ช่องเลือกโซน (dropdown มีช่องค้นหา สูงไม่เกิน 250) */
function ZoneDropdown({ zones, value, onPick }: { zones: ZoneOption[]; value: string; onPick: (id: string) => void }) {
  const { t } = useAdmin();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", down, true);
    return () => document.removeEventListener("pointerdown", down, true);
  }, [open]);
  const list = zones.filter((z) => z.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          setQ("");
        }}
        className="flex h-[35px] w-full items-center rounded-[10px] border border-[#9E9E9E] bg-white pl-3"
      >
        <span className="min-w-0 flex-1 truncate text-center text-[14px] font-bold text-black">{value}</span>
        <ChevronDown className="mx-1 size-6 fill-black text-black" strokeWidth={1.5} />
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-[10px] bg-white shadow-[0_6px_18px_rgba(0,0,0,0.18)]">
          <div className="px-2 pb-1 pt-2">
            <label className="flex h-9 items-center rounded-[8px] border border-slate-300 px-2">
              <Search className="size-5 text-slate-600" />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ค้นหาโซน")} className="ml-1.5 min-w-0 flex-1 text-[12px] outline-none" />
            </label>
          </div>
          <div className="thin-scroll max-h-[250px] overflow-y-auto">
            {list.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => {
                  onPick(z.id);
                  setOpen(false);
                }}
                className={cn("block w-full border-b border-slate-200 px-4 py-2 text-left text-[14px] hover:bg-slate-50", z.name === value && "font-semibold text-green-700")}
              >
                {z.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** แถบหัวฟอร์มเสนอราคา / ทำสัญญา / หน้าสัญญา + ปุ่ม "ปิด" (area_form_close_bar.dart) */
export function CloseBar({ title, onClose }: { title: string; onClose: () => void }) {
  const { t } = useAdmin();
  return (
    <div className="flex items-center p-2">
      <span className="w-2.5" />
      <span className="flex-[8] truncate text-center text-[20px] font-bold text-black">{title}</span>
      <button type="button" onClick={onClose} className="flex flex-1 items-center justify-center rounded-[10px] bg-black p-2 text-white hover:bg-black/85">
        <X className="m-1 size-6" />
        <span className="m-1 text-[14px] font-bold">{t("ปิด")}</span>
      </button>
    </div>
  );
}
