"use client";

// ชิ้นควบคุมเล็ก ๆ ที่ใช้ร่วมกัน (ช่องติ๊ก 3 สถานะ / ปิดป๊อปอัปเมื่อคลิกนอกกรอบหรือกด Esc)

import { Check, Minus } from "lucide-react";
import { useEffect } from "react";

/** ช่องติ๊ก : true = ติ๊ก / null = บางส่วน / false = ว่าง */
export function CheckBox({ value, disabled }: { value: boolean | null; disabled?: boolean }) {
  const on = value !== false;
  return (
    <span
      className="grid size-[18px] shrink-0 place-items-center rounded-[4px] border-[1.5px] transition-colors"
      style={{ background: disabled ? "#F1F2F0" : on ? "#55862A" : "#fff", borderColor: disabled ? "#E7E9E4" : on ? "#55862A" : "#BFC3BC" }}
    >
      {!disabled && on && (value === null ? <Minus className="size-3.5 text-white" strokeWidth={3} /> : <Check className="size-3.5 text-white" strokeWidth={3} />)}
    </span>
  );
}

/** ปิดเมื่อกดนอก [ref] หรือกด Esc */
export function useDismiss(open: boolean, ref: React.RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("keydown", key, true);
    };
  }, [open, ref, close]);
}
