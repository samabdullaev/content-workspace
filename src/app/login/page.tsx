import Link from "next/link";
import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AuthForm } from "./auth-form";

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <Link href="/">Postbrain</Link>
          </CardTitle>
          <CardDescription>Your brand&apos;s content brain.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="sign-up">
            <TabsList className="mb-4 w-full">
              <TabsTrigger value="sign-up">Create account</TabsTrigger>
              <TabsTrigger value="sign-in">Sign in</TabsTrigger>
            </TabsList>
            <TabsContent value="sign-up">
              <AuthForm mode="sign-up" />
            </TabsContent>
            <TabsContent value="sign-in">
              <Suspense fallback={<AuthForm mode="sign-in" />}>
                <SignInWithNext searchParams={searchParams} />
              </Suspense>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </main>
  );
}

async function SignInWithNext({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;
  return <AuthForm mode="sign-in" next={typeof next === "string" ? next : undefined} />;
}
