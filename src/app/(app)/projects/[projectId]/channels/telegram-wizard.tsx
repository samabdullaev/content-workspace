"use client";

import { CheckIcon, CopyIcon, ExternalLinkIcon, LoaderIcon, XIcon } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/app/controls/select-field";
import { LogoMark, TelegramMark } from "@/components/brand/logo";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { LANGUAGE_LABELS } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { Field } from "../_setup/form-sheet";
import {
  addChannel,
  checkBotAdmin,
  lookupChannel,
  sendTestMessage,
  verifyAndConnect,
  type ChannelPreview,
} from "./actions";
import { RoleField } from "./role-field";

type Language = Database["public"]["Enums"]["content_language"];
type StepState = "pending" | "active" | "checking" | "ok" | "error";

const POLL_FOR_MS = 120_000;

export type WizardTarget = { kind: "create" } | { kind: "connect"; channelId: string; handle: string | null; name: string };

function StepIcon({ state, n }: { state: StepState; n: number }) {
  return (
    <span
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
        state === "ok" && "border-[#18794e] bg-[#e5f6ec] text-[#18794e]",
        state === "error" && "border-destructive/40 bg-destructive/10 text-destructive",
        (state === "active" || state === "checking") && "border-foreground bg-foreground text-white",
        state === "pending" && "text-muted-foreground",
      )}
      aria-hidden="true"
    >
      {state === "ok" ? <CheckIcon className="size-3.5" /> : state === "error" ? <XIcon className="size-3.5" /> : state === "checking" ? <LoaderIcon className="size-3.5 animate-spin" /> : n}
    </span>
  );
}

const STEP_TITLES = ["Find your channel", "Add the bot as admin", "Prove it's yours"];

function Rail({ states }: { states: StepState[] }) {
  const t = useT();
  return (
    <ol className="flex gap-3 border-b p-4 sm:flex-col sm:gap-4 sm:border-r sm:border-b-0 sm:p-5">
      {STEP_TITLES.map((title, i) => (
        <li key={title} className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none" aria-current={states[i] === "active" || states[i] === "checking" ? "step" : undefined}>
          <StepIcon state={states[i]} n={i + 1} />
          <span className={cn("text-xs font-medium sm:text-sm", states[i] === "pending" && "text-muted-foreground", "max-sm:sr-only")}>{t(title)}</span>
        </li>
      ))}
    </ol>
  );
}

function Diagram({ connected }: { connected: boolean }) {
  return (
    <div className="flex items-center justify-center gap-3 bg-panel px-6 py-5" aria-hidden="true">
      <LogoMark className="size-10" />
      <span className={cn("h-0 w-24 border-t-2 transition-colors sm:w-40", connected ? "border-solid border-[#18794e]" : "border-dashed border-muted-foreground/50")} />
      <TelegramMark className="size-10" />
    </div>
  );
}

function CopyCode({ code }: { code: string }) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <code className="rounded-lg border bg-panel px-3 py-2 font-mono text-sm">{code}</code>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            toast.success(t("Code copied"));
          } catch {
            toast.error(t("Couldn't copy. Select the code and copy it by hand."));
          }
        }}
      >
        <CopyIcon /> {t("Copy")}
      </Button>
    </div>
  );
}

// Polls `check` every `everyMs` while `active`, for up to two minutes. Stops on unmount.
function usePoll(active: boolean, everyMs: number, check: () => Promise<boolean>) {
  const checkRef = useRef(check);
  useEffect(() => {
    checkRef.current = check;
  });
  const [timedOut, setTimedOut] = useState(false);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();
    const tick = async () => {
      const done = await checkRef.current();
      if (stopped || done) return;
      if (Date.now() - started < POLL_FOR_MS) timer = setTimeout(tick, everyMs);
      else setTimedOut(true);
    };
    // Check right away when the step opens or the user asks to check again.
    timer = setTimeout(tick, 0);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [active, everyMs, round]);
  return {
    timedOut,
    restart: () => {
      setTimedOut(false);
      setRound((r) => r + 1);
    },
  };
}

function WizardBody({
  projectId,
  target,
  botUsername,
  botAdminUrl,
  codes,
  defaultLanguage,
  onClose,
}: {
  projectId: string;
  target: WizardTarget;
  botUsername: string;
  botAdminUrl: string;
  codes: Record<string, string>;
  defaultLanguage: Language;
  onClose: () => void;
}) {
  const t = useT();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [input, setInput] = useState(target.kind === "connect" ? (target.handle ?? "") : "");
  const [preview, setPreview] = useState<ChannelPreview>();
  const [lookupError, setLookupError] = useState<string>();
  const [looking, startLookup] = useTransition();
  const [channelId, setChannelId] = useState(target.kind === "connect" ? target.channelId : undefined);
  const [code, setCode] = useState(channelId ? codes[channelId] : undefined);
  const [name, setName] = useState("");
  const [language, setLanguage] = useState<Language>(defaultLanguage);
  const [role, setRole] = useState("");
  const [creating, startCreate] = useTransition();
  const [createError, setCreateError] = useState<string>();
  const [bot, setBot] = useState<{ state: "checking" | "missing" | "cannot_post" | "error"; error?: string }>({ state: "checking" });
  const [verify, setVerify] = useState<{ state: "checking" | "waiting" | "error"; error?: string }>({ state: "checking" });
  const [connectedTitle, setConnectedTitle] = useState<string>();
  const [testing, startTest] = useTransition();
  const lastLookup = useRef("");

  const lookup = (value = input) => {
    const v = value.trim();
    if (!v || v === lastLookup.current) return;
    lastLookup.current = v;
    startLookup(async () => {
      setLookupError(undefined);
      const r = await lookupChannel(projectId, v);
      if (r.error || !r.preview) {
        setPreview(undefined);
        setLookupError(r.error ?? t("Couldn't find that channel."));
      } else {
        setPreview(r.preview);
        setInput(r.preview.username);
        lastLookup.current = r.preview.username;
        setName((n) => n || r.preview!.title.slice(0, 80));
      }
    });
  };

  // An existing channel with a saved handle is looked up as soon as the wizard opens.
  const autoLooked = useRef(false);
  useEffect(() => {
    if (autoLooked.current || !input) return;
    autoLooked.current = true;
    lookup(input);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const username = preview?.username ?? input;

  const botPoll = usePoll(step === 2, 3000, async () => {
    setBot({ state: "checking" });
    const r = await checkBotAdmin(projectId, username);
    if (r.status === "ok") {
      setStep(3);
      return true;
    }
    if (r.error) setBot({ state: "error", error: r.error });
    else setBot({ state: r.status ?? "missing" });
    return false;
  });

  const verifyPoll = usePoll(step === 3 && Boolean(channelId), 4000, async () => {
    if (!channelId) return true;
    setVerify((v) => ({ ...v, state: "checking" }));
    const r = await verifyAndConnect(projectId, channelId, username);
    if (r.ok) {
      setConnectedTitle(r.title ?? preview?.title ?? username);
      setStep(4);
      return true;
    }
    if (r.step === 2) {
      setVerify({ state: "error", error: r.error });
      return false;
    }
    setVerify({ state: r.step === 3 ? "waiting" : "error", error: r.error });
    return false;
  });

  const continueFromFind = () => {
    if (!preview) return;
    if (target.kind === "connect") {
      setStep(2);
      return;
    }
    startCreate(async () => {
      setCreateError(undefined);
      const fd = new FormData();
      fd.set("platform", "telegram");
      fd.set("name", name);
      fd.set("handle", preview.username);
      fd.set("language", language);
      fd.set("role", role);
      const r = await addChannel(projectId, {}, fd);
      if (r.error || !r.id) {
        setCreateError(r.error ?? t("Couldn't add the channel."));
        return;
      }
      setChannelId(r.id);
      setCode(r.code);
      setStep(2);
    });
  };

  const states: StepState[] = [
    step > 1 ? "ok" : looking ? "checking" : lookupError ? "error" : "active",
    step > 2 ? "ok" : step < 2 ? "pending" : bot.state === "checking" ? "checking" : bot.state === "missing" ? "active" : "error",
    step > 3 ? "ok" : step < 3 ? "pending" : verify.state === "checking" ? "checking" : verify.state === "error" ? "error" : "active",
  ];

  return (
    <>
      <Diagram connected={step === 4} />
      <div className="grid min-h-0 sm:grid-cols-[200px_minmax(0,1fr)]">
        <Rail states={states} />
        <div className="flex min-w-0 flex-col gap-4 p-5">
          {step === 1 ? (
            <>
              <div>
                <h3 className="font-heading text-base font-semibold">{t("Find your channel")}</h3>
                <p className="text-sm text-muted-foreground">{t("The channel must be public, so it has an @username.")}</p>
              </div>
              <Field label={t("Channel")} htmlFor="tg-username">
                <div className="flex gap-2">
                  <Input
                    id="tg-username"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onBlur={() => lookup()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        lookup();
                      }
                    }}
                    placeholder={t("@channel or t.me link")}
                    autoComplete="off"
                    autoFocus
                    aria-invalid={Boolean(lookupError)}
                  />
                  <Button type="button" variant="outline" disabled={looking || !input.trim()} onClick={() => {
                    lastLookup.current = "";
                    lookup();
                  }}>
                    {looking ? t("Looking…") : t("Find")}
                  </Button>
                </div>
              </Field>
              {lookupError ? (
                <p role="alert" className="text-sm text-destructive">
                  {lookupError}
                </p>
              ) : null}
              {preview ? (
                <div className="flex items-center gap-3 rounded-xl border bg-panel p-3">
                  <TelegramMark className="size-9" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{preview.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {preview.username}
                      {preview.members !== null ? ` · ${t("{count} subscribers", { count: preview.members.toLocaleString("en-GB") })}` : ""}
                    </p>
                  </div>
                  <CheckIcon className="ml-auto size-4 text-[#18794e]" aria-label={t("Found")} />
                </div>
              ) : null}
              {preview && target.kind === "create" ? (
                <>
                  <Field label={t("Name in Postbrain")} htmlFor="tg-name">
                    <Input id="tg-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
                  </Field>
                  <Field label={t("Language")} htmlFor="tg-language">
                    <SelectField
                      id="tg-language"
                      value={language}
                      onValueChange={(v) => setLanguage(v as Language)}
                      options={Object.entries(LANGUAGE_LABELS).map(([value, label]) => ({ value, label: t(label) }))}
                    />
                  </Field>
                  <RoleField id="tg-role" value={role} onChange={setRole} />
                </>
              ) : null}
              {createError ? (
                <p role="alert" className="text-sm text-destructive">
                  {createError}
                </p>
              ) : null}
              <div className="flex justify-end">
                <Button type="button" disabled={!preview || creating || (target.kind === "create" && !name.trim())} onClick={continueFromFind}>
                  {creating ? t("Adding…") : t("Continue")}
                </Button>
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <div>
                <h3 className="font-heading text-base font-semibold">{t("Add @{bot} as admin", { bot: botUsername })}</h3>
                <p className="text-sm text-muted-foreground">
                  {t("Telegram opens a channel picker with the right permission already chosen. Pick {channel}.", { channel: preview?.title ?? username })}
                </p>
              </div>
              <Button nativeButton={false} render={<a href={botAdminUrl} target="_blank" rel="noopener noreferrer" />} className="self-start">
                <ExternalLinkIcon /> {t("Open in Telegram")}
              </Button>
              <ul className="rounded-lg border bg-panel px-3 py-2 font-mono text-xs">
                <li>✓ {t("Post messages")}</li>
              </ul>
              <p className="text-xs text-muted-foreground">
                {t("On desktop without the app? In the channel: Administrators → Add admin → search @{bot} → allow Post messages.", { bot: botUsername })}
              </p>
              <StatusLine
                state={bot.state === "checking" ? "checking" : "error"}
                text={
                  bot.state === "checking"
                    ? t("Checking the channel…")
                    : bot.state === "cannot_post"
                      ? t("@{bot} is in the channel but can't post. Turn on Post messages.", { bot: botUsername })
                      : bot.state === "error"
                        ? (bot.error ?? t("Couldn't check the channel."))
                        : t("Waiting for @{bot} to become an admin…", { bot: botUsername })
                }
                muted={bot.state === "missing"}
              />
              <div className="flex flex-wrap justify-between gap-2">
                <Button type="button" variant="ghost" onClick={() => setStep(1)}>
                  {t("Back")}
                </Button>
                <Button type="button" variant="outline" onClick={botPoll.restart}>
                  {t("Check again")}
                </Button>
              </div>
              {botPoll.timedOut ? <p className="text-xs text-muted-foreground">{t("Stopped checking automatically. Press Check again when the bot is added.")}</p> : null}
            </>
          ) : null}

          {step === 3 ? (
            <>
              <div>
                <h3 className="font-heading text-base font-semibold">{t("Prove it's yours")}</h3>
                <p className="text-sm text-muted-foreground">
                  {t("Paste this code anywhere in the channel description and save. Remove it once connected.")}
                </p>
              </div>
              {code ? <CopyCode code={code} /> : <p className="text-sm text-destructive">{t("Reload the page to get the code.")}</p>}
              <StatusLine
                state={verify.state === "checking" ? "checking" : "error"}
                text={verify.state === "checking" ? t("Checking the description…") : (verify.error ?? t("Waiting for the code in the description…"))}
                muted={verify.state === "waiting"}
              />
              <div className="flex flex-wrap justify-between gap-2">
                <Button type="button" variant="ghost" onClick={() => setStep(2)}>
                  {t("Back")}
                </Button>
                <Button type="button" onClick={verifyPoll.restart}>
                  {t("Check now")}
                </Button>
              </div>
              {verifyPoll.timedOut ? <p className="text-xs text-muted-foreground">{t("Stopped checking automatically. Press Check now after saving the description.")}</p> : null}
            </>
          ) : null}

          {step === 4 ? (
            <>
              <div className="flex flex-col gap-1">
                <h3 className="font-heading text-lg font-semibold text-[#18794e]">{t("Connected")}</h3>
                <p className="text-sm">
                  <b>{connectedTitle}</b> {t("is connected. Scheduled posts will go out here.")}
                </p>
                {code ? <p className="text-xs text-muted-foreground">{t("You can now remove {code} from the channel description.", { code })}</p> : null}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <span className="mr-auto text-xs text-muted-foreground">{t("The test message is visible to your subscribers.")}</span>
                <Button
                  type="button"
                  variant="outline"
                  disabled={testing || !channelId}
                  onClick={() =>
                    startTest(async () => {
                      const r = await sendTestMessage(projectId, channelId!);
                      if (r.error) toast.error(r.error);
                      else toast.success(t("Test message sent"));
                    })
                  }
                >
                  {testing ? t("Sending…") : t("Send a test message")}
                </Button>
                <Button type="button" onClick={onClose}>
                  {t("Done")}
                </Button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}

function StatusLine({ state, text, muted }: { state: "checking" | "error"; text: string; muted?: boolean }) {
  return (
    <p
      role={state === "error" && !muted ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-lg px-3 py-2 text-sm",
        state === "checking" || muted ? "bg-panel text-muted-foreground" : "bg-destructive/10 text-destructive",
      )}
    >
      {state === "checking" || muted ? <LoaderIcon className="mt-0.5 size-3.5 shrink-0 animate-spin" /> : <XIcon className="mt-0.5 size-3.5 shrink-0" />}
      {text}
    </p>
  );
}

export function TelegramWizard({
  target,
  onClose,
  ...rest
}: {
  projectId: string;
  target: WizardTarget | null;
  botUsername: string;
  botAdminUrl: string;
  codes: Record<string, string>;
  defaultLanguage: Language;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] max-w-[calc(100%-1rem)] gap-0 overflow-y-auto p-0 sm:max-w-[720px]">
        <div className="border-b px-5 py-4 pr-12">
          <DialogTitle className="font-heading text-lg font-semibold">
            {target?.kind === "connect" ? t("Connect {name}", { name: target.name }) : t("Connect a Telegram channel")}
          </DialogTitle>
          <DialogDescription>{t("Three quick checks, then Postbrain can publish to it.")}</DialogDescription>
        </div>
        {target ? <WizardBody target={target} onClose={onClose} {...rest} /> : null}
      </DialogContent>
    </Dialog>
  );
}
