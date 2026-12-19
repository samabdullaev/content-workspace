"use client";

import { BellOffIcon, Link2Icon, PinIcon, PlusIcon, XIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { TELEGRAM_BUTTONS_MAX, TELEGRAM_BUTTON_TEXT_MAX, telegramFieldsSchema, type TelegramFields } from "@/lib/platform-specs";
import { updatePlatformFields } from "./actions";

const DELAY_MS = 700;
type SaveState = { kind: "idle" | "saving" | "saved" | "invalid" | "error"; message?: string };

function Toggle({
  icon,
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  hint: string;
  checked: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2 has-[:disabled]:cursor-default">
      <span className="mt-0.5 text-muted-foreground">{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </span>
      <Switch className="mt-1" checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </label>
  );
}

/**
 * Telegram post options stored in content_items.platform_fields: up to 2 URL buttons, silent, link
 * preview, pin. Checked with the same zod schema the server uses; only valid options are saved.
 */
export function TelegramOptions({
  projectId,
  itemId,
  initial,
  editable,
  published,
  onChange,
}: {
  projectId: string;
  itemId: string;
  initial: TelegramFields;
  editable: boolean;
  published: boolean;
  onChange: (fields: TelegramFields) => void;
}) {
  const t = useT();
  const [fields, setFields] = useState<TelegramFields>(initial);
  const [state, setState] = useState<SaveState>({ kind: "idle" });
  const queued = useRef<TelegramFields | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const save = useCallback(async () => {
    clearTimeout(timer.current);
    const next = queued.current;
    queued.current = null;
    if (!next) return;
    setState({ kind: "saving" });
    try {
      const result = await updatePlatformFields(projectId, itemId, next);
      setState(result.error ? { kind: "error", message: result.error } : { kind: "saved" });
    } catch (err) {
      console.error("telegram options save failed:", err);
      setState({ kind: "error", message: t("Couldn't reach the server.") });
    }
  }, [projectId, itemId, t]);

  // Send anything still queued when leaving the post.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);
  useEffect(() => () => void saveRef.current(), []);

  function update(next: TelegramFields, immediately = false) {
    setFields(next);
    onChange(next);
    const parsed = telegramFieldsSchema.safeParse(next);
    if (!parsed.success) {
      clearTimeout(timer.current);
      queued.current = null;
      const message = parsed.error.issues[0]?.message;
      setState({ kind: "invalid", message: message ? t(message) : undefined });
      return;
    }
    queued.current = parsed.data;
    setState({ kind: "idle" });
    clearTimeout(timer.current);
    if (immediately) void save();
    else timer.current = setTimeout(() => void save(), DELAY_MS);
  }

  function setButton(index: number, patch: Partial<TelegramFields["buttons"][number]>) {
    update({ ...fields, buttons: fields.buttons.map((b, i) => (i === index ? { ...b, ...patch } : b)) });
  }

  const status =
    state.kind === "saving"
      ? t("Saving…")
      : state.kind === "saved"
        ? t("Saved")
        : state.kind === "invalid" || state.kind === "error"
          ? state.message
          : null;

  return (
    <section aria-label={t("Telegram post options")} className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold">{t("Post options")}</h3>
        {status ? (
          <span role={state.kind === "invalid" || state.kind === "error" ? "alert" : undefined} className={state.kind === "invalid" || state.kind === "error" ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
            {status}
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium text-muted-foreground">{t("Buttons under the post")}</span>
        {fields.buttons.map((button, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <Input
              aria-label={t("Button {n} label", { n: i + 1 })}
              placeholder="Roʻyxatdan oʻtish"
              value={button.text}
              maxLength={TELEGRAM_BUTTON_TEXT_MAX}
              disabled={!editable}
              onChange={(e) => setButton(i, { text: e.target.value })}
              className="sm:max-w-52"
            />
            <Input
              aria-label={t("Button {n} link", { n: i + 1 })}
              placeholder="https://…"
              inputMode="url"
              value={button.url}
              disabled={!editable}
              onChange={(e) => setButton(i, { url: e.target.value })}
              className="min-w-0 flex-1"
            />
            {editable ? (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={t("Remove button {n}", { n: i + 1 })}
                onClick={() => update({ ...fields, buttons: fields.buttons.filter((_, j) => j !== i) }, true)}
              >
                <XIcon />
              </Button>
            ) : null}
          </div>
        ))}
        {editable && fields.buttons.length < TELEGRAM_BUTTONS_MAX ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="w-fit"
            onClick={() => update({ ...fields, buttons: [...fields.buttons, { text: "", url: "" }] })}
          >
            <PlusIcon /> {t("Add button")}
          </Button>
        ) : null}
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <Toggle
          icon={<BellOffIcon className="size-4" />}
          label={t("Silent")}
          hint={t("No notification sound")}
          checked={fields.silent}
          disabled={!editable || published}
          onChange={(silent) => update({ ...fields, silent }, true)}
        />
        <Toggle
          icon={<Link2Icon className="size-4" />}
          label={t("Link preview")}
          hint={t("Card for the first link")}
          checked={fields.link_preview}
          disabled={!editable}
          onChange={(link_preview) => update({ ...fields, link_preview }, true)}
        />
        <Toggle
          icon={<PinIcon className="size-4" />}
          label={t("Pin after posting")}
          hint={t("Pinned silently")}
          checked={fields.pin}
          disabled={!editable || published}
          onChange={(pin) => update({ ...fields, pin }, true)}
        />
      </div>
    </section>
  );
}
