"use client";

// หน้าทำสัญญา / ต่อสัญญา / เสนอราคา (ChaoArea/ChaoAreaRenew_Screen.dart)
//   ขั้น 1 : 1.ข้อมูลผู้เช่า + 2.ข้อมูลการเช่า (มาจากมุมมองวันที่ = เติมวันเริ่ม ประเภท อายุสัญญา วันขายให้)
//   ขั้น 2 : 3.ค่าบริการ + ตารางสรุปค่าบริการ → เสร็จสิ้น
//   บันทึก : ตรวจพื้นที่ซ้อนอีกครั้ง (contract_save_guard) — ชน/พื้นที่ยังไม่แชร์ = หน้าต่าง "บันทึกสัญญาไม่ได้"
//   สำเร็จ = เปิดหน้าสัญญา (พิมพ์สัญญาได้ทันที)

import { ArrowLeft, CalendarDays, Check, ChevronDown, Loader2, Search, Shuffle, UserRound } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { addDays, money } from "@/lib/format";
import { buildBookings, clashes, daysShown, maskOf, privateIn, ssSorted, termEnd, activeRange, ALL_DAYS, type Booking } from "../../../sharedSpace";
import { useDemoStore } from "../../../store";
import { useDemoIndex } from "../../../useIndex";
import { useAdmin } from "../../AdminContext";
import { MiniCalendar } from "../../ui/MiniCalendar";
import { dmy, looseTerm, useContract } from "./common";
import type { AreaIntent } from "./GridView";
import { DialogFooter, Notice, OutlineButton, PrintHeader, TT } from "./printUi";
import { Table } from "./RentalInfo";
import { schedule, serviceRows } from "./services";

type FormIntent = Extract<AreaIntent, { kind: "form" }>;
type Unit = "day" | "week" | "month" | "year";
const UNITS: [Unit, string, string][] = [
  ["day", "รายวัน", "วัน"],
  ["week", "รายสัปดาห์", "สัปดาห์"],
  ["month", "รายเดือน", "เดือน"],
  ["year", "รายปี", "ปี"],
];
const W_SHORT = ["", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส.", "อา."];
const W_FULL = ["", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์", "วันอาทิตย์"];

const endOf = (start: string, unit: Unit, count: number) => (unit === "week" ? termEnd(start, "day", Math.max(1, count) * 7) : termEnd(start, unit, count));
const lastOfMonth = (iso: string) => {
  const [y, m] = iso.split("-").map(Number);
  return `${iso.slice(0, 7)}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;
};

export function ContractFormPage({ intent, onDone }: { intent: FormIntent; onDone: (contractId: string | null) => void }) {
  const { t, d, staff, toast, openDialog, closeDialog } = useAdmin();
  const idx = useDemoIndex();
  const today = useDemoStore((s) => s.today);
  const contracts = useDemoStore((s) => s.contracts);
  const pastContracts = useDemoStore((s) => s.pastContracts);
  const customers = useDemoStore((s) => s.customers);
  const createContract = useDemoStore((s) => s.createContract);
  const area = idx.areaById.get(intent.areaId)!;
  const zone = idx.zoneById.get(area.zoneId)!;
  const prev = useContract(intent.renewOf ?? "").contract;
  const prevCust = prev ? idx.customerById.get(prev.customerId) : undefined;
  const quote = intent.quote;

  // ค่าเริ่มต้น : ต่อสัญญา = ต่อจากวันสิ้นสุดเดิม ช่วงเท่าเดิม / จากมุมมองวันที่ = ตามที่เลือกมา / อื่น ๆ = วันนี้
  const [init] = useState(() => {
    if (prev) {
      const [u, n] = looseTerm(prev.start, prev.end);
      return { start: addDays(prev.end, 1), unit: u as Unit, count: n, days: prev.days ?? [] };
    }
    const [u, n] = intent.term ?? (area.term === "daily" ? ["month", 1] : ["year", 1]);
    return { start: intent.start ?? today, unit: u as Unit, count: n, days: intent.days ?? [] };
  });

  const [step, setStep] = useState(0);
  const [customerId, setCustomerId] = useState<string | undefined>(prevCust?.id);
  const [type, setType] = useState<"person" | "company">(prevCust?.type ?? "person");
  const [shop, setShop] = useState(prevCust ? d(prevCust.shop) : "");
  const [shopType, setShopType] = useState(area.term === "daily" ? t("แผงรายวัน") : t("ร้านค้าทั่วไป"));
  const [owner, setOwner] = useState(prevCust ? d(prevCust.name) : "");
  const [contact, setContact] = useState(prevCust ? d(prevCust.name) : "");
  const [address, setAddress] = useState(prevCust ? d(prevCust.address) : "");
  const [phone, setPhone] = useState(prevCust?.phone ?? "");
  const [email, setEmail] = useState(prevCust?.email ?? "");
  const [taxId, setTaxId] = useState(prevCust?.idCard ?? "");
  const [open, setOpen] = useState("06:00");
  const [close, setClose] = useState("18:00");
  const [days, setDays] = useState<number[]>(init.days.length ? init.days : [1, 2, 3, 4, 5, 6, 7]);
  const [unit, setUnit] = useState<Unit>(init.unit);
  const [count, setCount] = useState(init.count);
  const [start, setStart] = useState(init.start);
  const [monthEnd, setMonthEnd] = useState(false);
  const [pick, setPick] = useState(false);
  const [rate, setRate] = useState(String(area.rate));
  const [deposit, setDeposit] = useState(String(quote ? 0 : area.term === "monthly" ? area.rate * 2 : 1000));
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const end = monthEnd ? lastOfMonth(endOf(start, unit, count)) : endOf(start, unit, count);
  const partial = days.length > 0 && days.length < 7;
  const mask = partial ? maskOf(days) : ALL_DAYS;
  const existing = ssSorted(buildBookings({ contracts, pastContracts }, idx).get(area.id) ?? []);
  const overlapping = existing.filter((b) => {
    const r = activeRange(b);
    return !b.isQuote && r && r[0] <= end && r[1] >= start;
  });
  const shared = overlapping.some((b) => b.shared);
  const draft = { rate: Number(rate) || 0, term: area.term, start, end, days: partial ? days : undefined };
  const rows = serviceRows(draft, area);
  const plan = schedule(draft, rows, 12);
  const dayText = (m: number) => daysShown(m).map((x) => t(W_SHORT[x])).join(" ");

  const next = () => {
    if (!shop.trim() || !owner.trim() || !phone.trim()) return setError(t("กรุณากรอกข้อมูลให้ครบถ้วน"));
    if (count < 1) return setError(t("กรุณากรอกอายุสัญญา"));
    if (!days.length) return setError(t("ยังไม่ได้เลือกวันขาย"));
    setError(undefined);
    setStep(1);
  };

  /** contract_area_guard : ชนกับสัญญาที่ยังใช้พื้นที่ / พื้นที่ยังไม่แชร์ → ข้อความที่บันทึกไม่ได้ */
  const blockedMessage = (): string | null => {
    if (quote) return null;
    const cl = clashes(existing, start, end, mask);
    if (cl.length) {
      const b = cl[0].booking;
      const who = idx.customerById.get(b.customerId);
      const vars = { days: (cl[0].mask & ALL_DAYS) === ALL_DAYS ? t("ทุกวัน") : t("วัน {d}", { d: dayText(cl[0].mask) }), no: b.no, shop: who ? d(who.shop) : "-", ln: area.name, until: dmy(cl[0].until) };
      return b.isQuote ? t("{days} ชนกับใบเสนอราคา {no} ({shop}) ที่จองพื้นที่ {ln} ไว้ถึง {until} — ยกเลิกใบเสนอราคาก่อน หรือเลือกช่วงอื่น", vars) : t("{days} ชนกับสัญญา {no} ({shop}) ที่ยังใช้พื้นที่ {ln} ถึง {until}", vars);
    }
    const pv = privateIn(existing, start, end).find((p) => (p.mask & mask) !== 0);
    if (pv) return t("พื้นที่ {ln} ยังเป็นพื้นที่ส่วนตัวของสัญญา {no} — แชร์พื้นที่ก่อน จึงจะเพิ่มสัญญาวันอื่นในช่วงเดียวกันได้", { ln: area.name, no: pv.booking.no });
    return null;
  };

  const save = () => {
    setSaving(true);
    window.setTimeout(() => {
      const blocked = blockedMessage();
      if (blocked) {
        setSaving(false);
        openDialog(<SaveBlockedDialog message={blocked} onClose={closeDialog} />, { w: 440 });
        return;
      }
      const L = (s: string) => ({ th: s, en: s });
      const c = createContract({
        areaId: area.id,
        kind: quote ? "quote" : "contract",
        start,
        end,
        days: partial ? days : [],
        shared,
        shop: customerId && prevCust && shop === d(prevCust.shop) ? prevCust.shop : L(shop.trim()),
        owner: customerId && prevCust && owner === d(prevCust.name) ? prevCust.name : L(owner.trim()),
        staff: staff.th,
        phone,
        email,
        idCard: taxId,
        type,
        rate: Number(rate) || area.rate,
        deposit: Number(deposit) || 0,
        customerId,
        prevId: prev?.id,
        address: address.trim() ? L(address.trim()) : undefined,
      });
      toast(quote ? t("บันทึกใบเสนอราคา {no} แล้ว", { no: c.no }) : t("บันทึกสัญญา {no} แล้ว", { no: c.no }), "success");
      onDone(c.id);
    }, 700);
  };

  const pickCustomer = (id: string) => {
    const c = customers.find((x) => x.id === id)!;
    setCustomerId(c.id);
    setType(c.type);
    setShop(d(c.shop));
    setOwner(d(c.name));
    setContact(d(c.name));
    setAddress(d(c.address));
    setPhone(c.phone);
    setEmail(c.email);
    setTaxId(c.idCard);
  };

  return (
    <div className="px-2 pb-6">
      <Stepper step={step} quote={quote} />
      {(intent.start || prev) && (
        <div className="mx-2 mb-2 flex items-center gap-2 rounded-[10px] border border-[#C7CBFF] bg-[#EEF0FF] px-3 py-2 text-[13px] text-[#3730A3]">
          <CalendarDays className="size-4 shrink-0" />
          {prev
            ? t("ต่อสัญญาจาก {no} · เริ่ม {date} · ช่วงและวันขายเท่าสัญญาเดิม", { no: prev.no, date: dmy(start) })
            : t("มาจากมุมมองวันที่ : {ln} · เริ่ม {date} · {days}", { ln: area.name, date: dmy(init.start), days: init.days.length ? dayText(maskOf(init.days)) : t("ทุกวัน") })}
        </div>
      )}

      {step === 0 ? (
        <div className="rounded-[14px] bg-gradient-to-br from-[#EEEEEE] to-white pb-3">
          <div className="mx-2 my-1.5 flex items-center gap-2 rounded-[14px] bg-gradient-to-br from-[#EEEEEE] to-white px-3.5 py-3">
            <UserRound className="size-[22px] text-black/85" />
            <span className="flex-1 text-[18px] font-bold">{t("1.ข้อมูลผู้เช่า")}</span>
            <span className="mr-1.5 text-[15px] font-semibold">{t("ผู้ทำสัญญา : {name}", { name: d(staff) })}</span>
            <RegistryPicker onPick={pickCustomer} />
          </div>

          <SectionTitle>{t("1.1 ประเภทผู้เช่า")}</SectionTitle>
          <div className="flex gap-6 px-6 py-1">
            {(["person", "company"] as const).map((v) => (
              <label key={v} className="flex cursor-pointer items-center gap-2 text-[14px]">
                <input type="radio" checked={type === v} onChange={() => setType(v)} className="size-4 accent-[#5D4037]" />
                {v === "person" ? t("บุคคลธรรมดา") : t("นิติบุคคล")}
              </label>
            ))}
            {customerId && <span className="ml-auto rounded-full bg-[#EFEBE9] px-2.5 py-0.5 text-[12.5px] font-semibold text-[#4E342E]">{t("ผู้เช่าในทะเบียน · {no}", { no: customers.find((c) => c.id === customerId)?.custNo ?? "" })}</span>}
          </div>

          <SectionTitle>{t("1.2 รายละเอียดผู้เช่า")}</SectionTitle>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 px-6">
            <Input label={t("ชื่อร้านค้า")} required value={shop} onChange={setShop} placeholder={t("ระบุชื่อร้านค้า")} />
            <Input label={t("ประเภทร้านค้า")} value={shopType} onChange={setShopType} placeholder={t("ระบุประเภทร้านค้า")} />
            <Input label={t("ชื่อผู้เช่า/บริษัท")} required value={owner} onChange={setOwner} placeholder={t("ระบุชื่อผู้เช่า/บริษัท")} />
            <Input label={t("ชื่อบุคคลติดต่อ")} value={contact} onChange={setContact} placeholder={t("ระบุชื่อบุคคลติดต่อ")} />
            <Input label={t("ที่อยู่ผู้เช่า")} value={address} onChange={setAddress} placeholder={t("ระบุที่อยู่ผู้เช่า")} />
            <Input label={t("เบอร์โทร")} required value={phone} onChange={(v) => setPhone(v.replace(/[^\d-]/g, ""))} placeholder={t("ระบุเบอร์โทร")} />
            <Input label={t("อีเมล")} value={email} onChange={setEmail} placeholder={t("ระบุอีเมล")} />
            <Input
              label={t("ID/TAX ID")}
              value={taxId}
              onChange={(v) => setTaxId(v.replace(/[^\d-]/g, ""))}
              placeholder={t("ระบุID/TAX ID")}
              trailing={
                <button type="button" onClick={() => setTaxId(Array.from({ length: 13 }, () => Math.floor(Math.random() * 10)).join(""))} className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#5D4037] hover:underline">
                  <Shuffle className="size-3.5" />
                  {t("สุ่ม TAX ID")}
                </button>
              }
            />
          </div>

          <SectionTitle>{t("1.3 ข้อมูลอื่นๆ")}</SectionTitle>
          <div className="space-y-3 px-6">
            <div>
              <FieldLabel>{t("วันที่เช่า/ทำการ")}</FieldLabel>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7].map((x) => {
                  const on = days.includes(x);
                  return (
                    <button key={x} type="button" onClick={() => setDays(on ? days.filter((y) => y !== x) : [...days, x].sort())} className={cn("h-9 rounded-[8px] border px-3 text-[13.5px] font-semibold transition", on ? "border-[#5D4037] bg-[#5D4037] text-white" : "border-slate-300 bg-white text-slate-500 hover:bg-slate-50")}>
                      {t(W_FULL[x])}
                    </button>
                  );
                })}
              </div>
              <div className="mt-1 text-[12.5px] text-slate-500">{days.length === 0 ? t("ยังไม่ได้เลือกวันขาย") : days.length === 7 ? t("ขายทุกวัน") : t("ขายเฉพาะ {days}", { days: dayText(mask) })}</div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Input label={t("เวลาเปิดเช่า/ทำการ")} value={open} onChange={setOpen} type="time" />
              <Input label={t("เวลาปิดเช่า/ทำการ")} value={close} onChange={setClose} type="time" />
              <Input label={t("ที่อยู่พื้นที่เช่า")} value={`${d(zone.name)} ${area.name}`} readOnly />
            </div>
          </div>

          <div className="mx-2 mt-5 flex items-center gap-2 rounded-[14px] bg-gradient-to-br from-[#EEEEEE] to-white px-3.5 py-3">
            <span className="flex-1 text-[18px] font-bold">{t("2.ข้อมูลการเช่า")}</span>
          </div>
          <SectionTitle>{t("2.1 ประเภทพื้นที่เช่า/รันนิ่งเอกสาร")}</SectionTitle>
          <div className="grid grid-cols-2 gap-4 px-6">
            <Input label={t("2.1 ประเภทพื้นที่เช่า")} value={shared ? t("พื้นที่แชร์") : t("ส่วนตัว")} readOnly />
            <Input label={t("รันนิ่งเอกสารสัญญา")} value={quote ? t("QT ปี พ.ศ. (ค่าเริ่มต้น)") : t("CT ปี พ.ศ. (ค่าเริ่มต้น)")} readOnly />
          </div>
          <SectionTitle>{t("2.2 ขนาดพื้นที่")}</SectionTitle>
          <div className="grid grid-cols-3 gap-4 px-6">
            <Input label={t("พื้นที่")} value={`${area.name} (${area.code})`} readOnly />
            <Input label={t("ล็อก / ห้อง")} value="1" readOnly />
            <Input label={t("ผลรวมพื้นที่เช่า")} value={`${area.sizeSqm} ${t("ตารางเมตร")}`} readOnly />
          </div>
          <SectionTitle>{t("2.3 ระยะเวลาการเช่า")}</SectionTitle>
          <div className="space-y-3 px-6">
            <div>
              <FieldLabel>{t("ประเภทการเช่า")}</FieldLabel>
              <div className="inline-flex rounded-[10px] border border-slate-300 bg-white p-0.5">
                {UNITS.map(([u, label]) => (
                  <button key={u} type="button" onClick={() => setUnit(u)} className={cn("h-9 rounded-[8px] px-4 text-[13.5px] font-semibold transition", unit === u ? "bg-[#5D4037] text-white" : "text-slate-600 hover:bg-slate-50")}>
                    {t(label)}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Input label={t("อายุสัญญา")} required value={String(count)} onChange={(v) => setCount(Number(v.replace(/\D/g, "").slice(0, 3)) || 0)} trailing={<span className="text-[13px] text-slate-500">{t(UNITS.find((x) => x[0] === unit)![2])}</span>} />
              <div className="relative">
                <FieldLabel>{t("วันที่เริ่มสัญญา")}</FieldLabel>
                <button type="button" onClick={() => setPick(!pick)} className={cn("flex h-11 w-full items-center rounded-[8px] border bg-white px-3 text-left text-[14.5px]", pick ? "border-[#5D4037]" : "border-slate-300")}>
                  <span className="flex-1">{dmy(start)}</span>
                  <CalendarDays className="size-4 text-[#5D4037]" />
                </button>
                {pick && (
                  <div className="absolute inset-x-0 top-full z-20 shadow-xl">
                    <MiniCalendar
                      className="mt-1"
                      month={start}
                      start={start}
                      end={end}
                      today={today}
                      enabled={() => true}
                      onPick={(x) => {
                        setStart(x);
                        setPick(false);
                      }}
                      colors={{ accent: "#5D4037", range: "#EFEBE9" }}
                    />
                  </div>
                )}
              </div>
              <Input label={t("วันที่หมดสัญญา")} value={dmy(end)} readOnly />
            </div>
            <label className="flex w-fit cursor-pointer items-center gap-2 text-[13.5px]">
              <input type="checkbox" checked={monthEnd} onChange={(e) => setMonthEnd(e.target.checked)} className="size-4 accent-[#5D4037]" />
              {t("สิ้นสุดวันสุดท้ายของเดือน")}
            </label>
            {overlapping.length > 0 && <AreaUse list={overlapping} />}
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 px-6">
            {error && <span className="mr-auto text-[13.5px] font-semibold text-red-600">{error}</span>}
            <button type="button" onClick={next} className="h-11 rounded-[10px] bg-[#5D4037] px-6 text-[15px] font-bold text-white hover:brightness-110">
              {t("ดำเนินการต่อ")}
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-[14px] bg-gradient-to-br from-[#EEEEEE] to-white px-2 pb-4">
          <div className="mx-0 my-1.5 flex items-center gap-2 rounded-[14px] px-3.5 py-3">
            <span className="flex-1 text-[18px] font-bold">{t("3.ค่าบริการ")}</span>
            <span className="text-[13.5px] text-slate-600">
              {shop} · {area.name} · {dmy(start)} – {dmy(end)}
            </span>
          </div>
          <div className="space-y-4 px-4">
            <Table
              head={[t("ลำดับ"), t("รายการ"), t("ความถี่"), t("วันเริ่มต้น"), t("ราคา/หน่วย"), t("ยอด(บาท)"), t("ประเภทVAT"), t("ประเภทWHT")]}
              cols="60px 1.4fr 1fr 1fr 1fr 1fr 1fr 1fr"
              right={[4, 5]}
              rows={rows.map((r, i) => [i + 1, d(r.label), d(r.freq), dmy(r.start), r.key === "rent" ? <input key="r" value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d.]/g, ""))} className="h-8 w-full rounded-[6px] border border-slate-300 px-2 text-right tabular-nums outline-none focus:border-[#5D4037]" /> : money(r.unitPrice), r.amount ? money(r.amount) : t("ตามหน่วยใช้"), d(r.vat), d(r.wht)])}
            />
            <div className="grid grid-cols-3 gap-4">
              <Input label={quote ? t("เงินมัดจำ") : t("เงินประกัน")} value={deposit} onChange={(v) => setDeposit(v.replace(/[^\d.]/g, ""))} trailing={<span className="text-[13px] text-slate-500">{t("บาท")}</span>} />
              <Input label={t("ค่าปรับ เกินกำหนดชำระ/วัน")} value="20" readOnly trailing={<span className="text-[13px] text-slate-500">{t("บาท")}</span>} />
              <Input label={t("ประเภทพื้นที่เช่า")} value={shared ? t("พื้นที่แชร์") : t("ส่วนตัว")} readOnly />
            </div>
            <div>
              <div className="mb-1.5 text-[14px] font-bold">{t("ตารางสรุปค่าบริการ")}</div>
              <Table head={[t("งวด"), t("ช่วงเวลา"), t("วันที่ชำระ"), t("ยอด(บาท)")]} cols="80px 2fr 1fr 1fr" right={[3]} rows={plan.map((p) => [p.no, `${dmy(p.from)} – ${dmy(p.to)}`, dmy(p.due), money(p.amount)])} />
            </div>
          </div>
          <div className="mt-6 flex items-center justify-between gap-3 px-4">
            <button type="button" disabled={saving} onClick={() => setStep(0)} className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-slate-300 bg-white px-5 text-[15px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              <ArrowLeft className="size-4" />
              {t("ย้อนกลับ")}
            </button>
            <button type="button" disabled={saving} onClick={save} className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#2E7D32] px-6 text-[15px] font-bold text-white hover:brightness-110 disabled:opacity-80">
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              {saving ? t("กำลังดำเนินการ...") : t("เสร็จสิ้น")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Stepper({ step, quote }: { step: number; quote: boolean }) {
  const { t } = useAdmin();
  const items = [t("ข้อมูลผู้เช่า / การเช่า"), t("ค่าบริการ"), quote ? t("ใบเสนอราคา") : t("สัญญาเช่า")];
  return (
    <div className="mx-2 mb-2 flex items-center gap-2 py-1">
      {items.map((label, i) => (
        <div key={label} className="flex items-center gap-2">
          {i > 0 && <span className={cn("h-0.5 w-10 rounded", i <= step ? "bg-[#5D4037]" : "bg-slate-300")} />}
          <span className={cn("grid size-7 place-items-center rounded-full text-[13px] font-bold", i < step ? "bg-[#5D4037] text-white" : i === step ? "bg-[#5D4037] text-white ring-4 ring-[#5D4037]/20" : "bg-slate-200 text-slate-500")}>{i < step ? <Check className="size-4" /> : i + 1}</span>
          <span className={cn("text-[14px] font-semibold", i === step ? "text-black" : "text-slate-500")}>{label}</span>
        </div>
      ))}
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <div className="px-5 pb-1.5 pt-4 text-[15px] font-bold text-black/85">{children}</div>;
}

function FieldLabel({ children, required }: { children: ReactNode; required?: boolean }) {
  return (
    <div className="mb-1 text-[13px] font-semibold text-black/70">
      {children}
      {required && <span className="text-red-600"> *</span>}
    </div>
  );
}

function Input({ label, value, onChange, placeholder, required, readOnly, trailing, type = "text" }: { label: string; value: string; onChange?: (v: string) => void; placeholder?: string; required?: boolean; readOnly?: boolean; trailing?: ReactNode; type?: string }) {
  return (
    <label className="block">
      <FieldLabel required={required}>{label}</FieldLabel>
      <span className={cn("flex h-11 items-center gap-2 rounded-[8px] border px-3", readOnly ? "border-slate-200 bg-[#F5F5F5]" : "border-slate-300 bg-white focus-within:border-[#5D4037]")}>
        <input type={type} value={value} readOnly={readOnly} onChange={(e) => onChange?.(e.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-[14.5px] outline-none placeholder:text-slate-400" />
        {trailing}
      </span>
    </label>
  );
}

/** สัญญาที่ใช้พื้นที่เดียวกันในช่วงนี้ (ให้เห็นก่อนกดบันทึก) */
function AreaUse({ list }: { list: Booking[] }) {
  const { t, d } = useAdmin();
  const idx = useDemoIndex();
  return (
    <div className="rounded-[10px] border border-[#E9ECE6] bg-white p-3 text-[13px]">
      <div className="mb-1.5 font-semibold text-slate-700">{t("สัญญาที่ใช้พื้นที่นี้ในช่วงเดียวกัน")}</div>
      {list.map((b) => {
        const who = idx.customerById.get(b.customerId);
        return (
          <div key={b.contractId} className="flex items-center gap-2 py-0.5 text-slate-600">
            <span className="font-semibold text-slate-800">{b.no}</span>
            <span>{who ? d(who.shop) : "-"}</span>
            <span className="text-slate-400">·</span>
            <span>
              {dmy(b.start)} – {dmy(b.end)}
            </span>
            <span className="text-slate-400">·</span>
            <span>{b.days.length && b.days.length < 7 ? daysShown(maskOf(b.days)).map((x) => t(W_SHORT[x])).join(" ") : t("ทุกวัน")}</span>
            {b.shared && <span className="rounded-full bg-[#E8EAFF] px-1.5 text-[11.5px] font-semibold text-[#3730A3]">{t("แชร์")}</span>}
          </div>
        );
      })}
    </div>
  );
}

/** ค้นจากทะเบียน — เลือกผู้เช่าเดิมมาเติมฟอร์ม */
function RegistryPicker({ onPick }: { onPick: (customerId: string) => void }) {
  const { t, d } = useAdmin();
  const customers = useDemoStore((s) => s.customers);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  const list = customers.filter((c) => `${d(c.shop)} ${d(c.name)} ${c.custNo}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 40);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)} title={t("ค้นจากทะเบียน")} className="grid size-10 place-items-center rounded-full bg-[#4E342E] text-white hover:brightness-110">
        <Search className="size-5" />
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-30 w-[360px] overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-[0_14px_36px_rgba(0,0,0,0.16)]">
          <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
            <span className="flex-1 text-[14px] font-bold">{t("เลือกรายชื่อจากทะเบียน")}</span>
            <ChevronDown className="size-4 text-slate-400" />
          </div>
          <div className="p-2">
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ค้นหาชื่อร้าน / ชื่อผู้เช่า / รหัสสมาชิก")} className="h-9 w-full rounded-[8px] border border-slate-300 px-3 text-[13.5px] outline-none focus:border-[#5D4037]" />
          </div>
          <div className="thin-scroll max-h-[280px] overflow-y-auto pb-1">
            {list.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  onPick(c.id);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#EFEBE9]"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-semibold">{d(c.shop)}</span>
                  <span className="block truncate text-[12px] text-slate-500">
                    {d(c.name)} · {c.phone}
                  </span>
                </span>
                <span className="text-[12px] text-slate-400">{c.custNo}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** บันทึกสัญญาไม่ได้ (contract_save_guard.dart) */
function SaveBlockedDialog({ message, onClose }: { message: string; onClose: () => void }) {
  const { t } = useAdmin();
  return (
    <div className="flex flex-col" style={{ background: TT.card, color: TT.fg }}>
      <PrintHeader title={t("บันทึกสัญญาไม่ได้")} subtitle={t("พื้นที่ซ้อนกับสัญญาที่ยังใช้อยู่")} onClose={onClose} />
      <div className="h-px" style={{ background: TT.border }} />
      <div className="px-6 py-5">
        <Notice text={message} />
      </div>
      <DialogFooter>
        <span className="flex-1" />
        <OutlineButton label={t("ปิด")} onClick={onClose} />
      </DialogFooter>
    </div>
  );
}
