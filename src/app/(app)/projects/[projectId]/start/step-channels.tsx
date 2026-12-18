"use client";

import { ArrowRightIcon, PlusIcon } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/app/controls/select-field";
import { PlatformMark } from "@/components/app/platform-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LANGUAGE_LABELS, PLATFORMS } from "@/lib/constants";
import { Constants, type Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { Field } from "../_setup/form-sheet";
import { addChannel } from "../channels/actions";
import { TelegramWizard, type WizardTarget } from "../channels/telegram-wizard";
import { telegramHandleKey } from "./step-brand";
import { ErrorLine, StepFrame, useStartNav } from "./step-frame";
import type { SetupState } from "./steps";

type Platform = Database["public"]["Enums"]["platform"];
type Language = Database["public"]["Enums"]["content_language"];

const LANGUAGE_OPTIONS = Constants.public.Enums.content_language.map((l) => ({ value: l, label: LANGUAGE_LABELS[l] }));

export function StepChannels({ state }: { state: SetupState }) {
  const { projectId, channels } = state;
  const { go, refresh } = useStartNav(projectId);
  const [wizard, setWizard] = useState<WizardTarget | null>(null);
  const [localCodes, setLocalCodes] = useState<Record<string, string>>({});
  const codes = { ...(state.telegram?.codes ?? {}), ...localCodes };

  return (
    <StepFrame
      step="channels"
      title="Where do you post?"
      description="Add each place this brand publishes. Telegram can publish straight from Postbrain; the others get copy-ready text."
      onSkip={channels.length === 0 ? () => go("pillars") : undefined}
      actions={
        channels.length > 0 ? (
          <Button type="button" onClick={() => go("pillars")}>
            Continue
            <ArrowRightIcon />
          </Button>
        ) : undefined
      }
    >
      {channels.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {channels.map((c) => {
            const canConnect = c.platform === "telegram" && !c.external_id;
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-panel px-3 py-2.5">
                <PlatformMark platform={c.platform} size={22} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">{c.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {[PLATFORMS[c.platform].label, c.handle, LANGUAGE_LABELS[c.language]].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {c.platform === "telegram" && c.external_id ? (
                  <span className="rounded-full bg-[#e5f6ec] px-2 py-0.5 text-xs font-medium text-[#18794e]">● Connected</span>
                ) : canConnect ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!state.telegram}
                    onClick={() => setWizard({ kind: "connect", channelId: c.id, handle: c.handle, name: c.name })}
                  >
                    Connect Telegram now
                  </Button>
                ) : (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">Copy-ready</span>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}

      <QuickAdd
        state={state}
        onAdded={(added) => {
          refresh();
          if (added.code) setLocalCodes((m) => ({ ...m, [added.id]: added.code! }));
          if (added.platform === "telegram" && state.telegram) {
            toast.success(`Added ${added.name}`, {
              description: "Connect it now to publish from Postbrain, or later on Channels.",
              action: { label: "Connect now", onClick: () => setWizard({ kind: "connect", channelId: added.id, handle: added.handle, name: added.name }) },
            });
          } else {
            toast.success(`Added ${added.name}`);
          }
        }}
      />

      {!state.telegram ? <p className="text-xs text-muted-foreground">Connecting Telegram is unavailable right now. Add the channel and connect it later on Channels.</p> : null}

      {state.telegram ? (
        <TelegramWizard
          projectId={projectId}
          target={wizard}
          botUsername={state.telegram.botUsername}
          botAdminUrl={state.telegram.botAdminUrl}
          codes={codes}
          defaultLanguage={state.brand.language}
          onClose={() => {
            setWizard(null);
            refresh();
          }}
        />
      ) : null}
    </StepFrame>
  );
}

type Added = { id: string; code?: string; platform: Platform; name: string; handle: string | null };

function QuickAdd({ state, onAdded }: { state: SetupState; onAdded: (added: Added) => void }) {
  const { projectId } = state;
  const first = state.channels.length === 0;
  const [open, setOpen] = useState(first);
  const [platform, setPlatform] = useState<Platform>("telegram");
  const [name, setName] = useState(first ? state.projectName : "");
  const [handle, setHandle] = useState("");
  const [language, setLanguage] = useState<Language>(state.brand.language);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  // Pre-fill the Telegram channel read in step 1 (only if it isn't added yet).
  useEffect(() => {
    if (!first) return;
    const raw = window.sessionStorage.getItem(telegramHandleKey(projectId));
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as { handle?: string; title?: string };
      // Restoring from browser storage is a sync with an external system, so it belongs in an effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved.handle) setHandle(saved.handle);
      if (saved.title) setName(saved.title.slice(0, 80));
    } catch {
      window.sessionStorage.removeItem(telegramHandleKey(projectId));
    }
  }, [first, projectId]);

  function submit() {
    setError(undefined);
    const fd = new FormData();
    fd.set("platform", platform);
    fd.set("name", name);
    fd.set("handle", handle);
    fd.set("language", language);
    fd.set("role", "");
    startTransition(async () => {
      const result = await addChannel(projectId, {}, fd);
      if (result.error || !result.id) return setError(result.error ?? "Couldn't add the channel.");
      onAdded({ id: result.id, code: result.code, platform, name: name.trim(), handle: handle.trim() || null });
      if (platform === "telegram") window.sessionStorage.removeItem(telegramHandleKey(projectId));
      setName("");
      setHandle("");
      setOpen(false);
    });
  }

  if (!open) {
    return (
      <Button type="button" variant="outline" className="self-start" onClick={() => setOpen(true)}>
        <PlusIcon /> Add {state.channels.length > 0 ? "another" : "a"} channel
      </Button>
    );
  }

  return (
    <form
      className="flex flex-col gap-4 rounded-xl border p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!pending) submit();
      }}
    >
      <div role="radiogroup" aria-label="Platform" className="flex flex-wrap gap-2">
        {(Object.keys(PLATFORMS) as Platform[]).map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={platform === p}
            onClick={() => setPlatform(p)}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
              platform === p ? "border-foreground/40 bg-background font-medium ring-1 ring-foreground/20" : "text-muted-foreground hover:border-foreground/25",
            )}
          >
            <PlatformMark platform={p} size={16} />
            {PLATFORMS[p].label}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="start-channel-name">
          <Input id="start-channel-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="e.g. UzTech news" required />
        </Field>
        <Field label="Language" htmlFor="start-channel-language">
          <SelectField id="start-channel-language" options={LANGUAGE_OPTIONS} value={language} onValueChange={(v) => v && setLanguage(v as Language)} />
        </Field>
        <Field label="Handle or link" htmlFor="start-channel-handle" hint="Optional.">
          <Input
            id="start-channel-handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            maxLength={120}
            placeholder={platform === "telegram" ? "@yourchannel" : "Profile link or @handle"}
          />
        </Field>
      </div>
      <ErrorLine message={error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending || !name.trim()}>
          {pending ? "Adding…" : "Add channel"}
        </Button>
        {!first ? (
          <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
