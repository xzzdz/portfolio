"use client";

// ข้อความที่ประกอบจากข้อมูลสัญญา — ใช้ร่วมกันทั้งตาราง แผงรายละเอียด และหน้าต่าง

import { mediumDate } from "@/lib/format";
import type { AreaStatus } from "../../../data/types";
import { statusLabelTh } from "../../../shared/status";
import { effectiveEnd, isRenewal, weekFull, weekFullEn, weekShort, weekShortEn, type Booking } from "../../../timeline";
import { useDemoIndex } from "../../../useIndex";
import { useAdmin } from "../../AdminContext";

export function useTlText() {
  const { t, d, lang } = useAdmin();
  const idx = useDemoIndex();
  const wdShort = (n: number) => (lang === "th" ? weekShort : weekShortEn)[n - 1];
  const wdFull = (n: number) => (lang === "th" ? weekFull : weekFullEn)[n - 1];
  const date = (iso: string) => mediumDate(iso, lang);
  /** ช่วงวันที่แบบสั้น : ปีเดียวกันบอกปีครั้งเดียว — 30 พ.ย. – 6 ธ.ค. 2569 */
  const period = (from: string, to: string) => {
    if (from.slice(0, 4) !== to.slice(0, 4)) return `${date(from)} – ${date(to)}`;
    const head = date(from).split(" ").slice(0, from.slice(0, 7) === to.slice(0, 7) ? 1 : 2).join(" ");
    return `${head} – ${date(to)}`;
  };
  /** 01-07-2026 แบบรายการสัญญาของมุมมองการ์ด */
  const dmy = (iso: string) => `${iso.slice(8, 10)}-${iso.slice(5, 7)}-${iso.slice(0, 4)}`;
  /** "ทุกวัน" / "จ. พ. ศ." */
  const daysLabel = (days: number[]) =>
    days.length === 0 || days.length === 7
      ? t("ทุกวัน")
      : [...days]
          .sort((a, b) => a - b)
          .map(wdShort)
          .join(" ");
  const shopOf = (b: Booking) => {
    const c = idx.customerById.get(b.customerId);
    return c ? d(c.shop) : "-";
  };
  /** ร้าน — ผู้เช่า */
  const nameOf = (b: Booking) => {
    const c = idx.customerById.get(b.customerId);
    return c ? `${d(c.shop)} — ${d(c.name)}` : "-";
  };
  const status = (s: AreaStatus) => t(statusLabelTh[s]);
  const docKind = (b: Booking) => (b.isQuote ? t("ใบเสนอราคา") : t("สัญญา"));
  const ccText = (b: Booking) => `${t("ยกเลิกล่วงหน้า")} ${date(b.ccDate!)}${b.ccNote ? ` (${d(b.ccNote)})` : ""}`;
  /** ล็อกยังผูกกับ [b] — ข้อความเดียวกันทั้งช่องและแผง */
  const boundText = (b: Booking) =>
    b.isQuote
      ? t("ล็อกยังถูกจองโดยใบเสนอราคา {no} (ถึง {date}) ที่ยังไม่ทำสัญญา/ยกเลิก", { no: b.no, date: date(b.end) })
      : t("ล็อกยังผูกกับสัญญา {no} (สิ้นสุด {date}) ที่ยังไม่ปิด", { no: b.no, date: date(effectiveEnd(b)) });
  /** สายต่อสัญญาของ [b] เป็นข้อความสั้น */
  const chainText = (b: Booking) => {
    if (isRenewal(b)) {
      const n = b.chainNo > 1 ? t("ต่อสัญญาครั้งที่ {n}", { n: b.chainNo - 1 }) : t("ต่อสัญญา");
      const from = b.prevNo ? ` ${t("ต่อจาก {no}", { no: b.prevNo })}` : "";
      const all = b.chainCount > 1 ? ` · ${t("ทั้งสาย {n} สัญญา", { n: b.chainCount })}` : "";
      return `${n}${from}${all}`;
    }
    return b.chainCount > 1 ? t("สัญญาแรกของสาย · ต่อแล้ว {n} ครั้ง", { n: b.chainCount - 1 }) : t("สัญญาแรก (ยังไม่เคยต่อ)");
  };
  return { t, d, lang, idx, wdShort, wdFull, date, period, dmy, daysLabel, shopOf, nameOf, status, docKind, ccText, boundText, chainText };
}

export type TlText = ReturnType<typeof useTlText>;
