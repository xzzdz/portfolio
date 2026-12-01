"use client";

// แท็บ "ข้อมูลการเช่า" ของหน้าสัญญา (PeopleChao/Rental_Information.dart)
//   รูปผู้เช่า/ร้าน/แผนผัง · 1.ข้อมูลผู้เช่า · 2.พื้นที่เช่า · 3.ข้อมูลสัญญา/เสนอราคา
//   แท็บย่อย : เอกสาร (พิมพ์สัญญา/แนบท้าย/ใบเสนอราคา) · ค่าเช่า-ค่าบริการต่างๆ · ประวัติ (รวมประวัติการพิมพ์)

import { FileUp, History, ImageUp, ListChecks, NotebookText, Printer, RefreshCw, Search, X, type LucideIcon } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { money } from "@/lib/format";
import type { Contract } from "../../../data/types";
import { useDemoStore } from "../../../store";
import { useDemoIndex } from "../../../useIndex";
import { useAdmin } from "../../AdminContext";
import { ContractPrintDialog, DOC_NAME, usePrintRuns, type PrintDoc } from "./ContractPrint";
import { dmy, looseTerm, useContract, useStaffName } from "./common";
import { schedule, serviceRows } from "./services";

const W_TH = ["", "วันจันทร์", "วันอังคาร", "วันพุธ", "วันพฤหัสบดี", "วันศุกร์", "วันเสาร์", "วันอาทิตย์"];
/** หัวตารางแบบเดิมของระบบ (TiTile_Colors) */
export const HEAD_BG = "#D9D9B7";

export function RentalInfo({ contract: c, past }: { contract: Contract; past: boolean }) {
  const { t, d } = useAdmin();
  const idx = useDemoIndex();
  const { all } = useContract(c.id);
  const [sub, setSub] = useState(1);
  const cust = idx.customerById.get(c.customerId)!;
  const areas = c.areaIds.map((id) => idx.areaById.get(id)!);
  const area = areas[0];
  const zone = idx.zoneById.get(area.zoneId)!;
  const isContract = c.kind === "contract";
  const [unit, count] = looseTerm(c.start, c.end);
  const unitText = unit === "day" ? t("วัน") : unit === "month" ? t("เดือน") : t("ปี");
  const sqm = areas.reduce((s, a) => s + a.sizeSqm, 0);
  // สัญญาแรกของสายต่อสัญญา
  let root = c;
  for (let i = 0; i < 20 && root.prevId; i++) root = all.find((x) => x.id === root.prevId) ?? root;
  const days = c.days?.length && c.days.length < 7 ? c.days : [1, 2, 3, 4, 5, 6, 7];

  return (
    <div className="mx-2 mt-2 rounded-[10px] bg-white p-0.5">
      <div className="rounded-t-[6px] bg-white">
        <div className="thin-scroll flex gap-4 overflow-x-auto p-2">
          {["รูปผู้เช่า", "รูปร้านค้า", "รูปแผนผัง"].map((title) => (
            <PhotoCard key={title} title={t(title)} />
          ))}
        </div>

        <Section title={t("1.ข้อมูลผู้เช่า")}>
          <Row label={t("ประเภท")}>{cust.type === "company" ? t("นิติบุคคล") : t("บุคคลธรรมดา")}</Row>
          <Row label={t("รหัสทะเบียนผู้เช่า")}>{cust.custNo}</Row>
          <Row label={t("ชื่อร้านค้า")}>{d(cust.shop)}</Row>
          <Row label={t("ประเภทร้าน")}>{area.term === "daily" ? t("แผงรายวัน") : t("ร้านค้าทั่วไป")}</Row>
          <Row label={t("ชื่อผู้เช่า/บริษัท")}>{d(cust.name)}</Row>
          <Row label={t("ชื่อผู้ติดต่อ")}>{d(cust.name)}</Row>
          <Row label={t("ที่อยู่")}>{d(cust.address)}</Row>
          <Row label={t("เบอร์โทร")}>{cust.phone}</Row>
          <Row label={t("อีเมล")}>{cust.email}</Row>
          <Row label={t("เลขที่อ้างอิง")}>{cust.idCard}</Row>
          <Row label={t("วันที่เช่า/ทำการ")} wide>
            <span className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((x) => (
                <span key={x} className={cn("rounded-[6px] border px-2 py-0.5 text-[12.5px] font-semibold", days.includes(x) ? "border-[#388E3C] bg-[#E8F5E9] text-[#1B5E20]" : "border-slate-200 text-slate-400 line-through")}>
                  {t(W_TH[x])}
                </span>
              ))}
            </span>
          </Row>
        </Section>

        <Section title={t("2.พื้นที่เช่า")}>
          <Row label={t("ประเภทพื้นที่เช่า")}>
            {c.shared ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#3F51B5]">
                <span className="size-2 rounded-full bg-[#3F51B5]" />
                {t("พื้นที่แชร์")}
              </span>
            ) : (
              t("ส่วนตัว")
            )}
          </Row>
          <Row label={t("รหัสพื้นที่เช่า")}>{areas.map((a) => a.code).join(", ")}</Row>
          <Row label={t("ชื่อพื้นที่เช่า")}>{areas.map((a) => a.name).join(", ")}</Row>
          <Row label={t("โซนพื้นที่เช่า")}>{d(zone.name)}</Row>
          <Row label={t("ขนาดพื้นที่/ล็อค")}>{t("{n} ตร.ม.", { n: area.sizeSqm })}</Row>
          <Row label={t("จำนวน (ล็อค/ห้อง)")}>{areas.length}</Row>
          <Row label={t("ผลรวมขนาดพื้นที่(ตร.ม.)")}>{sqm}</Row>
        </Section>

        <Section title={t("3.ข้อมูลสัญญา/เสนอราคา")}>
          <Row label={t("วันที่ทำ(สัญญา/เสนอราคา)")}>{dmy(c.start)}</Row>
          <Row label={t("วันเริ่มสัญญา/เสนอราคา")}>{dmy(c.start)}</Row>
          <Row label={t("วันสิ้นสุดสัญญา/เสนอราคา")}>{dmy(c.end)}</Row>
          <Row label={t("ระยะเวลาการเช่า")}>
            {count} {unitText}
          </Row>
          <Row label={t("หมายเหตุ")}>{c.cancelNote ? d(c.cancelNote) : "-"}</Row>
          <Row label={t("เงินประกันครั้งแรก")}>{money(root.deposit)}</Row>
          <Row label={t("เงินประกันทั้งหมด(รวมvat)")}>{money(c.deposit)}</Row>
          <Row label={t("เลขที่สัญญาเดิม/ครั้งแรก")}>{root.id === c.id ? "-" : root.no}</Row>
        </Section>
      </div>

      <div className="flex justify-center gap-1 bg-white pt-2">
        <SubTab icon={NotebookText} label={t("เอกสาร")} on={sub === 1} onClick={() => setSub(1)} />
        <SubTab icon={ListChecks} label={t("ค่าเช่า-ค่าบริการต่างๆ")} on={sub === 2} onClick={() => setSub(2)} wide />
        <SubTab icon={History} label={t("ประวัติ")} on={sub === 3} onClick={() => setSub(3)} />
      </div>
      <div className="border-t-2 border-[#424242]">
        {sub === 1 && <Documents contract={c} past={past} isContract={isContract} />}
        {sub === 2 && <Services contract={c} />}
        {sub === 3 && <HistoryList contract={c} />}
      </div>
    </div>
  );
}

function PhotoCard({ title }: { title: string }) {
  const { t } = useAdmin();
  const [src, setSrc] = useState<string>();
  return (
    <label className="flex shrink-0 cursor-pointer flex-col items-center">
      <span className="grid h-[150px] w-[250px] place-items-center overflow-hidden rounded-[16px] bg-[#EEEEEE] shadow-[0_4px_8px_rgba(0,0,0,0.08)]" style={src ? { background: `center/cover url(${src})` } : undefined}>
        {!src && (
          <span className="text-center text-[#9E9E9E]">
            <ImageUp className="mx-auto size-11" />
            <span className="mt-1.5 block text-[13px] font-bold">{t("ยังไม่ได้เลือกรูป")}</span>
            <span className="block whitespace-pre-line text-[11px] leading-tight">{t("รองรับ JPG / PNG\nขนาดไม่เกิน 10MB")}</span>
          </span>
        )}
      </span>
      <span className="mt-2 text-[14px] font-bold text-black/85">{title}</span>
      <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => e.target.files?.[0] && setSrc(URL.createObjectURL(e.target.files[0]))} />
    </label>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="px-2 pb-3">
      <div className="p-2 text-[15px] font-bold text-black">{title}</div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 px-2">{children}</div>
    </div>
  );
}

function Row({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2", wide && "col-span-2")}>
      <span className="w-[176px] shrink-0 text-[13px] font-semibold leading-tight text-black/75">{label}</span>
      <span className="flex min-h-[42px] min-w-0 flex-1 items-center rounded-[6px] border border-[#BDBDBD] bg-white px-3 py-1.5 text-[14px] text-black">{children}</span>
    </div>
  );
}

function SubTab({ icon: Icon, label, on, onClick, wide }: { icon: LucideIcon; label: string; on: boolean; onClick: () => void; wide?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cn("mx-1 flex items-center justify-center gap-2 rounded-t-[6px] px-2 py-1.5 text-[14px] font-bold", wide ? "min-w-[200px]" : "w-[140px]")} style={{ background: on ? "#424242" : "#9E9E9E", color: on ? "#fff" : "#000" }}>
      <Icon className="size-5" />
      {label}
    </button>
  );
}

// ─────────────────────────── 4.เอกสาร ───────────────────────────

function Documents({ contract: c, past, isContract }: { contract: Contract; past: boolean; isContract: boolean }) {
  const { t } = useAdmin();
  const [idFile, setIdFile] = useState<string>();
  return (
    <div className="p-3">
      <div className="mb-2 text-[15px] font-bold text-black">{t("4.เอกสาร/ค่าเช่า-ค่าบริการ")}</div>
      <div className="overflow-hidden rounded-[10px] border border-slate-200">
        <div className="grid grid-cols-[260px_1fr_auto] items-center gap-3 px-4 py-2 text-[13px] font-bold" style={{ background: HEAD_BG }}>
          <span>{t("ประเภทเอกสารสัญญา")}</span>
          <span>{t("สถานะ")}</span>
          <span />
        </div>
        <DocRow label={t("สำเนาบัตรประชาชนผู้เช่า")} status={idFile ? <span className="font-semibold text-[#2E7D32]">{t("พบเอกสาร")} · {idFile}</span> : <span className="text-slate-400">{t("ไม่พบเอกสาร")}</span>}>
          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#64B5F6] px-3 text-[13px] font-semibold text-white hover:brightness-105">
            <FileUp className="size-4" />
            {t("อัพโหลดไฟล์ ( jpeg,png,jpg )")}
            <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => e.target.files?.[0] && setIdFile(e.target.files[0].name)} />
          </label>
        </DocRow>
        {isContract ? (
          <>
            <PrintRow contract={c} doc="contract" label={t("เอกสารสัญญาเช่า(ต้นฉบับ)")} color="#FFB74D" disabled={past} />
            <PrintRow contract={c} doc="attachment" label={t("เอกสารแนบท้ายสัญญา")} color="#FFB74D" disabled={past} />
            <PrintRow contract={c} doc="rentDetail" label={t("เอกสารแนบท้าย รายละเอียดค่าเช่า")} color="#90A4AE" disabled={past} />
          </>
        ) : (
          <PrintRow contract={c} doc="quotation" label={t("ใบเสนอราคา")} color="#FFB74D" />
        )}
      </div>
    </div>
  );
}

function DocRow({ label, status, children }: { label: string; status: ReactNode; children?: ReactNode }) {
  return (
    <div className="grid grid-cols-[260px_1fr_auto] items-center gap-3 border-t border-slate-200 px-4 py-2.5 text-[14px]">
      <span className="font-semibold text-black/85">{label}</span>
      <span className="min-w-0 truncate text-[13px]">{status}</span>
      <span className="flex items-center gap-2">{children}</span>
    </div>
  );
}

function PrintRow({ contract: c, doc, label, color, disabled }: { contract: Contract; doc: PrintDoc; label: string; color: string; disabled?: boolean }) {
  const { t, d, openModal } = useAdmin();
  const runs = usePrintRuns(c.id, doc);
  return (
    <DocRow
      label={label}
      status={
        <span className="text-slate-600">
          {doc === "quotation" ? (
            d(DOC_NAME[doc])
          ) : (
            <span className="inline-flex items-center gap-1">
              <Printer className="size-3.5" />
              {t("พิมพ์แล้ว : {n} ครั้ง", { n: runs.count })}
            </span>
          )}
          {runs.last && <span className="text-slate-400"> · {t("ล่าสุด {at}", { at: `${dmy(runs.last.at.slice(0, 10))} ${runs.last.at.slice(11, 16)}` })}</span>}
        </span>
      }
    >
      <button type="button" disabled={disabled} onClick={() => openModal(<ContractPrintDialog contractId={c.id} doc={doc} />, { w: 500 })} className="inline-flex h-9 items-center gap-1.5 rounded-[8px] px-4 text-[13.5px] font-bold text-black transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40" style={{ background: color }}>
        <Printer className="size-4" />
        {t("พิมพ์")}
      </button>
    </DocRow>
  );
}

// ─────────────────────────── ค่าเช่า-ค่าบริการต่างๆ ───────────────────────────

function Services({ contract: c }: { contract: Contract }) {
  const { t, d } = useAdmin();
  const idx = useDemoIndex();
  const area = idx.areaById.get(c.areaIds[0])!;
  const rows = serviceRows(c, area);
  const plan = schedule(c, rows, 12);
  return (
    <div className="space-y-4 p-3">
      <Table
        head={[t("ลำดับ"), t("ค่าบริการ"), t("ความถี่"), t("วันเริ่มต้น"), t("ราคา/หน่วย"), t("ยอด(บาท)"), t("ประเภทVAT"), t("ประเภทWHT")]}
        cols="60px 1.4fr 1fr 1fr 1fr 1fr 1fr 1fr"
        right={[4, 5]}
        rows={rows.map((r, i) => [i + 1, d(r.label), d(r.freq), dmy(r.start), money(r.unitPrice), r.amount ? money(r.amount) : t("ตามหน่วยใช้"), d(r.vat), d(r.wht)])}
      />
      <div>
        <div className="mb-1.5 text-[14px] font-bold">{t("ตารางสรุปค่าบริการ")}</div>
        <Table head={[t("งวด"), t("ช่วงเวลา"), t("วันที่ชำระ"), t("ยอด(บาท)")]} cols="80px 2fr 1fr 1fr" right={[3]} rows={plan.map((p) => [p.no, `${dmy(p.from)} – ${dmy(p.to)}`, dmy(p.due), money(p.amount)])} />
      </div>
    </div>
  );
}

export function Table({ head, rows, cols, right = [], empty }: { head: ReactNode[]; rows: ReactNode[][]; cols: string; right?: number[]; empty?: string }) {
  const { t } = useAdmin();
  return (
    <div className="overflow-hidden rounded-[10px] border border-slate-200 bg-white">
      <div className="grid gap-2 px-3 py-2 text-[13px] font-bold text-black" style={{ gridTemplateColumns: cols, background: HEAD_BG }}>
        {head.map((h, i) => (
          <span key={i} className={cn("truncate", right.includes(i) && "text-right")}>
            {h}
          </span>
        ))}
      </div>
      {rows.length === 0 && <div className="py-8 text-center text-[13px] text-slate-400">{empty ?? t("ไม่พบข้อมูล")}</div>}
      {rows.map((r, ri) => (
        <div key={ri} className="grid items-center gap-2 border-t border-slate-100 px-3 py-2 text-[13.5px] odd:bg-white even:bg-[#FAFAF6]" style={{ gridTemplateColumns: cols }}>
          {r.map((cell, i) => (
            <span key={i} className={cn("min-w-0 truncate", right.includes(i) && "text-right tabular-nums")}>
              {cell}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────── ประวัติ (c_syslog + contract_print_log) ───────────────────────────

type LogRow = { key: string; print: boolean; text: string; user: string; at: string };

function HistoryList({ contract: c }: { contract: Contract }) {
  const { t, d, lang, staff } = useAdmin();
  const who = useStaffName();
  const printLogs = useDemoStore((s) => s.printLogs);
  const activity = useDemoStore((s) => s.activity);
  const [q, setQ] = useState("");
  const [spin, setSpin] = useState(0);
  const rows = useMemo<LogRow[]>(() => {
    const prints = printLogs
      .filter((l) => l.contractId === c.id)
      .map((l) => ({ key: l.id, print: true, text: `${t("พิมพ์{doc}", { doc: d(l.doc) })} · ${t("ผู้ให้เช่า: {n}", { n: l.lessor })} · ${t("พยาน 1: {n}", { n: l.witness1 })} · ${t("พยาน 2: {n}", { n: l.witness2 })}`, user: l.by, at: l.at }));
    const acts = activity.filter((a) => a.text.th.includes(c.no)).map((a) => ({ key: a.id, print: false, text: d(a.text), user: a.actor, at: a.at }));
    const made = { key: "made", print: false, text: c.kind === "contract" ? t("บันทึกสัญญาเช่า {no}", { no: c.no }) : t("บันทึกใบเสนอราคา {no}", { no: c.no }), user: staff.th, at: `${c.start}T09:12:00` };
    const all = [...prints, ...acts, ...(acts.some((a) => a.text.includes(t("ทำสัญญา")) || a.text.includes(t("เสนอราคา"))) ? [] : [made])];
    return all.sort((a, b) => (a.at < b.at ? 1 : -1));
  }, [printLogs, activity, c, t, d, staff]);
  const shown = q.trim() ? rows.filter((r) => `${r.text} ${r.user} ${r.at}`.toLowerCase().includes(q.trim().toLowerCase())) : rows;

  return (
    <div className="m-3 flex h-[420px] flex-col rounded-[10px] bg-white">
      <div className="flex items-center gap-2 px-3.5 pb-2 pt-2.5">
        <History className="size-5" />
        <span className="flex-1 text-[14px] font-bold">{t("ประวัติการทำรายการ")}</span>
        <button type="button" onClick={() => setSpin(spin + 1)} title={t("รีเฟรชประวัติ")} className="grid size-9 place-items-center rounded-full hover:bg-slate-100">
          <RefreshCw key={spin} className="size-[18px] animate-[spin_500ms_ease-out_1]" />
        </button>
      </div>
      <div className="flex gap-4 px-3">
        <span className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-slate-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ค้นหา รายการ, ผู้ทำรายการ, วันที่")} className="h-[42px] w-full rounded-[10px] border border-slate-300 bg-white/80 pl-10 pr-9 text-[14px] outline-none focus:border-slate-500" />
          {q && (
            <button type="button" onClick={() => setQ("")} title={t("ล้างคำค้นหา")} className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full hover:bg-slate-100">
              <X className="size-4" />
            </button>
          )}
        </span>
      </div>
      <div className="thin-scroll m-3 min-h-0 flex-1 overflow-y-auto rounded-[10px] border border-slate-300 bg-white/70 p-2.5">
        {rows.length === 0 ? (
          <div className="grid h-full place-items-center text-[13px] text-slate-400">{t("ยังไม่มีประวัติการทำรายการ")}</div>
        ) : shown.length === 0 ? (
          <div className="grid h-full place-items-center text-[13px] text-slate-400">{t("ไม่พบรายการที่ค้นหา")}</div>
        ) : (
          shown.map((r, i) => (
            <div key={r.key} className={cn("flex gap-3 px-2 py-2", i > 0 && "border-t border-slate-200")}>
              {r.print ? <Printer className="mt-0.5 size-5 shrink-0 text-slate-600" /> : <ListChecks className="mt-0.5 size-5 shrink-0 text-slate-600" />}
              <div className="min-w-0">
                <div className="line-clamp-2 text-[13.5px] font-semibold">{r.text}</div>
                <div className="truncate text-[12.5px] text-slate-400">
                  • {who(r.user, lang)} • {r.at.slice(0, 10)} {r.at.slice(11, 19)}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
