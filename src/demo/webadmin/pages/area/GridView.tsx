"use client";

// มุมมองตาราง (การ์ด) ของเมนูพื้นที่เช่า (chao_area_grid_view.dart + area_card.dart + area_card_menu.dart)
//   ทุกโซน + ไม่มีคำค้น = แบ่งกลุ่มตามโซน หน้าละ 3 โซน (◀ 📖 1/2 ▶) / มีคำค้น = ตารางเดียว / เลือกโซน = โซนเดียว
//   การ์ด = สีพื้นตามสถานะ + "ชื่อล็อค (รหัส)" + ข้อความสถานะ / CC = มีวันแจ้งยกเลิก / ประแจแดง = แจ้งซ่อม
//   กดการ์ด = เมนูชี้ที่การ์ด : แจ้งซ่อม / เสนอราคา / เช่าอยู่ / + เสนอราคา / + ทำสัญญา

import { BookOpen, ChevronLeft, ChevronRight, CircleArrowRight, Captions, StickyNote, Wrench } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { parseISODate } from "@/lib/format";
import type { Area, AreaStatus, Contract, MaintenanceTicket } from "../../../data/types";
import { useDemoStore } from "../../../store";
import { useDemoIndex } from "../../../useIndex";
import { useAdmin } from "../../AdminContext";

export type AreaIntent = { kind: "doc"; contractId: string } | { kind: "form"; areaId: string; quote: boolean; start?: string; days?: number[]; term?: ["day" | "month" | "year", number]; renewOf?: string };

/** สีพื้นการ์ด (Colors.xxx.shade200) / สีเน้นของเมนู (shade700) */
const CARD: Record<AreaStatus, [string, string]> = {
  active: ["#EF9A9A", "#D32F2F"],
  nearExpire: ["#FFCC80", "#616161"],
  expired: ["#EEEEEE", "#616161"],
  quote: ["#90CAF9", "#1976D2"],
  quoteDeposit: ["#CE93D8", "#7B1FA2"],
  vacant: ["#A5D6A7", "#388E3C"],
};
const ZONES_PER_PAGE = 3;

const dmy = (iso: string) => {
  const d = parseISODate(iso);
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
};

export function GridView({ zoneId, query, status, onIntent }: { zoneId: string; query: string; status: AreaStatus | "all"; onIntent: (i: AreaIntent) => void }) {
  const { t, d } = useAdmin();
  const idx = useDemoIndex();
  const zones = useDemoStore((s) => s.zones);
  const areas = useDemoStore((s) => s.areas);
  const [offset, setOffset] = useState(0);
  const [menu, setMenu] = useState<string | null>(null);

  const q = query.trim().toLowerCase();
  const match = (a: Area) => {
    if (!q) return true;
    const c = idx.contractByArea.get(a.id);
    const cust = c ? idx.customerById.get(c.customerId) : undefined;
    return [a.name, a.code, c?.no, cust?.shop.th, cust?.shop.en, cust?.name.th, cust?.name.en].some((v) => v?.toLowerCase().includes(q));
  };
  const visible = areas.filter((a) => (zoneId === "all" || a.zoneId === zoneId) && match(a) && (status === "all" || idx.statusOfArea(a) === status));
  const mode = zoneId !== "all" ? "single" : q ? "flat" : "sections";
  const page = zones.slice(offset, offset + ZONES_PER_PAGE);
  const pages = Math.max(1, Math.ceil(zones.length / ZONES_PER_PAGE));

  const grid = (list: Area[]) => (
    <div className="grid grid-cols-12 gap-0">
      {list.map((a) => (
        <AreaCard key={a.id} area={a} open={menu === a.id} onOpen={() => setMenu(menu === a.id ? null : a.id)} onClose={() => setMenu(null)} onIntent={onIntent} />
      ))}
    </div>
  );
  const header = (name: string, count: number, label: boolean) => (
    <div className="p-2">
      <span className="inline-flex items-baseline rounded-[10px] border-2 border-white p-[5px]" style={{ background: "#D9D9B7" }}>
        {label && <b className="text-[14px] text-black">{t("โซน:")}</b>}
        <b className="text-[14px] text-black">{label ? ` ${name}  ` : `${t("โซน")} ${name}  `}</b>
        <span className="text-[13px] text-[#424242]/45">{label ? `[ ${count} ` : `[ ${count} ${t("พื้นที่")} ]`}</span>
        {label && <span className="text-[14px] text-[#424242]/45">{` ${t("พื้นที่")} ]`}</span>}
      </span>
    </div>
  );

  return (
    <div className="pb-2">
      <div className="mt-2 rounded-t-[10px] bg-white p-0.5">
        {mode === "sections" ? (
          <div className="flex items-center justify-between">
            <button type="button" disabled={offset === 0} onClick={() => (setMenu(null), setOffset(Math.max(0, offset - ZONES_PER_PAGE)))} title={t("โซนหน้าก่อน")} className="disabled:opacity-30">
              <ChevronLeft className="size-[25px] fill-black" />
            </button>
            <span className="flex items-center text-[14px]">
              <BookOpen className="size-5 text-[#9E9E9E]" />
              {` ${offset / ZONES_PER_PAGE + 1}/${pages}`}
            </span>
            <button type="button" disabled={offset + ZONES_PER_PAGE >= zones.length} onClick={() => (setMenu(null), setOffset(offset + ZONES_PER_PAGE))} title={t("โซนหน้าถัดไป")} className="disabled:opacity-30">
              <ChevronRight className="size-[25px]" />
            </button>
          </div>
        ) : (
          <div className="h-2.5" />
        )}
      </div>
      <div className="rounded-b-[10px] bg-white p-5">
        {!visible.length ? (
          <div className="py-20 text-center text-[15px] text-slate-500">{t("ไม่พบข้อมูล")}</div>
        ) : mode === "flat" ? (
          <div className="p-2">{grid(visible)}</div>
        ) : mode === "single" ? (
          <>
            {header(d(zones.find((z) => z.id === zoneId)!.name).replace(/^(โซน|Zone)\s*/, ""), visible.length, false)}
            <div className="p-2">{grid(visible)}</div>
          </>
        ) : (
          page
            .filter((z) => visible.some((a) => a.zoneId === z.id))
            .map((z) => {
              const list = visible.filter((a) => a.zoneId === z.id);
              return (
                <div key={z.id}>
                  {header(d(z.name).replace(/^(โซน|Zone)\s*/, ""), list.length, true)}
                  <div className="p-2">
                    {grid(list)}
                    <div className="mt-[5px] h-px bg-[#E0E0E0]" />
                  </div>
                </div>
              );
            })
        )}
      </div>
    </div>
  );
}

function AreaCard({ area: a, open, onOpen, onClose, onIntent }: { area: Area; open: boolean; onOpen: () => void; onClose: () => void; onIntent: (i: AreaIntent) => void }) {
  const { t } = useAdmin();
  const idx = useDemoIndex();
  const tickets = useDemoStore((s) => s.tickets);
  const st = idx.statusOfArea(a);
  const c = idx.contractByArea.get(a.id);
  const cc = c?.cancelDate;
  const label = st === "active" || st === "nearExpire" || st === "expired" ? `${t(st === "active" ? "เช่าอยู่" : st === "nearExpire" ? "ใกล้หมดสัญญา" : "หมดสัญญา")} ${cc ? dmy(cc) : ""}` : t(st === "quote" ? "เสนอราคา" : st === "quoteDeposit" ? "เสนอราคา(มัดจำ)" : "ว่าง");
  const ticket = tickets.find((tk) => tk.areaId === a.id && tk.status !== "done");
  const repair = !!ticket || a.maintenance > 0;
  const ref = useRef<HTMLDivElement>(null);
  const col = a.slot.col;
  return (
    <div ref={ref} className="relative aspect-square p-1">
      <button type="button" onClick={onOpen} title={`${a.name} (${a.code}) ${label}`} className="flex size-full flex-col items-center justify-center rounded-[4px] px-1 text-center shadow-[0_1px_3px_rgba(0,0,0,0.22)] transition hover:brightness-95" style={{ background: CARD[st][0] }}>
        <span className="line-clamp-2 text-[15px] leading-tight text-black">
          {a.name} ({a.code})
        </span>
        <span className="mt-0.5 line-clamp-3 text-[12.5px] leading-tight text-black">{label}</span>
      </button>
      {cc && <Captions className="absolute bottom-1 right-1 size-6 fill-black text-white" strokeWidth={1.5} aria-label={t("แจ้งยกเลิกสัญญาแล้ว")} />}
      {repair && (
        <span className="absolute right-0 top-0 grid size-6 place-items-center rounded-full bg-red-600" title={t("มีแจ้งซ่อม")}>
          <Wrench className="size-3.5 text-white/90" />
        </span>
      )}
      {open && <CardMenu area={a} contract={c} ticket={ticket} accent={CARD[st][1]} alignRight={col > 6} onClose={onClose} onIntent={onIntent} />}
    </div>
  );
}

/** เมนูของการ์ด (popup ชี้ที่การ์ด) */
function CardMenu({ area: a, contract: c, ticket, accent, alignRight, onClose, onIntent }: { area: Area; contract?: Contract; ticket?: MaintenanceTicket; accent: string; alignRight: boolean; onClose: () => void; onIntent: (i: AreaIntent) => void }) {
  const { t, d, openModal, closeModal } = useAdmin();
  const idx = useDemoIndex();
  const contracts = useDemoStore((s) => s.contracts);
  const [repairOpen, setRepairOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const down = (e: PointerEvent) => box.current && !box.current.closest(".relative")?.contains(e.target as Node) && onClose();
    document.addEventListener("pointerdown", down, true);
    return () => document.removeEventListener("pointerdown", down, true);
  }, [onClose]);
  const onArea = contracts.filter((x) => x.areaIds.includes(a.id));
  const quotes = onArea.filter((x) => x.kind !== "contract");
  const leases = onArea.filter((x) => x.kind === "contract");
  const title = ` ${a.name} (${a.code})`;
  const nameOf = (x: Contract) => {
    const cu = idx.customerById.get(x.customerId);
    return cu ? d(cu.shop) : "";
  };
  const working = ticket?.status === "inProgress" || a.maintenance === 2;
  const pick = (list: Contract[], heading: string) =>
    openModal(
      <div className="p-5">
        <div className="text-[17px] font-bold">{heading}</div>
        <div className="mt-3 divide-y rounded-xl border">
          {list.map((x) => (
            <button key={x.id} type="button" onClick={() => (closeModal(), onIntent({ kind: "doc", contractId: x.id }))} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
              <span className="font-semibold">{x.no}</span>
              <span className="flex-1 truncate text-slate-600">{nameOf(x)}</span>
              <CircleArrowRight className="size-5" style={{ color: accent }} />
            </button>
          ))}
        </div>
      </div>,
    );
  const rows: [string, string, () => void][] = [
    ...(ticket || a.maintenance > 0 ? [[t("แจ้งซ่อม: "), working ? t(" (กำลังดำเนินการ)") : t(" (รอดำเนินการ)"), () => setRepairOpen(true)] as [string, string, () => void]] : []),
    ...(quotes.length ? [[t("เสนอราคา: "), quotes.length === 1 ? ` ${quotes[0].no} (${nameOf(quotes[0])})` : t(" (ทั้งหมด {n})", { n: quotes.length }), () => (quotes.length === 1 ? (onClose(), onIntent({ kind: "doc", contractId: quotes[0].id })) : (onClose(), pick(quotes, t("เลือกใบเสนอราคา"))))] as [string, string, () => void]] : []),
    ...(leases.length ? [[t("เช่าอยู่: "), leases.length === 1 ? `${leases[0].no} (${idx.customerById.get(leases[0].customerId) ? d(idx.customerById.get(leases[0].customerId)!.name) : ""})` : t(" (ทั้งหมด {n})", { n: leases.length }), () => (leases.length === 1 ? (onClose(), onIntent({ kind: "doc", contractId: leases[0].id })) : (onClose(), pick(leases, t("เลือกสัญญา"))))] as [string, string, () => void]] : []),
    ...(!c || c.kind !== "contract" || c.cancelDate
      ? ([
          [t("+ เสนอราคา: "), title, () => (onClose(), onIntent({ kind: "form", areaId: a.id, quote: true }))],
          [t("+ ทำสัญญา: "), title, () => (onClose(), onIntent({ kind: "form", areaId: a.id, quote: false }))],
        ] as [string, string, () => void][])
      : []),
  ];
  return (
    <div ref={box} className={cn("absolute top-[calc(100%-2px)] z-30 w-[300px] animate-[tl-pop_160ms_ease-out]", alignRight ? "right-1" : "left-1")}>
      <span className={cn("absolute -top-[7px] size-3.5 rotate-45 border-l border-t bg-[#FCFBFB]", alignRight ? "right-6" : "left-6")} style={{ borderColor: "#383838" }} />
      <div className="relative rounded-[6px] border bg-[#FCFBFB] p-[15px] shadow-lg" style={{ borderColor: "#383838" }}>
        {repairOpen ? (
          <Repair ticket={ticket} accent={accent} working={working} />
        ) : (
          rows.map(([label, detail, act], i) => (
            <button key={label} type="button" onClick={act} className="flex w-[270px] items-center border-b p-1 text-left text-[14px] text-black hover:bg-black/[0.03]" style={{ borderColor: i === rows.length - 1 && label.startsWith("+") ? "#9E9E9E" : "#000" }}>
              <span className="whitespace-nowrap font-medium">{label}</span>
              <span className="min-w-0 flex-1 truncate">{detail}</span>
              <CircleArrowRight className="size-6 shrink-0 fill-current text-white" style={{ color: accent, fill: accent, stroke: "#fff" }} />
            </button>
          ))
        )}
      </div>
    </div>
  );
}

/** แจ้งซ่อม : ขั้นตอน + วันที่/หมายเหตุ (legacy maxColumn2) */
function Repair({ ticket, accent, working }: { ticket?: MaintenanceTicket; accent: string; working: boolean }) {
  const { t, d } = useAdmin();
  const step = working ? 1 : 0;
  return (
    <div className="w-[290px]">
      <div className="flex items-center justify-center gap-2 py-1">
        {[0, 1, 2].map((i) => (
          <span key={i} className="flex items-center">
            <span className="grid size-8 place-items-center rounded-full text-[13px] font-bold text-white" style={{ background: i <= step ? "#B39DDB" : "#BDBDBD" }}>
              {i + 1}
            </span>
            {i < 2 && <span className="mx-1 h-px w-12 bg-slate-400" />}
          </span>
        ))}
      </div>
      <div className="mb-1 flex justify-between border-b pb-1 text-[13px] font-medium" style={{ borderColor: "#000" }}>
        <span>{t(" รอดำเนินการ")}</span>
        <span>{t(" กำลังดำเนินการ")}</span>
        <span>{t("เสร็จสิ้น")}</span>
      </div>
      <div className="mt-1 rounded-[8px] p-1 text-[14px]" style={{ background: `${accent}4d` }}>
        <span className="font-medium">{t("วันที่แจ้งซ่อม : ")}</span>
        {ticket ? dmy(ticket.reportedAt) : "-"}
      </div>
      <div className="flex items-start gap-1 p-0.5 text-[13px]">
        <StickyNote className="size-5 shrink-0" style={{ color: accent }} />
        <span className="line-clamp-3"> : {ticket ? d(ticket.title) : t("แจ้งซ่อม")}</span>
      </div>
      {working && (
        <>
          <div className="mt-1 rounded-[8px] p-1 text-[14px]" style={{ background: `${accent}4d` }}>
            <span className="font-medium">{t("วันที่เริ่มดำเนินการ : ")}</span>
            {ticket ? dmy(ticket.reportedAt) : "-"}
          </div>
          <div className="flex items-start gap-1 border-b p-0.5 text-[13px]" style={{ borderColor: "#000" }}>
            <StickyNote className="size-5 shrink-0" style={{ color: accent }} />
            <span> : {t("ช่างเข้าตรวจสอบแล้ว")}</span>
          </div>
        </>
      )}
    </div>
  );
}
