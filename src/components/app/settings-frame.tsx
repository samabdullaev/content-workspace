import { PageBody } from "@/components/app/page-header";
import { SettingsNav } from "@/components/app/settings-nav";

/** The one Settings layout: grouped nav on the left (a scrolling row on phones), the page on the right. */
export function SettingsFrame({ brandId, children }: { brandId: string | null; children: React.ReactNode }) {
  return (
    <PageBody>
      <p className="-mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">Settings</p>
      <div className="grid items-start gap-6 lg:grid-cols-[210px_minmax(0,1fr)]">
        <SettingsNav brandId={brandId} />
        <div className="flex min-w-0 flex-col gap-5">{children}</div>
      </div>
    </PageBody>
  );
}
