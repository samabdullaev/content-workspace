import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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

function Invalid() {
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold tracking-tight">This invite doesn&apos;t work</h1>
      <p className="text-muted-foreground">
        It may have expired, been used already, or been revoked. Ask the brand owner for a new link.
      </p>
      <Button variant="outline" nativeButton={false} render={<Link href="/projects" />}>
        Go to my brands
      </Button>
    </>
  );
}

async function Invite({ params }: Pick<PageProps<"/join/[token]">, "params">) {
  const { token } = await params;
  if (!TOKEN.test(token)) return <Invalid />;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  // The proxy already sends signed-out visitors to /login; this covers an expired session.
  if (!claims?.claims.sub) redirect(`/login?next=${encodeURIComponent(`/join/${token}`)}`);

  const { data, error } = await supabase.rpc("invite_preview", { p_token: token });
  const invite = data?.[0];
  if (error || !invite) return <Invalid />;

  if (invite.already_member) {
    return (
      <>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">You&apos;re already on {invite.project_name}</h1>
        <p className="text-muted-foreground">Your role stays the same. Invite links never change an existing role.</p>
        <Button nativeButton={false} render={<Link href={`/projects/${invite.project_id}/home`} />}>
          Open {invite.project_name}
        </Button>
      </>
    );
  }

  return (
    <>
      <p className="text-sm text-muted-foreground">You&apos;re invited to</p>
      <h1 className="font-heading text-3xl font-semibold tracking-tight">{invite.project_name}</h1>
      <p className="rounded-xl border bg-card px-4 py-3 text-sm">
        Role: <span className="font-medium">{ROLE_TEXT[invite.role]}</span>
      </p>
      <JoinForm token={token} brandName={invite.project_name} />
      <p className="text-xs text-muted-foreground">The link works once. The owner can change your role or remove you later.</p>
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
