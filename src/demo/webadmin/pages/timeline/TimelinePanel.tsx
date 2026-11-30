"use client";

// แผงรายละเอียดด้านขวา : ลอยเต็มความสูง ไม่เบียดตาราง (ส่วนที่ไม่ถูกบังยังกดช่องอื่นต่อได้)
//   หัว = ล็อก + สถานะวันนี้ + วันที่กด + ขาย/ไม่ขายวันนี้ + แชร์/ส่วนตัว
//   กลาง = สัญญาของช่องที่กด (การ์ดเต็ม) + สัญญาทั้งหมดของล็อก ล่าสุดก่อน พร้อมเส้นสายต่อสัญญา
//   ท้าย = คำแนะนำ + ปุ่มทำต่อ ตามสถานการณ์ของช่อง (ทำสัญญา / เพิ่มผู้เช่า / แชร์พื้นที่ / ...)

import { CalendarDays, CheckCircle2, ChevronDown, ChevronRight, CircleSlash, RefreshCw, User, Users, X } from "lucide-react";
import { useState, type Ref } from "react";
import { cn } from "@/lib/cn";
import { addDays, isoWeekday, longDate } from "@/lib/format";
import { statusPalette } from "../../../shared/status";
import { useDemoStore } from "../../../store";
import { boundOn, bookingsOf, cellInfo, chainLayout, effectiveEnd, holdersOn, isRenewal, occupantsOn, panelStatus, sellsOn, type Booking } from "../../../timeline";
import { CcIcon, ChainCell, Pill, RepairBadge, tl, TlButton, type TlAction } from "./parts";
import { useTlText, type TlText } from "./text";
import type { TimelineState } from "./useTimelineState";

export type PanelAct = { kind: "new" | "quote" | "share" | "open"; booking?: Booking; days?: number[]; start?: string };

const ENTER = "tl-slide-in 380ms cubic-bezier(0.22,1,0.36,1), tl-fade-in 228ms ease-out";
// ออก : ค่อยๆ ออกตัวแล้วเลื่อนพ้นขอบ ทึบอยู่ช่วงแรก จางช่วงท้าย (เดิมจางหมดใน ~100ms ดูเหมือนแวบหาย)
const LEAVE = "tl-slide-out 320ms cubic-bezier(0.65,0,0.35,1) forwards, tl-fade-out 192ms ease-in 128ms forwards";

export function TimelinePanel({ st, onAct, panelRef }: { st: TimelineState; onAct: (act: PanelAct) => void; panelRef: Ref<HTMLElement> }) {
  const tx = useTlText();
  const { t, idx, lang } = tx;
  const tickets = useDemoStore((s) => s.tickets);
  const sel = st.sel;
  const area = sel ? idx.areaById.get(sel.areaId) : undefined;
  if (!sel || !area) return null;
  const data = st.timeline;
  const d = sel.day;
  const wd = tx.wdFull(isoWeekday(d));

  const on = occupantsOn(data, area.id, d);
  const holders = holdersOn(data, area.id, d);
  const contracts = holders.filter((b) => !b.isQuote);
  const quotes = holders.filter((b) => b.isQuote);
  const bound = boundOn(data, area.id, d);
  const shared = contracts.some((b) => b.shared);
  const privateClash = !shared && contracts.length > 1;
  const go = (act: PanelAct) => () => onAct(act);
  // สัญญายกเลิกล่วงหน้า → วันแรกที่ทำสัญญาใหม่ได้ (ถัดจากวันสุดท้ายที่ใช้พื้นที่)
  const nextAfterCc = (b: Booking) => (b.isQuote || !b.ccDate ? null : addDays(effectiveEnd(b), 1));

  const actions: TlAction[] = [];
  let note: string | null = null;
  let noteRed = false;
  if (bound && nextAfterCc(bound)) {
    actions.push({ label: t("เสนอราคา"), onClick: go({ kind: "quote" }), outlined: true }, { label: t("ทำสัญญา"), onClick: go({ kind: "new" }) });
    note = t("สัญญา {no} ยกเลิกล่วงหน้า ใช้พื้นที่ถึง {end} — ทำสัญญา/เสนอราคาให้ผู้เช่ารายใหม่ เริ่ม {date} ได้เลย", { no: bound.no, end: tx.date(effectiveEnd(bound)), date: tx.date(d) });
  } else if (bound) {
    note = `${tx.boundText(bound)} ${bound.isQuote ? t("— เปิดใบเสนอราคาเพื่อทำสัญญาต่อ หรือยกเลิกใบเสนอราคาก่อน") : t("— ต่อสัญญา หรือปิดสัญญาเดิมก่อนถึงทำสัญญาใหม่ได้")}`;
  } else if (holders.length === 0) {
    actions.push({ label: t("เสนอราคา"), onClick: go({ kind: "quote" }), outlined: true }, { label: t("ทำสัญญา"), onClick: go({ kind: "new" }) });
    note = t("ล็อกว่าง — เลือก {lock} และเปิดปฏิทินวันเริ่มที่ {date} ให้", { lock: area.name, date: tx.date(d) });
  } else if (contracts.length === 0) {
    note = t("มีใบเสนอราคา {no} จองล็อกนี้อยู่ — เปิดใบเสนอราคาเพื่อทำสัญญาต่อ", { no: quotes[0].no });
  } else if (shared) {
    actions.push({ label: t("เพิ่มผู้เช่าวัน{day}", { day: wd }), onClick: go({ kind: "new", days: [isoWeekday(d)] }) });
    note = t("พื้นที่แชร์ — สัญญาใหม่ขายเฉพาะวัน{day} (เป็นพื้นที่แชร์อัตโนมัติ)", { day: wd });
  } else if (privateClash) {
    note = t("ล็อกนี้มีสัญญาพื้นที่ส่วนตัวซ้อนกัน {n} สัญญา — ควรแชร์พื้นที่ หรือแก้วันที่สัญญาไม่ให้ทับกัน", { n: contracts.length });
    noteRed = true;
  } else {
    const owner = contracts[0];
    const sells = on.includes(owner);
    const lines: string[] = [];
    // ยกเลิกล่วงหน้า (CC) = หาผู้เช่ารายต่อไปได้เลย แบบการ์ดหน้าพื้นที่
    const next = nextAfterCc(owner);
    if (next) {
      const used = t("สัญญา {no} ยกเลิกล่วงหน้า ใช้พื้นที่ถึง {end}", { no: owner.no, end: tx.date(effectiveEnd(owner)) });
      const taken = holdersOn(data, area.id, next);
      if (taken.length === 0) {
        actions.push({ label: t("เสนอราคา"), onClick: go({ kind: "quote", start: next }), outlined: true }, { label: t("ทำสัญญา เริ่ม {date}", { date: tx.date(next) }), onClick: go({ kind: "new", start: next }) });
        lines.push(`${used} ${t("— ทำสัญญา/เสนอราคาให้ผู้เช่ารายต่อไปได้เลย เริ่ม {date}", { date: tx.date(next) })}`);
      } else lines.push(`${used} ${t("— มี{kind} {no} จองต่อแล้ว", { kind: tx.docKind(taken[0]), no: taken[0].no })}`);
    }
    actions.push({ label: t("แชร์พื้นที่"), onClick: go({ kind: "share", booking: owner }), outlined: sells || actions.length > 0 });
    if (!sells) lines.push(t("วัน{day}นี้สัญญา {no} ไม่ได้ขาย แต่ล็อกยังเป็นพื้นที่ส่วนตัว — กด \"แชร์พื้นที่\" (ทั้งสายต่อสัญญา) แล้วจึงเพิ่มผู้เช่าวัน{day}ได้", { day: wd, no: owner.no }));
    note = lines.length ? lines.join("\n") : null;
  }

  // สัญญา/ใบเสนอราคาทั้งหมดของล็อก ล่าสุดก่อน (เริ่มวันเดียวกัน = สัญญาก่อนใบเสนอราคา)
  const list = [...bookingsOf(data, area.id)].sort((x, y) => (x.start !== y.start ? (x.start < y.start ? 1 : -1) : x.isQuote !== y.isQuote ? (x.isQuote ? 1 : -1) : y.no.localeCompare(x.no)));
  // สัญญาของช่องที่กด (ขาย > ถือแต่ไม่ขาย > ผูกอยู่; ใบเสนอราคาที่ทับสัญญาไม่นับ) = การ์ดเต็มบนสุด
  const owners = cellInfo(data, area.id, d).owners;
  const ownContracts = owners.filter((b) => !b.isQuote);
  const picked = ownContracts.length ? ownContracts : owners;
  const featured = list.filter((b) => picked.includes(b));
  const showList = list.length > featured.length;
  const status = idx.statusOfArea(area);
  const tone = statusPalette[status];
  const sellers = on.filter((b) => !b.isQuote).length;
  const ticket = area.maintenance > 0 ? tickets.find((tk) => tk.areaId === area.id && tk.status !== "done") : undefined;

  return (
    <aside
      ref={panelRef}
      data-tl-panel
      className="pointer-events-auto absolute inset-y-0 right-0 flex w-[400px] max-w-[calc(100%-24px)] flex-col bg-white shadow-[-18px_0_40px_-12px_rgba(15,23,42,0.35),0_0_0_1px_rgba(15,23,42,0.06)]"
      style={{ animation: st.panel === "closing" ? LEAVE : ENTER, color: tl.text }}
      onAnimationEnd={(e) => e.animationName === "tl-slide-out" && st.panelClosed()}
      aria-label={t("รายละเอียดช่อง")}
    >
      {/* เปลี่ยนช่อง = เนื้อหาเดิมหาย เนื้อหาใหม่จาง+เลื่อนเข้าเล็กน้อย แล้วการ์ดไล่เข้าทีละใบ */}
      <div key={`${area.id}|${d}`} className="flex min-h-0 flex-1 animate-[tl-swap_280ms_cubic-bezier(0.33,1,0.68,1)] flex-col">
        <div className="flex items-start gap-2 px-5 pb-3.5 pt-[18px]">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-[20px] font-bold leading-tight">{area.name}</span>
              <span className="text-[13px]" style={{ color: tl.muted }}>
                {area.code}
              </span>
              {ticket && <RepairBadge size={20} />}
              <Pill fg={tone.strong} bg={tone.bg} className="ml-1">
                {tx.status(status)}
              </Pill>
            </div>
            <div className="mt-0.5 text-[13px]" style={{ color: tl.muted }}>
              {t("วัน{day}ที่ {date}", { day: wd, date: longDate(d, lang) })}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {bound ? (
                <Pill fg={statusPalette[panelStatus(bound, st.today, data.nearDays)].strong} bg={statusPalette[panelStatus(bound, st.today, data.nearDays)].bg}>
                  {bound.isQuote ? t("ยังผูกใบเสนอราคา") : t("ยังผูกสัญญา")} · {tx.status(panelStatus(bound, st.today, data.nearDays))}
                </Pill>
              ) : sellers > 0 ? (
                <Pill fg={tl.greenDark} bg={tl.occBg} icon={CheckCircle2}>
                  {t("มีผู้เช่า {n} ราย", { n: sellers })}
                </Pill>
              ) : on.length > 0 ? (
                <Pill fg={statusPalette.quote.strong} bg={statusPalette.quote.bg}>
                  {t("ใบเสนอราคาจองวันนี้")}
                </Pill>
              ) : (
                <Pill fg={tl.muted} bg={tl.emptyBg}>
                  {t("ไม่มีคนขายวันนี้")}
                </Pill>
              )}
              {contracts.length > 0 &&
                (shared ? (
                  <Pill fg={tl.shared} bg={tl.sharedSoft} icon={Users}>
                    Shared · {t("พื้นที่แชร์")}
                  </Pill>
                ) : (
                  <Pill fg={tl.muted} bg={tl.emptyBg} icon={User}>
                    Private · {t("พื้นที่ส่วนตัว")}
                  </Pill>
                ))}
            </div>
          </div>
          <button type="button" onClick={st.closePanel} className="grid size-8 place-items-center rounded-lg hover:bg-slate-100" title={t("ปิด (Esc)")} aria-label={t("ปิด (Esc)")}>
            <X className="size-5" style={{ color: tl.muted }} />
          </button>
        </div>
        <div className="h-px" style={{ background: tl.line }} />

        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-4 pt-3.5">
          {ticket && <RepairSection key={area.id} tx={tx} ticket={ticket} />}
          {featured.length > 0 && (
            <>
              <div className="text-[14px] font-bold">{featured.length > 1 ? t("สัญญาที่เลือก {n} สัญญา", { n: featured.length }) : t("สัญญาที่เลือก")}</div>
              <div className="mt-2.5 space-y-2.5">
                {featured.map((b, i) => (
                  <Stagger key={b.contractId} index={i}>
                    <ContractTile tx={tx} b={b} day={d} today={st.today} nearDays={data.nearDays} sellsToday={on.includes(b)} onOpen={go({ kind: "open", booking: b })} />
                  </Stagger>
                ))}
              </div>
              {showList && <div className="my-3 h-px" style={{ background: tl.line }} />}
            </>
          )}
          {showList && (
            <Stagger index={featured.length}>
              <div className="mb-2 flex items-baseline gap-1.5">
                <span className="text-[12.5px] font-semibold" style={{ color: tl.muted }}>
                  {t("สัญญาทั้งหมดของพื้นที่นี้")}
                </span>
                <span className="text-[12px]" style={{ color: tl.muted }}>
                  {list.length}
                </span>
                <span className="ml-auto text-[11.5px]" style={{ color: tl.muted }}>
                  {t("ล่าสุดก่อน")}
                </span>
              </div>
              {/* ทั้งก้อนเข้าพร้อมกัน (ไล่ทีละแถวแล้วเส้นสายต่อสัญญาจะขาดระหว่างแอนิเมชัน) */}
              <ContractList tx={tx} list={list} picked={featured} today={st.today} nearDays={data.nearDays} onOpen={(b) => onAct({ kind: "open", booking: b })} />
            </Stagger>
          )}
          {list.length === 0 && (
            <div className="py-5 text-center text-[13px]" style={{ color: tl.muted }}>
              {t("ยังไม่มีสัญญาในช่วงที่ดู")}
            </div>
          )}
        </div>

        {(note || actions.length > 0) && (
          <div className="border-t px-4 pb-3.5 pt-3" style={{ background: "#FAFBF9", borderColor: tl.line }}>
            {note && (
              // บรรทัดละข้อความ (บน Flutter Web '\n' ในข้อความเดียวทำให้ตัดคำไทยเพี้ยน — ที่นี่แยกแบบเดียวกัน)
              <div className="space-y-1.5">
                {note.split("\n").map((line) => (
                  <p key={line} className="text-[12.5px] leading-[1.45]" style={{ color: noteRed ? "#9F1F1C" : tl.muted }}>
                    {line}
                  </p>
                ))}
              </div>
            )}
            {note && actions.length > 0 && <div className="h-2.5" />}
            {/* แถวละ 2 ปุ่ม (3 ปุ่ม = ปุ่มที่ 3 เต็มแถวล่าง) */}
            <div className="grid grid-cols-2 gap-2">
              {actions.map((a, i) => (
                <TlButton key={a.label} action={a} height={40} className={cn(actions.length % 2 === 1 && i === actions.length - 1 && "col-span-2")} />
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

/** การ์ดในแผงไล่เข้าทีละใบ (จาง + เลื่อนขึ้นเล็กน้อย) */
function Stagger({ index, children }: { index: number; children: React.ReactNode }) {
  return <div style={{ animation: "tl-stagger 300ms cubic-bezier(0.33,1,0.68,1) both", animationDelay: `${45 * Math.min(index, 6)}ms` }}>{children}</div>;
}

/** การ์ดสัญญา 1 ใบ — กดทั้งใบ = เปิดสัญญา */
function ContractTile({ tx, b, day, today, nearDays, sellsToday, onOpen }: { tx: TlText; b: Booking; day: string; today: string; nearDays: number; sellsToday: boolean; onOpen: () => void }) {
  const { t } = tx;
  const status = panelStatus(b, today, nearDays);
  const tone = statusPalette[status];
  const cc = !b.isQuote && !!b.ccDate;
  return (
    <button type="button" onClick={onOpen} className="relative block w-full overflow-hidden rounded-xl bg-white text-left shadow-[0_3px_8px_-2px_rgba(0,0,0,0.18)] transition hover:shadow-[0_6px_14px_-4px_rgba(0,0,0,0.25)]" style={{ border: `1.6px solid ${tone.fg}` }}>
      <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: tone.fg }} />
      <span className="flex items-end gap-1 py-3 pl-5 pr-1.5">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            {cc && <CcIcon size={16} />}
            {isRenewal(b) && (
              <span title={tx.chainText(b)}>
                <RefreshCw className="size-4" style={{ color: tl.muted }} />
              </span>
            )}
            <span className="text-[12.5px]" style={{ color: tl.muted }}>
              {b.isQuote ? t("ใบเสนอราคา :") : t("เลขที่ :")}
            </span>
            <span className="truncate text-[16px] font-bold">{b.no}</span>
            <Pill fg={tone.strong} bg={tone.bg} className="ml-1 shrink">
              {tx.status(status)}
            </Pill>
          </span>
          <IconLine icon={Users} text={tx.nameOf(b)} />
          <IconLine icon={CalendarDays} text={`${tx.dmy(b.start)} – ${tx.dmy(b.end)}`} />
          {cc && <IconLine icon={CircleSlash} text={`${t("ยกเลิกล่วงหน้า")} ${tx.dmy(b.ccDate!)}${b.ccNote ? ` · ${tx.d(b.ccNote)}` : ""}`} color={tl.cancel} />}
          {!b.isQuote && (
            <span className="mt-2.5 flex items-center gap-1">
              {[1, 2, 3, 4, 5, 6, 7].map((w) => {
                const on = sellsOn(b, w);
                const focus = w === isoWeekday(day);
                return (
                  <span key={w} className="grid h-6 w-7 place-items-center rounded-md text-[11.5px] leading-none" style={{ background: on ? tl.occBg : "#fff", border: `${focus ? 1.6 : 1}px solid ${focus ? tl.text : on ? tl.occBorder : tl.line}`, color: on ? tl.greenDark : tl.muted, fontWeight: on ? 700 : 400 }}>
                    {tx.wdShort(w).replace(".", "")}
                  </span>
                );
              })}
              {sellsToday && (
                <span className="ml-1.5 truncate text-[12px] font-semibold" style={{ color: tl.greenDark }}>
                  {t("ขายวันนี้")}
                </span>
              )}
            </span>
          )}
        </span>
        <ChevronRight className="size-[22px] shrink-0" style={{ color: tl.muted }} />
      </span>
    </button>
  );
}

function IconLine({ icon: Icon, text, color = tl.muted }: { icon: typeof Users; text: string; color?: string }) {
  return (
    <span className="mt-1 flex items-center gap-1.5 text-[12.5px]" style={{ color }}>
      <Icon className="size-[15px] shrink-0" style={{ color: tl.muted }} />
      <span className="truncate">{text}</span>
    </span>
  );
}

/**
 * รายการสัญญาทั้งหมดของล็อก + เส้นสายต่อสัญญาด้านซ้าย (แบบ git log --graph)
 * แถวย่อไม่แย่งความเด่นจากการ์ดที่เลือก : บอกสถานะด้วยแถบสีขอบซ้าย + พื้นสีจางๆ
 */
function ContractList({ tx, list, picked, today, nearDays, onOpen }: { tx: TlText; list: Booking[]; picked: Booking[]; today: string; nearDays: number; onOpen: (b: Booking) => void }) {
  const { t } = tx;
  const chain = chainLayout(list);
  return (
    <div>
      {list.map((b, i) => {
        const status = panelStatus(b, today, nearDays);
        const tone = statusPalette[status];
        const selected = picked.includes(b);
        const cc = !b.isQuote && !!b.ccDate;
        return (
          <div key={`${b.contractId}-${b.areaId}`} className="flex items-stretch">
            {chain.lanes > 0 && (
              <span className="flex" title={chain.rows[i].node !== null ? tx.chainText(b) : undefined}>
                <ChainCell row={chain.rows[i]} lanes={chain.lanes} />
              </span>
            )}
            <div className="min-w-0 flex-1 pb-1.5">
              <button
                type="button"
                onClick={() => onOpen(b)}
                title={`${tx.docKind(b)} ${b.no} · ${tx.status(status)}`}
                className="relative block w-full overflow-hidden rounded-lg text-left transition hover:brightness-[0.98]"
                style={{ background: selected ? "#fff" : `color-mix(in srgb, ${tone.bg} 45%, white)`, border: selected ? `1.4px solid ${tone.fg}` : `1px solid ${tl.line}` }}
              >
                <span className="absolute inset-y-0 left-0 w-[5px]" style={{ background: tone.fg }} />
                <span className="block py-1.5 pl-[15px] pr-1.5">
                  <span className="flex items-center gap-1">
                    {cc && <CcIcon size={13} />}
                    {isRenewal(b) && <RefreshCw className="size-[13px] shrink-0" style={{ color: tl.muted }} />}
                    {b.isQuote && (
                      <span className="text-[11.5px]" style={{ color: tl.muted }}>
                        {t("ใบเสนอราคา")}
                      </span>
                    )}
                    <span className="truncate text-[13px] font-semibold">{b.no}</span>
                    {selected && (
                      <span className="ml-1 rounded-full px-1.5 text-[10.5px] font-semibold leading-[17px] text-white" style={{ background: tone.fg }}>
                        {t("ที่เลือก")}
                      </span>
                    )}
                    {b.past && !selected && (
                      <span className="ml-1 rounded-full border px-1.5 text-[10px] leading-[15px]" style={{ borderColor: tl.line, color: tl.muted }}>
                        {t("ปิดแล้ว")}
                      </span>
                    )}
                    <span className="ml-auto shrink-0 pl-2 text-[11.5px]" style={{ color: tl.muted }}>
                      {b.isQuote ? "" : `${t("ขาย")} ${tx.daysLabel(b.days)}`}
                    </span>
                  </span>
                  <span className="mt-px flex items-end gap-1">
                    <span className="min-w-0 flex-1 truncate text-[12px]" style={{ color: tl.muted }}>
                      {tx.dmy(b.start)} – {tx.dmy(b.end)} · {tx.nameOf(b)}
                    </span>
                    <ChevronRight className="size-[18px] shrink-0" style={{ color: tl.muted }} />
                  </span>
                </span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** แจ้งซ่อม : แถบบนสุดของแผง กดแล้วกางรายละเอียด (ขั้น / วันที่แจ้ง / เริ่มดำเนินการ) แบบเมนูแจ้งซ่อมของการ์ดหน้าพื้นที่ */
function RepairSection({ tx, ticket }: { tx: TlText; ticket: { title: { th: string; en: string }; detail: { th: string; en: string }; status: "pending" | "inProgress" | "done"; reportedAt: string; updatedAt: string } }) {
  const { t, d } = tx;
  const [open, setOpen] = useState(false);
  const step = ticket.status === "inProgress" ? 1 : ticket.status === "done" ? 2 : 0;
  const steps = [t("รอดำเนินการ"), t("กำลังดำเนินการ"), t("เสร็จสิ้น")];
  return (
    <div className="mb-3.5 overflow-hidden rounded-[10px] border bg-white" style={{ borderColor: tl.line }}>
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left hover:bg-slate-50">
        <RepairBadge size={24} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="text-[13.5px] font-bold">{t("แจ้งซ่อม")}</span>
            <Pill fg={tl.text} bg={tl.emptyBg}>
              {steps[step]}
            </Pill>
          </span>
          {!open && (
            <span className="mt-0.5 block truncate text-[12px]" style={{ color: tl.muted }}>
              {t("แจ้ง {date}", { date: tx.dmy(ticket.reportedAt) })} · {d(ticket.title)}
            </span>
          )}
        </span>
        <ChevronDown className={cn("size-[22px] shrink-0 transition-transform duration-200", open && "rotate-180")} style={{ color: tl.muted }} />
      </button>
      <div className="grid transition-[grid-template-rows] duration-[240ms] ease-out" style={{ gridTemplateRows: open ? "1fr" : "0fr" }}>
        <div className="overflow-hidden">
          <div className="border-t p-3" style={{ borderColor: tl.line }}>
            <div className="flex gap-1">
              {steps.map((s, k) => (
                <div key={s} className="min-w-0 flex-1">
                  <div className="h-1 rounded-sm" style={{ background: k <= step ? tl.text : tl.line }} />
                  <div className="mt-1 truncate text-[11.5px]" style={{ color: k === step ? tl.text : tl.muted, fontWeight: k === step ? 700 : 400 }}>
                    {s}
                  </div>
                </div>
              ))}
            </div>
            <RepairField label={t("วันที่แจ้งซ่อม")} value={tx.dmy(ticket.reportedAt)} detail={`${d(ticket.title)} — ${d(ticket.detail)}`} />
            {step >= 1 && <RepairField label={t("วันที่เริ่มดำเนินการ")} value={tx.dmy(ticket.updatedAt)} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function RepairField({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="mt-2.5">
      <div className="text-[11.5px]" style={{ color: tl.muted }}>
        {label}
      </div>
      <div className="text-[13px] font-semibold">{value}</div>
      {detail && <div className="mt-0.5 text-[12.5px] leading-snug">{detail}</div>}
    </div>
  );
}
