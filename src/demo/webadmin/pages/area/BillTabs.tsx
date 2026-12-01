"use client";

// แท็บที่เหลือของหน้าสัญญา : มิเตอร์น้ำไฟฟ้า / วางบิล / ลดหนี้ / รับชำระ / ประวัติบิล
//   (Meter_WaterElectric / Bills_ / discount_bill / Pays_ / History_Bills ของระบบจริง) — ใช้ข้อมูลชุดเดียวกับหน้าบัญชี

import { Droplets, FileText, Printer, ReceiptText, Wallet, Zap } from "lucide-react";
import { money, monthYear, time } from "@/lib/format";
import type { Contract } from "../../../data/types";
import { fineOf, invoiceAmount, invoiceState } from "../../../selectors";
import { useDemoStore } from "../../../store";
import { useDemoIndex } from "../../../useIndex";
import { useAdmin } from "../../AdminContext";
import { DocumentModal } from "../../ui/Document";
import { ChannelBadge, InvoiceBadge } from "../../ui/kit";
import { PaymentModal } from "../shared";
import { dmy, useStaffName } from "./common";
import { Table } from "./RentalInfo";

function Frame({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-2 mt-2 rounded-[10px] bg-white p-3">
      <div className="mb-2.5 flex items-center gap-2">
        <span className="flex-1 text-[15px] font-bold text-black">{title}</span>
        {actions}
      </div>
      {children}
    </div>
  );
}

function PrintBtn({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex h-8 items-center gap-1 rounded-[8px] bg-[#FFB74D] px-2.5 text-[12.5px] font-bold text-black hover:brightness-105">
      <Printer className="size-3.5" />
      {label}
    </button>
  );
}

export function MeterTab({ contract: c }: { contract: Contract }) {
  const { t, lang } = useAdmin();
  const meters = useDemoStore((s) => s.meters);
  const list = meters.filter((m) => m.contractId === c.id).sort((a, b) => (a.period === b.period ? a.type.localeCompare(b.type) : a.period < b.period ? 1 : -1));
  return (
    <Frame title={t("มิเตอร์น้ำไฟฟ้า")}>
      <Table
        head={[t("รอบบิล"), t("ประเภท"), t("เลขเครื่อง"), t("เลขครั้งก่อน"), t("เลขครั้งนี้"), t("หน่วยที่ใช้"), t("ราคา/หน่วย"), t("ยอด(บาท)"), t("สถานะ")]}
        cols="1.1fr 0.9fr 1fr 0.9fr 0.9fr 0.8fr 0.8fr 0.9fr 1.2fr"
        right={[3, 4, 5, 6, 7]}
        empty={t("พื้นที่นี้ไม่มีมิเตอร์น้ำ-ไฟ")}
        rows={list.map((m) => {
          const used = m.current === null ? null : m.current - m.previous;
          return [
            monthYear(m.period, lang),
            <span key="k" className="inline-flex items-center gap-1">
              {m.type === "water" ? <Droplets className="size-3.5 text-sky-600" /> : <Zap className="size-3.5 text-amber-500" />}
              {m.type === "water" ? t("น้ำ") : t("ไฟ")}
            </span>,
            m.meterNo,
            m.previous,
            m.current ?? "-",
            used ?? "-",
            money(m.unitPrice),
            used === null ? "-" : money(used * m.unitPrice),
            m.billed ? (
              <span key="s" className="font-semibold text-[#2E7D32]">{t("ออกบิลแล้ว")}</span>
            ) : m.current === null ? (
              <span key="s" className="font-semibold text-[#E65100]">{t("รอจดมิเตอร์")}</span>
            ) : (
              <span key="s" className="inline-flex items-center gap-1.5">
                {t("จดแล้ว")}
                {m.recordedVia && <ChannelBadge channel={m.recordedVia} />}
              </span>
            ),
          ];
        })}
      />
    </Frame>
  );
}

export function BillsTab({ contract: c }: { contract: Contract }) {
  const { t, lang, openModal } = useAdmin();
  const idx = useDemoIndex();
  const today = useDemoStore((s) => s.today);
  const bills = (idx.invoicesByContract.get(c.id) ?? []).slice().sort((a, b) => (a.issueDate < b.issueDate ? 1 : -1));
  const owing = bills.filter((iv) => !iv.receiptId);
  return (
    <Frame
      title={t("วางบิล")}
      actions={
        <span className="text-[13px] text-slate-600">
          {t("ค้างชำระ")} <b className={owing.length ? "text-red-700" : "text-emerald-700"}>{t("{n} ใบ", { n: owing.length })}</b> · ฿{money(owing.reduce((s, iv) => s + invoiceAmount(iv), 0))}
        </span>
      }
    >
      <Table
        head={[t("เลขที่ใบวางบิล"), t("รอบบิล"), t("วันที่ออก"), t("ครบกำหนด"), t("ยอด(บาท)"), t("สถานะ"), ""]}
        cols="1.3fr 1fr 0.9fr 0.9fr 0.9fr 1.1fr 92px"
        right={[4]}
        rows={bills.map((iv) => [
          <span key="n" className="inline-flex items-center gap-1.5 font-semibold">
            <FileText className="size-3.5 text-slate-400" />
            {iv.no}
          </span>,
          monthYear(iv.period, lang),
          dmy(iv.issueDate),
          dmy(iv.dueDate),
          money(invoiceAmount(iv)),
          <InvoiceBadge key="b" state={invoiceState(iv, today)} />,
          <PrintBtn key="p" label={t("พิมพ์")} onClick={() => openModal(<DocumentModal kind="invoice" id={iv.id} />, { wide: true })} />,
        ])}
      />
    </Frame>
  );
}

export function CreditTab() {
  const { t } = useAdmin();
  return (
    <Frame title={t("ลดหนี้")}>
      <Table head={[t("เลขที่ใบลดหนี้"), t("อ้างอิงใบวางบิล"), t("วันที่"), t("เหตุผล"), t("ยอด(บาท)")]} cols="1fr 1fr 0.8fr 1.6fr 0.8fr" right={[4]} rows={[]} empty={t("ยังไม่มีใบลดหนี้ของสัญญานี้")} />
    </Frame>
  );
}

export function PayTab({ contract: c }: { contract: Contract }) {
  const { t, openModal } = useAdmin();
  const idx = useDemoIndex();
  const today = useDemoStore((s) => s.today);
  const owing = (idx.invoicesByCustomer.get(c.customerId) ?? []).filter((iv) => !iv.receiptId).sort((a, b) => (a.dueDate < b.dueDate ? -1 : 1));
  const total = owing.reduce((s, iv) => s + invoiceAmount(iv) + fineOf(iv, today), 0);
  return (
    <Frame
      title={t("รับชำระ")}
      actions={
        <button type="button" disabled={!owing.length || c.kind !== "contract"} onClick={() => openModal(<PaymentModal customerId={c.customerId} />)} className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#512DA8] px-3.5 text-[14px] font-bold text-white hover:brightness-110 disabled:opacity-40">
          <Wallet className="size-4" />
          {t("รับชำระ")} · ฿{money(total)}
        </button>
      }
    >
      <Table
        head={[t("เลขที่ใบวางบิล"), t("ครบกำหนด"), t("สถานะ"), t("ค่าปรับ"), t("ยอด(บาท)")]}
        cols="1.3fr 1fr 1.1fr 0.8fr 0.9fr"
        right={[3, 4]}
        empty={t("ไม่มีใบวางบิลค้างชำระ")}
        rows={owing.map((iv) => [iv.no, dmy(iv.dueDate), <InvoiceBadge key="b" state={invoiceState(iv, today)} />, fineOf(iv, today) ? money(fineOf(iv, today)) : "-", money(invoiceAmount(iv))])}
      />
    </Frame>
  );
}

export function ReceiptTab({ contract: c }: { contract: Contract }) {
  const { t, d, lang, openModal } = useAdmin();
  const who = useStaffName();
  const idx = useDemoIndex();
  const receipts = useDemoStore((s) => s.receipts);
  const pays = receipts.filter((r) => r.invoiceIds.some((id) => idx.invoiceById.get(id)?.contractId === c.id)).sort((a, b) => (a.paidAt < b.paidAt ? 1 : -1));
  const method = { cash: t("เงินสด"), transfer: t("เงินโอน"), qr: t("QR พร้อมเพย์") };
  return (
    <Frame title={t("ประวัติบิล")}>
      <Table
        head={[t("เลขที่ใบเสร็จ"), t("วันที่ชำระ"), t("รูปแบบชำระ"), t("บัญชี"), t("ช่องทาง"), t("ผู้รับเงิน"), t("ยอด(บาท)"), ""]}
        cols="1.2fr 1.1fr 0.9fr 1.1fr 0.9fr 1fr 0.9fr 92px"
        right={[6]}
        rows={pays.map((r) => [
          <span key="n" className="inline-flex items-center gap-1.5 font-semibold">
            <ReceiptText className="size-3.5 text-emerald-600" />
            {r.no}
          </span>,
          `${dmy(r.paidAt.slice(0, 10))} ${time(r.paidAt)}`,
          method[r.method],
          d(idx.accountById.get(r.accountId)?.name ?? { th: "-", en: "-" }),
          <ChannelBadge key="c" channel={r.channel} />,
          who(r.staff, lang),
          money(r.total),
          <PrintBtn key="p" label={t("พิมพ์")} onClick={() => openModal(<DocumentModal kind="receipt" id={r.id} />, { wide: true })} />,
        ])}
      />
    </Frame>
  );
}
