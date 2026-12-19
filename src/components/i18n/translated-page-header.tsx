"use client";

import { PageHeader } from "@/components/app/page-header";
import { useT } from "@/components/i18n/i18n-provider";

/** PageHeader whose English title and description are translated on the client, for static page shells that can't call getT(). */
export function TPageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  const t = useT();
  return <PageHeader title={t(title)} description={description ? t(description) : undefined} actions={actions} />;
}
