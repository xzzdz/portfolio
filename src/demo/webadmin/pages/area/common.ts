// ของใช้ร่วมของหน้าสัญญา / ฟอร์มสัญญา / หน้าต่างพิมพ์

import { daysBetween, parseISODate } from "@/lib/format";
import type { Contract } from "../../../data/types";
import { termEnd, termOf, type RentUnit } from "../../../sharedSpace";
import { useDemoStore } from "../../../store";

/** dd-MM-yyyy (ค.ศ.) แบบเดียวกับระบบจริง */
export const dmy = (iso: string) => {
  const d = parseISODate(iso);
  return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
};
export const dmyhm = (iso: string) => `${dmy(iso.slice(0, 10))} ${iso.slice(11, 16)}`;

export const findContract = (s: { contracts: Contract[]; pastContracts: Contract[] }, id: string) => s.contracts.find((c) => c.id === id) ?? s.pastContracts.find((c) => c.id === id);

/** สัญญาจากทั้งสัญญาปัจจุบันและประวัติ (past = ปิดไปแล้ว) */
export function useContract(contractId: string) {
  const contracts = useDemoStore((s) => s.contracts);
  const pastContracts = useDemoStore((s) => s.pastContracts);
  const current = contracts.find((c) => c.id === contractId);
  return { contract: current ?? pastContracts.find((c) => c.id === contractId), past: !current, all: [...contracts, ...pastContracts] };
}

/** ช่วงสัญญา → ประเภท + อายุสัญญา (คลาดได้ 1 วัน : สัญญาเดิมหลายใบนับวันสิ้นสุดแบบรวมวันครบรอบ) */
export function looseTerm(start: string, end: string): [RentUnit, number] {
  const near = (a: string) => Math.abs(daysBetween(a, end)) <= 1;
  for (let n = 1; n <= 10; n++) if (near(termEnd(start, "year", n))) return ["year", n];
  for (let n = 1; n <= 120; n++) if (near(termEnd(start, "month", n))) return ["month", n];
  return termOf(start, end);
}

/** ชื่อพนักงานที่เก็บเป็นภาษาไทย (log / ใบเสร็จ) → ชื่อตามภาษาที่เลือก */
export function useStaffName() {
  const staff = useDemoStore((s) => s.staff);
  return (th: string, lang: "th" | "en") => (lang === "th" ? th : (staff.find((s) => s.name.th === th)?.name.en ?? th));
}
