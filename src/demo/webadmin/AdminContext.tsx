"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import type { L, Locale } from "@/lib/i18n";
import { adminData, adminTranslate } from "./i18n";

export type AdminPage = "home" | "area" | "tenant" | "account" | "verify" | "manage" | "report" | "registry" | "setting";
export type ToastType = "success" | "info" | "warning" | "error";
type Toast = { id: number; text: string; type: ToastType };

/** w = กว้างสุด (px) / top = ชิดบน (เนื้อหายืดลงล่าง ปุ่มไม่ขยับหนีเมาส์) */
export type ModalOpts = { wide?: boolean; xl?: boolean; w?: number; top?: boolean };
type ModalState = ModalOpts & { node: ReactNode };

type Ctx = {
  lang: Locale;
  setLang: (lang: Locale) => void;
  t: (th: string, vars?: Record<string, string | number>) => string;
  d: (text: L) => string;
  page: AdminPage;
  params: Record<string, string>;
  go: (page: AdminPage, params?: Record<string, string>) => void;
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  toasts: Toast[];
  toast: (text: string, type?: ToastType) => void;
  drawer: ReactNode | null;
  openDrawer: (node: ReactNode) => void;
  closeDrawer: () => void;
  modal: ModalState | null;
  openModal: (node: ReactNode, opts?: ModalOpts) => void;
  closeModal: () => void;
  /** หน้าต่างชั้นที่ 2 ซ้อนบน modal (เช่น หน้าต่างแชร์พื้นที่ที่เปิดจากฟอร์มสัญญาใหม่) */
  dialog: ModalState | null;
  openDialog: (node: ReactNode, opts?: ModalOpts) => void;
  closeDialog: () => void;
  staff: L;
  /** ค่าที่หน้าต่างๆ จำไว้ตอนออกไปหน้าอื่นแล้วกลับมา (อยู่ตลอดอายุของเดโม่ตัวนี้) */
  recall: (key: string) => unknown;
  remember: (key: string, value: unknown) => void;
};

const AdminCtx = createContext<Ctx | null>(null);

export function useAdmin() {
  const ctx = useContext(AdminCtx);
  if (!ctx) throw new Error("useAdmin must be used inside <AdminProvider>");
  return ctx;
}

export const ADMIN_STAFF: L = { th: "มะลิ วงศ์คำ", en: "Mali Wongkham" };

export function AdminProvider({ children, initialLang, initialPage = "home", initialParams }: { children: ReactNode; initialLang: Locale; initialPage?: AdminPage; initialParams?: Record<string, string> }) {
  const [lang, setLang] = useState<Locale>(initialLang);
  const [page, setPage] = useState<AdminPage>(initialPage);
  const [params, setParams] = useState<Record<string, string>>(initialParams ?? {});
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [drawer, setDrawer] = useState<ReactNode | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [dialog, setDialog] = useState<ModalState | null>(null);
  const memo = useRef(new Map<string, unknown>());
  const recall = useCallback((key: string) => memo.current.get(key), []);
  const remember = useCallback((key: string, value: unknown) => void memo.current.set(key, value), []);
  const seq = useRef(0);

  const t = useCallback((th: string, vars?: Record<string, string | number>) => adminTranslate(lang, th, vars), [lang]);
  const d = useCallback((text: L) => adminData(lang, text), [lang]);

  const go = useCallback((next: AdminPage, nextParams: Record<string, string> = {}) => {
    setDrawer(null);
    setModal(null);
    setDialog(null);
    setPage(next);
    setParams(nextParams);
  }, []);

  const toast = useCallback((text: string, type: ToastType = "success") => {
    const id = ++seq.current;
    setToasts((list) => [...list.slice(-2), { id, text, type }]);
    window.setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 3200);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      lang,
      setLang,
      t,
      d,
      page,
      params,
      go,
      sidebarOpen,
      toggleSidebar: () => setSidebarOpen((v) => !v),
      toasts,
      toast,
      drawer,
      openDrawer: setDrawer,
      closeDrawer: () => setDrawer(null),
      modal,
      openModal: (node, opts) => setModal({ node, ...opts }),
      closeModal: () => {
        setModal(null);
        setDialog(null);
      },
      dialog,
      openDialog: (node, opts) => setDialog({ node, ...opts }),
      closeDialog: () => setDialog(null),
      staff: ADMIN_STAFF,
      recall,
      remember,
    }),
    [lang, t, d, page, params, go, sidebarOpen, toasts, toast, drawer, modal, dialog, recall, remember],
  );

  return <AdminCtx.Provider value={value}>{children}</AdminCtx.Provider>;
}
