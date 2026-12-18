"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

export type HomeTab = "today" | "review" | "upcoming";

type HomeContextValue = {
  tab: HomeTab;
  setTab: (tab: HomeTab) => void;
  /** Switch tab, then scroll to (and focus) an element id inside it once it has rendered. */
  reveal: (tab: HomeTab, elementId?: string) => void;
  /** Remember the last undoable action so Z can run it (within 10 s). */
  setUndo: (fn: (() => void) | null) => void;
  runUndo: () => boolean;
};

const HomeContext = createContext<HomeContextValue | null>(null);

const UNDO_WINDOW_MS = 10_000;

export function HomeProvider({ children }: { children: React.ReactNode }) {
  const [tab, setTab] = useState<HomeTab>("today");
  const undo = useRef<{ fn: () => void; at: number } | null>(null);

  const reveal = useCallback((next: HomeTab, elementId?: string) => {
    setTab(next);
    if (!elementId) return;
    // Wait two frames: one for React to commit the tab, one for layout.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = document.getElementById(elementId);
        if (!el) return;
        el.scrollIntoView({ block: "start", behavior: "smooth" });
        // A group header's rows are its siblings, so look inside the element, then inside its section.
        const row = el.matches("[data-home-row]")
          ? el
          : (el.querySelector<HTMLElement>("[data-home-row]") ?? el.parentElement?.querySelector<HTMLElement>("[data-home-row]"));
        row?.focus({ preventScroll: true });
      }),
    );
  }, []);

  const setUndo = useCallback((fn: (() => void) | null) => {
    undo.current = fn ? { fn, at: Date.now() } : null;
  }, []);

  const runUndo = useCallback(() => {
    const last = undo.current;
    if (!last || Date.now() - last.at > UNDO_WINDOW_MS) return false;
    undo.current = null;
    last.fn();
    return true;
  }, []);

  const value = useMemo(() => ({ tab, setTab, reveal, setUndo, runUndo }), [tab, reveal, setUndo, runUndo]);
  return <HomeContext.Provider value={value}>{children}</HomeContext.Provider>;
}

export function useHome() {
  const ctx = useContext(HomeContext);
  if (!ctx) throw new Error("useHome must be used inside HomeProvider");
  return ctx;
}
