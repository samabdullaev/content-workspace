"use client";

import { useT } from "@/components/i18n/i18n-provider";

// Titles and descriptions are English source text, translated here at render (t() leaves names and
// already-translated text as they are).
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">{t(title)}</h1>
        {description ? <p className="mt-1 max-w-2xl text-muted-foreground">{t(description)}</p> : null}
      </div>
      {actions ? <div className="flex gap-2">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  const t = useT();
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card/60 px-6 py-14 text-center">
      <h2 className="font-heading text-lg font-semibold">{t(title)}</h2>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{t(text)}</p>
      {action}
    </div>
  );
}

export function PageBody({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col gap-6 p-5 md:p-7">{children}</div>;
}
