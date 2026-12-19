import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getLocale } from "@/lib/i18n/server";
import { makeT, type T } from "@/lib/i18n/translate";
import { createClient } from "@/lib/supabase/server";
import { JoinForm } from "./join-form";

// Invite links are secrets: never indexed, never sent on as a Referer.
export const metadata: Metadata = {
  title: "Join a brand · Postbrain",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const ROLE_TEXT = {
  owner: "Owner",
  editor: "Editor: writes, plans and connects channels",
  reviewer: "Reviewer: approves posts or sends them back",
} as const;

function Invalid({ t }: { t: T }) {
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold tracking-tight">{t("This invite doesn't work")}</h1>
      <p className="text-muted-foreground">
        {t("It may have expired, been used already, or been revoked. Ask the brand owner for a new link.")}
      </p>
      <Button variant="outline" nativeButton={false} render={<Link href="/projects" />}>
        {t("Go to my brands")}
      </Button>
    </>
  );
}

async function Invite({ params }: Pick<PageProps<"/join/[token]">, "params">) {
  const { token } = await params;
  const locale = await getLocale();
  const t = makeT(locale);
  if (!TOKEN.test(token)) return <Invalid t={t} />;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  // The proxy already sends signed-out visitors to /login; this covers an expired session.
  if (!claims?.claims.sub) redirect(`/login?next=${encodeURIComponent(`/join/${token}`)}`);

  const { data, error } = await supabase.rpc("invite_preview", { p_token: token });
  const invite = data?.[0];
  if (error || !invite) return <Invalid t={t} />;

  if (invite.already_member) {
    return (
      <>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">{t("You're already on {name}", { name: invite.project_name })}</h1>
        <p className="text-muted-foreground">{t("Your role stays the same. Invite links never change an existing role.")}</p>
        <Button nativeButton={false} render={<Link href={`/projects/${invite.project_id}/plan`} />}>
          {t("Open {name}", { name: invite.project_name })}
        </Button>
      </>
    );
  }

  return (
    <>
      <p className="text-sm text-muted-foreground">{t("You're invited to")}</p>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{invite.project_name}</h1>
      <p className="rounded-xl border bg-card px-4 py-3 text-sm">
        {t("Role:")} <span className="font-medium">{t(ROLE_TEXT[invite.role])}</span>
      </p>
      <I18nProvider locale={locale}>
        <JoinForm token={token} brandName={invite.project_name} />
      </I18nProvider>
      <p className="text-xs text-muted-foreground">{t("The link works once. The owner can change your role or remove you later.")}</p>
    </>
  );
}

export default function JoinPage({ params }: PageProps<"/join/[token]">) {
  return (
    <main className="flex min-h-svh flex-col bg-background px-4 py-6 sm:px-10">
      <Link href="/" aria-label="Postbrain home" className="self-start">
        <Logo />
      </Link>
      <div className="my-auto flex w-full max-w-sm flex-col gap-4 self-center py-10">
        <Suspense fallback={<Skeleton className="h-56 rounded-2xl" />}>
          <Invite params={params} />
        </Suspense>
      </div>
    </main>
  );
}
