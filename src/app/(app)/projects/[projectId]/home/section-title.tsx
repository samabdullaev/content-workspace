/** Plain-sentence section title with a short muted helper line. Shared by every Home section. */
export function SectionTitle({ id, title, helper, action }: { id: string; title: string; helper: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 id={id} className="font-heading text-base font-semibold">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{helper}</p>
      </div>
      {action}
    </div>
  );
}
