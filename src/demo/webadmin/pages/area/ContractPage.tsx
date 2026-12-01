"use client";

// หน้าสัญญา/ใบเสนอราคา (PeopleChao/PeopleChao_Screen2.dart) — เปิดจากการ์ดพื้นที่หรือมุมมองรายวัน
//   การ์ดหัว : สถานะ (+ พื้นที่แชร์) · ยกเลิกสัญญา / ต่อสัญญา / แชร์พื้นที่ · โซน ชื่อพื้นที่ วันหมดสัญญา ผู้ทำรายการ ผู้เช่า
//   แท็บ : ข้อมูลการเช่า / มิเตอร์น้ำไฟฟ้า / วางบิล / ลดหนี้ / รับชำระ / ประวัติบิล

import { Ban, BellRing, CalendarCheck2, CalendarX2, CircleUserRound, LayoutGrid, Map as MapIcon, UserRound, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { daysBetween } from "@/lib/format";
import type { AreaStatus, Contract } from "../../../data/types";
import { contractStatus } from "../../../selectors";
import { useDemoStore } from "../../../store";
import { useDemoIndex } from "../../../useIndex";
import { useAdmin } from "../../AdminContext";
import { CancelScheduleModal } from "../shared";
import { BillsTab, CreditTab, MeterTab, PayTab, ReceiptTab } from "./BillTabs";
import { dmy, useContract } from "./common";
import type { AreaIntent } from "./GridView";
import { DialogFooter, OutlineButton, PrimaryButton, PrintField, PrintHeader, ReadOnlyBox, TT } from "./printUi";
import { RentalInfo } from "./RentalInfo";
import { ShareDialog } from "./ShareDialog";

/** สีสถานะของหน้าสัญญา (_statusColor) */
const STATUS_COLOR: Record<AreaStatus, string> = {
  active: "#2E7D32",
  nearExpire: "#FF9800",
  expired: "#F44336",
  quote: "#2196F3",
  quoteDeposit: "#673AB7",
  vacant: "#2E7D32",
};
const STATUS_TEXT: Record<AreaStatus, string> = {
  active: "เช่าอยู่",
  nearExpire: "ใกล้หมดสัญญา",
  expired: "หมดสัญญา",
  quote: "เสนอราคา",
  quoteDeposit: "เสนอราคา(รับมัดจำ)",
  vacant: "ว่าง",
};
const INDIGO = "#3F51B5";

/** แท็บ + สี Material (700 / 100 / 200) */
const TABS: [string, string, string, string][] = [
  ["ข้อมูลการเช่า", "#388E3C", "#C8E6C9", "#A5D6A7"],
  ["มิเตอร์น้ำไฟฟ้า", "#1976D2", "#BBDEFB", "#90CAF9"],
  ["วางบิล", "#5D4037", "#D7CCC8", "#BCAAA4"],
  ["ลดหนี้", "#C2185B", "#F8BBD0", "#F48FB1"],
  ["รับชำระ", "#512DA8", "#D1C4E9", "#B39DDB"],
  ["ประวัติบิล", "#F57C00", "#FFE0B2", "#FFCC80"],
];

export function ContractPage({ contractId, onNewForm, onClose }: { contractId: string; onNewForm: (i: AreaIntent) => void; onClose: () => void }) {
  const { t, d, staff, openModal, openDialog, closeDialog } = useAdmin();
  const idx = useDemoIndex();
  const today = useDemoStore((s) => s.today);
  const market = useDemoStore((s) => s.market);
  const { contract: c, past } = useContract(contractId);
  const [tab, setTab] = useState(0);
  if (!c) return <div className="p-10 text-center text-[14px] text-slate-500">{t("ไม่พบข้อมูล")}</div>;

  const cust = idx.customerById.get(c.customerId)!;
  const areas = c.areaIds.map((id) => idx.areaById.get(id)!);
  const zone = idx.zoneById.get(areas[0].zoneId)!;
  const isContract = c.kind === "contract";
  const status: AreaStatus = past ? "expired" : contractStatus(c, today, market.nearExpireDays);
  const hasCc = !!c.cancelDate;
  const cancelled = hasCc && c.cancelDate! < today;
  const canRenew = isContract && !past && (status === "nearExpire" || status === "expired");
  const canShare = isContract && !past && !c.shared && !cancelled && areas[0].term === "daily";

  const openCancel = () => (isContract ? !past && openModal(<CancelScheduleModal contractId={c.id} />) : openDialog(<CancelQuoteDialog contract={c} onDone={(ok) => (closeDialog(), ok && onClose())} />, { w: 460 }));
  const openShare = () => openDialog(<ShareDialog contractId={c.id} onDone={() => closeDialog()} />, { w: 460 });

  return (
    <div className="pb-4">
      {/* การ์ดหัว */}
      <div className="mx-2 mt-2 rounded-t-[12px] border border-[#EAEAEA] bg-white p-3 shadow-[0_2px_18px_rgba(0,0,0,0.06)]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-1 items-center gap-2">
            <span className="text-[14px] font-bold text-black">{t("สถานะ : ")}</span>
            <StatusPill text={t(STATUS_TEXT[status])} color={STATUS_COLOR[status]} />
            {isContract && c.shared && <StatusPill text={t("พื้นที่แชร์")} color={INDIGO} />}
          </div>
          <div className="flex flex-wrap gap-2">
            {!past && <HeadButton label={isContract ? t("ยกเลิกสัญญา") : t("ยกเลิกใบเสนอราคา")} color="#E53935" onClick={openCancel} />}
            {canRenew &&
              (hasCc ? (
                <span title={t("สัญญานี้กำหนดยกเลิกล่วงหน้าแล้ว ({date}) ต่อสัญญาไม่ได้", { date: dmy(c.cancelDate!) })} className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-[10px] bg-[#E0E0E0] px-3 py-2 text-[14px] font-bold text-[#757575]">
                  <Ban className="size-4" />
                  {t("ต่อสัญญา")}
                </span>
              ) : (
                <HeadButton label={t("ต่อสัญญา")} color="#43A047" onClick={() => onNewForm({ kind: "form", areaId: areas[0].id, quote: false, renewOf: c.id })} />
              ))}
            {canShare && <HeadButton label={t("แชร์พื้นที่")} color={INDIGO} onClick={openShare} />}
          </div>
        </div>
        <div className="my-3 h-px bg-[#EFEFEF]" />
        <div className="flex flex-wrap justify-between gap-3">
          <InfoTile icon={MapIcon} color="#607D8B" label={t("โซนพื้นที่")}>
            {d(zone.name)}
          </InfoTile>
          <InfoTile icon={LayoutGrid} color={INDIGO} label={t("ชื่อพื้นที่")}>
            {areas.map((a) => a.name).join(", ")}
          </InfoTile>
          {hasCc ? (
            <DateChip icon={CalendarX2} color="#F44336" title={t("กำหนดยกเลิกสัญญา")} date={c.cancelDate!} today={today} onEdit={past ? undefined : openCancel} />
          ) : (
            <DateChip icon={CalendarCheck2} color="#2196F3" title={t("วันที่หมดสัญญา")} date={c.end} today={today} onEdit={isContract && !past ? openCancel : undefined} editTip={t("กำหนดยกเลิกสัญญาล่วงหน้า")} />
          )}
          <InfoTile icon={CircleUserRound} color="#009688" label={t("ชื่อผู้ทำรายการ")}>
            {d(staff)}
          </InfoTile>
          <InfoTile icon={UserRound} color="#673AB7" label={isContract ? t("ชื่อผู้เช่าสัญญา: ") : t("ชื่อผู้เสนอราคา: ")}>
            <span className="flex items-center gap-1">
              <span className="w-[100px] truncate">{d(cust.name)}</span>
              <span className="min-w-0 flex-1 select-all truncate rounded-[8px] border border-black/10 bg-[#FAFAFA] px-1 py-0.5 text-[13px] font-bold text-[#212121]">{c.no}</span>
            </span>
          </InfoTile>
        </div>
      </div>

      {/* แท็บ */}
      <div className="mx-2 rounded-b-[12px] bg-white px-3 pb-3 pt-5">
        <div className="thin-scroll flex justify-center gap-3 overflow-x-auto px-2 pb-1">
          {TABS.map(([label, c700, c100, c200], i) => {
            const on = tab === i;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setTab(i)}
                className="min-w-[140px] flex-1 whitespace-nowrap rounded-[12px] border px-3.5 py-2.5 text-[15px] font-bold transition-[background,box-shadow] duration-150"
                style={{ background: on ? c700 : c100, color: on ? "#fff" : "rgba(0,0,0,0.87)", borderColor: on ? "#fff" : "transparent", boxShadow: on ? `0 4px 10px ${c200}59` : undefined }}
              >
                {t(label)}
              </button>
            );
          })}
        </div>
      </div>

      <div key={tab} className="animate-[page-in_220ms_ease-out]">
        {tab === 0 && <RentalInfo contract={c} past={past} />}
        {tab === 1 && <MeterTab contract={c} />}
        {tab === 2 && <BillsTab contract={c} />}
        {tab === 3 && <CreditTab />}
        {tab === 4 && <PayTab contract={c} />}
        {tab === 5 && <ReceiptTab contract={c} />}
      </div>
    </div>
  );
}

function StatusPill({ text, color }: { text: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[14px] font-bold" style={{ color, background: `${color}14`, borderColor: `${color}59` }}>
      <span className="size-2 rounded-full" style={{ background: color }} />
      {text}
    </span>
  );
}

function HeadButton({ label, color, onClick }: { label: string; color: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="rounded-[10px] px-3 py-2 text-[14px] font-bold text-white transition hover:brightness-110" style={{ background: color }}>
      {label}
    </button>
  );
}

function InfoTile({ icon: Icon, color, label, children }: { icon: LucideIcon; color: string; label: string; children: ReactNode }) {
  return (
    <div className="flex h-20 w-[280px] items-start gap-2.5 rounded-[12px] border border-black/10 bg-white p-3">
      <span className="grid size-[38px] shrink-0 place-items-center rounded-[10px]" style={{ background: `${color}1F` }}>
        <Icon className="size-[22px]" style={{ color }} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-bold text-black/55">{label}</span>
        <span className="mt-1.5 block truncate text-[14px] font-bold text-black/85">{children}</span>
      </span>
    </div>
  );
}

/** ชิปวันที่ + ป้ายเหลือ/เกินกำหนด (_dateChip) — ไอคอนกระดิ่งมุมขวาบน = กำหนดวันยกเลิกล่วงหน้า */
function DateChip({ icon: Icon, color, title, date, today, onEdit, editTip }: { icon: LucideIcon; color: string; title: string; date: string; today: string; onEdit?: () => void; editTip?: string }) {
  const { t } = useAdmin();
  const diff = daysBetween(today, date);
  const badge = diff > 0 ? "#4CAF50" : diff === 0 ? "#FF9800" : "#F44336";
  const text = diff > 0 ? t("เหลือ {n} วัน", { n: diff }) : diff === 0 ? t("ครบกำหนดวันนี้") : t("เกินกำหนด {n} วัน", { n: -diff });
  return (
    <div className={cn("relative flex h-20 w-[280px] items-start gap-2.5 rounded-[12px] border border-black/10 bg-white px-3 py-2.5", onEdit && "cursor-pointer hover:bg-black/[0.015]")} onClick={onEdit} title={editTip}>
      <span className="grid size-[38px] shrink-0 place-items-center rounded-[10px]" style={{ background: `${color}1F` }}>
        <Icon className="size-4" style={{ color }} />
      </span>
      <span>
        <span className="block text-[12.5px] font-bold text-black/55">{title}</span>
        <span className="mt-1.5 block text-[14px] font-semibold text-black/85">{dmy(date)}</span>
      </span>
      <span className="ml-auto mt-0.5 max-w-[96px] truncate rounded-full border px-2 py-1 text-[11px] font-semibold" style={{ color: badge, background: `${badge}1A`, borderColor: `${badge}66` }}>
        {text}
      </span>
      {onEdit && <BellRing className="absolute right-0 top-0 size-[22px] -translate-y-1/3 translate-x-1/3 rounded-full bg-white p-0.5 text-[#F44336]" />}
    </div>
  );
}

/** ยกเลิกใบเสนอราคา — ระบุเหตุผลเพื่อบันทึกลงประวัติ */
function CancelQuoteDialog({ contract: c, onDone }: { contract: Contract; onDone: (ok: boolean) => void }) {
  const { t, toast, staff } = useAdmin();
  const cancelQuote = useDemoStore((s) => s.cancelQuote);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const save = () => {
    const v = note.trim();
    if (!v) return setError(t("กรุณากรอกเหตุผลการยกเลิก"));
    if (v.length < 4) return setError(t("เหตุผลสั้นเกินไป"));
    setSaving(true);
    window.setTimeout(() => {
      cancelQuote(c.id, { note: v, staff: staff.th });
      toast(t("ยกเลิกใบเสนอราคา {no} แล้ว", { no: c.no }), "success");
      onDone(true);
    }, 500);
  };
  return (
    <div className="flex flex-col" style={{ background: TT.card, color: TT.fg }}>
      <PrintHeader title={t("ยกเลิกใบเสนอราคา")} subtitle={t("ระบุเหตุผลการยกเลิกให้ชัดเจน เพื่อบันทึกลงประวัติ")} onClose={saving ? undefined : () => onDone(false)} />
      <div className="h-px" style={{ background: TT.border }} />
      <div className="space-y-4 px-6 py-5">
        <PrintField label={t("เลขที่ใบเสนอราคา")}>
          <ReadOnlyBox>{c.no}</ReadOnlyBox>
        </PrintField>
        <PrintField label={t("หมายเหตุ")}>
          <textarea value={note} rows={3} maxLength={200} disabled={saving} onChange={(e) => (setNote(e.target.value), setError(undefined))} placeholder={t("เช่น ผู้เสนอราคาขอยุติใบเสนอราคา")} className="w-full resize-none rounded-[8px] border bg-white p-3 text-[15px] outline-none focus:border-[#185B37]" style={{ borderColor: error ? TT.danger : TT.border }} />
        </PrintField>
      </div>
      <DialogFooter error={error}>
        <PrimaryButton label={t("ยืนยัน")} icon={Ban} loading={saving} onClick={save} />
        <OutlineButton label={t("ยกเลิก")} onClick={saving ? undefined : () => onDone(false)} />
      </DialogFooter>
    </div>
  );
}
