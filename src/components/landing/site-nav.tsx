import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { LOCALE_LABELS, type Locale } from "@/lib/i18n/config";
import { makeT } from "@/lib/i18n/translate";
import { MobileMenu } from "./mobile-menu";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#how", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

/** The other landing language. A plain <a> (full navigation), so the proxy switches the language cookie. */
function languageSwitch(locale: Locale) {
  return locale === "en" ? { href: "/uz", label: LOCALE_LABELS.uz, lang: "uz" } : { href: "/en", label: LOCALE_LABELS.en, lang: "en" };
}

export function SiteNav({ locale }: { locale: Locale }) {
  const t = makeT(locale);
  const links = NAV_LINKS.map((link) => ({ href: link.href, label: t(link.label) }));
  const other = languageSwitch(locale);
  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-2xl border bg-white/85 py-2 pr-2 pl-3.5 shadow-[0_8px_30px_rgba(17,17,17,0.06)] backdrop-blur-md sm:py-2.5 sm:pl-4">
        <a href="#top" aria-label={t("Postbrain, back to top")}>
          <Logo />
        </a>
        <div className="hidden items-center gap-7 text-sm text-[#3a3935] md:flex">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="hover:text-foreground">
              {link.label}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <a href={other.href} hrefLang={other.lang} lang={other.lang} className="hidden px-2 text-sm text-[#3a3935] hover:text-foreground md:inline">
            {other.label}
          </a>
          <Button variant="ghost" className="hidden sm:inline-flex" nativeButton={false} render={<Link href="/login?tab=sign-in" />}>
            {t("Sign in")}
          </Button>
          <Button nativeButton={false} render={<Link href="/login" />}>
            {t("Start free")}
          </Button>
          <MobileMenu
            links={links}
            language={other}
            labels={{ open: t("Open menu"), title: t("Menu"), signIn: t("Sign in"), start: t("Start free") }}
          />
        </div>
      </nav>
    </header>
  );
}
