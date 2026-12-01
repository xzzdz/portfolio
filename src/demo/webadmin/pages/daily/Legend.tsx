"use client";

// คำอธิบายสีของแต่ละมุมมอง + วิธีใช้ — อยู่ในกล่องลอยของปุ่ม (?) บนแถบเครื่องมือ (ss_style_legend.dart)
// กลุ่ม "สถานะ" ครบทุกตัวเสมอ (ลำดับคงที่) + กลุ่ม "ในตาราง" ตามมุมมอง — ไม่ขึ้นกับข้อมูลที่ดูอยู่

import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { useAdmin } from "../../AdminContext";
import { hatch, mix, soft, ss, STATUS_ORDER, statusColor } from "./theme";
import { useSsText } from "./text";

function Item({ swatch, text }: { swatch: ReactNode; text: string }) {
  return (
    <span className="flex items-start">
      <span className="mt-[3px] flex w-[22px] shrink-0 justify-center">{swatch}</span>
      <span className="ml-[7px] text-[13px]">{text}</span>
    </span>
  );
}

function Grid({ groups }: { groups: [string, ReactNode[], number][] }) {
  return (
    <div>
      {groups.map(([title, items, n], g) => (
        <div key={title}>
          {g > 0 && <div className="my-3 h-px" style={{ background: ss.line }} />}
          <div className="text-[12px] font-semibold" style={{ color: ss.muted }}>
            {title}
          </div>
          <div className="mt-2 grid gap-x-3 gap-y-2" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
            {items}
          </div>
        </div>
      ))}
    </div>
  );
}

const box = (fill: string, extra?: React.CSSProperties, child?: ReactNode) => (
  <span className="grid h-3 w-[22px] place-items-center rounded-[3px]" style={{ background: fill, ...extra }}>
    {child}
  </span>
);

export function Legend({ kind }: { kind: "week" | "month" | "year" }) {
  const tx = useSsText();
  const { t } = tx;
  const status = [
    <Item key="free" swatch={box(ss.freeSoft, { border: `1.2px dashed ${ss.free}` })} text={t("ว่าง")} />,
    ...STATUS_ORDER.map((s) => {
      const c = statusColor[s].head;
      const q = s === "quote" || s === "quoteDeposit";
      return <Item key={s} swatch={<span className="size-3 rounded-full" style={{ background: q ? "#fff" : c, boxShadow: q ? `inset 0 0 0 1.6px ${c}` : undefined }} />} text={tx.status(s)} />;
    }),
  ];
  const weekend = <Item key="we" swatch={box(ss.weekendHead, { border: `1px solid ${ss.weekend}` })} text={t("เสาร์–อาทิตย์")} />;
  const closed = <Item key="closed" swatch={<span className="h-3 w-[22px] rounded-[3px]" style={hatch} />} text={t("ตลาดปิด")} />;
  const todayPill = <Item key="today" swatch={<span className="h-3 w-4 rounded-full" style={{ background: ss.today }} />} text={t("วันนี้")} />;
  const overlap = <Item key="over" swatch={box("#fff", { border: `1.6px solid ${ss.warnBar}`, justifyItems: "end", paddingRight: 2 }, <span className="size-1.5 rounded-full" style={{ background: ss.warnBar }} />)} text={t("ซ้อนกัน (หลายสัญญาในวันเดียว)")} />;
  const other: [ReactNode[], number] =
    kind === "week"
      ? [[weekend, closed, todayPill], 2]
      : kind === "month"
        ? [[weekend, closed, todayPill, overlap], 2]
        : [
            [
              <Item key="cc" swatch={box("#fff", { border: `1.2px dashed ${ss.muted}` })} text={t("ส่วนที่ถูก CC (ว่างตั้งแต่วัน CC มีผล)")} />,
              <Item key="today" swatch={<span className="h-3 w-0.5" style={{ background: ss.today }} />} text={t("วันนี้")} />,
              <Item
                key="renew"
                swatch={
                  <svg width="22" height="14" viewBox="0 0 22 14">
                    <path d="M3 2V7Q3 11 7 11H16" fill="none" stroke={ss.muted} strokeWidth="1.5" strokeLinecap="round" />
                    <circle cx="3" cy="2" r="2.2" fill={ss.muted} />
                    <path d="M21 11L15 7V15Z" fill={ss.muted} />
                  </svg>
                }
                text={t("ต่อสัญญา (จากใบเดิมไปใบใหม่)")}
              />,
            ],
            1,
          ];
  return (
    <Grid
      groups={[
        [t("สถานะ"), status, 2],
        [t("ในตาราง"), other[0], other[1]],
      ]}
    />
  );
}

/** คำอธิบายสีของตารางทุกพื้นที่ — ช่องวันไม่แยกสถานะ : ว่าง / มีคนเช่า (แดงสีเดียว) */
export function ZoneLegend() {
  const { t } = useAdmin();
  const taken = soft.dot("active");
  const free = mix(ss.freeSoft, ss.free, 0.2);
  const over = mix(ss.warnSoft, ss.warnBar, 0.35);
  const fade = (c: string) => mix(c, "#FFFFFF", 0.55);
  const cell = (fill: string, child?: ReactNode, extra?: React.CSSProperties) => (
    <span className="grid h-3.5 w-[22px] place-items-center rounded-[3px]" style={{ background: fill, ...extra }}>
      {child}
    </span>
  );
  return (
    <Grid
      groups={[
        [
          t("ช่องวัน"),
          [
            <Item key="f" swatch={cell(free)} text={t("ว่าง")} />,
            <Item key="t" swatch={cell(taken)} text={t("มีคนเช่า / จองแล้ว")} />,
            <Item key="p" swatch={cell(fade(taken))} text={t("ผ่านไปแล้ว (สีจาง)")} />,
            <Item key="l" swatch={cell(fade(free), <Lock className="size-[11px]" style={{ color: ss.freeTextDim }} strokeWidth={2.4} />)} text={t("ว่าง แต่ต้องเปิดแชร์พื้นที่ก่อน")} />,
            <Item
              key="o"
              swatch={cell(
                over,
                <span className="text-[10px] font-extrabold leading-none" style={{ color: ss.warn }}>
                  !
                </span>,
              )}
              text={t("ซ้อนกัน")}
            />,
          ],
          2,
        ],
        [t("ในตาราง"), [<Item key="c" swatch={<span className="h-3.5 w-[22px] rounded-[3px]" style={hatch} />} text={t("ตลาดปิด")} />, <Item key="w" swatch={cell(ss.weekendHead, undefined, { border: `1px solid ${ss.weekend}` })} text={t("เสาร์–อาทิตย์")} />], 2],
      ]}
    />
  );
}

/** วิธีใช้ — บรรทัดละ 1 อย่าง "กดอะไร = ได้อะไร" */
export function HowTo({ lines }: { lines: string[] }) {
  const { t } = useAdmin();
  return (
    <div>
      <div className="text-[12px] font-semibold" style={{ color: ss.muted }}>
        {t("วิธีใช้")}
      </div>
      <div className="mt-1.5 space-y-[5px]">
        {lines.map((l) => (
          <div key={l} className="flex items-start">
            <span className="ml-2 mr-2.5 mt-[7px] size-1 shrink-0 rounded-full" style={{ background: ss.muted }} />
            <span className="text-[13px] leading-[1.4]">{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
