"use client";

import { PlusIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { ComposerForm } from "@/components/app/composer/composer-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { useT } from "@/components/i18n/i18n-provider";

/** Fired by the ⌘K palette's shortcuts (C, Shift+N) to open this dialog from anywhere in a brand. */
export const NEW_POST_EVENT = "postbrain:new-post";

/**
 * The sidebar's always-visible New post button and the write-once composer it opens
 * (src/components/app/composer/*). Saving goes through new-post-actions.ts composePost.
 */
export function NewPostButton({ projectId }: { projectId: string }) {
  const [open, setOpen] = useState(false);
  const t = useT();

  useEffect(() => {
    const onOpen = (e: Event) => {
      e.preventDefault(); // tells the palette the dialog took it
      setOpen(true);
    };
    window.addEventListener(NEW_POST_EVENT, onOpen);
    return () => window.removeEventListener(NEW_POST_EVENT, onOpen);
  }, []);

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            tooltip={t("New post (Shift N)")}
            onClick={() => setOpen(true)}
            className="h-9 cursor-pointer bg-foreground font-medium text-background shadow-[0_1px_2px_rgba(17,17,17,0.12)] hover:bg-foreground/90 hover:text-background active:bg-foreground/90 active:text-background group-data-[collapsible=icon]:size-8!"
          >
            <PlusIcon />
            <span>{t("New post")}</span>
            <kbd className="ml-auto rounded border border-background/25 px-1.5 font-sans text-[11px] text-background/75 group-data-[collapsible=icon]:hidden">
              ⇧N
            </kbd>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[calc(100svh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[960px] max-sm:h-svh max-sm:max-h-svh max-sm:max-w-none max-sm:rounded-none">
          <DialogHeader className="border-b px-4 py-3 pr-12 md:px-5">
            <DialogTitle>{t("New post")}</DialogTitle>
            <DialogDescription>{t("Write once for every channel, then customise any of them. Or just save the idea.")}</DialogDescription>
          </DialogHeader>
          {open ? <ComposerForm projectId={projectId} onDone={() => setOpen(false)} /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
