import Link from "next/link";
import { Suspense } from "react";
import { AiMark, Logo, TelegramMark } from "@/components/brand/logo";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AuthForm } from "./auth-form";

type Search = Awaited<PageProps<"/login">["searchParams"]>;

function first(value: Search[string]): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function LoginTabs({ tab, next }: { tab: "sign-up" | "sign-in"; next?: string }) {
  return (
    <Tabs defaultValue={tab}>
      <TabsList className="mb-6 h-11 w-full">
        <TabsTrigger value="sign-up">Create account</TabsTrigger>
        <TabsTrigger value="sign-in">Sign in</TabsTrigger>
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

async function LoginTabsFromSearch({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = first(params.next);
  // Anyone sent here from a protected page already has an account: open "Sign in".
  const tab = first(params.tab) === "sign-in" || next ? "sign-in" : "sign-up";
  return <LoginTabs tab={tab} next={next} />;
}

function ProductPanel() {
  return (
    <div className="relative hidden flex-1 flex-col justify-between overflow-hidden rounded-[28px] bg-[radial-gradient(80%_60%_at_70%_0%,#3a2218_0%,#111_65%)] p-10 text-white lg:flex">
      <div className="max-w-md">
        <p className="text-sm text-[#cfcbc4]">Postbrain</p>
        <h2 className="mt-3 font-heading text-4xl leading-tight font-semibold tracking-tight">
          Your posts, in your brand&apos;s voice. In English and Oʻzbekcha.
        </h2>
      </div>

      <div aria-hidden="true" className="relative mx-auto flex w-full max-w-md flex-col gap-3">
        <div className="rounded-2xl bg-white p-4 text-foreground shadow-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <span className="rounded-full bg-[#ffe9ee] px-2 py-0.5 text-[11px] text-[#a8264b]">JUMA RECAP</span>
            3 drafts ready
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <span className="rounded-lg border p-2 text-muted-foreground">Typical</span>
            <span className="rounded-lg border-[1.5px] border-foreground p-2 font-medium">Bold ✓</span>
            <span className="rounded-lg border p-2 text-muted-foreground">Rare</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed">“Agent xato qilsa, kim javob beradi?” Jumadagi eng kuchli savol shu boʻldi.</p>
        </div>
        <div className="ml-8 flex items-center gap-3 rounded-2xl bg-white p-3.5 text-foreground shadow-2xl">
          <AiMark />
          <div className="text-sm">
            <div className="text-xs font-semibold text-brand-ink">New voice rule from your edit</div>
            <b>Never end with a moralising wrap-up.</b>
          </div>
        </div>
        <div className="mr-8 flex items-center gap-3 rounded-2xl bg-white p-3.5 text-foreground shadow-2xl">
          <TelegramMark />
          <span className="flex-1 text-sm">
            <b>@UzTechUK</b> <span className="text-muted-foreground">· Mon 10:00</span>
          </span>
          <span className="rounded-full bg-[#e5f6ec] px-2.5 py-0.5 text-xs font-medium text-[#18794e]">✓ Published</span>
        </div>
      </div>

      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#cfcbc4]">
        <li>✓ Learns from your edits</li>
        <li>✓ Plans your month</li>
        <li>✓ Posts to Telegram</li>
      </ul>
    </div>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex min-h-svh gap-4 bg-background p-3 sm:p-4">
      <div className="flex flex-1 flex-col px-4 py-6 sm:px-10 lg:max-w-xl">
        <Link href="/" aria-label="Postbrain home" className="self-start">
          <Logo />
        </Link>
        <div className="my-auto w-full max-w-sm self-center py-10">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">Start with your first brand</h1>
          <p className="mt-2 mb-8 text-muted-foreground">Free during beta. Set up a brand in about five minutes.</p>
          <Suspense fallback={<LoginTabs tab="sign-up" />}>
            <LoginTabsFromSearch searchParams={searchParams} />
          </Suspense>
        </div>
        <p className="text-center text-xs text-muted-foreground">Made in Tashkent, 2026</p>
      </div>
      <ProductPanel />
    </main>
  );
}
