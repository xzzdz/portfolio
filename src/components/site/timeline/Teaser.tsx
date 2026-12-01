import { ArrowRight, Monitor } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { dailyDemoQuery, timeline } from "@/content/timeline";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n";

/** การ์ดชวนอ่านหน้าเจาะลึก "มุมมองวันที่" — ใช้ที่หน้าแรก (home) และท้ายเคสสตัดี้ Web Admin (case) */
export function TimelineTeaser({ locale, variant }: { locale: Locale; variant: "home" | "case" }) {
  const th = locale === "th";
  const href = `/${locale}/projects/chaoperty-web-admin/${timeline.slug}`;
  const demo = `/${locale}/demo/web-admin?${dailyDemoQuery}`;
  const shot = `/shots/${variant === "case" ? "webadmin-timeline-panel" : "webadmin-timeline"}${locale === "en" ? "-en" : ""}.webp`;
  const points = ["mask", "overlap", "guard"].map((id) => timeline.notes.find((n) => n.id === id)!.title[locale]);

  return (
    <article className={cn("group grid overflow-hidden rounded-[28px] border bg-white lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]", variant === "home" ? "border-leaf-300" : "border-line")}>
      <div className="flex flex-col p-7 sm:p-10">
        <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11.5px] uppercase tracking-[0.16em] text-mute">
          <span className="rounded-full bg-leaf-600 px-2 py-0.5 tracking-[0.12em] text-white">New</span>
          <span className="text-leaf-700">Feature deep dive</span>
          <span className="h-px w-6 bg-line" />
          Nov 2026
        </div>
        <h3 className="mt-4 text-[28px] font-semibold leading-tight tracking-tight text-ink sm:text-[32px]">{timeline.name[locale]}</h3>
        <p className="mt-3 text-pretty text-[15.5px] leading-[1.8] text-mute">{timeline.tagline[locale]}</p>
        <div className="mt-5 text-[12.5px] font-semibold uppercase tracking-wide text-ink-2">{th ? "ปัญหาที่แก้ระหว่างทาง" : "Problems solved along the way"}</div>
        <ul className="mt-2 space-y-1.5">
          {points.map((p) => (
            <li key={p} className="flex gap-2.5 text-[14.5px] leading-snug text-ink-2">
              <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-leaf-600" />
              {p}
            </li>
          ))}
          <li className="flex gap-2.5 text-[14.5px] leading-snug text-mute">
            <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-line" />
            {th ? "และอีก 5 เรื่อง พร้อมเดโม่ให้ลองกดเอง" : "…and five more, with a demo to try"}
          </li>
        </ul>
        <Link href={`${href}#also-shipped`} className="mt-4 inline-flex w-fit items-center gap-1.5 text-[14px] font-medium text-leaf-800 underline decoration-leaf-300 underline-offset-4 transition hover:decoration-leaf-700">
          {th ? "+ งาน UI ในรอบเดียวกัน : แถบเมนูใหม่ · การเปลี่ยนหน้า · รายงานหลายโซน · ยกเลิกล่วงหน้า 90 วัน" : "+ UI work from the same release: new sidebar · page switching · multi-zone reports · 90-day scheduled cancellation"}
        </Link>
        <div className="mt-auto flex flex-wrap gap-3 pt-8">
          <Link href={href} className="flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14.5px] font-medium text-white transition hover:bg-ink-2">
            {th ? "อ่านเบื้องหลัง" : "Read the deep dive"} <ArrowRight className="size-4" />
          </Link>
          <Link href={demo} className="flex h-11 items-center gap-2 rounded-full border border-leaf-300 px-5 text-[14.5px] font-medium text-leaf-800 transition hover:bg-leaf-50">
            <Monitor className="size-4" /> {th ? "ลองในเดโม่" : "Try it in the demo"}
          </Link>
        </div>
      </div>
      <Link href={href} className="relative flex min-h-[300px] items-center justify-center overflow-hidden bg-[linear-gradient(150deg,#E6F2D6,#CFE6B0_60%,#B1D584)] p-5 sm:p-8" aria-label={timeline.name[locale]}>
        <div className="dot-grid absolute inset-0 opacity-40" />
        <Image src={shot} alt={timeline.name[locale]} width={1594} height={1042} className="relative h-auto w-full max-w-[640px] transition duration-500 group-hover:-translate-y-1 group-hover:scale-[1.015]" sizes="(min-width: 1024px) 640px, 100vw" />
      </Link>
    </article>
  );
}
