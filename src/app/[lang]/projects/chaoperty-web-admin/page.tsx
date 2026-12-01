import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WebAdminArchitecture } from "@/components/site/Architecture";
import { CaseStudy, Kicker } from "@/components/site/CaseStudy";
import { WebAdminDemoBlock } from "@/components/site/DemoBlocks";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { TimelineTeaser } from "@/components/site/timeline/Teaser";
import { getProject } from "@/content/projects";
import { hasLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/projects/chaoperty-web-admin">): Promise<Metadata> {
  const { lang } = await params;
  const p = getProject("chaoperty-web-admin");
  const l = hasLocale(lang) ? lang : "th";
  return { title: p.name, description: p.tagline[l] };
}

export default async function WebAdminCaseStudy({ params }: PageProps<"/[lang]/projects/chaoperty-web-admin">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <>
      <SiteHeader locale={lang} />
      <main>
        <CaseStudy
          slug="chaoperty-web-admin"
          locale={lang}
          demo={<WebAdminDemoBlock locale={lang} />}
          architecture={<WebAdminArchitecture locale={lang} />}
          extra={
            <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 sm:py-24">
              <Kicker>Latest work</Kicker>
              <h2 className="mt-3 max-w-3xl text-[26px] font-semibold leading-snug tracking-tight text-ink sm:text-[30px]">
                {lang === "th" ? "งานล่าสุด : มุมมองวันที่ (Shared Space) — ทำอะไร เจอปัญหาอะไร แก้ยังไง" : "Latest: the daily view (Shared Space) — what I built, what broke, how I fixed it"}
              </h2>
              <div className="mt-8">
                <TimelineTeaser locale={lang} variant="case" />
              </div>
            </section>
          }
        />
      </main>
      <SiteFooter locale={lang} />
    </>
  );
}
