"use client";

import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSidebar } from "@/components/ui/sidebar";

// Desktop-only: hide or show the sidebar for more room (also ⌘B). Mobile uses the sheet trigger.
export function SidebarToggle() {
  const { open, toggleSidebar } = useSidebar();
  const label = open ? "Hide sidebar" : "Show sidebar";
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={label}
            className="absolute top-2 left-2 z-20 hidden size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground md:flex"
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
