"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </Button>
        }
      />
      <SheetContent side="top" className="rounded-b-3xl px-5 pt-5 pb-6">
        <SheetTitle className="font-heading text-lg">Menu</SheetTitle>
        <nav className="flex flex-col">
          {links.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)} className="border-b py-3.5 text-base font-medium last:border-b-0">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" size="lg" nativeButton={false} render={<Link href="/login?tab=sign-in" />}>
            Sign in
          </Button>
          <Button size="lg" nativeButton={false} render={<Link href="/login" />}>
            Start free
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
