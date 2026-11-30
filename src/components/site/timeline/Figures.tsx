// ภาพประกอบหน้าเจาะลึก "ตารางเช่าตามช่วงเวลา" — เรนเดอร์ฝั่งเซิร์ฟเวอร์ (ไม่มี state)

import { Check, Users } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { chainLayout, type Booking } from "@/demo/timeline";
import { cn } from "@/lib/cn";
import type { L, Locale } from "@/lib/i18n";

const c = {
  green: "#7CB342",
  greenDark: "#55862A",
  occBg: "#E5F1D6",
  occBorder: "#BCD99A",
  emptyBg: "#F1F2F0",
  idleBorder: "#CDD3C6",
  weekendHead: "#F7F1E5",
  line: "#E7E9E4",
  closedBg: "#F6F3F2",
  closedLine: "#E6DCD9",
  closedText: "#A2584A",
  chain: "#9EA694",
};
const hatch: CSSProperties = { backgroundColor: c.closedBg, backgroundImage: `repeating-linear-gradient(135deg, ${c.closedLine} 0 1px, transparent 1px 7px)` };

function Tick() {
  return (
    <span className="grid size-[17px] place-items-center rounded-full" style={{ background: c.green }}>
      <Check className="size-[11px] text-white" strokeWidth={3.2} />
    </span>
  );
}

function Num({ n, className }: { n: number; className?: string }) {
  return <span className={cn("grid size-5 shrink-0 place-items-center rounded-full bg-ink font-mono text-[11px] font-semibold text-white ring-2 ring-white", className)}>{n}</span>;
}

// ─────────────────────────── กายวิภาคของตาราง ───────────────────────────

type Cell = "on" | "two" | "idle" | "empty" | "closed";
const rows: { name: string; status: L; tone: { bg: string; fg: string; text: string }; shared?: boolean; cells: Cell[] }[] = [
  { name: "E01", status: { th: "เช่าอยู่", en: "Occupied" }, tone: { bg: "#FEE2E2", fg: "#DC2626", text: "#991B1B" }, shared: true, cells: ["on", "on", "on", "closed", "on", "two", "two"] },
  { name: "E02", status: { th: "เช่าอยู่", en: "Occupied" }, tone: { bg: "#FEE2E2", fg: "#DC2626", text: "#991B1B" }, cells: ["idle", "idle", "idle", "closed", "idle", "on", "on"] },
  { name: "E03", status: { th: "ว่าง", en: "Vacant" }, tone: { bg: "#D1FAE5", fg: "#059669", text: "#065F46" }, cells: ["empty", "empty", "empty", "closed", "empty", "empty", "empty"] },
  { name: "E07", status: { th: "เช่าอยู่", en: "Occupied" }, tone: { bg: "#FEE2E2", fg: "#DC2626", text: "#991B1B" }, cells: ["idle", "idle", "on", "closed", "idle", "on", "idle"] },
];
const days = { th: ["จ.", "อ.", "พ.", "ปิด", "ศ.", "ส.", "อา."], en: ["Mon", "Tue", "Wed", "Closed", "Fri", "Sat", "Sun"] };

export function TimelineAnatomy({ locale, callouts }: { locale: Locale; callouts: { n: number; text: L }[] }) {
  return (
    <div className="grid gap-6 rounded-[24px] border border-line bg-white p-5 sm:p-7 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="overflow-x-auto">
        <div className="relative min-w-[520px] overflow-hidden rounded-xl border" style={{ borderColor: c.line }}>
          <div className="flex h-11 border-b" style={{ borderColor: c.line }}>
            <div className="flex w-[150px] shrink-0 items-center border-r bg-[#EEF3E8] px-3 text-[13px] font-bold" style={{ borderColor: c.line }}>
              {locale === "th" ? "พื้นที่เช่า" : "Stalls"}
            </div>
            {days[locale].map((d, i) => (
              <div key={d} className="relative flex flex-1 flex-col items-center justify-center border-r text-[11px] font-semibold" style={{ borderColor: c.line, background: i === 3 ? c.closedBg : i >= 5 ? c.weekendHead : "#fff", color: i === 3 ? c.closedText : "#4B5049" }}>
                {d}
                {i === 0 && <span className="mt-0.5 rounded-full px-1.5 text-[9.5px] font-bold leading-[14px] text-white" style={{ background: c.greenDark }}>30/11</span>}
                {i === 0 && <Num n={7} className="absolute -right-2 -top-0.5 z-10" />}
                {i === 3 && <Num n={5} className="absolute -right-2 top-1 z-10" />}
              </div>
            ))}
          </div>
          {rows.map((r, ri) => (
            <div key={r.name} className="flex h-[34px] border-b last:border-b-0" style={{ borderColor: c.line }}>
              <div className="relative flex w-[150px] shrink-0 items-center gap-1 border-r pr-2" style={{ background: r.tone.bg, borderColor: c.line }}>
                <span className="h-full w-1" style={{ background: r.tone.fg }} />
                <span className="ml-1.5 flex-1 text-[12.5px] font-bold">{r.name}</span>
                {r.shared && <Users className="size-3.5 text-[#4F46E5]" strokeWidth={2.4} />}
                <span className="text-[10.5px] font-semibold" style={{ color: r.tone.text }}>
                  {r.status[locale]}
                </span>
                {ri === 0 && <Num n={6} className="absolute -right-2.5 -bottom-2.5 z-10" />}
              </div>
              {r.cells.map((cell, ci) => (
                <div key={ci} className="relative flex-1 px-[2.5px] py-[4px]">
                  <span
                    className="grid h-full w-full place-items-center rounded-[5px]"
                    style={
                      cell === "on" || cell === "two"
                        ? { background: c.occBg, border: `1px solid ${c.occBorder}` }
                        : cell === "idle"
                          ? { background: "#fff", border: `1.2px solid ${c.idleBorder}` }
                          : cell === "closed"
                            ? { ...hatch, border: `1px solid ${c.closedLine}` }
                            : { background: c.emptyBg }
                    }
                  >
                    {cell === "on" && <Tick />}
                    {cell === "two" && <span className="grid size-[17px] place-items-center rounded-full text-[10.5px] font-bold text-white" style={{ background: c.greenDark }}>2</span>}
                  </span>
                  {ri === 0 && ci === 1 && <Num n={1} className="absolute -right-1.5 -top-1.5 z-10" />}
                  {ri === 1 && ci === 1 && <Num n={2} className="absolute -right-1.5 -top-1.5 z-10" />}
                  {ri === 2 && ci === 2 && <Num n={3} className="absolute -right-1.5 -top-1.5 z-10" />}
                  {ri === 0 && ci === 6 && <Num n={4} className="absolute -right-1 -top-1.5 z-10" />}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <ol className="space-y-2.5 self-center">
        {callouts.map((co) => (
          <li key={co.n} className="flex gap-3 text-[14.5px] leading-relaxed text-ink-2">
            <Num n={co.n} className="mt-0.5 ring-0" />
            <span>{co.text[locale]}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ─────────────────────────── สายต่อสัญญาแบบ git ───────────────────────────

type ChainItem = { no: string; who: L; span: string; key: string; quote?: boolean; tone: string };
const chainItems: ChainItem[] = [
  { no: "CT69-041", who: { th: "ขนมโตเกียว · ส.–อา.", en: "Tokyo pancakes · Sat–Sun" }, span: "11-2026 → 05-2027", key: "Y", tone: "#DC2626" },
  { no: "CT69-040", who: { th: "ไอศกรีมกะทิ · จ.–ศ.", en: "Coconut ice cream · Mon–Fri" }, span: "07-2026 → 07-2027", key: "X", tone: "#DC2626" },
  { no: "QT69-005", who: { th: "ใบเสนอราคา · ส.–อา.", en: "Quotation · Sat–Sun" }, span: "06-2026", key: "Q", quote: true, tone: "#2563EB" },
  { no: "CT68-030", who: { th: "ขนมโตเกียว · ส.–อา.", en: "Tokyo pancakes · Sat–Sun" }, span: "11-2025 → 10-2026", key: "Y", tone: "#64748B" },
  { no: "CT68-021", who: { th: "ไอศกรีมกะทิ · จ.–ศ.", en: "Coconut ice cream · Mon–Fri" }, span: "01-2026 → 07-2026", key: "X", tone: "#64748B" },
  { no: "CT67-011", who: { th: "ไอศกรีมกะทิ · จ.–ศ.", en: "Coconut ice cream · Mon–Fri" }, span: "01-2025 → 12-2025", key: "X", tone: "#64748B" },
];

export function ChainFigure({ locale }: { locale: Locale }) {
  const list = chainItems.map((it) => ({ chainKey: it.key, isQuote: !!it.quote }) as Booking);
  const layout = chainLayout(list);
  const laneW = 14;
  const x = (l: number) => laneW * l + laneW / 2;
  return (
    <div className="rounded-[24px] border border-line bg-white p-5 sm:p-7">
      <div className="mx-auto max-w-[460px]">
        {chainItems.map((it, i) => {
          const row = layout.rows[i];
          return (
            <div key={it.no} className="flex items-stretch">
              <div className="relative shrink-0" style={{ width: layout.lanes * laneW + 10 }}>
                {row.through.map((l) => (
                  <span key={l} className="absolute inset-y-0 w-[2px]" style={{ left: x(l) - 1, background: c.chain }} />
                ))}
                {row.node !== null && (row.up || row.down) && <span className="absolute w-[2px]" style={{ left: x(row.node) - 1, top: row.up ? 0 : "calc((100% - 8px) / 2)", bottom: row.down ? 0 : "calc((100% + 8px) / 2)", background: c.chain }} />}
                {row.node !== null && <span className="absolute h-[2px]" style={{ left: x(row.node), right: 0, top: "calc((100% - 8px) / 2 - 1px)", background: c.chain }} />}
                {row.node !== null && <span className="absolute size-2.5 rounded-full border-2 bg-white" style={{ left: x(row.node) - 5, top: "calc((100% - 8px) / 2 - 5px)", borderColor: c.chain }} />}
              </div>
              <div className="min-w-0 flex-1 pb-2">
                <div className="relative overflow-hidden rounded-lg border bg-white py-1.5 pl-4 pr-3" style={{ borderColor: c.line }}>
                  <span className="absolute inset-y-0 left-0 w-[5px]" style={{ background: it.tone }} />
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-[13px] font-semibold text-ink">{it.no}</span>
                    <span className="font-mono text-[11px] text-mute">{it.span}</span>
                  </div>
                  <div className="truncate text-[12px] text-mute">{it.who[locale]}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mx-auto mt-3 max-w-[460px] text-[13px] leading-relaxed text-mute">
        {locale === "th"
          ? "ล็อกแชร์เดียวกันมีสองสายต่อสัญญาซ้อนกัน : สายไอศกรีม (จ.–ศ.) กับสายขนมโตเกียว (ส.–อา.) — แต่ละสายได้หนึ่งช่องเส้น สายที่ช่วงแถวไม่ทับกันใช้ช่องเดียวกันได้ ใบเสนอราคาไม่อยู่ในสาย"
          : "One shared stall, two overlapping renewal chains: the ice-cream chain (Mon–Fri) and the Tokyo-pancake chain (Sat–Sun). Each chain gets one lane, chains whose rows don't overlap reuse a lane, and quotations stay out of the chains."}
      </p>
    </div>
  );
}

// ─────────────────────────── โค้ด ───────────────────────────

export function CodeBlock({ title, tone, children }: { title: string; tone: "bad" | "good"; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#2B2F36] bg-[#15171C]">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2 text-[12px]">
        <span className={cn("size-2 rounded-full", tone === "bad" ? "bg-red-400" : "bg-emerald-400")} />
        <span className="font-mono text-white/70">{title}</span>
      </div>
      <pre className="overflow-x-auto px-4 py-3 font-mono text-[12.5px] leading-[1.7] text-[#E6E6E6]">{children}</pre>
    </div>
  );
}

/** ไฮไลต์ไวยากรณ์แบบง่าย : comment / keyword / string */
export function Dart({ code }: { code: string }) {
  return (
    <>
      {code.split("\n").map((line, i) => {
        const at = line.indexOf("//");
        const body = at >= 0 ? line.slice(0, at) : line;
        const comment = at >= 0 ? line.slice(at) : "";
        const parts = body.split(/(\b(?:final|return|if|null|Future|void|identical|onError)\b)/g);
        return (
          <div key={i}>
            {parts.map((p, k) => (/^(final|return|if|null|void|onError)$/.test(p) ? <span key={k} className="text-[#C792EA]">{p}</span> : /^(Future|identical)$/.test(p) ? <span key={k} className="text-[#82AAFF]">{p}</span> : <span key={k}>{p}</span>))}
            {comment && <span className="text-[#7F8C98]">{comment}</span>}
            {line === "" && " "}
          </div>
        );
      })}
    </>
  );
}

// ─────────────────────────── tooltip ภาษาไทย ───────────────────────────

export function TooltipFigure({ locale }: { locale: Locale }) {
  const lines = ["E07 · 2 ธ.ค. 2569", "สัญญา CT69-018 · น้ำปั่นเฟรชชี่", "· เช่าอยู่ · ขายพุธ + เสาร์"];
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <div className="mb-1.5 text-[12px] font-semibold text-red-700">{locale === "th" ? "ก่อน — ต่อด้วย '\\n'" : "Before — joined with '\\n'"}</div>
        {/* บรรทัดที่ยาวที่สุดรอด นอกนั้นคำไทยถูกตัดขึ้นบรรทัดใหม่ทุกคำ */}
        <div className="inline-block max-w-[210px] rounded-md bg-[#323232] px-2.5 py-1.5 text-[12px] leading-[1.45] text-white">
          {lines[0].split(" ").map((w, i) => (
            <div key={`a${i}`}>{w}</div>
          ))}
          <div className="whitespace-nowrap">{lines[1]}</div>
          {lines[2].split(" ").map((w, i) => (
            <div key={`c${i}`}>{w}</div>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-1.5 text-[12px] font-semibold text-emerald-700">{locale === "th" ? "หลัง — บรรทัดละ Text" : "After — one Text per line"}</div>
        <div className="inline-block rounded-md bg-[#323232] px-2.5 py-1.5 text-[12px] leading-[1.45] text-white">
          {lines.map((l) => (
            <div key={l} className="whitespace-nowrap">
              {l}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────── จังหวะแอนิเมชันตอนปิดแผง ───────────────────────────

/** ความทึบของแผงตอนปิด : เดิมหมดใน ~100ms / ใหม่ทึบไว้ 40% แรกแล้วค่อยจาง (ตำแหน่งเลื่อนแบบ easeInOutCubic) */
export function MotionFigure({ locale }: { locale: Locale }) {
  const W = 300;
  const H = 120;
  const pad = 26;
  const X = (ms: number) => pad + (ms / 320) * (W - pad - 8);
  const Y = (v: number) => 10 + (1 - v) * (H - 34);
  const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const pts = (f: (ms: number) => number) => Array.from({ length: 33 }, (_, i) => `${X(i * 10).toFixed(1)},${Y(f(i * 10)).toFixed(1)}`).join(" ");
  const oldOpacity = (ms: number) => Math.max(0, 1 - ms / 100);
  const newOpacity = (ms: number) => (ms < 128 ? 1 : Math.max(0, 1 - ease((ms - 128) / 192)));
  const position = (ms: number) => 1 - ease(ms / 320);
  const th = locale === "th";
  return (
    <figure className="rounded-2xl border border-line bg-white p-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={th ? "กราฟความทึบของแผงตอนปิด" : "Panel opacity while closing"}>
        <line x1={pad} y1={Y(0)} x2={W - 8} y2={Y(0)} stroke="#DCD9D1" />
        <line x1={pad} y1={Y(1)} x2={pad} y2={Y(0)} stroke="#DCD9D1" />
        <text x={pad - 6} y={Y(1) + 4} fontSize="9" textAnchor="end" fill="#61666F">1</text>
        <text x={pad - 6} y={Y(0) + 3} fontSize="9" textAnchor="end" fill="#61666F">0</text>
        {[0, 100, 200, 320].map((ms) => (
          <text key={ms} x={X(ms)} y={H - 8} fontSize="9" textAnchor={ms === 320 ? "end" : "middle"} fill="#61666F">
            {ms}ms
          </text>
        ))}
        <polyline points={pts(position)} fill="none" stroke="#B6CDF4" strokeWidth="2" strokeDasharray="1 3" strokeLinecap="round" />
        <polyline points={pts(oldOpacity)} fill="none" stroke="#DC2626" strokeWidth="2" strokeDasharray="5 3" />
        <polyline points={pts(newOpacity)} fill="none" stroke={c.greenDark} strokeWidth="2.4" />
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-ink-2">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-red-600" /> {th ? "ความทึบเดิม" : "Old opacity"}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4" style={{ background: c.greenDark }} /> {th ? "ความทึบใหม่" : "New opacity"}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dotted border-sapphire-300" /> {th ? "ระยะที่ยังอยู่บนจอ" : "Distance still on screen"}
        </span>
      </figcaption>
    </figure>
  );
}

// ─────────────────────────── ชื่อเทสต์ ───────────────────────────

export function TestLog({ locale, tests, footer }: { locale: Locale; tests: L[]; footer: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#2B2F36] bg-[#15171C]">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2 font-mono text-[12px] text-white/60">
        <span className="size-2 rounded-full bg-white/30" />
        test/daily_view_test.dart · daily_view_viewmodel_test.dart · daily_area_bridge_test.dart
      </div>
      <ul className="space-y-1 px-4 py-3 font-mono text-[12.5px] leading-[1.6] text-[#E6E6E6]">
        {tests.map((tt) => (
          <li key={tt.en} className="flex gap-2">
            <span className="text-[#C792EA]">test</span>
            <span className="text-[#C3E88D]">&apos;{tt[locale]}&apos;</span>
          </li>
        ))}
        <li className="pt-1 text-white/50">{footer}</li>
      </ul>
    </div>
  );
}
