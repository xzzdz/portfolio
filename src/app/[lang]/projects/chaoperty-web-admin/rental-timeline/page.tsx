import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Maximize2, MousePointerClick } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { WebAdminEmbed } from "@/components/demo/DemoEmbeds";
import { TimelineArchitecture } from "@/components/site/Architecture";
import { Kicker } from "@/components/site/CaseStudy";
import { featureIcons } from "@/components/site/icons";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { CodeBlock, Dart, TestLog } from "@/components/site/timeline/Figures";
import { RaceSimulator } from "@/components/site/timeline/RaceSimulator";
import { ShippedCard, SidebarFigure, SwitchSteps } from "@/components/site/timeline/Shipped";
import { WeekdayDecoder } from "@/components/site/timeline/WeekdayDecoder";
import { getProject } from "@/content/projects";
import { ui } from "@/content/site";
import { dailyDemoQuery, timeline, type Note } from "@/content/timeline";
import { cn } from "@/lib/cn";
import { hasLocale, type L, type Locale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/projects/chaoperty-web-admin/rental-timeline">): Promise<Metadata> {
  const { lang } = await params;
  const l = hasLocale(lang) ? lang : "th";
  return { title: `${timeline.name[l]} · Chaoperty Web Admin`, description: timeline.tagline[l] };
}

const wrap = "mx-auto max-w-[1200px] px-4 sm:px-6";

/** หน้าเจาะลึกฟีเจอร์ "มุมมองวันที่ (Shared Space)" ที่ทำใน Chaoperty Web Admin (พ.ย. 2569) */
export default async function RentalTimelinePage({ params }: PageProps<"/[lang]/projects/chaoperty-web-admin/rental-timeline">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const th = lang === "th";
  const sfx = th ? "" : "-en";
  const project = getProject("chaoperty-web-admin");
  const note = (id: string) => timeline.notes.find((n) => n.id === id)!;
  const shipped = (id: string) => timeline.alsoShipped.find((s) => s.id === id)!;
  const demoOf = (id: string) => `/${lang}/demo/web-admin?${shipped(id).demo.q}`;
  const demoHref = `/${lang}/demo/web-admin?${dailyDemoQuery}`;

  return (
    <>
      <SiteHeader locale={lang} />
      <main>
        {/* หัว */}
        <header className={cn(wrap, "pb-10 pt-10 sm:pt-14")}>
          <Link href={`/${lang}/projects/chaoperty-web-admin`} className="inline-flex items-center gap-1.5 text-[14px] text-mute transition hover:text-ink">
            <ArrowLeft className="size-4" /> {project.name}
          </Link>
          <div className="mt-8 flex flex-wrap items-center gap-3 font-mono text-[11.5px] uppercase tracking-[0.18em] text-mute">
            <span className="rounded-full bg-leaf-600 px-2 py-0.5 tracking-[0.12em] text-white">New</span>
            <span className="text-leaf-700">{timeline.kicker.en}</span>
            <span className="h-px w-8 bg-line" />
            Nov 2026
          </div>
          <h1 className="mt-4 text-[40px] font-semibold leading-[1.1] tracking-tight text-ink sm:text-[56px]">{timeline.name[lang]}</h1>
          <p className="mt-4 max-w-3xl text-pretty text-[19px] leading-[1.7] text-ink-2">{timeline.tagline[lang]}</p>
          <dl className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
            {timeline.meta.map((m) => (
              <div key={m.k.en} className="bg-white p-5">
                <dt className="text-[12.5px] text-mute">{m.k[lang]}</dt>
                <dd className="mt-2 text-[14.5px] leading-snug text-ink">{m.v[lang]}</dd>
              </div>
            ))}
          </dl>
        </header>

        {/* เดโม่ */}
        <section id="demo" className="scroll-mt-20 border-y border-line bg-[#EDECE6] py-12 sm:py-16">
          <div className={wrap}>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 font-mono text-[11.5px] uppercase tracking-[0.16em] text-mute">
                  <span className="rounded-full bg-ink px-2 py-0.5 text-white">{ui.demoBadge[lang]}</span> {timeline.name[lang]}
                </div>
                <h2 className="mt-3 text-[26px] font-semibold tracking-tight text-ink sm:text-[30px]">{th ? "เปิดมาที่ลานรายวัน — ลองกดได้ทุกช่อง" : "Opens on the daily-stall zone — click any cell"}</h2>
              </div>
              <Link href={demoHref} className="flex h-10 items-center gap-2 rounded-full border border-ink/15 bg-white px-4 text-[14px] font-medium text-ink transition hover:border-ink/40">
                <Maximize2 className="size-4" /> {ui.fullscreen[lang]}
              </Link>
            </div>
            <div className="aspect-[1280/820] w-full">
              <WebAdminEmbed locale={lang} height={820} initialPage="area" initialParams={{ view: "daily", zone: "z-E" }} />
            </div>
            <ol className="mt-8 grid gap-3 md:grid-cols-3">
              {timeline.tour.map((step, i) => (
                <li key={step.en} className="flex gap-3 rounded-2xl border border-line bg-white p-4 text-[14px] leading-relaxed text-ink-2">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-leaf-600 font-mono text-[12px] font-semibold text-white">{i + 1}</span>
                  {step[lang]}
                </li>
              ))}
            </ol>
            <p className="mt-4 flex items-center gap-2 text-[13.5px] text-mute">
              <MousePointerClick className="size-4 shrink-0" />
              {th ? "สัญญาที่ทำหรือแชร์ในเดโม่นี้ ไปโผล่ที่มุมมองตาราง หน้าผู้เช่า และเครื่อง Handheld ด้วย — เดโม่ทุกตัวใช้ข้อมูลชุดเดียวกัน" : "Contracts you make or share here also show up in the grid view, the tenants page and the handheld — every demo shares one dataset."}
            </p>
          </div>
        </section>

        {/* โจทย์ */}
        <section className={cn(wrap, "py-16 sm:py-24")}>
          <Kicker>The problem</Kicker>
          <h2 className="mt-3 max-w-3xl text-[26px] font-semibold leading-snug tracking-tight text-ink sm:text-[30px]">{th ? "ล็อกเดียวหลายร้านคนละวัน — แต่ระบบไม่เคยห้ามให้จองทับกัน" : "One stall, several shops on different days — and nothing stopped them overlapping"}</h2>
          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <div className="rounded-[22px] border border-line bg-white p-6 sm:p-7">
              <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-red-700">Before · V1</div>
              <p className="mt-2 text-[16px] leading-[1.85] text-ink-2">{timeline.problem.before[lang]}</p>
            </div>
            <div className="rounded-[22px] border border-leaf-300 bg-leaf-50 p-6 sm:p-7">
              <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-leaf-700">After · V2</div>
              <p className="mt-2 text-[16px] leading-[1.85] text-ink-2">{timeline.problem.after[lang]}</p>
            </div>
          </div>
        </section>

        {/* สิ่งที่ทำ */}
        <section className="border-t border-line bg-white/50 py-16 sm:py-24">
          <div className={wrap}>
            <Kicker>What I built</Kicker>
            <h2 className="mt-3 text-[26px] font-semibold tracking-tight text-ink sm:text-[30px]">{th ? "สิ่งที่อยู่ในฟีเจอร์นี้" : "What's in the feature"}</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {timeline.built.map((f) => {
                const Icon = featureIcons[f.icon];
                return (
                  <div key={f.title.en} className="rounded-2xl border border-line bg-white p-6">
                    <span className="grid size-10 place-items-center rounded-xl bg-leaf-100 text-leaf-800">{Icon && <Icon className="size-5" />}</span>
                    <h3 className="mt-4 text-[16.5px] font-semibold text-ink">{f.title[lang]}</h3>
                    <p className="mt-1.5 text-[14.5px] leading-relaxed text-mute">{f.text[lang]}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* อ่านหน้าจอยังไง + การตัดสินใจด้านดีไซน์ */}
        <section className={cn(wrap, "py-16 sm:py-24")}>
          <Kicker>Design</Kicker>
          <h2 className="mt-3 max-w-3xl text-[26px] font-semibold leading-snug tracking-tight text-ink sm:text-[30px]">{th ? "หนึ่งสัปดาห์ของหนึ่งพื้นที่ อ่านได้ในไม่กี่วินาที" : "One stall's week, readable in seconds"}</h2>
          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <Shot src={`/shots/webadmin-daily-e08${sfx}.webp`} alt={th ? "มุมมองสัปดาห์ของพื้นที่ E08" : "Week view of stall E08"} caption={th ? "E08 : สัญญาส่วนตัวที่ใช้แค่ อา. ศ. ส. + ร้านข้าวโพดวันอาทิตย์ที่ซ้อนมาจากข้อมูลเก่า" : "E08: a private contract on Sun, Fri, Sat only + a sweet-corn stall that overlaps on Sunday (legacy data)"} />
            <ol className="space-y-3">
              {timeline.anatomy.map((a) => (
                <li key={a.n} className="flex gap-3 text-[14.5px] leading-relaxed text-ink-2">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#4F46E5] font-mono text-[11.5px] font-semibold text-white">{a.n}</span>
                  {a.text[lang]}
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {timeline.decisions.map((dd) => (
              <div key={dd.title.en} className="rounded-[22px] border border-line bg-white p-6">
                <h3 className="text-[17px] font-semibold leading-snug text-ink">{dd.title[lang]}</h3>
                <p className="mt-2 text-[14.5px] leading-[1.75] text-ink-2">{dd.text[lang]}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 grid items-center gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <div>
              <h3 className="text-[20px] font-semibold leading-snug text-ink">{th ? "ทั้งปี : สายต่อสัญญาและส่วนที่ถูก CC" : "The year: renewal chains and CC'd parts"}</h3>
              <p className="mt-3 text-[15px] leading-[1.8] text-ink-2">
                {th
                  ? "แถบสัญญาเรียงตามวันเริ่ม (A = ใบที่เริ่มก่อน) สายต่อสัญญาอยู่ติดกันและมีเส้นเชื่อมจากใบเดิมไปใบใหม่ ส่วนหลังวัน CC เป็นเส้นประ = พื้นที่ว่างตั้งแต่วัน CC มีผล — รายการด้านล่างเรียงล่าสุดก่อน แต่สายเดียวกันยังอยู่ติดกัน (ssSorted / ssNewestFirst) โหมดเดือนใช้แถวพื้นที่ชุดเดียวกัน กดชื่อพื้นที่แล้วเป็นปฏิทินที่มีป้ายเริ่ม / สิ้นสุด / ต่อจาก A"
                  : "Contract bars run in start order (A = starts first), renewal chains stay together with a link from the old contract to the new one, and the part after a CC is dashed — the stall is free from the CC date. The list below is newest first while chains still stay together (ssSorted / ssNewestFirst). Month mode uses the same stall rows; clicking a stall opens a calendar tagged start / end / renews A."}
              </p>
            </div>
            <Shot src={`/shots/webadmin-daily-year${sfx}.webp`} alt={th ? "มุมมองทั้งปี" : "Year view"} />
          </div>
        </section>

        {/* โจทย์ทางเทคนิคและวิธีแก้ */}
        <section className="border-t border-line bg-white/50 py-16 sm:py-24">
          <div className={wrap}>
            <Kicker>Engineering notes</Kicker>
            <h2 className="mt-3 max-w-3xl text-[26px] font-semibold leading-snug tracking-tight text-ink sm:text-[30px]">{th ? "ปัญหาที่เจอระหว่างทาง และแก้ยังไง" : "Problems I hit along the way, and how I fixed them"}</h2>
            <div className="mt-10 space-y-14">
              <NoteBlock n={1} note={note("mask")} locale={lang}>
                <WeekdayDecoder locale={lang} />
              </NoteBlock>
              <div className="grid gap-x-10 gap-y-14 lg:grid-cols-2">
                <NoteBlock n={2} note={note("cc")} locale={lang} compact>
                  <CodeBlock title="ssActiveEnd" tone="good">
                    <Dart code={th ? ACTIVE_END_TH : ACTIVE_END_EN} />
                  </CodeBlock>
                </NoteBlock>
                <NoteBlock n={3} note={note("private")} locale={lang} compact />
              </div>
              <NoteBlock n={4} note={note("overlap")} locale={lang}>
                <FixTable locale={lang} />
              </NoteBlock>
              <NoteBlock n={5} note={note("race")} locale={lang}>
                <RaceSimulator locale={lang} />
              </NoteBlock>
              <NoteBlock n={6} note={note("guard")} locale={lang}>
                <div className="grid gap-4 lg:grid-cols-2">
                  <CodeBlock title={th ? "ก่อน — หน้าทำสัญญาเดิม" : "Before — the old contract page"} tone="bad">
                    <Dart code={th ? GUARD_BEFORE_TH : GUARD_BEFORE_EN} />
                  </CodeBlock>
                  <CodeBlock title={th ? "หลัง — contract_save_guard.dart" : "After — contract_save_guard.dart"} tone="good">
                    <Dart code={th ? GUARD_AFTER_TH : GUARD_AFTER_EN} />
                  </CodeBlock>
                </div>
              </NoteBlock>
              <div className="grid gap-x-10 gap-y-14 lg:grid-cols-2">
                <NoteBlock n={7} note={note("deadlock")} locale={lang} compact>
                  <CodeBlock title={th ? "ก่อน — รูปแบบที่ทำให้ค้าง" : "Before — the pattern that hung"} tone="bad">
                    <Dart code={th ? DEADLOCK_TH : DEADLOCK_EN} />
                  </CodeBlock>
                </NoteBlock>
                <NoteBlock n={8} note={note("printlog")} locale={lang} compact>
                  <Shot src={`/shots/webadmin-contract-print${sfx}.webp`} alt={th ? "หน้าต่างพิมพ์สัญญาเช่า" : "Print lease dialog"} />
                </NoteBlock>
              </div>
            </div>
          </div>
        </section>

        {/* โครงสร้าง + เทสต์ */}
        <section className={cn(wrap, "py-16 sm:py-24")}>
          <Kicker>Architecture &amp; tests</Kicker>
          <h2 className="mt-3 max-w-3xl text-[26px] font-semibold leading-snug tracking-tight text-ink sm:text-[30px]">{th ? "กติกาแยกเป็น Dart ล้วน แล้วเทสต์ทุกชั้น" : "Rules in pure Dart, every layer under test"}</h2>
          <div className="mt-8">
            <TimelineArchitecture locale={lang} />
          </div>
          <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <dl className="grid grid-cols-3 gap-px self-start overflow-hidden rounded-2xl border border-line bg-line">
              {[
                ["95", th ? "หน้าจอ + ViewModel" : "screens + ViewModel"],
                ["35", th ? "กติกา (ss_rules)" : "rules (ss_rules)"],
                ["48", th ? "วันซ้อน · รูปแบบ · motion · sweep · bridge · save guard" : "overlap · format · motion · sweep · bridge · save guard"],
              ].map(([n, k]) => (
                <div key={k} className="bg-white p-5">
                  <dt className="text-[30px] font-semibold leading-none tracking-tight text-ink">{n}</dt>
                  <dd className="mt-2 text-[13px] leading-snug text-mute">{k}</dd>
                </div>
              ))}
              <div className="col-span-3 bg-white px-5 py-4 text-[13.5px] leading-relaxed text-ink-2">
                {th
                  ? "เทสต์กติกาตั้งชื่อตามเคสในเอกสาร AC (CC-01 … CC-11, SS-01 … SS-12) ส่วน ss_sweep ไล่กดทุกจุดของหน้าจอในหลายขนาดจอด้วยข้อมูลที่มีครบทุกกรณี — มี error หรือ RenderFlex ล้นระหว่างกดเมื่อไหร่ เทสต์ไม่ผ่าน"
                  : "Rule tests are named after the AC spec cases (CC-01 … CC-11, SS-01 … SS-12), and ss_sweep clicks through every control at several screen sizes with data covering every case — any error or RenderFlex overflow on the way fails the test."}
              </div>
            </dl>
            <TestLog locale={lang} tests={timeline.tests} footer={th ? "// ตัวอย่างชื่อเทสต์จริง 10 จาก 178" : "// 10 of the 178 real test names (translated)"} />
          </div>
        </section>

        {/* งาน UI อื่นที่ส่งในรอบเดียวกัน */}
        <section id="also-shipped" className="scroll-mt-20 border-t border-line bg-white/50 py-16 sm:py-24">
          <div className={wrap}>
            <Kicker>Also in this release</Kicker>
            <h2 className="mt-3 max-w-3xl text-[26px] font-semibold leading-snug tracking-tight text-ink sm:text-[30px]">{th ? "นอกจากมุมมองวันที่ — งาน UI ที่ทำในรอบเดียวกัน" : "Beyond the daily view — UI work from the same release"}</h2>
            <p className="mt-3 max-w-3xl text-[16px] leading-[1.8] text-ink-2">
              {th
                ? "สองชิ้นแรกเป็นโครงที่ทุกหน้าของเว็บแอดมินใช้ร่วมกัน ที่เหลือเป็นงานย่อยในหน้ารายงานและหน้าสัญญา — ทุกชิ้นมีในเดโม่ให้ลอง แถบเมนูกับการเปลี่ยนหน้าในเดโม่ด้านบนก็ทำแบบเดียวกัน ลองกดเมนูซ้ายหรือ ☰ ได้เลย"
                : "The first two are the frame every web-admin page shares; the rest are smaller pieces in the reports and contract screens. All of them are in the demo — the sidebar and page switching in the demo above work the same way, so try the left menu or ☰."}
            </p>
            <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-2">
              <ShippedCard item={shipped("sidebar")} locale={lang} demoHref={demoOf("sidebar")} figure={<SidebarFigure locale={lang} />} />
              <ShippedCard
                item={shipped("switcher")}
                locale={lang}
                demoHref={demoOf("switcher")}
                hidePoints
                figure={
                  <div className="space-y-4">
                    <SwitchSteps locale={lang} steps={shipped("switcher").points} />
                    <CodeBlock title="ChaoPageSwitcher._onStatus" tone="good">
                      <Dart code={th ? SWITCH_TH : SWITCH_EN} />
                    </CodeBlock>
                  </div>
                }
              />
            </div>
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
              {(["zones", "cancel"] as const).map((id) => (
                <ShippedCard key={id} item={shipped(id)} locale={lang} demoHref={demoOf(id)} />
              ))}
            </div>
          </div>
        </section>

        {/* ปิดท้าย */}
        <section className={cn(wrap, "grid gap-6 pb-16 sm:pb-24 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]")}>
          <div className="flex flex-col justify-between rounded-[22px] border border-line bg-white p-7">
            <div>
              <Kicker>Try it</Kicker>
              <h2 className="mt-3 text-[22px] font-semibold tracking-tight text-ink">{th ? "เปิดเดโม่เต็มจอที่มุมมองวันที่" : "Open the full-screen demo on the daily view"}</h2>
              <p className="mt-2 text-[14.5px] leading-relaxed text-mute">{th ? "เว็บแอดมินทั้งระบบ — กด \"เปิดสัญญา\" เข้าหน้าสัญญา พิมพ์สัญญา ใบวางบิล หรือสลับไปมุมมองตาราง หน้าผู้เช่า และตรวจสอบการชำระเงินได้ทุกเมนู" : "The whole web admin — “Open contract” leads to the contract page, lease printing and invoices, and every menu works: the grid view, tenants, payment verification."}</p>
            </div>
            <Link href={demoHref} className="mt-6 flex h-11 w-fit items-center gap-2 rounded-full bg-ink px-5 text-[14.5px] font-medium text-white transition hover:bg-ink-2">
              <Maximize2 className="size-4" /> {ui.fullscreen[lang]}
            </Link>
          </div>
          <Link href={`/${lang}/projects/chaoperty-web-admin`} className="group flex flex-col justify-between rounded-[22px] bg-ink p-7 text-white transition hover:bg-ink-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/60">Case study</span>
            <span className="mt-6 flex items-end justify-between gap-4">
              <span>
                <span className="block text-[24px] font-semibold leading-tight">{project.name}</span>
                <span className="mt-1 block text-[14.5px] text-white/70">{project.tagline[lang]}</span>
              </span>
              <ArrowRight className="size-6 shrink-0 transition group-hover:translate-x-1" />
            </span>
          </Link>
        </section>
      </main>
      <SiteFooter locale={lang} />
    </>
  );
}

function NoteBlock({ n, note, locale, children, compact }: { n: number; note: Note; locale: Locale; children?: ReactNode; compact?: boolean }) {
  return (
    <article>
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-[12px] text-mute">{String(n).padStart(2, "0")}</span>
        <h3 className="text-[20px] font-semibold leading-snug text-ink">{note.title[locale]}</h3>
      </div>
      <dl className={cn("mt-4 grid gap-4 text-[14.5px] leading-[1.75]", !compact && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.7fr)]")}>
        <div>
          <dt className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-red-700">Problem</dt>
          <dd className="mt-1 text-ink-2">{note.problem[locale]}</dd>
        </div>
        <div>
          <dt className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-leaf-700">Approach</dt>
          <dd className="mt-1 text-ink-2">{note.approach[locale]}</dd>
        </div>
        {note.result && (
          <div className="self-start rounded-xl bg-emerald-50 px-3 py-2">
            <dt className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-emerald-800">Result</dt>
            <dd className="mt-0.5 text-emerald-900">{note.result[locale]}</dd>
          </div>
        )}
      </dl>
      {children && <div className="mt-5">{children}</div>}
    </article>
  );
}

/** ภาพหน้าจอจากเดโม่ (สร้างด้วย scripts/screenshots.mjs) */
function Shot({ src, alt, caption }: { src: string; alt: string; caption?: string }) {
  return (
    <figure className="overflow-hidden rounded-[22px] border border-line bg-[linear-gradient(150deg,#EEF0FF,#E2E5FB)] p-3 sm:p-4">
      <Image src={src} alt={alt} width={1600} height={1000} className="h-auto w-full rounded-[12px] shadow-[0_14px_40px_-18px_rgba(31,36,32,0.45)]" sizes="(min-width: 1024px) 680px, 100vw" />
      {caption && <figcaption className="px-1 pt-3 text-[13px] leading-relaxed text-ink-2">{caption}</figcaption>}
    </figure>
  );
}

/** ทางแก้วันซ้อน (ssOverlapFixes) — สถานการณ์ → สิ่งที่หน้าจอบอก */
function FixTable({ locale }: { locale: Locale }) {
  const rows: [L, L, string][] = [
    [{ th: "A เริ่มก่อน ยังไม่ CC · B เริ่มทีหลัง ใช้วันเดียวกัน", en: "A started first, no CC · B started later on the same days" }, { th: "ไปทำ CC สัญญา A ให้ว่างตั้งแต่วันแรกที่ซ้อนจริง", en: "Go CC contract A so it's free from the first real overlap" }, "cc"],
    [{ th: "A CC แล้ว แต่ว่างช้ากว่าวันที่ B เริ่ม", en: "A has a CC, but frees up after B starts" }, { th: "แก้วัน CC ของ A หรือวันเริ่มของ B — ไม่บอกให้ CC ซ้ำ", en: "Change A's CC date or B's start — never “CC again”" }, "ccLate"],
    [{ th: "ใบเสนอราคา C จองวันที่สัญญาใช้อยู่", en: "Quotation C holds days a contract uses" }, { th: "ยกเลิกหรือเลื่อนวันใบเสนอราคา C แม้จะเริ่มก่อน", en: "Cancel or move quotation C, even if it started first" }, "quote"],
  ];
  return (
    <div className="overflow-hidden rounded-[22px] border border-line bg-white">
      {rows.map(([when, then, act], i) => (
        <div key={act} className={cn("grid gap-3 px-5 py-4 text-[14.5px] leading-relaxed sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_auto] sm:items-center", i > 0 && "border-t border-line")}>
          <span className="text-ink-2">{when[locale]}</span>
          <span className="font-medium text-ink">→ {then[locale]}</span>
          <code className="w-fit rounded-md bg-[#FFF1D2] px-2 py-0.5 font-mono text-[12px] text-[#8A5A00]">{act}</code>
        </div>
      ))}
    </div>
  );
}

const ACTIVE_END_TH = `/// วันสุดท้ายที่สัญญาใช้พื้นที่ = min(end, cc_date − 1)
/// [Q1] วัน CC = วันแรกที่ว่าง (ตารางเดิมใช้ถึงวัน CC)
DateTime ssActiveEnd(DvBooking b) {
  final cc = b.ccDate;
  if (cc == null) return b.end;
  final last = kSsCcIsFirstFreeDay ? ssAddDays(cc, -1) : cc;
  return last.isBefore(b.end) ? last : b.end;
}
// CC ก่อนวันเริ่ม -> activeEnd < start = ไม่เคยมีผล`;

const ACTIVE_END_EN = `/// last day the contract uses the space = min(end, cc_date − 1)
/// [Q1] the CC date is the first free day (V1 used it through the CC date)
DateTime ssActiveEnd(DvBooking b) {
  final cc = b.ccDate;
  if (cc == null) return b.end;
  final last = kSsCcIsFirstFreeDay ? ssAddDays(cc, -1) : cc;
  return last.isBefore(b.end) ? last : b.end;
}
// CC before the start -> activeEnd < start = never took effect`;

const GUARD_BEFORE_TH = `// add_contrat() -> In_Contrac_V2.php
if (value.body.toString() != 'No') {
  // {"status":"blocked",...} ก็ผ่านเงื่อนไขนี้
  var qser = value.body; // JSON กลายเป็นเลขสัญญา
  ...                    // แล้วไปผูกพื้นที่ต่อด้วย qser
}`;

const GUARD_BEFORE_EN = `// add_contrat() -> In_Contrac_V2.php
if (value.body.toString() != 'No') {
  // {"status":"blocked",...} passes this check too
  var qser = value.body; // the JSON becomes the contract id
  ...                    // and areas get bound to qser
}`;

const GUARD_AFTER_TH = `final blocked = contractSaveBlockedMessage(value.body);
if (blocked != null) throw ContractSaveBlocked(blocked);
if (value.body.toString() != 'No') { ... }

// ปุ่มบันทึก
try {
  await add_contrat();
} on ContractSaveBlocked catch (e) {
  ChaoAppLoader.hide(); // ปิดตัวโหลดก่อน แล้วค่อยแจ้ง
  if (mounted) await showContractSaveBlockedDialog(context, e.message);
}`;

const GUARD_AFTER_EN = `final blocked = contractSaveBlockedMessage(value.body);
if (blocked != null) throw ContractSaveBlocked(blocked);
if (value.body.toString() != 'No') { ... }

// the save button
try {
  await add_contrat();
} on ContractSaveBlocked catch (e) {
  ChaoAppLoader.hide(); // hide the loader first, then explain
  if (mounted) await showContractSaveBlockedDialog(context, e.message);
}`;

const DEADLOCK_TH = `final _waiting = <String, Future<List<Row>>>{};

Future<List<Row>> load(String zone) =>
    _waiting[zone] ??=
        fetch(zone).whenComplete(() => _waiting.remove(zone));
// arrow คืนค่าที่ remove() ลบออก = Future ตัวเดียวกับที่
// whenComplete สร้าง → whenComplete รอ Future นั้นให้เสร็จก่อน
// = รอตัวเอง ไม่มีวันจบ (หน้าค้างตอนเข้าครั้งแรก)`;

const DEADLOCK_EN = `final _waiting = <String, Future<List<Row>>>{};

Future<List<Row>> load(String zone) =>
    _waiting[zone] ??=
        fetch(zone).whenComplete(() => _waiting.remove(zone));
// the arrow returns what remove() removed = the very Future
// whenComplete created → whenComplete waits for it to finish
// = it waits on itself forever (stuck on first open)`;

const SWITCH_TH = `void _onStatus(AnimationStatus status) {
  if (status != AnimationStatus.dismissed || _swapQueued) return;
  // เฟรมนี้วาดหน้าโปร่งใสก่อน แล้วค่อยสร้างหน้าใหม่ในเฟรมถัดไป
  _swapQueued = true;
  WidgetsBinding.instance.addPostFrameCallback((_) {
    _swapQueued = false;
    if (!mounted || widget.pageKey == _shownKey) return;
    setState(() {
      _shownKey = widget.pageKey;
      _shown = widget.child;
    });
    _c.forward(); // จางเข้า 220ms
  });
}`;

const SWITCH_EN = `void _onStatus(AnimationStatus status) {
  if (status != AnimationStatus.dismissed || _swapQueued) return;
  // one transparent frame first, the new page on the next
  _swapQueued = true;
  WidgetsBinding.instance.addPostFrameCallback((_) {
    _swapQueued = false;
    if (!mounted || widget.pageKey == _shownKey) return;
    setState(() {
      _shownKey = widget.pageKey;
      _shown = widget.child;
    });
    _c.forward(); // fade in, 220 ms
  });
}`;
