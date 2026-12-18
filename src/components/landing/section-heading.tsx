import { cn } from "@/lib/utils";

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex rounded-full border bg-card px-3 py-1 text-[13px] text-[#3a3935]">{children}</span>;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={cn("mb-11", align === "center" && "text-center")}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-3.5 font-heading text-3xl leading-tight font-semibold tracking-tight sm:text-[44px]">{title}</h2>
      {description ? (
        <p className={cn("mt-3 max-w-xl text-[17px] leading-relaxed text-muted-foreground", align === "center" && "mx-auto")}>
          {description}
        </p>
      ) : null}
    </div>
  );
}
