// รายการค่าเช่า-ค่าบริการของสัญญา (3.ค่าบริการ ในหน้าทำสัญญา / แท็บค่าเช่า-ค่าบริการต่างๆ / เอกสารแนบท้าย)

import { addDays, addMonths, daysBetween, isoWeekday } from "@/lib/format";
import type { L } from "@/lib/i18n";
import { COMMON_FEE, ELECTRIC_PRICE, WATER_PRICE } from "../../../data/seed";
import type { Area } from "../../../data/types";

export type ServiceRow = {
  key: "rent" | "common" | "water" | "electric";
  label: L;
  /** ความถี่ : รายเดือน / รายวัน / ตามหน่วยใช้จริง */
  freq: L;
  unitPrice: number;
  /** ยอดต่องวด (ตามหน่วย = 0) */
  amount: number;
  start: string;
  vat: L;
  wht: L;
};

const NO_VAT: L = { th: "ไม่มี VAT", en: "No VAT" };
const NO_WHT: L = { th: "ไม่หัก ณ ที่จ่าย", en: "No WHT" };

export function serviceRows(c: { rate: number; term: "monthly" | "daily"; start: string }, area: Area): ServiceRow[] {
  const daily = c.term === "daily";
  const rows: ServiceRow[] = [
    { key: "rent", label: daily ? { th: "ค่าแผงรายวัน", en: "Daily stall fee" } : { th: "ค่าเช่าพื้นที่", en: "Area rent" }, freq: daily ? { th: "รายวัน", en: "Daily" } : { th: "รายเดือน", en: "Monthly" }, unitPrice: c.rate, amount: c.rate, start: c.start, vat: NO_VAT, wht: NO_WHT },
  ];
  if (!daily) rows.push({ key: "common", label: { th: "ค่าบริการส่วนกลาง", en: "Common area fee" }, freq: { th: "รายเดือน", en: "Monthly" }, unitPrice: COMMON_FEE, amount: COMMON_FEE, start: c.start, vat: NO_VAT, wht: NO_WHT });
  if (area.hasWater) rows.push({ key: "water", label: { th: "ค่าน้ำประปา", en: "Water" }, freq: { th: "ตามหน่วยมิเตอร์", en: "Metered" }, unitPrice: WATER_PRICE, amount: 0, start: c.start, vat: NO_VAT, wht: NO_WHT });
  if (area.hasElectric) rows.push({ key: "electric", label: { th: "ค่าไฟฟ้า", en: "Electricity" }, freq: { th: "ตามหน่วยมิเตอร์", en: "Metered" }, unitPrice: ELECTRIC_PRICE, amount: 0, start: c.start, vat: NO_VAT, wht: NO_WHT });
  return rows;
}

/** งวดชำระ (ตารางสรุปค่าบริการ) — รายเดือน = ทุกวันที่เริ่มของเดือน / รายวัน = รวมเป็นงวดเดียวต่อเดือน */
export function schedule(c: { rate: number; term: "monthly" | "daily"; start: string; end: string; days?: number[] }, rows: ServiceRow[], max = 12) {
  const fixed = rows.reduce((s, r) => s + r.amount, 0);
  const out: { no: number; due: string; from: string; to: string; amount: number }[] = [];
  if (c.term === "daily") {
    let from = c.start;
    for (let i = 0; i < max && from <= c.end; i++) {
      const next = addMonths(from.slice(0, 8) + "01", 1);
      const to = addDays(next, -1) < c.end ? addDays(next, -1) : c.end;
      const sell = sellDays(from, to, c.days);
      out.push({ no: i + 1, due: from, from, to, amount: sell * c.rate });
      from = next;
    }
    return out;
  }
  let from = c.start;
  for (let i = 0; i < max && from <= c.end; i++) {
    const next = addMonths(c.start, i + 1);
    out.push({ no: i + 1, due: from, from, to: addDays(next, -1), amount: fixed });
    from = next;
  }
  return out;
}

/** จำนวนวันขายในช่วง (วันขายว่าง = ทุกวัน) */
export function sellDays(from: string, to: string, days?: number[]) {
  const n = daysBetween(from, to) + 1;
  if (!days?.length || days.length >= 7) return n;
  let count = 0;
  for (let i = 0; i < n; i++) {
    if (days.includes(isoWeekday(addDays(from, i)))) count++;
  }
  return count;
}
