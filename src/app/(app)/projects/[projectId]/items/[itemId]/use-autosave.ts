"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "@/components/i18n/i18n-provider";

export type SaveFields = { title?: string; raw_input?: string; body?: string };
export type SaveState = { kind: "idle" | "dirty" | "saving" | "saved" | "error"; at?: string; error?: string };

const DELAY_MS = 800;

/**
 * Debounced autosave for title, notes and body. Plain saves never call the AI.
 * Saves run one after another, so an older save can't land after a newer one.
 * `flush()` saves now and resolves true when everything on screen is stored.
 */
export function useAutosave(save: (fields: SaveFields) => Promise<{ error?: string }>) {
  const t = useT();
  const pending = useRef<SaveFields>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const chain = useRef<Promise<boolean>>(Promise.resolve(true));
  const [state, setState] = useState<SaveState>({ kind: "idle" });

  const flush = useCallback((): Promise<boolean> => {
    clearTimeout(timer.current);
    const fields = pending.current;
    pending.current = {};
    if (Object.keys(fields).length === 0) return chain.current;
    setState({ kind: "saving" });
    chain.current = chain.current.then(async () => {
      let error: string | undefined;
      try {
        error = (await save(fields)).error;
      } catch (err) {
        console.error("autosave failed:", err);
        error = t("Couldn't reach the server.");
      }
      if (error) {
        // Keep the unsaved fields (newer typing wins) so Retry sends them again.
        pending.current = { ...fields, ...pending.current };
        setState({ kind: "error", error });
        return false;
      }
      setState(Object.keys(pending.current).length ? { kind: "dirty" } : { kind: "saved", at: new Date().toISOString() });
      return true;
    });
    return chain.current;
  }, [save, t]);

  const queue = useCallback(
    (fields: SaveFields) => {
      pending.current = { ...pending.current, ...fields };
      setState({ kind: "dirty" });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), DELAY_MS);
    },
    [flush],
  );

  /** Drops a queued field (e.g. the body, when a picked draft replaces it on the server). */
  const discard = useCallback((key: keyof SaveFields) => {
    const { [key]: _dropped, ...rest } = pending.current;
    void _dropped;
    pending.current = rest;
  }, []);

  // Warn before leaving with unsaved text.
  const unsaved = state.kind === "dirty" || state.kind === "saving" || state.kind === "error";
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  // Leaving the page inside the app: send whatever is still queued.
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);
  useEffect(() => () => void flushRef.current(), []);

  return { state, queue, flush, discard };
}
