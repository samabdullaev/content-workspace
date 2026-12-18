import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AuthForm } from "./auth-form";

type Search = Awaited<PageProps<"/login">["searchParams"]>;

function first(value: Search[string]): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function LoginTabs({ tab, next }: { tab: "sign-up" | "sign-in"; next?: string }) {
  return (
    <Tabs defaultValue={tab}>
      <TabsList className="mb-4 w-full">
        <TabsTrigger value="sign-up">Create account</TabsTrigger>
        <TabsTrigger value="sign-in">Sign in</TabsTrigger>
      </TabsList>
      <TabsContent value="sign-up">
        <AuthForm mode="sign-up" />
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

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center bg-[radial-gradient(60%_50%_at_50%_0%,#ffe1d2_0%,rgba(246,245,242,0)_100%)] px-6 py-16">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <Link href="/" aria-label="Postbrain home">
              <Logo />
            </Link>
          </CardTitle>
          <CardDescription>Content that sounds like your brand.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<LoginTabs tab="sign-up" />}>
            <LoginTabsFromSearch searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
