"use client";

import { PlusIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { createContext, Suspense, useContext, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/components/i18n/i18n-provider";
import { CreateBrandForm } from "./create-project-form";

const NewBrandContext = createContext<() => void>(() => {});

// One dialog for every "+ New brand" entry point on All brands. Other pages link to /projects?new=1.
export function NewBrandDialogProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const t = useT();
  return (
    <NewBrandContext.Provider value={() => setOpen(true)}>
      {children}
      <Suspense fallback={null}>
        <OpenFromQuery onOpen={setOpen} />
      </Suspense>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg">{t("New brand")}</DialogTitle>
            <DialogDescription>{t("Postbrain learns each brand's voice separately. You'll set it up next.")}</DialogDescription>
          </DialogHeader>
          {open ? <CreateBrandForm onCancel={() => setOpen(false)} /> : null}
        </DialogContent>
      </Dialog>
    </NewBrandContext.Provider>
  );
}

function OpenFromQuery({ onOpen }: { onOpen: (open: boolean) => void }) {
  const params = useSearchParams();
  const wantsNew = params.get("new") === "1";
  useEffect(() => {
    if (!wantsNew) return;
    onOpen(true);
    // Drop the flag so a refresh doesn't reopen the dialog.
    window.history.replaceState(null, "", "/projects");
  }, [wantsNew, onOpen]);
  return null;
}

export function NewBrandButton() {
  const open = useContext(NewBrandContext);
  const t = useT();
  return (
    <>
      <Button variant="outline" onClick={open} className="max-sm:hidden">
        <PlusIcon /> {t("New brand")}
      </Button>
      <Button variant="outline" size="icon" onClick={open} aria-label={t("New brand")} className="sm:hidden">
        <PlusIcon />
      </Button>
    </>
  );
}

export function AddBrandCard() {
  const open = useContext(NewBrandContext);
  const t = useT();
  return (
    <button
      type="button"
      onClick={open}
      className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed bg-card/50 p-5 text-sm text-muted-foreground transition hover:border-foreground/25 hover:bg-card hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span className="flex size-9 items-center justify-center rounded-full border bg-card">
        <PlusIcon className="size-4" />
      </span>
      <span className="font-medium">{t("Add a brand")}</span>
      <span className="text-xs">{t("Personal, startup, business or community")}</span>
    </button>
  );
}
