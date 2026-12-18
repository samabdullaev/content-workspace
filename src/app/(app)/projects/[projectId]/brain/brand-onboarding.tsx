"use client";

import { useActionState } from "react";
import { AiMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SCRATCH_QUESTIONS } from "@/lib/onboarding-questions";
import { onboardBrand, type ActionState } from "./actions";

function Submit({ pending, label }: { pending: boolean; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <Button type="submit" disabled={pending}>
        {pending ? "Building your brand brain…" : label}
      </Button>
      {pending ? (
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <AiMark className="size-6 motion-safe:animate-pulse" />
          Reading your material. This takes up to a minute.
        </span>
      ) : null}
    </div>
  );
}

export function BrandOnboarding({ projectId }: { projectId: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(onboardBrand.bind(null, projectId), {});

  return (
    <div className="rounded-2xl border bg-card p-6">
      <div className="mb-5">
        <h2 className="font-heading text-lg font-semibold">Teach Postbrain this brand</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Postbrain drafts the brand brain from your material. You review and edit everything after.
        </p>
      </div>
      <Tabs defaultValue="import">
        <TabsList className="mb-5">
          <TabsTrigger value="import">I already post</TabsTrigger>
          <TabsTrigger value="scratch">Starting from zero</TabsTrigger>
        </TabsList>
        <TabsContent value="import">
          <form action={action} className="flex flex-col gap-4">
            <input type="hidden" name="path" value="import" />
            <div className="flex flex-col gap-2">
              <Label htmlFor="about">About the brand</Label>
              <Textarea id="about" name="about" rows={4} placeholder="Paste your bio, website text or channel description." />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="posts">5–10 past posts</Label>
              <Textarea
                id="posts"
                name="posts"
                rows={10}
                placeholder="Paste posts you're proud of, separated by a blank line. Uzbek, English or Russian."
              />
            </div>
            {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
            <Submit pending={pending} label="Build brand brain" />
          </form>
        </TabsContent>
        <TabsContent value="scratch">
          <form action={action} className="flex flex-col gap-4">
            <input type="hidden" name="path" value="scratch" />
            {SCRATCH_QUESTIONS.map((question, i) => (
              <div key={question} className="flex flex-col gap-2">
                <Label htmlFor={`q${i}`}>{question}</Label>
                <Textarea id={`q${i}`} name={`q${i}`} rows={2} />
              </div>
            ))}
            {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
            <Submit pending={pending} label="Build brand brain" />
          </form>
        </TabsContent>
      </Tabs>
    </div>
  );
}
