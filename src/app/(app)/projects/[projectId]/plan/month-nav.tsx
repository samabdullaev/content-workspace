"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { shiftMonth } from "./plan-rules";

/** Link to another month that keeps the current view and filters from the live URL. */
export function useMonthHref(base: string, currentMonth: string) {
  const params = useSearchParams();
  return (month: string) => {
    const next = new URLSearchParams(params.toString());
    if (month === currentMonth) next.delete("month");
    else next.set("month", month);
    const qs = next.toString();
    return qs ? `${base}?${qs}` : base;
  };
}

export function MonthNav({ base, month, currentMonth }: { base: string; month: string; currentMonth: string }) {
  const href = useMonthHref(base, currentMonth);
  const t = useT();
  return (
    <>
      <Button variant="outline" size="icon-sm" aria-label={t("Previous month")} nativeButton={false} render={<Link href={href(shiftMonth(month, -1))} />}>
        <ChevronLeftIcon />
      </Button>
      <Button variant="outline" size="sm" disabled={month === currentMonth} nativeButton={false} render={<Link href={href(currentMonth)} />}>
        {t("Today")}
      </Button>
      <Button variant="outline" size="icon-sm" aria-label={t("Next month")} nativeButton={false} render={<Link href={href(shiftMonth(month, 1))} />}>
        <ChevronRightIcon />
      </Button>
    </>
  );
}
