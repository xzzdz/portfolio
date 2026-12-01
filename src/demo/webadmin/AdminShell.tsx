"use client";

import {
  BadgeCheck,
  Bell,
  Building2,
  ChartColumn,
  ChevronDown,
  CircleCheck,
  Contact,
  Info,
  LayoutDashboard,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Store,
  TriangleAlert,
  Users,
  Wallet,
  Wrench,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useDemoStore } from "../store";
import { useAdmin, type AdminPage } from "./AdminContext";
import { AccountPage } from "./pages/AccountPage";
import { AreaPage } from "./pages/AreaPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ManagePage } from "./pages/ManagePage";
import { RegistryPage } from "./pages/RegistryPage";
import { ReportPage } from "./pages/ReportPage";
import { SettingPage } from "./pages/SettingPage";
import { TenantPage } from "./pages/TenantPage";
import { VerifyPage } from "./pages/VerifyPage";

export const adminMenu: { page: AdminPage; label: string; route: string; icon: LucideIcon }[] = [
  { page: "home", label: "หน้าหลัก", route: "หน้าหลัก", icon: LayoutDashboard },
  { page: "area", label: "พื้นที่เช่า", route: "พื้นที่เช่า", icon: Store },
  { page: "tenant", label: "ผู้เช่า", route: "ผู้เช่า", icon: Users },
  { page: "account", label: "บัญชี", route: "บัญชี", icon: Wallet },
  { page: "verify", label: "ตรวจสอบการชำระเงิน", route: "ตรวจสอบการชำระเงิน", icon: BadgeCheck },
  { page: "manage", label: "จัดการ", route: "จัดการ", icon: Wrench },
  { page: "report", label: "รายงาน", route: "รายงาน", icon: ChartColumn },
  { page: "registry", label: "ทะเบียน", route: "ทะเบียน", icon: Contact },
  { page: "setting", label: "ตั้งค่า", route: "ตั้งค่า", icon: Settings },
];

const pages: Record<AdminPage, () => React.ReactNode> = {
  home: DashboardPage,
  area: AreaPage,
  tenant: TenantPage,
  account: AccountPage,
  verify: VerifyPage,
  manage: ManagePage,
  report: ReportPage,
  registry: RegistryPage,
  setting: SettingPage,
};

export function AdminShell() {
  const { drawer, closeDrawer, modal, closeModal, dialog, closeDialog } = useAdmin();
  useSlipReader();
  return (
    <div className="flex h-full flex-col bg-[#EDEFF3] font-sans text-slate-800">
      <TopBar />
      <div className="group/shell relative flex min-h-0 flex-1">
        <Sidebar />
        <main className="thin-scroll min-w-0 flex-1 overflow-y-auto px-6 py-5">
          <PageSwitcher />
        </main>

        {/* ชั้นลอยสำหรับแผงที่ไม่มีฉากหลังบัง (หน้าจอข้างใต้ยังกดต่อได้) */}

        {drawer && (
          <div data-admin-layer="drawer" className="absolute inset-0 z-30">
            <button type="button" aria-label="close" onClick={closeDrawer} className="absolute inset-0 animate-fade-in bg-slate-900/25" />
            <aside className="absolute inset-y-0 right-0 w-[460px] max-w-[92%] animate-[push-in_220ms_ease-out] border-l border-slate-200 bg-white shadow-2xl">{drawer}</aside>
          </div>
        )}
        {modal && <ModalLayer m={modal} onClose={closeModal} layer="modal" />}
        {dialog && <ModalLayer m={dialog} onClose={closeDialog} layer="dialog" />}
        <Toasts />
      </div>
    </div>
  );
}

function ModalLayer({ m, onClose, layer }: { m: NonNullable<ReturnType<typeof useAdmin>["modal"]>; onClose: () => void; layer: "modal" | "dialog" }) {
  return (
    <div data-admin-layer={layer} className={cn("absolute inset-0 grid justify-items-center p-6", layer === "dialog" ? "z-50" : "z-40", m.top ? "content-start pt-10" : "place-items-center")}>
      <button type="button" aria-label="close" onClick={onClose} className="absolute inset-0 animate-fade-in bg-slate-900/40" />
      <div className={cn("relative flex max-h-full w-full animate-pop flex-col overflow-hidden bg-white shadow-2xl", m.w ? "rounded-[14px]" : "rounded-2xl", m.xl ? "h-full max-w-[1060px]" : m.wide ? "max-w-[920px]" : !m.w && "max-w-[520px]")} style={m.w ? { maxWidth: m.w } : undefined}>
        {m.node}
      </div>
    </div>
  );
}

/**
 * เปลี่ยนหน้าแบบเดียวกับ Chao_PageSwitcher ของระบบจริง:
 * หน้าเดิมจางออก (140ms) ระหว่างที่แถบเมนูเลื่อน → เว้นว่างหนึ่งเฟรม → ค่อยสร้างหน้าใหม่ แล้วจางเข้า + ลอยขึ้น 8px (220ms)
 * ระหว่างเปลี่ยนกดอะไรไม่ได้ / กดกลับหน้าเดิมระหว่างจางออก = หน้าเดิมจางกลับเข้ามา (state ยังอยู่)
 */
function PageSwitcher() {
  const { page } = useAdmin();
  const [shown, setShown] = useState<AdminPage | null>(page);
  const [entering, setEntering] = useState(false);
  const leaving = page !== shown;

  useEffect(() => {
    if (!leaving) return;
    if (shown) {
      const timer = window.setTimeout(() => setShown(null), 140);
      return () => window.clearTimeout(timer);
    }
    // เฟรมว่างได้วาดไปแล้ว — หน้าที่สร้างนานไม่ไปหยุดแอนิเมชันของแถบเมนูกลางทาง
    const frame = requestAnimationFrame(() => {
      setShown(page);
      setEntering(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [leaving, shown, page]);

  useEffect(() => {
    if (!entering) return;
    const timer = window.setTimeout(() => setEntering(false), 220);
    return () => window.clearTimeout(timer);
  }, [entering]);

  const Page = shown ? pages[shown] : null;
  const content = useMemo(() => (Page ? <Page /> : null), [Page]);
  return (
    <div key={shown ?? "blank"} className={cn(leaving ? "pointer-events-none opacity-0 transition-opacity duration-[140ms] ease-[cubic-bezier(0.32,0,0.67,0)]" : entering ? "pointer-events-none animate-page-in" : "transition-opacity duration-[220ms] ease-[cubic-bezier(0.33,1,0.68,1)]")}>
      {content}
    </div>
  );
}

/**
 * สลิปที่แนบเข้ามาใช้เวลาอ่านราว 15 วินาที — ตั้งเวลาให้ store ใส่ผลตรวจเมื่อถึงกำหนด
 * (เปิดเว็บแอดมินทีหลังก็ประมวลผลรายการที่เลยเวลาไปแล้วทันที)
 */
function useSlipReader() {
  const approvals = useDemoStore((s) => s.approvals);
  const settle = useDemoStore((s) => s.settleApprovals);
  const nextAt = approvals.reduce<number | null>((min, a) => (a.status === "pending" && a.estimatedAt ? Math.min(min ?? Infinity, Date.parse(a.estimatedAt)) : min), null);
  useEffect(() => {
    if (nextAt === null) return;
    const timer = window.setTimeout(settle, Math.max(0, nextAt - Date.now()) + 50);
    return () => window.clearTimeout(timer);
  }, [nextAt, settle]);
}

function TopBar() {
  const { t, d, lang, setLang, toggleSidebar, sidebarOpen, staff, toast, go } = useAdmin();
  const market = useDemoStore((s) => s.market);
  const users = useDemoStore((s) => s.staff);
  const intents = useDemoStore((s) => s.intents);
  const approvals = useDemoStore((s) => s.approvals);
  const [showUsers, setShowUsers] = useState(false);
  const online = users.filter((u) => u.lastSeenMinutes <= 15);
  const pendingQr = intents.filter((i) => i.status === "pending").length;
  const slips = approvals.filter((a) => a.status === "pending").length;
  const pending = pendingQr + slips;

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-3 bg-[linear-gradient(90deg,#7DAE4B,#8DB95A_40%,#9AC76A)] px-3 text-white shadow-[0_2px_8px_rgba(46,66,25,0.25)]">
      <button type="button" onClick={toggleSidebar} className="grid size-9 place-items-center rounded-lg hover:bg-white/15" aria-label={sidebarOpen ? t("ซ่อนเมนู") : t("แสดงเมนู")} title={sidebarOpen ? t("ซ่อนเมนู") : t("แสดงเมนู")}>
        {sidebarOpen ? <PanelLeftClose className="size-5" /> : <PanelLeftOpen className="size-5" />}
      </button>
      <div className="flex items-center gap-2.5">
        <span className="grid size-9 place-items-center rounded-full bg-white text-leaf-700 shadow">
          <Building2 className="size-5" />
        </span>
        <div className="leading-tight">
          <div className="text-[16px] font-bold tracking-tight">Chaoperty</div>
          <div className="text-[10.5px] font-medium text-white/85">Property Manager</div>
        </div>
        <span className="ml-1 rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wider">DEMO</span>
      </div>

      <button type="button" onClick={() => toast(t("สาขาเดียวในบัญชีนี้"), "info")} className="ml-4 flex h-9 items-center gap-2 rounded-xl bg-white/15 px-3 text-[13px] font-semibold ring-1 ring-white/25 hover:bg-white/20">
        <MapPin className="size-4" />
        {d(market.name)} · {d(market.branch)}
        <ChevronDown className="size-4 opacity-70" />
      </button>

      <div className="ml-auto flex items-center gap-2">
        <div className="relative">
          <button type="button" onClick={() => setShowUsers(!showUsers)} className="flex h-9 items-center gap-2 rounded-xl px-2.5 text-[12.5px] font-semibold hover:bg-white/15">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-60" />
              <span className="relative inline-flex size-2.5 rounded-full bg-white" />
            </span>
            {t("ผู้ใช้งานระบบขณะนี้")} {online.length}
          </button>
          {showUsers && (
            <div className="absolute right-0 top-11 w-[300px] animate-pop rounded-2xl border border-slate-200 bg-white p-3 text-slate-800 shadow-2xl">
              <div className="mb-2 text-[13px] font-bold">{t("ผู้ใช้งานระบบขณะนี้")}</div>
              {users.map((u) => (
                <div key={u.id} className="flex items-center gap-2.5 py-1.5">
                  <span className={cn("size-2.5 rounded-full", u.lastSeenMinutes <= 1 ? "bg-emerald-500" : u.lastSeenMinutes <= 15 ? "bg-red-500" : "bg-slate-300")} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-semibold">{d(u.name)}</div>
                    <div className="truncate text-[11px] text-slate-500">
                      {d(u.role)} · {u.device === "handheld" ? "Handheld" : "Web"}
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-500">{u.lastSeenMinutes <= 1 ? t("ออนไลน์ภายใน 1 นาที") : t("ใช้งานเมื่อ {m} นาทีที่แล้ว", { m: u.lastSeenMinutes })}</span>
                </div>
              ))}
              <p className="mt-2 border-t border-slate-100 pt-2 text-[10.5px] leading-relaxed text-slate-500">
                {t("**หมายเหตุ : สีเขียว กำลังใช้งาน (ไม่เกิน 1 นาที) , สีแดง ใช้งานล่าสุด (ไม่เกิน 15 นาที)")}
              </p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            if (slips) {
              go("verify");
              toast(t("สลิปรอตรวจสอบ {n} รายการ", { n: slips }), "info");
            } else toast(pendingQr ? t("มีรายการรอชำระ {n} รายการ", { n: pendingQr }) : t("ไม่มีการแจ้งเตือนใหม่"), "info");
          }}
          className="relative grid size-9 place-items-center rounded-xl hover:bg-white/15"
          aria-label={t("แจ้งเตือน")}
        >
          <Bell className="size-5" />
          {pending > 0 && <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-red-500 text-[9.5px] font-bold">{pending}</span>}
        </button>
        <div className="flex h-8 overflow-hidden rounded-lg bg-white/15 text-[11.5px] font-bold ring-1 ring-white/25">
          {(["th", "en"] as const).map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} className={cn("px-2.5", lang === l ? "bg-white text-leaf-800" : "hover:bg-white/10")}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="ml-1 flex items-center gap-2 rounded-xl px-1.5 py-1">
          <span className="grid size-8 place-items-center rounded-full bg-white/90 text-[13px] font-bold text-leaf-800">{d(staff).slice(0, 1)}</span>
          <div className="hidden leading-tight xl:block">
            <div className="text-[12.5px] font-semibold">{d(staff)}</div>
            <div className="text-[10.5px] text-white/80">{t("แอดมิน")}</div>
          </div>
        </div>
      </div>
    </header>
  );
}

/** ระยะห่างระหว่างแถวเมนู (สูง 40 + ช่องไฟ 2) — ใช้วางแถบไฮไลต์ */
const MENU_ROW = 42;
/** เส้นโค้งแบบ easeInOutCubicEmphasized ของ Flutter (ประมาณด้วย cubic-bezier) */
const EMPHASIZED = "ease-[cubic-bezier(0.2,0,0,1)]";

/**
 * แถบเมนูแบบ Chao_SideBar ของระบบจริง
 * - แถบไฮไลต์เลื่อนไปหาเมนูที่กด (360ms) ตัวอักษรในแถบเป็นอีกชั้นที่ตัดตามขอบแถบ → สีตัวอักษรเปลี่ยนตรงขอบแถบพอดีระหว่างเลื่อน
 * - ☰ ย่อเหลือแถบไอคอน 62px: ไอคอนอยู่ที่เดิม ชื่อเมนูค่อยๆ จางหาย / ชี้ไอคอนค้าง 180ms = ป้ายชื่อเมนู
 */
function Sidebar() {
  const { t, page, go, sidebarOpen } = useAdmin();
  const today = useDemoStore((s) => s.today);
  const active = Math.max(0, adminMenu.findIndex((m) => m.page === page));
  const [hint, setHint] = useState<number | null>(null);
  const hintTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(hintTimer.current), []);
  const showHint = (i: number) => {
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(i), 180);
  };
  const hideHint = () => {
    window.clearTimeout(hintTimer.current);
    setHint(null);
  };
  // ขยาย 320ms / ย่อ 260ms — ชื่อเมนูอยู่ช่วง Interval(0.35, 1) : จางเข้าช่วงท้ายของการขยาย (ไม่ล้นตอนแถบยังแคบ) / จางออกช่วงต้นของการย่อ
  const fade = sidebarOpen ? "opacity-100 delay-[112ms] duration-[208ms]" : "opacity-0 duration-[170ms]";

  return (
    <nav className={cn("relative z-[25] flex shrink-0 flex-col border-r border-slate-200 bg-white transition-[width]", EMPHASIZED, sidebarOpen ? "w-[212px] duration-[320ms]" : "w-[62px] duration-[260ms]")}>
      <div className="relative h-10 shrink-0 overflow-hidden text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
        <span className={cn("absolute bottom-1.5 left-[21px] whitespace-nowrap transition-opacity", fade)}>{t("เมนูหลัก")}</span>
        <span className={cn("absolute bottom-1.5 left-0 w-[62px] text-center transition-opacity", sidebarOpen ? "opacity-0 duration-[170ms]" : "opacity-100 delay-[112ms] duration-[208ms]")}>•••</span>
      </div>
      <div className="relative mx-2 flex-1">
        <ul className="space-y-0.5">
          {adminMenu.map((m, i) => (
            <li key={m.page}>
              <button
                type="button"
                onClick={() => {
                  hideHint();
                  go(m.page);
                }}
                onPointerEnter={() => !sidebarOpen && showHint(i)}
                onPointerLeave={hideHint}
                aria-label={t(m.label)}
                aria-current={i === active ? "page" : undefined}
                title={sidebarOpen ? t(m.label) : undefined}
                className={cn("group block h-10 w-full overflow-hidden rounded-xl transition-colors active:bg-slate-200/70", i !== active && "hover:bg-slate-100")}
              >
                <MenuRow icon={m.icon} label={t(m.label)} fade={fade} />
              </button>
            </li>
          ))}
        </ul>
        {/* แถบไฮไลต์ — เลื่อนทั้งก้อน ส่วนรายการข้างในเลื่อนสวนทาง จึงเห็นเป็นหน้าต่างที่วิ่งผ่านเมนู */}
        <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-0 h-10 overflow-hidden rounded-xl bg-[#E7F5D3] shadow-[inset_3px_0_0_#6E9B3E] transition-transform duration-[360ms]", EMPHASIZED)} style={{ transform: `translateY(${active * MENU_ROW}px)` }}>
          <div className={cn("space-y-0.5 transition-transform duration-[360ms]", EMPHASIZED)} style={{ transform: `translateY(${-active * MENU_ROW}px)` }}>
            {adminMenu.map((m) => (
              <MenuRow key={m.page} icon={m.icon} label={t(m.label)} fade={fade} on />
            ))}
          </div>
        </div>
        {!sidebarOpen && hint !== null && (
          <div className="pointer-events-none absolute left-[calc(100%_+_16px)] z-10 -translate-y-1/2 animate-[hint-in_140ms_ease-out] whitespace-nowrap rounded-lg bg-slate-800 px-2.5 py-1.5 text-[12px] font-semibold text-white shadow-lg before:absolute before:-left-1 before:top-1/2 before:size-2 before:-translate-y-1/2 before:rotate-45 before:bg-slate-800" style={{ top: hint * MENU_ROW + 20 }}>
            {t(adminMenu[hint].label)}
          </div>
        )}
      </div>
      <div className={cn("m-3 overflow-hidden rounded-xl bg-[#F4F4EC] transition-opacity", fade, !sidebarOpen && "pointer-events-none")}>
        <div className="w-[188px] p-3 text-[11px] leading-relaxed text-slate-500">
          <div className="font-bold text-slate-700">Chaoperty Web Admin</div>
          <div>Flutter Web · v1.0 · DEMO</div>
          <div className="mt-1 text-slate-400">{today}</div>
        </div>
      </div>
    </nav>
  );
}

/** แถวเมนูกว้างเท่าตอนกางเสมอ (ปุ่มตัดส่วนเกินเอง) — ไอคอนจึงไม่ขยับตอนย่อ/ขยาย */
function MenuRow({ icon: Icon, label, fade, on }: { icon: LucideIcon; label: string; fade: string; on?: boolean }) {
  return (
    <span className="flex h-10 w-[196px] items-center gap-3 pl-[13.5px] pr-3 text-left text-[13.5px] font-semibold">
      <Icon className={cn("size-[19px] shrink-0", on ? "text-leaf-700" : "text-slate-400 group-hover:text-slate-600")} />
      <span className={cn("min-w-0 truncate transition-opacity", on ? "text-leaf-900" : "text-slate-600", fade)}>{label}</span>
    </span>
  );
}

const toastIcon = { success: CircleCheck, info: Info, warning: TriangleAlert, error: XCircle };
const toastColor = { success: "text-emerald-400", info: "text-sky-400", warning: "text-amber-400", error: "text-red-400" };

function Toasts() {
  const { toasts } = useAdmin();
  return (
    // แผงลอยด้านขวาเปิดอยู่ → เลื่อนข้อความแจ้งเตือนไปทางซ้าย ไม่ทับหัวแผง
    <div className="pointer-events-none absolute right-4 top-3 z-50 flex flex-col items-end gap-2 transition-[right] duration-300 group-has-[[data-tl-panel]]/shell:right-[416px]">
      {toasts.map((x) => {
        const Icon = toastIcon[x.type];
        return (
          <div key={x.id} className="flex max-w-[360px] animate-[rise_260ms_ease-out] items-center gap-2.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-[12.5px] font-medium text-white shadow-xl">
            <Icon className={cn("size-4 shrink-0", toastColor[x.type])} />
            {x.text}
          </div>
        );
      })}
    </div>
  );
}
