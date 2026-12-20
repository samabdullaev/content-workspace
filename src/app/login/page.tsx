import Link from "next/link";
import { Suspense } from "react";
import { AiMark, Logo, TelegramMark } from "@/components/brand/logo";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import { LanguageMenu } from "@/components/i18n/language-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getLocale } from "@/lib/i18n/server";
import { makeT, type T } from "@/lib/i18n/translate";
import { AuthForm } from "./auth-form";

type Search = Awaited<PageProps<"/login">["searchParams"]>;

function first(value: Search[string]): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function LoginTabs({ t, tab, next }: { t: T; tab: "sign-up" | "sign-in"; next?: string }) {
  return (
    <Tabs defaultValue={tab}>
      <TabsList className="mb-6 h-11 w-full">
        <TabsTrigger value="sign-up">{t("Create account")}</TabsTrigger>
        <TabsTrigger value="sign-in">{t("Sign in")}</TabsTrigger>
      </TabsList>
      <TabsContent value="sign-up">
        <AuthForm mode="sign-up" next={next} />
      </TabsContent>
      <TabsContent value="sign-in">
        <AuthForm mode="sign-in" next={next} />
      </TabsContent>
    </Tabs>
  );
}

async function LoginTabsFromSearch({ t, searchParams }: { t: T } & Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = first(params.next);
  // Anyone sent here from a protected page already has an account: open "Sign in".
  const tab = first(params.tab) === "sign-in" || next ? "sign-in" : "sign-up";
  return <LoginTabs t={t} tab={tab} next={next} />;
}

function ProductPanel({ t }: { t: T }) {
  return (
    <div className="relative hidden flex-1 flex-col justify-between overflow-hidden rounded-[28px] bg-[radial-gradient(80%_60%_at_70%_0%,#3a2218_0%,#111_65%)] p-10 text-white lg:flex">
      <div className="max-w-md">
        <p className="text-sm text-[#cfcbc4]">Postbrain</p>
        <h2 className="mt-3 font-heading text-4xl leading-tight font-semibold tracking-tight">
          {t("Your posts, in your brand's voice. In English and Oʻzbekcha.")}
        </h2>
      </div>

      <div aria-hidden="true" className="relative mx-auto flex w-full max-w-md flex-col gap-3">
        <div className="rounded-2xl bg-white p-4 text-foreground shadow-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <span className="rounded-full bg-[#ffe9ee] px-2 py-0.5 text-[11px] text-[#a8264b]">JUMA RECAP</span>
            {t("{count} drafts ready", { count: 3 })}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <span className="rounded-lg border p-2 text-muted-foreground">{t("Typical")}</span>
            <span className="rounded-lg border-[1.5px] border-foreground p-2 font-medium">{t("Bold")} ✓</span>
            <span className="rounded-lg border p-2 text-muted-foreground">{t("Rare")}</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed">“Agent xato qilsa, kim javob beradi?” Jumadagi eng kuchli savol shu boʻldi.</p>
        </div>
        <div className="ml-8 flex items-center gap-3 rounded-2xl bg-white p-3.5 text-foreground shadow-2xl">
          <AiMark />
          <div className="text-sm">
            <div className="text-xs font-semibold text-brand-ink">{t("New voice rule from your edit")}</div>
            <b>{t("Never end with a moralising wrap-up.")}</b>
          </div>
        </div>
        <div className="mr-8 flex items-center gap-3 rounded-2xl bg-white p-3.5 text-foreground shadow-2xl">
          <TelegramMark />
          <span className="flex-1 text-sm">
            <b>@kodchilarhub</b> <span className="text-muted-foreground">· {t("Mon 10:00")}</span>
          </span>
          <span className="rounded-full bg-[#e5f6ec] px-2.5 py-0.5 text-xs font-medium text-[#18794e]">✓ {t("Published")}</span>
        </div>
      </div>

      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#cfcbc4]">
        <li>✓ {t("Learns from your edits")}</li>
        <li>✓ {t("Plans your month")}</li>
        <li>✓ {t("Posts to Telegram")}</li>
      </ul>
    </div>
  );
}

// The UI language comes from a cookie, so the whole screen renders inside a Suspense boundary.
async function LoginScreen({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const locale = await getLocale();
  const t = makeT(locale);
  return (
    <I18nProvider locale={locale}>
      <main className="flex min-h-svh gap-4 bg-background p-3 sm:p-4">
        <div className="flex flex-1 flex-col px-4 py-6 sm:px-10 lg:max-w-xl">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" aria-label={t("Postbrain home")}>
              <Logo />
            </Link>
            <LanguageMenu locale={locale} mode="link" next="/login" />
          </div>
          <div className="my-auto w-full max-w-sm self-center py-10">
            <h1 className="font-heading text-3xl font-semibold tracking-tight">{t("Start with your first brand")}</h1>
            <p className="mt-2 mb-8 text-muted-foreground">{t("Free during beta. Set up a brand in about five minutes.")}</p>
            <Suspense fallback={<LoginTabs t={t} tab="sign-up" />}>
              <LoginTabsFromSearch t={t} searchParams={searchParams} />
            </Suspense>
          </div>
          <p className="text-center text-xs text-muted-foreground">{t("Made in Tashkent, 2026")}</p>
        </div>
        <ProductPanel t={t} />
      </main>
    </I18nProvider>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense fallback={<main className="min-h-svh bg-background" />}>
      <LoginScreen searchParams={searchParams} />
    </Suspense>
  );
}
