"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.closest("[role=combobox],[role=listbox]") !== null;
}

// All brands keyboard: 1–9 open brand N's Calendar (sidebar order).
export function BrandShortcuts({ brandIds }: { brandIds: string[] }) {
  const router = useRouter();
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      // Leave keys alone while a dialog or menu is open.
      if (document.querySelector("[role=dialog],[role=menu],[role=alertdialog]")) return;
      if (/^[1-9]$/.test(e.key)) {
        const id = brandIds[Number(e.key) - 1];
        if (!id) return;
        e.preventDefault();
        router.push(`/projects/${id}/plan`);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [brandIds, router]);
  return null;
}
