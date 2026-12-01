// ภาพประกอบหน้าเจาะลึก "มุมมองวันที่" — บล็อกโค้ด Dart และรายชื่อเทสต์ (เรนเดอร์ฝั่งเซิร์ฟเวอร์ ไม่มี state)

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { L, Locale } from "@/lib/i18n";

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

// ─────────────────────────── ชื่อเทสต์ ───────────────────────────

export function TestLog({ locale, tests, footer }: { locale: Locale; tests: L[]; footer: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#2B2F36] bg-[#15171C]">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2 font-mono text-[12px] text-white/60">
        <span className="size-2 rounded-full bg-white/30" />
        test/ChaoArea/Daily_View/ss_rules_test.dart · ss_overlap_test.dart · ss_view_test.dart · contract_save_guard_test.dart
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
