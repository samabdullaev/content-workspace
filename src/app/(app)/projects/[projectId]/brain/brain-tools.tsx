"use client";

import { EyeIcon, SparklesIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { SelectField } from "@/components/app/controls/select-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/components/i18n/i18n-provider";
import { LANGUAGE_LABELS } from "@/lib/constants";
import { testVoice } from "./actions";
import type { Profile } from "./fields";

type Language = Profile["languages"][number];
const SHEET = "w-full gap-0 data-[side=right]:sm:max-w-[560px]";

// Header row of the brain: last-updated stamp and the two "trust" tools.
export function BrainToolbar({
  projectId,
  updatedLabel,
  contextText,
  aiPhrases,
  languages,
  dailyLimit,
}: {
  projectId: string;
  updatedLabel: string;
  contextText: string;
  aiPhrases: string[];
  languages: Language[];
  dailyLimit: number;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-auto text-sm text-muted-foreground">{updatedLabel}</span>
      <WhatTheAiSees contextText={contextText} aiPhrases={aiPhrases} />
      <TestTheVoice projectId={projectId} languages={languages} dailyLimit={dailyLimit} />
    </div>
  );
}

function WhatTheAiSees({ contextText, aiPhrases }: { contextText: string; aiPhrases: string[] }) {
  const t = useT();
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="outline" size="sm" />}>
        <EyeIcon />
        {t("What the AI sees")}
      </SheetTrigger>
      <SheetContent className={SHEET}>
        <SheetHeader className="border-b pr-12">
          <SheetTitle>{t("What the AI sees")}</SheetTitle>
          <SheetDescription>{t("The exact brand context sent with every draft, plan and adapt request. Only active rules are included.")}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <pre className="rounded-xl bg-muted/60 p-3 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap">{contextText}</pre>
          <details className="group mt-4 rounded-xl border p-3">
            <summary className="cursor-pointer text-sm font-medium">
              {t("Always avoided phrases")} <span className="font-normal text-muted-foreground">· {aiPhrases.length}</span>
            </summary>
            <p className="mt-2 text-xs text-muted-foreground">{t("Drafts are told to avoid these, and Postbrain flags them if they slip in.")}</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {aiPhrases.map((p) => (
                <li key={p} className="rounded-full bg-secondary px-2 py-0.5 text-xs">
                  {p}
                </li>
              ))}
            </ul>
          </details>
        </div>
        <SheetFooter className="border-t">
          <p className="text-xs text-muted-foreground">{t("Read-only. Change it by editing the cards and rules on this page.")}</p>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

type TestState = { status: "idle" } | { status: "error"; message: string } | { status: "done"; generic: string; branded: string };

function TestTheVoice({ projectId, languages, dailyLimit }: { projectId: string; languages: Language[]; dailyLimit: number }) {
  const [topic, setTopic] = useState("");
  const [instruction, setInstruction] = useState("");
  const [language, setLanguage] = useState<Language>(languages[0] ?? "en");
  const [state, setState] = useState<TestState>({ status: "idle" });
  const [pending, startTransition] = useTransition();
  const t = useT();

  function run() {
    startTransition(async () => {
      const res = await testVoice(projectId, { topic, instruction, language });
      if (res.error || !res.result) setState({ status: "error", message: res.error ?? t("Something went wrong.") });
      else setState({ status: "done", ...res.result });
    });
  }

  return (
    <Sheet>
      <SheetTrigger render={<Button size="sm" />}>
        <SparklesIcon />
        {t("Test the voice")}
      </SheetTrigger>
      <SheetContent className={SHEET}>
        <SheetHeader className="border-b pr-12">
          <SheetTitle>{t("Test the voice")}</SheetTitle>
          <SheetDescription>{t("Write one short post twice: as a generic AI would, and with this brand brain. Nothing is saved.")}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!pending) run();
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="voice-topic">{t("Topic")}</Label>
              <Input
                id="voice-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                maxLength={500}
                placeholder={t("e.g. Our next meetup is on Friday")}
                className="h-10"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="voice-instruction">
                {t("Make it…")} <span className="font-normal text-muted-foreground">{t("(optional)")}</span>
              </Label>
              <Input
                id="voice-instruction"
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                maxLength={300}
                placeholder={t("shorter, funnier, for students")}
                className="h-10"
              />
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex min-w-40 flex-1 flex-col gap-1.5">
                <Label htmlFor="voice-language">{t("Language")}</Label>
                <SelectField
                  id="voice-language"
                  value={language}
                  onValueChange={(v) => v && setLanguage(v as Language)}
                  options={languages.map((l) => ({ value: l, label: LANGUAGE_LABELS[l] }))}
                />
              </div>
              <Button type="submit" className="h-10" disabled={pending || topic.trim().length < 3}>
                <SparklesIcon />
                {pending ? t("Writing…") : state.status === "error" ? t("Retry") : t("Write test post")}
              </Button>
            </div>
          </form>

          {pending ? (
            <div className="grid gap-3 sm:grid-cols-2" aria-busy="true">
              <p className="text-sm text-muted-foreground sm:col-span-2">{t("Writing… about 10 seconds.")}</p>
              <Skeleton className="h-48 rounded-xl" />
              <Skeleton className="h-48 rounded-xl" />
            </div>
          ) : state.status === "error" ? (
            <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
              {state.message}
            </p>
          ) : state.status === "done" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Result title={t("Without brain")} note={t("A generic AI's take")} body={state.generic} muted />
              <Result title={t("With brain")} note={t("Your voice and rules")} body={state.branded} />
            </div>
          ) : null}
        </div>
        <SheetFooter className="border-t">
          <p className="text-xs text-muted-foreground">{t("Uses AI credits from your plan (up to {count} AI requests a day).", { count: dailyLimit })}</p>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function Result({ title, note, body, muted }: { title: string; note: string; body: string; muted?: boolean }) {
  return (
    <article className={muted ? "rounded-xl border border-dashed p-3" : "rounded-xl border border-foreground/20 bg-card p-3 shadow-sm"}>
      <h3 className="text-sm font-semibold">
        {title} <span className="font-normal text-muted-foreground">· {note}</span>
      </h3>
      <p className={muted ? "mt-2 text-sm leading-relaxed whitespace-pre-line text-muted-foreground" : "mt-2 text-sm leading-relaxed whitespace-pre-line"}>
        {body}
      </p>
    </article>
  );
}
