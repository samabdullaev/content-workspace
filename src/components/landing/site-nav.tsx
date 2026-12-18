import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { MobileMenu } from "./mobile-menu";

export const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

export function SiteNav() {
  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-2xl border bg-white/85 py-2 pr-2 pl-3.5 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:py-2.5 sm:pl-4">
        <a href="#top" aria-label="Postbrain, back to top">
          <Logo />
        </a>
        <div className="hidden items-center gap-7 text-sm text-[#3a3935] md:flex">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="hover:text-foreground">
              {link.label}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" className="hidden sm:inline-flex" nativeButton={false} render={<Link href="/login?tab=sign-in" />}>
            Sign in
          </Button>
          <Button nativeButton={false} render={<Link href="/login" />}>
            Start free
          </Button>
          <MobileMenu links={NAV_LINKS} />
        </div>
      </nav>
    </header>
  );
}
