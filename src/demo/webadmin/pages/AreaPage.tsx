"use client";

// หน้าหลักเมนูพื้นที่เช่า (chao_area_page.dart) — 2 มุมมอง : ตาราง (การ์ด) / ตารางเช่าตามช่วงเวลา (Shared Space V2)
//   หน้าเสนอราคา / ทำสัญญา / หน้าสัญญา เปิดแทนมุมมองในหน้าเดิม ใต้แถบ "ปิด" (แบบ legacy Ser_Body)
//   ปิดแล้วกลับมาที่มุมมองเดิม ตำแหน่งเดิม

import { useState } from "react";
import type { AreaStatus } from "../../data/types";
import type { Booking } from "../../sharedSpace";
import { useDemoStore } from "../../store";
import { useAdmin } from "../AdminContext";
import { AreaToolbar, CloseBar, type AreaView } from "./area/AreaToolbar";
import { ContractFormPage } from "./area/ContractFormPage";
import { ContractPage } from "./area/ContractPage";
import { GridView, type AreaIntent } from "./area/GridView";
import { ShareDialog } from "./area/ShareDialog";
import { SsView } from "./daily/SsView";

/** มุมมองรายวันต้องเลือกโซนเสมอ (ไม่มี "ทั้งหมด") — ด้านบนเป็นทั้งหมด = โซนลานรายวัน */
const DAILY_ZONE = "z-E";

export function AreaPage() {
  const { t, d, params, recall, remember, openDialog, closeDialog } = useAdmin();
  const zones = useDemoStore((s) => s.zones);
  const [zoneId, setZoneId] = useState(params.zone ?? (recall("area-zone") as string | undefined) ?? "all");
  const [status, setStatus] = useState<AreaStatus | "all">((params.status as AreaStatus) ?? "all");
  const [query, setQuery] = useState("");
  const [view, setViewState] = useState<AreaView>(() => (params.view === "timeline" || params.view === "daily" ? "daily" : ((recall("area-view") as AreaView | undefined) ?? (params.view === "grid" ? "grid" : "grid"))));
  const [body, setBody] = useState<AreaIntent | null>(null);
  const setView = (v: AreaView) => {
    setViewState(v);
    remember("area-view", v);
  };
  const pickZone = (id: string) => {
    setZoneId(id);
    remember("area-zone", id);
  };
  const dailyZone = zoneId !== "all" ? zoneId : DAILY_ZONE;
  const zoneName = (id: string) => (id === "all" ? t("ทั้งหมด") : d(zones.find((z) => z.id === id)!.name));

  // แชร์พื้นที่ (หน้าต่างแชร์ชั้นที่ 2 บนฟอร์มสัญญาใหม่) → true = แชร์แล้ว
  const shareArea = (owner: Booking) =>
    new Promise<boolean>((resolve) =>
      openDialog(
        <ShareDialog
          contractId={owner.contractId}
          onDone={(ok) => {
            closeDialog();
            resolve(ok);
          }}
        />,
        { w: 460 },
      ),
    );

  if (body)
    return (
      <div className="-mx-1">
        <CloseBar title={body.kind === "form" ? (body.quote ? t("เสนอราคา") : t("ทำ/ต่อสัญญา")) : ""} onClose={() => setBody(null)} />
        {body.kind === "form" ? <ContractFormPage intent={body} onDone={(contractId) => setBody(contractId ? { kind: "doc", contractId } : null)} /> : <ContractPage contractId={body.contractId} onNewForm={(i) => setBody(i)} onClose={() => setBody(null)} />}
      </div>
    );

  return (
    <div className="-mx-1">
      <AreaToolbar
        zones={[...(view === "grid" ? [{ id: "all", name: t("ทั้งหมด") }] : []), ...zones.map((z) => ({ id: z.id, name: d(z.name) }))]}
        zoneName={zoneName(view === "daily" ? dailyZone : zoneId)}
        onZone={pickZone}
        query={query}
        onQuery={setQuery}
        status={view === "grid" ? status : null}
        onStatus={setStatus}
        view={view}
        onView={setView}
      />
      {view === "grid" ? (
        <GridView zoneId={zoneId} query={query} status={status} onIntent={setBody} />
      ) : (
        <div className="mt-2 overflow-hidden rounded-[10px]">
          <SsView
            zoneId={dailyZone}
            query={query}
            height={640}
            onOpenContract={(b) => setBody({ kind: "doc", contractId: b.contractId })}
            onNewContract={(a, start, days, term) => setBody({ kind: "form", areaId: a.id, quote: false, start, days, term })}
            onShareArea={shareArea}
          />
        </div>
      )}
    </div>
  );
}
