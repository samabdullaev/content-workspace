import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-24">
      <p className="text-sm font-medium text-muted-foreground">Postbrain</p>
      <h1 className="text-4xl font-semibold tracking-tight">
        A content brain for founders who run several brands.
      </h1>
      <p className="text-lg text-muted-foreground">
        Plan the month, draft in your brand&apos;s voice, and publish to
        Telegram. In English and Uzbek. Every edit you make teaches it.
      </p>
      <div>
        <Button disabled>Coming this weekend</Button>
      </div>
    </main>
  );
}
