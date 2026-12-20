"use client";

import { ChevronDownIcon, MoreHorizontalIcon, PencilIcon, PlusIcon } from "lucide-react";
import { useActionState, useCallback, useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/app/controls/select-field";
import { TelegramMark } from "@/components/brand/logo";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useT } from "@/components/i18n/i18n-provider";
import { Textarea } from "@/components/ui/textarea";
import { LANGUAGE_LABELS, PLATFORMS } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { Field, FormError, FormSheet, SheetActions, SheetBody } from "../_setup/form-sheet";
import type { ChannelImportInfo } from "@/lib/history/data";
import { addChannel, deleteChannel, updateChannel, type AddChannelState } from "./actions";
import { HistoryImportRow } from "./history-import";
import { PostingTimesSummary, type PostingSlot } from "./posting-times";
import { RoleField } from "./role-field";
import { TelegramWizard, type WizardTarget } from "./telegram-wizard";

type Enums = Database["public"]["Enums"];
type Channel = Pick<Database["public"]["Tables"]["channels"]["Row"], "id" | "platform" | "name" | "handle" | "language" | "role" | "instructions" | "external_id">;
type SheetState = { mode: "closed" } | { mode: "add"; platform: Enums["platform"] } | { mode: "edit"; channel: Channel };

const LANGUAGE_CHIPS: Record<Enums["content_language"], string> = { en: "EN", uz: "UZ", uz_cyrl: "ЎЗ", ru: "RU" };

function PlatformGlyph({ platform }: { platform: Enums["platform"] }) {
  if (platform === "telegram") return <TelegramMark className="size-10" />;
  return (
    <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted font-heading text-sm font-semibold">
      {PLATFORMS[platform].label.slice(0, 2)}
    </span>
  );
}

function StatusPill({ channel }: { channel: Channel }) {
  const t = useT();
  if (!PLATFORMS[channel.platform].publishes) {
    return <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{t("Copy-ready")}</span>;
  }
  return channel.external_id ? (
    <span className="rounded-full bg-[#e5f6ec] px-2 py-0.5 text-xs font-medium text-[#18794e]">● {t("Connected")}</span>
  ) : (
    <span className="rounded-full border border-dashed px-2 py-0.5 text-xs text-muted-foreground">{t("Not connected")}</span>
  );
}

function ChannelCard({
  projectId,
  channel,
  scheduled,
  slots,
  history,
  canEdit,
  onEdit,
  onConnect,
}: {
  projectId: string;
  channel: Channel;
  scheduled: number;
  slots: PostingSlot[];
  history: ChannelImportInfo | undefined;
  canEdit: boolean;
  onEdit: () => void;
  onConnect: () => void;
}) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const platform = PLATFORMS[channel.platform];
  const needsConnect = platform.publishes && !channel.external_id;

  return (
    <article className={cn("flex flex-col rounded-2xl border bg-card transition-colors hover:border-foreground/20", pending && "opacity-60")}>
      <div className="flex flex-1 items-start gap-3 p-4">
        <PlatformGlyph platform={channel.platform} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="truncate font-medium">{channel.name}</h3>
            <span className="rounded border px-1.5 py-px font-mono text-[10px] text-muted-foreground" title={t(LANGUAGE_LABELS[channel.language])}>
              {LANGUAGE_CHIPS[channel.language]}
            </span>
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {platform.label}
            {channel.handle ? ` · ${channel.handle}` : ""}
          </p>
          {channel.role ? (
            <p className="truncate text-sm" title={channel.role}>
              {channel.role}
            </p>
          ) : null}
          {channel.instructions ? (
            <p className="truncate text-xs text-muted-foreground" title={channel.instructions}>
              <span className="font-medium text-foreground/80">{t("How to write here:")}</span> {channel.instructions.replace(/\s+/g, " ")}
            </p>
          ) : canEdit ? (
            <button type="button" onClick={onEdit} className="w-fit cursor-pointer text-left text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
              + {t("Add “How to write here”")}
            </button>
          ) : null}
        </div>
      </div>
      <PostingTimesSummary projectId={projectId} channelId={channel.id} channelName={channel.name} slots={slots} canEdit={canEdit} />
      <HistoryImportRow projectId={projectId} channelId={channel.id} platform={channel.platform} info={history} canEdit={canEdit} />
      <footer className="flex flex-wrap items-center gap-2 border-t px-3 py-2">
        <StatusPill channel={channel} />
        {scheduled > 0 ? <span className="text-xs text-muted-foreground">{t("{count} scheduled", { count: scheduled })}</span> : null}
        {canEdit ? (
          <div className="ml-auto flex items-center gap-1">
            {needsConnect ? (
              <Button size="sm" onClick={onConnect}>
                {t("Connect")}
              </Button>
            ) : null}
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={onEdit}>
              <PencilIcon /> {t("Edit")}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button size="icon-sm" variant="ghost" className="text-muted-foreground" aria-label={t("More for {name}", { name: channel.name })} />}>
                <MoreHorizontalIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                {platform.publishes && channel.external_id ? <DropdownMenuItem onClick={onConnect}>{t("Reconnect")}</DropdownMenuItem> : null}
                {platform.publishes && channel.external_id ? <DropdownMenuSeparator /> : null}
                <DropdownMenuItem variant="destructive" onClick={() => setConfirming(true)}>
                  {t("Remove")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : null}
      </footer>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Remove {name}?", { name: channel.name })}</AlertDialogTitle>
            <AlertDialogDescription>
              {scheduled > 0
                ? t(
                    scheduled === 1
                      ? "{count} scheduled post will lose its channel and won't publish."
                      : "{count} scheduled posts will lose their channel and won't publish.",
                    { count: scheduled },
                  )
                : t("No scheduled posts use it. Posts planned for it stay in the plan without a channel.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  const r = await deleteChannel(projectId, channel.id);
                  if (r.error) toast.error(r.error);
                  else {
                    setConfirming(false);
                    toast(t("Removed {name}", { name: channel.name }));
                  }
                })
              }
            >
              {pending ? t("Removing…") : t("Remove channel")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}

function ChannelForm({
  projectId,
  sheet,
  defaultLanguage,
  onDone,
}: {
  projectId: string;
  sheet: Exclude<SheetState, { mode: "closed" }>;
  defaultLanguage: Enums["content_language"];
  onDone: () => void;
}) {
  const t = useT();
  const editing = sheet.mode === "edit" ? sheet.channel : undefined;
  const platform = editing ? editing.platform : sheet.mode === "add" ? sheet.platform : "telegram";
  const action = editing
    ? (updateChannel.bind(null, projectId, editing.id) as (s: AddChannelState, f: FormData) => Promise<AddChannelState>)
    : addChannel.bind(null, projectId);
  const [state, formAction, pending] = useActionState<AddChannelState, FormData>(action, {});
  const [role, setRole] = useState(editing?.role ?? "");
  const [instructions, setInstructions] = useState(editing?.instructions ?? "");
  useEffect(() => {
    if (state.ok) {
      toast.success(editing ? t("Channel saved") : t("Channel added"));
      onDone();
    }
  }, [state, editing, onDone, t]);

  return (
    <form action={formAction} className="flex min-h-0 flex-1 flex-col">
      <SheetBody>
        {!editing ? <input type="hidden" name="platform" value={platform} /> : null}
        <Field label={t("Name")} htmlFor="ch-name">
          <Input id="ch-name" name="name" defaultValue={editing?.name} placeholder={t("e.g. {example}", { example: "Kodchilar Hub" })} maxLength={80} required autoFocus />
        </Field>
        {platform !== "telegram" ? (
          <Field label={t("Handle or link")} htmlFor="ch-handle">
            <Input id="ch-handle" name="handle" defaultValue={editing?.handle ?? ""} placeholder="@kodchilarhub" maxLength={120} />
          </Field>
        ) : editing?.handle ? (
          <p className="text-xs text-muted-foreground">
            {t("Telegram handle {handle} is set when the channel is connected.", { handle: editing.handle })}
          </p>
        ) : null}
        <Field label={t("Language")} htmlFor="ch-language" hint={t("Posts for this channel are written in it.")}>
          <SelectField
            id="ch-language"
            name="language"
            defaultValue={editing?.language ?? defaultLanguage}
            options={Object.entries(LANGUAGE_LABELS).map(([value, label]) => ({ value, label: t(label) }))}
          />
        </Field>
        <RoleField id="ch-role" name="role" value={role} onChange={setRole} />
        <Field
          label={t("How to write here")}
          htmlFor="ch-instructions"
          hint={t("Used every time Postbrain writes or adapts a post for this channel.")}
        >
          <Textarea
            id="ch-instructions"
            name="instructions"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            maxLength={1000}
            placeholder={
              platform === "linkedin"
                ? t("e.g. English, lessons learned, tag the speakers, end with a question")
                : t("e.g. Uzbek, warm, photo + 3 takeaways, link to the community chat")
            }
            className="min-h-24"
          />
          <span className={cn("self-end font-mono text-xs", instructions.length > 900 ? "text-[#b23d0c]" : "text-muted-foreground")}>
            {instructions.length} / 1000
          </span>
        </Field>
        <FormError message={state.error ? t(state.error) : undefined} />
      </SheetBody>
      <SheetActions>
        <Button type="button" variant="outline" onClick={onDone}>
          {t("Cancel")}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? t("Saving…") : editing ? t("Save changes") : t("Add channel")}
        </Button>
      </SheetActions>
    </form>
  );
}

export function ChannelsView({
  projectId,
  channels,
  botUsername,
  botAdminUrl,
  codes,
  defaultLanguage,
  scheduledCounts,
  slotsByChannel,
  imports,
  canEdit,
}: {
  projectId: string;
  channels: Channel[];
  botUsername: string;
  botAdminUrl: string;
  codes: Record<string, string>;
  defaultLanguage: Enums["content_language"];
  scheduledCounts: Record<string, number>;
  slotsByChannel: Record<string, PostingSlot[]>;
  /** History import per channel (last import date, posts, running now). */
  imports: Record<string, ChannelImportInfo>;
  canEdit: boolean;
}) {
  const t = useT();
  const [sheet, setSheet] = useState<SheetState>({ mode: "closed" });
  const [wizard, setWizard] = useState<WizardTarget | null>(null);
  const closeSheet = useCallback(() => setSheet({ mode: "closed" }), []);
  const telegramConnected = channels.some((c) => c.platform === "telegram" && c.external_id);
  const connectedCount = channels.filter((c) => c.external_id).length;

  const addMenu = canEdit ? (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button />}>
        <PlusIcon /> {t("Add channel")} <ChevronDownIcon className="opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {(Object.keys(PLATFORMS) as Enums["platform"][]).map((p) => (
          <DropdownMenuItem
            key={p}
            className="py-2"
            onClick={() => (p === "telegram" ? setWizard({ kind: "create" }) : setSheet({ mode: "add", platform: p }))}
          >
            <span className="flex-1">{PLATFORMS[p].label}</span>
            <span className={cn("text-xs", PLATFORMS[p].publishes ? "text-brand-ink" : "text-muted-foreground")}>
              {PLATFORMS[p].publishes ? t("Publishes directly") : t("Copy-ready")}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  ) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="rounded-full border bg-card px-3 py-1.5 text-sm">
          <b>{t(channels.length === 1 ? "{count} channel" : "{count} channels", { count: channels.length })}</b>
          <span className="text-muted-foreground"> · {t("{count} connected", { count: connectedCount })}</span>
        </p>
        <div className="ml-auto">{addMenu}</div>
      </div>

      {!telegramConnected && channels.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-[#2aabee]/50 bg-[#2aabee]/5 px-4 py-3">
          <TelegramMark />
          <p className="flex-1 text-sm">{t("Connect Telegram to publish in one click.")}</p>
          {canEdit ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const tg = channels.find((c) => c.platform === "telegram" && !c.external_id);
                setWizard(tg ? { kind: "connect", channelId: tg.id, handle: tg.handle, name: tg.name } : { kind: "create" });
              }}
            >
              {t("Connect Telegram")}
            </Button>
          ) : null}
        </div>
      ) : null}

      {channels.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card/60 px-6 py-14 text-center">
          <h2 className="font-heading text-lg font-semibold">{t("Where does this brand publish?")}</h2>
          <p className="max-w-md text-sm text-muted-foreground">
            {t("Connect a Telegram channel to publish from Postbrain. Add LinkedIn, Instagram and others to get copy-ready posts.")}
          </p>
          {canEdit ? (
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setWizard({ kind: "create" })}>
                <TelegramMark className="size-5" /> {t("Connect Telegram")}
              </Button>
              {addMenu}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {channels.map((channel) => (
            <ChannelCard
              key={channel.id}
              projectId={projectId}
              channel={channel}
              scheduled={scheduledCounts[channel.id] ?? 0}
              slots={slotsByChannel[channel.id] ?? []}
              history={imports[channel.id]}
              canEdit={canEdit}
              onEdit={() => setSheet({ mode: "edit", channel })}
              onConnect={() => setWizard({ kind: "connect", channelId: channel.id, handle: channel.handle, name: channel.name })}
            />
          ))}
        </div>
      )}

      {!canEdit ? <p className="text-xs text-muted-foreground">{t("Reviewers can see channels. Owners and editors add and connect them.")}</p> : null}

      <FormSheet
        open={sheet.mode !== "closed"}
        onOpenChange={(open) => {
          if (!open) closeSheet();
        }}
        title={
          sheet.mode === "edit"
            ? t("Edit {name}", { name: sheet.channel.name })
            : sheet.mode === "add"
              ? t("Add {platform}", { platform: PLATFORMS[sheet.platform].label })
              : t("Channel")
        }
        description={sheet.mode === "add" ? t("Postbrain plans and drafts for it; you copy the post and publish.") : undefined}
      >
        {sheet.mode !== "closed" ? (
          <ChannelForm
            key={sheet.mode === "edit" ? sheet.channel.id : sheet.platform}
            projectId={projectId}
            sheet={sheet}
            defaultLanguage={defaultLanguage}
            onDone={closeSheet}
          />
        ) : null}
      </FormSheet>

      <TelegramWizard
        projectId={projectId}
        target={wizard}
        botUsername={botUsername}
        botAdminUrl={botAdminUrl}
        codes={codes}
        defaultLanguage={defaultLanguage}
        onClose={() => setWizard(null)}
      />
    </div>
  );
}

