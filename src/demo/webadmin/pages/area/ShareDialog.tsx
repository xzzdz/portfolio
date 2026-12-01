"use client";

// หน้าต่างเปลี่ยนเป็นพื้นที่แชร์ (Shared_Space/contract_shared_space_dialog.dart)
// แชร์เป็นของพื้นที่ : สายต่อสัญญานี้ + ทุกสัญญาที่ยังใช้พื้นที่เดียวกัน (contract_shared_space.php)

import { ArrowRight, Check, PencilLine } from "lucide-react";
import { useState } from "react";
import { useDemoStore } from "../../../store";
import { useDemoIndex } from "../../../useIndex";
import { useAdmin } from "../../AdminContext";
import { DialogFooter, Notice, OutlineButton, PrimaryButton, PrintField, PrintHeader, ReadOnlyBox, TT } from "./printUi";

const NOTE_MAX = 200;

export function ShareDialog({ contractId, onDone }: { contractId: string; onDone: (ok: boolean) => void }) {
  const { t, d, toast } = useAdmin();
  const idx = useDemoIndex();
  const contracts = useDemoStore((s) => s.contracts);
  const pastContracts = useDemoStore((s) => s.pastContracts);
  const shareContracts = useDemoStore((s) => s.shareContracts);
  const c = contracts.find((x) => x.id === contractId) ?? pastContracts.find((x) => x.id === contractId)!;
  const cust = idx.customerById.get(c.customerId);
  const area = idx.areaById.get(c.areaIds[0])!;
  const zone = idx.zoneById.get(area.zoneId)!;
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const save = () => {
    setSaving(true);
    window.setTimeout(() => {
      const ids = [...contracts, ...pastContracts].filter((x) => x.kind === "contract" && x.areaIds.includes(area.id)).map((x) => x.id);
      shareContracts(ids);
      toast(t("เปลี่ยนเป็นพื้นที่แชร์ทั้งพื้นที่แล้ว ({n} สัญญา)", { n: ids.length }), "success");
      onDone(true);
    }, 500);
  };

  return (
    <div className="flex max-h-full flex-col" style={{ background: TT.card }}>
      <PrintHeader title={t("เปลี่ยนเป็นพื้นที่แชร์")} subtitle={[c.no, cust ? d(cust.name) : ""].filter(Boolean).join(" · ")} onClose={saving ? undefined : () => onDone(false)} />
      <div className="h-px" style={{ background: TT.border }} />
      <div className="thin-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
        <PrintField label={t("ผู้เช่า")}>
          <ReadOnlyBox>{cust ? `${d(cust.name)} · ${d(cust.shop)}` : "-"}</ReadOnlyBox>
        </PrintField>
        <PrintField label={t("โซน / พื้นที่")}>
          <ReadOnlyBox>
            {d(zone.name)} / {area.name}
          </ReadOnlyBox>
        </PrintField>
        <PrintField label={t("สัญญาที่จะแชร์")}>
          <ReadOnlyBox>{t("ทุกสัญญาที่ยังใช้พื้นที่ {ln} (รวมสายต่อสัญญานี้)", { ln: area.name })}</ReadOnlyBox>
        </PrintField>
        <PrintField label={t("ประเภทพื้นที่")}>
          <ReadOnlyBox>
            <span style={{ color: TT.muted }}>{t("ส่วนตัว")}</span>
            <ArrowRight className="mx-2.5 size-4" style={{ color: TT.muted }} />
            <b style={{ color: TT.primary }}>{t("แชร์")}</b>
          </ReadOnlyBox>
        </PrintField>
        <PrintField
          label={t("หมายเหตุ (ไม่บังคับ)")}
          trailing={
            <span className="text-[12px]" style={{ color: TT.muted }}>
              {note.length}/{NOTE_MAX}
            </span>
          }
        >
          <span className="relative block">
            <textarea value={note} maxLength={NOTE_MAX} rows={3} disabled={saving} onChange={(e) => setNote(e.target.value)} placeholder={t("เช่น แชร์กับร้านไหน ช่วงเวลาใด")} className="w-full resize-none rounded-[8px] border bg-white py-3 pl-3 pr-9 text-[15px] outline-none focus:border-[#185B37]" style={{ borderColor: TT.border, color: TT.fg }} />
            <PencilLine className="pointer-events-none absolute right-3 top-[13px] size-[15px]" style={{ color: TT.muted }} />
          </span>
        </PrintField>
        <Notice text={t("ยืนยันแล้วทุกสัญญาในพื้นที่นี้จะเป็นพื้นที่แชร์ แล้วจึงเพิ่มสัญญาวันอื่นในช่วงเดียวกันได้ และยังเปลี่ยนกลับเป็นพื้นที่ส่วนตัวจากหน้านี้ไม่ได้")} />
      </div>
      <DialogFooter>
        <PrimaryButton label={t("แชร์พื้นที่")} icon={Check} loading={saving} onClick={save} />
        <OutlineButton label={t("ปิด")} onClick={saving ? undefined : () => onDone(false)} />
      </DialogFooter>
    </div>
  );
}
