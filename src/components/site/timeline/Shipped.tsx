// ภาพประกอบส่วน "งาน UI ที่ทำในรอบเดียวกัน" ของหน้าเจาะลึก — เรนเดอร์ฝั่งเซิร์ฟเวอร์ (แอนิเมชันเป็น CSS ล้วน)

import { ArrowDown, ArrowRight, ArrowUp, MousePointerClick } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { featureIcons } from "@/components/site/icons";
import type { Shipped } from "@/content/timeline";
import { cn } from "@/lib/cn";
import type { L, Locale } from "@/lib/i18n";

export function ShippedCard({ item, locale, demoHref, figure, hidePoints }: { item: Shipped; locale: Locale; demoHref: string; figure?: ReactNode; hidePoints?: boolean }) {
  const Icon = featureIcons[item.icon];
  return (
    <article className="flex min-w-0 flex-col rounded-[22px] border border-line bg-white p-6 sm:p-7">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-leaf-100 text-leaf-800">{Icon && <Icon className="size-5" />}</span>
        <span className="font-mono text-[12px] text-mute">{item.tag}</span>
      </div>
      <h3 className="mt-4 text-[19px] font-semibold leading-snug text-ink">{item.title[locale]}</h3>
      <div className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.16em] text-red-700">Problem</div>
      <p className="mt-1 text-[14.5px] leading-[1.75] text-ink-2">{item.problem[locale]}</p>
      {!hidePoints && (
        <>
          <div className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.16em] text-leaf-700">Approach</div>
          <ul className="mt-1.5 space-y-2 text-[14.5px] leading-[1.7] text-ink-2">
            {item.points.map((p) => (
              <li key={p.en} className="flex gap-2.5">
                <span className="mt-[10px] size-1.5 shrink-0 rounded-full bg-leaf-500" />
                <span>{p[locale]}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {figure && <div className="mt-5">{figure}</div>}
      <div className="mt-auto pt-5">
        <Link href={demoHref} className="group inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-3.5 py-1.5 text-[13.5px] text-ink transition hover:border-ink/40">
          <MousePointerClick className="size-4 shrink-0 text-leaf-700" />
          <span>
            <b className="font-semibold">Demo</b> · {item.demo.hint[locale]}
          </span>
          <ArrowRight className="size-3.5 shrink-0 transition group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}

// ─────────────────────────── แถบเมนู : ตัวอักษรสองชั้น ───────────────────────────

const menu: L[] = [
  { th: "หน้าหลัก", en: "Home" },
  { th: "พื้นที่เช่า", en: "Rental areas" },
  { th: "ผู้เช่า", en: "Tenants" },
  { th: "รายงาน", en: "Reports" },
];

/** แถบเมนูย่อส่วน — animate = วนเลื่อน (CSS) / ไม่งั้นหยุดภาพที่ตำแหน่ง pillY */
function MiniMenu({ locale, row, text, pillY, animate }: { locale: Locale; row: number; text: number; pillY?: number; animate?: boolean }) {
  const rows = (on: boolean) =>
    menu.map((m) => (
      <li key={m.en} className={cn("flex items-center gap-2.5 whitespace-nowrap px-3 font-semibold", on ? "text-leaf-900" : "text-slate-500")} style={{ height: row, fontSize: text }}>
        <span className={cn("size-3 shrink-0 rounded-[4px] border-2", on ? "border-leaf-700" : "border-slate-300")} />
        {m[locale]}
      </li>
    ));
  return (
    <div className="relative rounded-xl border border-line bg-white p-2">
      <ul>{rows(false)}</ul>
      <div className={cn("pointer-events-none absolute inset-x-2 top-2 overflow-hidden rounded-lg bg-[#E7F5D3] shadow-[inset_3px_0_0_#6E9B3E]", animate && "animate-sb-pill")} style={{ height: row, transform: animate ? undefined : `translateY(${pillY}px)` }}>
        <ul className={cn(animate && "animate-sb-pill-inner")} style={{ transform: animate ? undefined : `translateY(${-(pillY ?? 0)}px)` }}>
          {rows(true)}
        </ul>
      </div>
    </div>
  );
}

export function SidebarFigure({ locale }: { locale: Locale }) {
  const th = locale === "th";
  const row = 46;
  return (
    <figure className="grid grid-cols-1 gap-4 rounded-2xl border border-line bg-[#F7F6F1] p-4 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)]">
      <div>
        <div className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-mute">Looping · 3× slower</div>
        <MiniMenu locale={locale} row={36} text={13} animate />
      </div>
      <div>
        <div className="mb-2 font-mono text-[10.5px] uppercase tracking-[0.16em] text-mute">Paused mid-slide</div>
        <div className="relative">
          {/* ขอบบน-ล่างของไฮไลต์ผ่ากลางชื่อเมนูสองแถวพอดี */}
          <MiniMenu locale={locale} row={row} text={17} pillY={row * 1.5} />
          {[0, 1].map((k) => (
            <span key={k} className="pointer-events-none absolute -right-1 left-[64%] border-t border-dashed border-red-500/80" style={{ top: 8 + row * (1.5 + k) }} />
          ))}
        </div>
      </div>
      <figcaption className="text-[13px] leading-relaxed text-ink-2 sm:col-span-2">
        {th
          ? "ชั้นล่างเป็นเมนูตัวอักษรเทา ชั้นบนเป็นเมนูชุดเดียวกันสีเขียวที่อยู่ในพื้นไฮไลต์ — พื้นเลื่อนลง ชั้นในเลื่อนสวนขึ้นเท่ากัน ตัวอักษรสองชั้นจึงทับกันพอดี และสีเปลี่ยนตรงขอบพื้น (เส้นประ) แม้จะผ่ากลางตัวอักษร"
          : "The bottom layer is the menu in grey; the top layer is the same menu in green, inside the pill. The pill slides down while its contents slide up by the same amount, so both layers stay aligned and the color changes right at the pill's edge (dashed line) — even through the middle of a word."}
      </figcaption>
    </figure>
  );
}

// ─────────────────────────── เปลี่ยนหน้า 3 จังหวะ ───────────────────────────

/** จอย่อส่วน : แถบเมนูซ้าย + บล็อกเนื้อหา — step 0 จางออก / 1 เฟรมว่าง / 2 หน้าใหม่ลอยขึ้น */
function MiniScreen({ step }: { step: 0 | 1 | 2 }) {
  const pill = step === 0 ? 27 : 44;
  return (
    <div className="flex h-[104px] overflow-hidden rounded-lg border border-line bg-[#EDEFF3]">
      <div className="relative w-9 shrink-0 border-r border-line bg-white px-1.5 pt-2">
        <div className="absolute inset-x-1 h-3.5 rounded bg-[#E7F5D3] shadow-[inset_2px_0_0_#6E9B3E]" style={{ top: pill }} />
        {[10, 27, 44, 61, 78].map((y) => (
          <span key={y} className="absolute left-2.5 h-1 w-4 rounded-full bg-slate-300" style={{ top: y + 5 }} />
        ))}
        {step === 0 && <ArrowDown className="absolute left-[22px] top-[50px] size-3 text-leaf-700" strokeWidth={3} />}
      </div>
      <div className="relative flex-1 p-2.5">
        {step === 1 ? (
          <div className="grid h-full place-items-center rounded-md border border-dashed border-slate-300 font-mono text-[10px] text-mute">1 frame</div>
        ) : (
          <div className={cn("space-y-1.5", step === 0 && "opacity-35")} style={step === 2 ? { transform: "translateY(4px)" } : undefined}>
            <div className="h-3 w-2/3 rounded bg-slate-400/70" />
            <div className="flex gap-1.5">
              <div className="h-9 flex-1 rounded bg-white" />
              <div className="h-9 flex-1 rounded bg-white" />
              <div className="h-9 flex-1 rounded bg-white" />
            </div>
            <div className="h-6 rounded bg-white" />
          </div>
        )}
        {step === 2 && <ArrowUp className="absolute right-2 top-2 size-3.5 text-leaf-700" strokeWidth={3} />}
      </div>
    </div>
  );
}

export function SwitchSteps({ locale, steps }: { locale: Locale; steps: L[] }) {
  const tags = ["140ms", "blank frame → build", "220ms"];
  return (
    <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {steps.map((s, i) => (
        <li key={s.en} className="rounded-2xl border border-line bg-[#F7F6F1] p-3">
          <MiniScreen step={i as 0 | 1 | 2} />
          <div className="mt-2.5 flex items-center gap-2">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-leaf-600 font-mono text-[10.5px] font-semibold text-white">{i + 1}</span>
            <span className="font-mono text-[11px] text-mute">{tags[i]}</span>
          </div>
          <p className="mt-1.5 text-[13.5px] leading-[1.65] text-ink-2">{s[locale]}</p>
        </li>
      ))}
    </ol>
  );
}
