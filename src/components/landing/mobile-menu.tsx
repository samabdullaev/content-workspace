"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Flag } from "@/components/i18n/language-menu";
import { LOCALE_LABELS } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type Props = {
  links: { href: string; label: string }[];
  /** The other landing language: a plain <a>, so the proxy switches the language cookie. */
  language: { href: string; label: string; lang: string };
  /** Already translated by the (static) server nav. */
  labels: { open: string; title: string; signIn: string; start: string };
};

export function MobileMenu({ links, language, labels }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon" className="md:hidden" aria-label={labels.open}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </Button>
        }
      />
      <SheetContent side="top" className="rounded-b-3xl px-5 pt-5 pb-6">
        <SheetTitle className="font-heading text-lg">{labels.title}</SheetTitle>
        <nav className="flex flex-col">
          {links.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)} className="border-b py-3.5 text-base font-medium">
              {link.label}
            </a>
          ))}
        </nav>
        {/* Both languages with flags, the current one marked (plain links, so the proxy switches the cookie). */}
        <div className="grid grid-cols-2 gap-2">
          {(["en", "uz"] as const).map((l) => {
            const current = l !== language.lang;
            return (
              <a
                key={l}
                href={current ? undefined : language.href}
                hrefLang={l}
                lang={l}
                aria-current={current ? "true" : undefined}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium",
                  current ? "border-foreground bg-foreground/[0.04]" : "text-muted-foreground",
                )}
              >
                <Flag locale={l} />
                {LOCALE_LABELS[l]}
              </a>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" size="lg" nativeButton={false} render={<Link href="/login?tab=sign-in" />}>
            {labels.signIn}
          </Button>
          <Button size="lg" nativeButton={false} render={<Link href="/login" />}>
            {labels.start}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
