"use client";

// มุมมองทั้งปี : เลื่อนปีเร็วๆ 3 ครั้ง → คำขอปี 2568 / 2569 / 2570 ตอบกลับสลับลำดับ (โหลดทีละโซน ทีละปี)
// เทียบตารางที่ "แสดงคำตอบล่าสุดที่มาถึง" กับตารางที่ใช้ dataKey + เลขคำขอ (SsViewModel)

import { Check, Play, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { L, Locale } from "@/lib/i18n";

const reqs: { id: number; year: L; sent: number; took: number }[] = [
  { id: 1, year: { th: "2568", en: "2025" }, sent: 0, took: 2300 },
  { id: 2, year: { th: "2569", en: "2026" }, sent: 350, took: 550 },
  { id: 3, year: { th: "2570", en: "2027" }, sent: 700, took: 900 },
];
const END = 2900;

export function RaceSimulator({ locale }: { locale: Locale }) {
  const th = locale === "th";
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  // เล่นเองครั้งแรกเมื่อเลื่อนมาเห็น
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started.current) {
        started.current = true;
        setPlaying(true);
      }
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const done = window.setTimeout(() => {
        setT(END);
        setPlaying(false);
      }, 0);
      return () => window.clearTimeout(done);
    }
    let raf = 0;
    const begin = performance.now();
    const tick = (now: number) => {
      const next = Math.min(END, now - begin);
      setT(next);
      if (next < END) raf = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const sent = reqs.filter((r) => r.sent <= t);
  const want = sent.at(-1);
  const arrived = reqs.filter((r) => r.sent + r.took <= t).sort((a, b) => a.sent + a.took - (b.sent + b.took));
  const naive = arrived.at(-1);
  const guarded = want && arrived.some((r) => r.id === want.id) ? want : undefined;
  const m = (r?: { year: L }) => (r ? r.year[locale] : "—");
  const pct = (ms: number) => `${(ms / END) * 100}%`;

  return (
    <div ref={box} className="rounded-[24px] border border-line bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => { setT(0); setPlaying(true); }} className="flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-[13.5px] font-medium text-white transition hover:bg-ink-2">
          {t >= END ? <RotateCcw className="size-4" /> : <Play className="size-4" />}
          {th ? "เลื่อนปีเร็วๆ 3 ครั้ง" : "Flip years 3× quickly"}
        </button>
        <span className="font-mono text-[12px] text-mute">t = {Math.round(t)} ms</span>
        <span className="ml-auto text-[13px] text-ink-2">
          {th ? "ปีที่เลือกอยู่ :" : "Selected year:"} <b className="text-ink">{m(want)}</b>
        </span>
      </div>

      {/* เส้นเวลาของคำขอ */}
      <div className="relative mt-5 space-y-2.5">
        {reqs.map((r) => {
          const arrivedNow = r.sent + r.took <= t;
          const stale = arrivedNow && want && r.id !== want.id;
          return (
            <div key={r.id} className="grid grid-cols-[86px_1fr] items-center gap-3 sm:grid-cols-[120px_1fr]">
              <div className="text-[12.5px] text-ink-2">
                <span className="font-mono text-mute">#{r.id}</span> {th ? "ปี" : ""} <b>{r.year[locale]}</b>
              </div>
              <div className="relative h-7 rounded-lg bg-paper">
                {r.sent <= t && <div className="absolute inset-y-1.5 rounded-md bg-sapphire-200" style={{ left: pct(r.sent), width: pct(Math.min(t, r.sent + r.took) - r.sent) }} />}
                {arrivedNow && (
                  <span className={cn("absolute top-1/2 flex -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold", stale ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-800")} style={{ left: `min(${pct(r.sent + r.took)}, calc(100% - 110px))` }}>
                    {stale ? <X className="size-3" /> : <Check className="size-3" />}
                    {stale ? (th ? "ทิ้ง (เก่า)" : "dropped (stale)") : th ? "ใช้" : "used"}
                  </span>
                )}
              </div>
            </div>
          );
        })}
        <div className="pointer-events-none absolute inset-y-0 left-[98px] right-0 sm:left-[132px]">
          <div className="absolute inset-y-0 w-px bg-ink/40" style={{ left: pct(t) }} />
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Pane title={th ? "แสดงคำตอบล่าสุดที่มาถึง" : "Show whatever arrived last"} want={m(want)} shown={naive ? m(naive) : null} waiting={!naive} th={th} />
        <Pane title={th ? "dataKey + เลขคำขอ (ระบบจริง)" : "dataKey + request id (shipped)"} want={m(want)} shown={guarded ? m(guarded) : null} waiting={!guarded} th={th} guarded />
      </div>
    </div>
  );
}

function Pane({ title, want, shown, waiting, th, guarded }: { title: string; want: string; shown: string | null; waiting: boolean; th: boolean; guarded?: boolean }) {
  const ok = shown !== null && shown === want;
  return (
    <div className={cn("rounded-2xl border p-4", guarded ? "border-emerald-200 bg-emerald-50/40" : "border-line bg-paper/50")}>
      <div className="flex items-center justify-between gap-2">
        <div className="text-[13.5px] font-semibold text-ink">{title}</div>
        {!waiting && (
          <span className={cn("flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", ok ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800")}>
            {ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}
            {ok ? (th ? "ตรงกับที่เลือก" : "matches") : th ? "ไม่ตรง!" : "wrong year!"}
          </span>
        )}
      </div>
      <div className="mt-3 rounded-xl border border-line bg-white p-3">
        {waiting ? (
          <div className="space-y-1.5">
            <div className="h-2 w-24 animate-pulse rounded bg-[#F1F2F0]" />
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex gap-1.5">
                <div className="h-4 w-12 animate-pulse rounded bg-[#F1F2F0]" />
                <div className="h-4 flex-1 animate-pulse rounded bg-[#F1F2F0]/70" />
              </div>
            ))}
            <div className="pt-1 text-[11.5px] text-mute">{th ? "โครงตาราง — รอข้อมูลของปีที่เลือก" : "Skeleton — waiting for the selected year"}</div>
          </div>
        ) : (
          <div>
            <div className="text-[12px] text-mute">{th ? "ตารางกำลังแสดงข้อมูลปี" : "Table is showing data for"}</div>
            <div className={cn("text-[26px] font-semibold leading-tight", ok ? "text-ink" : "text-red-700")}>{shown}</div>
            <div className="text-[12px] text-mute">
              {th ? "หัวตารางบอกว่าดูปี" : "while the header says"} <b className="text-ink-2">{want}</b>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
