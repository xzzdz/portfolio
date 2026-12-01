"use client";

// หน้าต่างพิมพ์เอกสารสัญญา (Print_Dialog/contract_print_dialog.dart) + เอกสาร A4
//   วันที่ทำสัญญา / หัวเอกสาร / ระยะเวลาเช่า → ผู้ให้เช่า + พยาน 1/2 (ทะเบียนผู้ลงนาม)
//   กดพิมพ์ = ลง contract_print_log (ขึ้นในแท็บประวัติของหน้าสัญญา) แล้วเปิดเอกสารพร้อมพิมพ์

import { CalendarDays, Check, ChevronDown, FileText, Printer, UserCog } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { englishAmountText, longDate, money, thaiBahtText } from "@/lib/format";
import type { L, Locale } from "@/lib/i18n";
import { useDemoStore } from "../../../store";
import { useDemoIndex } from "../../../useIndex";
import { useAdmin } from "../../AdminContext";
import { Btn, ModalFrame } from "../../ui/kit";
import { MiniCalendar } from "../../ui/MiniCalendar";
import { dmy, dmyhm, findContract, looseTerm } from "./common";
import { DialogFooter, Notice, OutlineButton, PrimaryButton, PrintField, PrintHeader, TT } from "./printUi";
import { schedule, serviceRows } from "./services";

export type PrintDoc = "contract" | "attachment" | "rentDetail" | "quotation";

export const DOC_NAME: Record<PrintDoc, L> = {
  contract: { th: "สัญญาเช่า", en: "Lease contract" },
  attachment: { th: "เอกสารแนบท้ายสัญญา", en: "Contract annex" },
  rentDetail: { th: "เอกสารแนบท้าย รายละเอียดค่าเช่า", en: "Annex · rent details" },
  quotation: { th: "ใบเสนอราคา", en: "Quotation" },
};

/** แม่แบบ PDF ที่ใช้พิมพ์ (assets/pdf_documents) → ลงเลขเวอร์ชันใน log */
const DOC_VERSION: Record<PrintDoc, string> = { contract: "3", attachment: "2", rentDetail: "2", quotation: "4" };

const COPY_TYPES: L[] = [
  { th: "ไม่ระบุ", en: "None" },
  { th: "ต้นฉบับ", en: "Original" },
  { th: "คู่ฉบับ", en: "Duplicate" },
  { th: "สำเนา", en: "Copy" },
  { th: "สำเนาคู่ฉบับ", en: "Duplicate copy" },
];

type Signer = { name: L; address?: L; authorized?: boolean };
const NONE: Signer = { name: { th: "", en: "" } };
/** ทะเบียนผู้ให้เช่า (ผู้รับมอบอำนาจ) / พยาน — witness_catalog */
const LESSORS: Signer[] = [
  { name: { th: "อรุณี แสงทอง", en: "Arunee Saengthong" }, address: { th: "88 ถ.เชียงใหม่-ลำปาง ต.ช้างเผือก อ.เมือง จ.เชียงใหม่", en: "88 Chiang Mai–Lampang Rd, Mueang, Chiang Mai" }, authorized: true },
  { name: { th: "มะลิ วงศ์คำ", en: "Mali Wongkham" } },
];
const WITNESSES: Signer[] = [
  { name: { th: "มะลิ วงศ์คำ", en: "Mali Wongkham" } },
  { name: { th: "ปกรณ์ ใจดี", en: "Pakorn Jaidee" } },
  { name: { th: "ธีรวัฒน์ ทองมา", en: "Teerawat Thongma" } },
];

/** พิมพ์แล้วกี่ครั้ง + ครั้งล่าสุด ของเอกสารนี้ */
export function usePrintRuns(contractId: string, doc: PrintDoc) {
  const { d } = useAdmin();
  const logs = useDemoStore((s) => s.printLogs);
  const mine = logs.filter((l) => l.contractId === contractId && d(l.doc) === d(DOC_NAME[doc]));
  return { count: mine.length, last: mine[0] };
}

export function ContractPrintDialog({ contractId, doc }: { contractId: string; doc: PrintDoc }) {
  const { t, d, closeModal, openModal, staff } = useAdmin();
  const contract = useDemoStore((s) => findContract(s, contractId))!;
  const today = useDemoStore((s) => s.today);
  const logPrint = useDemoStore((s) => s.logPrint);
  const runs = usePrintRuns(contractId, doc);
  const [date, setDate] = useState(contract.kind === "contract" && contract.start < today ? contract.start : today);
  const [pick, setPick] = useState(false);
  const [copy, setCopy] = useState(1);
  const [unit, count] = looseTerm(contract.start, contract.end);
  const [period, setPeriod] = useState(String(count));
  const [lessor, setLessor] = useState<Signer>(LESSORS[0]);
  const [w1, setW1] = useState<Signer>(WITNESSES[0]);
  const [w2, setW2] = useState<Signer>(WITNESSES[1]);
  const [printing, setPrinting] = useState(false);
  const quotation = doc === "quotation";
  const unitLabel = unit === "day" ? t("วัน") : unit === "month" ? t("เดือน") : t("ปี");

  const print = () => {
    setPrinting(true);
    window.setTimeout(() => {
      logPrint({ contractId, doc: DOC_NAME[doc], copy: COPY_TYPES[copy], by: staff.th, lessor: lessor.name.th || "-", witness1: quotation ? "-" : w1.name.th || "-", witness2: quotation ? "-" : w2.name.th || "-" });
      openModal(<ContractDocModal contractId={contractId} doc={doc} opts={{ date, copy: COPY_TYPES[copy], period: Number(period) || count, unit, lessor, w1: quotation ? NONE : w1, w2: quotation ? NONE : w2 }} />, { xl: true });
    }, 650);
  };

  const info = [
    !quotation && t("พิมพ์แล้ว {n} ครั้ง", { n: runs.count }),
    runs.last && t("ล่าสุด {at}", { at: dmyhm(runs.last.at) }),
    runs.last && t("เวอร์ชัน {v}", { v: DOC_VERSION[doc] }),
  ].filter(Boolean);

  return (
    <div className="flex max-h-[88vh] flex-col" style={{ background: TT.card, color: TT.fg }}>
      <PrintHeader title={t("พิมพ์{doc}", { doc: d(DOC_NAME[doc]) })} subtitle={[t("แบบมาตรฐาน"), contract.no].join(" · ")} onClose={printing ? undefined : closeModal} />
      <div className="h-px" style={{ background: TT.border }} />
      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-5">
        <div className="space-y-[18px]">
          <PrintField label={t("วันที่ทำสัญญา")}>
            <button type="button" onClick={() => setPick(!pick)} className="relative flex h-11 w-full items-center justify-center rounded-[8px] border bg-white text-[15px] transition hover:border-[#185B37]/50" style={{ borderColor: pick ? TT.primary : TT.border }}>
              {dmy(date)}
              <span className="absolute right-3 flex items-center gap-1.5 text-[13px] font-semibold" style={{ color: TT.primary }}>
                {t("เปลี่ยน")}
                <CalendarDays className="size-[17px]" />
              </span>
            </button>
            {pick && (
              <MiniCalendar
                month={date}
                start={date}
                end={date}
                today={today}
                enabled={() => true}
                onPick={(x) => {
                  setDate(x);
                  setPick(false);
                }}
                colors={{ accent: TT.primary, range: "#E3EFE7", line: TT.border }}
              />
            )}
          </PrintField>
          <PrintField label={t("หัวเอกสาร")}>
            <select value={copy} onChange={(e) => setCopy(Number(e.target.value))} className="h-11 w-full rounded-[8px] border bg-white px-3 text-center text-[15px] outline-none focus:border-[#185B37]" style={{ borderColor: TT.border }}>
              {COPY_TYPES.map((c, i) => (
                <option key={i} value={i}>
                  {d(c)}
                </option>
              ))}
            </select>
          </PrintField>
          {!quotation && (
            <PrintField label={t("ระยะเวลาเช่า")}>
              <span className="relative block">
                <input value={period} inputMode="numeric" onChange={(e) => setPeriod(e.target.value.replace(/\D/g, "").slice(0, 3))} className="h-11 w-full rounded-[8px] border bg-white px-16 text-center text-[15px] outline-none focus:border-[#185B37]" style={{ borderColor: TT.border }} />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[14px]" style={{ color: TT.muted }}>
                  {unitLabel}
                </span>
              </span>
            </PrintField>
          )}
        </div>
        <div className="my-[22px] h-px" style={{ background: TT.border }} />
        <SignerField
          label={t("ผู้ให้เช่า")}
          value={lessor}
          options={LESSORS}
          onChange={setLessor}
          trailing={
            <span className="inline-flex h-7 cursor-default items-center gap-1 rounded-[6px] px-2 text-[12.5px] font-semibold" style={{ color: TT.primary }} title={t("เพิ่ม / แก้ชื่อ / เปิด-ปิดใช้งาน รายชื่อผู้ให้เช่าและพยาน")}>
              <UserCog className="size-[15px]" />
              {t("ทะเบียนผู้ให้เช่า / พยาน")}
            </span>
          }
        />
        {doc === "contract" && !lessor.authorized && lessor !== NONE && (
          <div className="mt-2">
            <Notice text={t("ไม่ได้เลือกจากทะเบียนผู้รับมอบอำนาจ เอกสารจะไม่มีที่อยู่ผู้ให้เช่า")} />
          </div>
        )}
        {!quotation && (
          <div className="mt-[18px] grid grid-cols-2 gap-3">
            <SignerField label={t("พยาน 1")} value={w1} options={WITNESSES} onChange={setW1} />
            <SignerField label={t("พยาน 2")} value={w2} options={WITNESSES} onChange={setW2} />
          </div>
        )}
      </div>
      <DialogFooter info={info.join("  ·  ")}>
        <PrimaryButton label={t("พิมพ์")} icon={Printer} badge={copy === 0 ? undefined : d(COPY_TYPES[copy])} loading={printing} onClick={print} />
        <OutlineButton label={t("ปิด")} onClick={printing ? undefined : closeModal} />
      </DialogFooter>
    </div>
  );
}

/** ช่องเลือกผู้ลงนาม (signer_field.dart) — ชื่อ + ที่อยู่ + ป้ายผู้รับมอบอำนาจ */
function SignerField({ label, value, options, onChange, trailing }: { label: string; value: Signer; options: Signer[]; onChange: (s: Signer) => void; trailing?: React.ReactNode }) {
  const { t, d } = useAdmin();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  const none = value === NONE;
  return (
    <PrintField label={label} trailing={trailing}>
      <div ref={ref} className="relative">
        <button type="button" onClick={() => setOpen(!open)} className="flex h-11 w-full items-center rounded-[8px] border bg-white px-3 text-left text-[15px]" style={{ borderColor: open ? TT.primary : TT.border }}>
          <span className={cn("min-w-0 flex-1 truncate", none && "opacity-60")}>{none ? t("ไม่ระบุ") : d(value.name)}</span>
          {value.authorized && <Tag text={t("ผู้รับมอบอำนาจ")} />}
          <ChevronDown className="ml-2 size-4 shrink-0" style={{ color: TT.muted }} />
        </button>
        {open && (
          <div className="absolute inset-x-0 top-12 z-10 overflow-hidden rounded-[10px] border bg-white py-1 shadow-[0_12px_32px_rgba(33,25,16,0.14)]" style={{ borderColor: TT.border }}>
            {[NONE, ...options].map((o, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  onChange(o);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#F1EFE6]"
              >
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-[14px]", o === NONE && "opacity-60")}>{o === NONE ? t("— ไม่ระบุ —") : d(o.name)}</span>
                  {o !== NONE && label === t("ผู้ให้เช่า") && (
                    <span className="block truncate text-[12px]" style={{ color: TT.muted }}>
                      {o.address ? d(o.address) : t("- ไม่ระบุที่อยู่ -")}
                    </span>
                  )}
                </span>
                {o.authorized && <Tag text={t("ผู้รับมอบอำนาจ")} />}
                {o === value && <Check className="size-4" style={{ color: TT.primary }} />}
              </button>
            ))}
          </div>
        )}
      </div>
    </PrintField>
  );
}

function Tag({ text }: { text: string }) {
  return (
    <span className="ml-2 shrink-0 rounded-[5px] px-1.5 py-px text-[11.5px] font-semibold" style={{ background: TT.successSoft, color: TT.primary }}>
      {text}
    </span>
  );
}

// ─────────────────────────── เอกสาร A4 ───────────────────────────

type DocOpts = { date: string; copy: L; period: number; unit: "day" | "month" | "year"; lessor: Signer; w1: Signer; w2: Signer };

/** ดูเอกสารก่อนพิมพ์ + สั่งพิมพ์/บันทึก PDF (เหมือนหน้า PDF preview ของระบบจริง) */
function ContractDocModal({ contractId, doc, opts }: { contractId: string; doc: PrintDoc; opts: DocOpts }) {
  const { t, d, lang } = useAdmin();
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener("afterprint", done);
    const timer = window.setTimeout(() => window.print(), 80);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", done);
    };
  }, [printing]);
  return (
    <ModalFrame
      title={d(DOC_NAME[doc])}
      subtitle={t("บันทึกการพิมพ์ลงประวัติของสัญญาแล้ว")}
      icon={FileText}
      footer={
        <Btn icon={Printer} onClick={() => setPrinting(true)}>
          {t("พิมพ์ / บันทึก PDF")}
        </Btn>
      }
    >
      <div className="rounded-xl bg-slate-200/70 p-5">
        <div className="mx-auto w-fit shadow-xl" style={{ zoom: 0.92 }}>
          <ContractA4 contractId={contractId} doc={doc} opts={opts} lang={lang} />
        </div>
      </div>
      {printing &&
        createPortal(
          <div id="chao-print-root">
            <ContractA4 contractId={contractId} doc={doc} opts={opts} lang={lang} />
          </div>,
          document.body,
        )}
    </ModalFrame>
  );
}

const W_TH = ["", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"];
const W_EN = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function ContractA4({ contractId, doc, opts, lang }: { contractId: string; doc: PrintDoc; opts: DocOpts; lang: Locale }) {
  const c = useDemoStore((s) => findContract(s, contractId))!;
  const market = useDemoStore((s) => s.market);
  const idx = useDemoIndex();
  const cust = idx.customerById.get(c.customerId)!;
  const area = idx.areaById.get(c.areaIds[0])!;
  const zone = idx.zoneById.get(area.zoneId)!;
  const th = lang === "th";
  const L = (x: L) => (th ? x.th : x.en);
  const date = (iso: string) => longDate(iso, lang);
  const amount = (n: number) => (th ? thaiBahtText(n) : englishAmountText(n));
  const rows = serviceRows(c, area);
  const plan = schedule(c, rows, 6);
  const partial = !!c.days?.length && c.days.length < 7;
  const dayText = partial ? c.days!.map((x) => (th ? W_TH : W_EN)[x]).join(th ? " " : ", ") : "";
  const unitText = th ? { day: "วัน", month: "เดือน", year: "ปี" }[opts.unit] : { day: "day(s)", month: "month(s)", year: "year(s)" }[opts.unit];
  const lessor = opts.lessor.name.th ? L(opts.lessor.name) : "................................";
  const copy = opts.copy.th !== "ไม่ระบุ" ? L(opts.copy) : null;
  const title = L(DOC_NAME[doc]);

  return (
    <div className="relative flex h-[1123px] w-[794px] flex-col bg-white px-[64px] pb-[48px] pt-[52px] text-[13px] leading-[1.75] text-[#1d1d1d]">
      {copy && <div className="absolute right-[64px] top-[40px] rounded border-2 border-[#185B37] px-3 py-0.5 text-[13px] font-bold text-[#185B37]">{copy}</div>}
      <div className="text-center">
        <div className="text-[22px] font-bold tracking-wide">{title}</div>
        <div className="text-[12.5px] text-slate-600">
          {L(market.name)} · {L(market.branch)}
        </div>
      </div>
      <div className="mt-5 flex justify-between text-[12.5px]">
        <span>
          {th ? "เลขที่" : "No."} <b>{c.no}</b>
        </span>
        <span>
          {th ? "ทำที่" : "Made at"} {L(market.name)} · {th ? "วันที่" : "Date"} {date(opts.date)}
        </span>
      </div>

      {doc === "contract" ? (
        <div className="mt-4 space-y-2.5 text-justify">
          <p className="indent-10">
            {th ? (
              <>
                สัญญาฉบับนี้ทำขึ้นระหว่าง <b>{market.name.th}</b> โดย <b>{lessor}</b> ผู้รับมอบอำนาจ{opts.lessor.address ? ` ที่อยู่ ${opts.lessor.address.th}` : ""} ซึ่งต่อไปในสัญญานี้เรียกว่า “ผู้ให้เช่า” ฝ่ายหนึ่ง กับ <b>{cust.name.th}</b> ร้าน <b>{cust.shop.th}</b> เลขประจำตัว {cust.idCard} ที่อยู่ {cust.address.th} โทร {cust.phone} ซึ่งต่อไปในสัญญานี้เรียกว่า “ผู้เช่า” อีกฝ่ายหนึ่ง ทั้งสองฝ่ายตกลงทำสัญญากันดังต่อไปนี้
              </>
            ) : (
              <>
                This contract is made between <b>{market.name.en}</b>, represented by <b>{lessor}</b> as authorised agent{opts.lessor.address ? ` of ${opts.lessor.address.en}` : ""} (the “Lessor”), and <b>{cust.name.en}</b> of <b>{cust.shop.en}</b>, ID {cust.idCard}, {cust.address.en}, tel. {cust.phone} (the “Lessee”). Both parties agree as follows.
              </>
            )}
          </p>
          <Clause n={1} title={th ? "ทรัพย์ที่เช่า" : "Premises"}>
            {th ? `ผู้ให้เช่าตกลงให้เช่าและผู้เช่าตกลงเช่าพื้นที่ ${area.name} (รหัส ${area.code}) ${zone.name.th} ขนาด ${area.sizeSqm} ตารางเมตร เพื่อใช้ประกอบกิจการค้าขาย` : `The Lessor lets and the Lessee rents area ${area.name} (code ${area.code}), ${zone.name.en}, ${area.sizeSqm} sq.m., for retail trading.`}
            {partial && (th ? ` โดยใช้พื้นที่เฉพาะวัน${dayText} ของทุกสัปดาห์` : ` Use is limited to ${dayText} of every week.`)}
            {c.shared && (th ? " พื้นที่นี้เป็นพื้นที่แชร์ ผู้ให้เช่าอาจให้ผู้เช่ารายอื่นใช้พื้นที่ในวันที่ไม่อยู่ในสัญญานี้" : " This is a shared space; the Lessor may let other tenants use it on days outside this contract.")}
          </Clause>
          <Clause n={2} title={th ? "ระยะเวลาเช่า" : "Term"}>
            {th ? `มีกำหนด ${opts.period} ${unitText} นับตั้งแต่วันที่ ${date(c.start)} ถึงวันที่ ${date(c.end)}` : `${opts.period} ${unitText}, from ${date(c.start)} to ${date(c.end)}.`}
          </Clause>
          <Clause n={3} title={th ? "ค่าเช่า" : "Rent"}>
            {th
              ? `ผู้เช่าตกลงชำระค่าเช่าในอัตรา ${money(c.rate)} บาท (${amount(c.rate)}) ต่อ${c.term === "daily" ? "วันที่ใช้พื้นที่" : "เดือน"} ${c.term === "daily" ? "ตามใบวางบิลรายเดือน" : "ภายในวันที่ 5 ของทุกเดือน"} หากชำระล่าช้ายินยอมเสียค่าปรับวันละ 20 บาท`
              : `The Lessee pays ${money(c.rate)} baht (${amount(c.rate)}) per ${c.term === "daily" ? "day of use, billed monthly" : "month, by the 5th of each month"}. Late payment incurs a fee of 20 baht per day.`}
          </Clause>
          <Clause n={4} title={th ? "เงินประกัน" : "Deposit"}>
            {th ? `ผู้เช่าได้วางเงินประกันการเช่าจำนวน ${money(c.deposit)} บาท ผู้ให้เช่าจะคืนให้เมื่อสัญญาสิ้นสุดและผู้เช่าไม่มีหนี้ค้างชำระ` : `The Lessee has placed a deposit of ${money(c.deposit)} baht, refundable at the end of the term when no debt remains.`}
          </Clause>
          {(area.hasWater || area.hasElectric) && (
            <Clause n={5} title={th ? "ค่าน้ำประปาและค่าไฟฟ้า" : "Utilities"}>
              {th ? "ผู้เช่าชำระตามหน่วยที่ใช้จริงจากมิเตอร์ ตามอัตราที่ผู้ให้เช่ากำหนด และรวมในใบวางบิลประจำเดือน" : "Water and electricity are charged by metered use at the Lessor’s rates, included in the monthly bill."}
            </Clause>
          )}
          <Clause n={area.hasWater || area.hasElectric ? 6 : 5} title={th ? "การบอกเลิกสัญญา" : "Termination"}>
            {th ? "หากผู้เช่าประสงค์จะเลิกสัญญาก่อนครบกำหนด ต้องแจ้งเป็นหนังสือล่วงหน้าไม่น้อยกว่า 30 วัน" : "The Lessee must give at least 30 days’ written notice to end the contract early."}
          </Clause>
          <p className="indent-10">{th ? "สัญญานี้ทำขึ้นเป็นสองฉบับมีข้อความถูกต้องตรงกัน คู่สัญญาได้อ่านและเข้าใจข้อความโดยตลอดแล้ว จึงได้ลงลายมือชื่อไว้เป็นสำคัญต่อหน้าพยาน" : "This contract is made in two identical copies. Having read and understood it, both parties sign below in the presence of witnesses."}</p>
        </div>
      ) : (
        <div className="mt-4">
          <p>
            {th
              ? doc === "quotation"
                ? `เรียน ${cust.name.th} (${cust.shop.th}) — ${market.name.th} ขอเสนอราคาค่าเช่าพื้นที่ ${area.name} ${zone.name.th} ขนาด ${area.sizeSqm} ตร.ม. ตั้งแต่วันที่ ${date(c.start)} ถึงวันที่ ${date(c.end)}${partial ? ` (เฉพาะวัน${dayText})` : ""} ดังนี้`
                : `แนบท้ายสัญญาเช่าเลขที่ ${c.no} ระหว่าง ${market.name.th} กับ ${cust.name.th} (${cust.shop.th}) พื้นที่ ${area.name} ${zone.name.th}${partial ? ` เฉพาะวัน${dayText}` : ""}`
              : doc === "quotation"
                ? `To ${cust.name.en} (${cust.shop.en}) — ${market.name.en} quotes the rent of area ${area.name}, ${zone.name.en}, ${area.sizeSqm} sq.m., from ${date(c.start)} to ${date(c.end)}${partial ? ` (${dayText} only)` : ""}:`
                : `Annex to lease contract ${c.no} between ${market.name.en} and ${cust.name.en} (${cust.shop.en}), area ${area.name}, ${zone.name.en}${partial ? `, ${dayText} only` : ""}.`}
          </p>
          <table className="mt-3 w-full border-collapse text-[12.5px]">
            <thead>
              <tr className="bg-[#EEF3EF]">
                {(th ? ["ลำดับ", "รายการ", "ความถี่", "ราคา/หน่วย", "ยอดต่องวด"] : ["#", "Item", "Frequency", "Unit price", "Per period"]).map((h, i) => (
                  <th key={h} className={cn("border border-slate-300 px-2 py-1.5 font-semibold", i >= 3 ? "text-right" : "text-left")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.key}>
                  <td className="border border-slate-300 px-2 py-1.5">{i + 1}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{L(r.label)}</td>
                  <td className="border border-slate-300 px-2 py-1.5">{L(r.freq)}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right tabular-nums">{money(r.unitPrice)}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right tabular-nums">{r.amount ? money(r.amount) : th ? "ตามหน่วยใช้" : "By usage"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {doc !== "quotation" && (
            <>
              <div className="mt-5 font-bold">{th ? "ตารางงวดชำระ (6 งวดแรก)" : "Payment schedule (first 6 periods)"}</div>
              <table className="mt-2 w-full border-collapse text-[12.5px]">
                <thead>
                  <tr className="bg-[#EEF3EF]">
                    {(th ? ["งวด", "ช่วงเวลา", "วันที่ชำระ", "ยอด (บาท)"] : ["Period", "Covers", "Due", "Amount"]).map((h, i) => (
                      <th key={h} className={cn("border border-slate-300 px-2 py-1.5 font-semibold", i === 3 ? "text-right" : "text-left")}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {plan.map((p) => (
                    <tr key={p.no}>
                      <td className="border border-slate-300 px-2 py-1.5">{p.no}</td>
                      <td className="border border-slate-300 px-2 py-1.5">
                        {date(p.from)} – {date(p.to)}
                      </td>
                      <td className="border border-slate-300 px-2 py-1.5">{date(p.due)}</td>
                      <td className="border border-slate-300 px-2 py-1.5 text-right tabular-nums">{money(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          <p className="mt-4 text-[12px] text-slate-600">{doc === "quotation" ? (th ? "ใบเสนอราคานี้มีผล 15 วันนับจากวันที่ออก · ค่าน้ำ-ไฟคิดตามหน่วยมิเตอร์จริง" : "This quotation is valid for 15 days · utilities are charged by meter.") : th ? "ค่าน้ำ-ไฟคิดตามหน่วยมิเตอร์จริงและรวมในใบวางบิลของแต่ละงวด" : "Utilities are charged by meter and added to each period’s bill."}</p>
        </div>
      )}

      <div className="mt-auto grid grid-cols-2 gap-x-10 gap-y-7 pt-6 text-center text-[12.5px]">
        <Sign th={th} role={th ? "ผู้ให้เช่า" : "Lessor"} name={opts.lessor.name.th ? L(opts.lessor.name) : ""} />
        <Sign th={th} role={th ? (doc === "quotation" ? "ผู้เสนอราคา" : "ผู้เช่า") : doc === "quotation" ? "Customer" : "Lessee"} name={L(cust.name)} />
        {doc !== "quotation" && (
          <>
            <Sign th={th} role={th ? "พยาน" : "Witness"} name={opts.w1.name.th ? L(opts.w1.name) : ""} />
            <Sign th={th} role={th ? "พยาน" : "Witness"} name={opts.w2.name.th ? L(opts.w2.name) : ""} />
          </>
        )}
      </div>
    </div>
  );
}

function Clause({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <p>
      <b>
        {n}. {title}
      </b>{" "}
      {children}
    </p>
  );
}

function Sign({ th, role, name }: { th: boolean; role: string; name: string }) {
  return (
    <div>
      <div>
        {th ? "ลงชื่อ" : "Signed"} ........................................ {role}
      </div>
      <div className="mt-1">( {name || "........................................"} )</div>
    </div>
  );
}
