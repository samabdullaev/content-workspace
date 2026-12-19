"use client";

import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSidebar } from "@/components/ui/sidebar";
import { useT } from "@/components/i18n/i18n-provider";

// Desktop-only: hide or show the sidebar for more room (also ⌘B). Lives in the sidebar header, next to the bell,
// so it never sits on top of page content. Mobile uses the sheet trigger.
export function SidebarToggle() {
  const { open, toggleSidebar } = useSidebar();
  const t = useT();
  const label = open ? t("Hide sidebar") : t("Show sidebar");
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={label}
            className="hidden size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground md:flex"
          />
        }
      >
        {open ? <PanelLeftCloseIcon className="size-4" /> : <PanelLeftOpenIcon className="size-4" />}
      </TooltipTrigger>
      <TooltipContent side="right">
        {label} <kbd className="ml-1 font-sans opacity-70">⌘B</kbd>
      </TooltipContent>
    </Tooltip>
  );
}
