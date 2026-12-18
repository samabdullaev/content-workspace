import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

const LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

export function SiteNav() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
      <nav className="flex items-center justify-between gap-4 rounded-2xl border bg-white/80 py-2.5 pr-2.5 pl-4 backdrop-blur">
        <Link href="/" aria-label="Postbrain home">
          <Logo />
        </Link>
        <div className="hidden items-center gap-7 text-sm text-[#3a3935] md:flex">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className="hover:text-foreground">
              {link.label}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" nativeButton={false} render={<Link href="/login?tab=sign-in" />}>
            Sign in
          </Button>
          <Button nativeButton={false} render={<Link href="/login" />}>
            Start free
          </Button>
        </div>
      </nav>
    </div>
  );
}
