"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useT } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LANGUAGE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { saveBrandFields } from "./actions";
import { isGuess, SECTIONS, stripGuess, type FieldDef, type Profile, type SectionDef } from "./fields";
import { CardFrame, ClampedText, EditorFooter, GuessChip, useCardEditor, useFlash } from "./section-card";
import { VoiceSamplesCard } from "./voice-samples";

type Language = Profile["languages"][number];
type Draft = Record<string, string | string[]>;
type EditRequest = { section: string; focus?: string | number } | null;

// The brain as section cards: read mode by default, one card in edit mode at a time.
export function BrandSections({
  projectId,
  profile,
  readableChannel,
  rules,
}: {
  projectId: string;
  profile: Profile;
  /** A public channel to read voice samples from, if the brand has one. */
  readableChannel: { id: string; handle: string } | null;
  /** The rules list, placed right after voice and samples. */
  rules: React.ReactNode;
}) {
  const t = useT();
  const [editing, setEditing] = useState<EditRequest>(null);
  const [dirty, setDirty] = useState(false);

  function requestEdit(section: string, focus?: string | number) {
    if (editing && editing.section !== section && dirty) {
      const title = editing.section === "samples" ? "Voice samples" : SECTIONS.find((s) => s.id === editing.section)?.title;
      toast.info(t("Save or cancel “{title}” first.", { title: title ? t(title) : "" }));
      return;
    }
    setDirty(false);
    setEditing({ section, focus });
  }

  function close() {
    setDirty(false);
    setEditing(null);
  }

  const [voice, ...rest] = SECTIONS;
  const card = (section: SectionDef) => (
    <SectionCard
      key={section.id}
      projectId={projectId}
      section={section}
      profile={profile}
      editing={editing?.section === section.id ? editing : null}
      onEdit={(focus) => requestEdit(section.id, focus)}
      onClose={close}
      onDirtyChange={setDirty}
    />
  );

  return (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-4">
      {card(voice)}
      <VoiceSamplesCard
        projectId={projectId}
        readableChannel={readableChannel}
        samples={profile.voice_samples}
        editing={editing?.section === "samples" ? editing : null}
        onEdit={(focus) => requestEdit("samples", focus)}
        onClose={close}
        onDirtyChange={setDirty}
      />
      {rules}
      {rest.map(card)}
    </div>
  );
}

function initialDraft(section: SectionDef, profile: Profile): Draft {
  return Object.fromEntries(
    section.fields.map((f) => [f.name, f.kind === "text" ? (profile[f.name] ?? "") : [...profile[f.name]]]),
  );
}

function SectionCard({
  projectId,
  section,
  profile,
  editing,
  onEdit,
  onClose,
  onDirtyChange,
}: {
  projectId: string;
  section: SectionDef;
  profile: Profile;
  editing: EditRequest;
  onEdit: (focus?: string) => void;
  onClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const t = useT();
  const [flash, setFlash] = useFlash();
  const [pending, startTransition] = useTransition();

  function keepGuess(field: FieldDef & { kind: "text" }, value: string) {
    startTransition(async () => {
      const res = await saveBrandFields(projectId, { [field.name]: stripGuess(value) });
      if (res.error) toast.error(res.error);
      else toast.success(t("Kept “{field}”.", { field: t(field.label) }));
    });
  }

  if (editing) {
    return (
      <SectionEditor
        projectId={projectId}
        section={section}
        initial={initialDraft(section, profile)}
        focus={typeof editing.focus === "string" ? editing.focus : section.fields[0]?.name}
        onDone={(saved) => {
          if (saved) setFlash(t("Saved"));
          onClose();
        }}
        onDirtyChange={onDirtyChange}
      />
    );
  }

  return (
    <CardFrame title={t(section.title)} description={t(section.description)} editing={false} onEdit={() => onEdit()} flash={flash}>
      <dl className={cn("grid gap-x-6 gap-y-5", section.fields.length > 1 && "md:grid-cols-2")}>
        {section.fields.map((field) => (
          <div key={field.name} className={cn("min-w-0", field.name === "character" && "md:col-span-2")}>
            <dt className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">{t(field.label)}</span>
              {field.kind === "text" && isGuess(profile[field.name]) ? <GuessChip /> : null}
            </dt>
            {field.helper ? <p className="mt-0.5 text-xs text-muted-foreground">{t(field.helper)}</p> : null}
            <dd className="mt-1.5">
              <FieldValue
                field={field}
                profile={profile}
                pending={pending}
                onAdd={() => onEdit(field.name)}
                onKeep={(value) => field.kind === "text" && keepGuess(field, value)}
              />
            </dd>
          </div>
        ))}
      </dl>
    </CardFrame>
  );
}

function FieldValue({
  field,
  profile,
  pending,
  onAdd,
  onKeep,
}: {
  field: FieldDef;
  profile: Profile;
  pending: boolean;
  onAdd: () => void;
  onKeep: (value: string) => void;
}) {
  const t = useT();
  if (field.kind === "languages") {
    return <Pills items={profile.languages.map((l) => LANGUAGE_LABELS[l])} />;
  }
  if (field.kind === "list") {
    return profile.values.length > 0 ? <Pills items={profile.values} /> : <NotSet onAdd={onAdd} />;
  }
  const value = profile[field.name];
  if (!value?.trim()) return <NotSet onAdd={onAdd} />;
  if (!isGuess(value)) return <ClampedText text={value} />;
  return (
    <div className="rounded-xl border border-dashed border-[#ffb497] bg-[#fffbf8] p-3">
      <ClampedText text={stripGuess(value)} />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="mr-auto text-xs text-muted-foreground">{t("Postbrain guessed this. Keep it or change it.")}</span>
        <Button type="button" size="xs" onClick={() => onKeep(value)} disabled={pending}>
          {t("Keep")}
        </Button>
        <Button type="button" size="xs" variant="outline" onClick={onAdd}>
          {t("Edit")}
        </Button>
      </div>
    </div>
  );
}

function Pills({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li key={item} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">
          {item}
        </li>
      ))}
    </ul>
  );
}

function NotSet({ onAdd }: { onAdd: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onAdd}
      className="flex w-full items-center justify-between rounded-lg border border-dashed px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
    >
      {t("Not set")}
      <span className="font-medium text-foreground">{t("Add")}</span>
    </button>
  );
}

function SectionEditor({
  projectId,
  section,
  initial,
  focus,
  onDone,
  onDirtyChange,
}: {
  projectId: string;
  section: SectionDef;
  initial: Draft;
  focus?: string;
  onDone: (saved: boolean) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const t = useT();
  const [draft, setDraftState] = useState<Draft>(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  function setDraft(name: string, value: string | string[]) {
    const next = { ...draft, [name]: value };
    setDraftState(next);
    onDirtyChange(JSON.stringify(next) !== JSON.stringify(initial));
  }

  function save() {
    if (!dirty) return onDone(false);
    setError(null);
    startTransition(async () => {
      const res = await saveBrandFields(projectId, draft);
      if (res.error) setError(res.error);
      else onDone(true);
    });
  }

  const editor = useCardEditor({ dirty, onSave: save, onCancel: () => onDone(false) });

  return (
    <CardFrame title={t(section.title)} description={t(section.description)} editing onKeyDown={editor.onKeyDown}>
      <div className={cn("grid gap-4", section.fields.length > 1 && "md:grid-cols-2")}>
        {section.fields.map((field) => {
          const id = `brain-${field.name}`;
          return (
            <div key={field.name} className={cn("flex min-w-0 flex-col gap-1.5", field.name === "character" && "md:col-span-2")}>
              <Label htmlFor={id}>{t(field.label)}</Label>
              {field.helper ? <p className="-mt-1 text-xs text-muted-foreground">{t(field.helper)}</p> : null}
              {field.kind === "text" ? (
                <Textarea
                  id={id}
                  autoFocus={focus === field.name}
                  value={draft[field.name] as string}
                  onChange={(e) => setDraft(field.name, e.target.value)}
                  className="min-h-20"
                  maxLength={4000}
                />
              ) : field.kind === "list" ? (
                <PillInput id={id} autoFocus={focus === field.name} value={draft[field.name] as string[]} onChange={(v) => setDraft(field.name, v)} />
              ) : (
                <LanguagePicker value={draft[field.name] as Language[]} onChange={(v) => setDraft(field.name, v)} />
              )}
            </div>
          );
        })}
      </div>
      <EditorFooter
        pending={pending}
        error={error}
        confirming={editor.confirming}
        onConfirmDiscard={() => onDone(false)}
        onKeepEditing={() => editor.setConfirming(false)}
        onCancel={() => (dirty ? editor.setConfirming(true) : onDone(false))}
        onSave={save}
      />
    </CardFrame>
  );
}

// Enter adds a value, Backspace on an empty input removes the last one.
function PillInput({ id, value, onChange, autoFocus }: { id: string; value: string[]; onChange: (v: string[]) => void; autoFocus?: boolean }) {
  const t = useT();
  const [text, setText] = useState("");

  function commit() {
    const v = text.trim();
    if (v && !value.includes(v)) onChange([...value, v]);
    setText("");
  }

  return (
    <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-card px-2 py-1.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
      {value.map((item) => (
        <span key={item} className="inline-flex items-center gap-1 rounded-full bg-secondary py-0.5 pr-1 pl-2.5 text-xs font-medium">
          {item}
          <button
            type="button"
            aria-label={t("Remove {item}", { item })}
            onClick={() => onChange(value.filter((v) => v !== item))}
            className="rounded-full p-0.5 text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
          >
            <XIcon className="size-3" />
          </button>
        </span>
      ))}
      <Input
        id={id}
        autoFocus={autoFocus}
        value={text}
        maxLength={200}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            commit();
          } else if (e.key === "Backspace" && !text && value.length > 0) {
            onChange(value.slice(0, -1));
          }
        }}
        placeholder={value.length === 0 ? t("Type a value, press Enter") : t("Add another…")}
        className="h-7 min-w-32 flex-1 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
      />
      {text.trim() ? (
        <Button type="button" variant="ghost" size="icon-xs" aria-label={t("Add value")} onMouseDown={(e) => e.preventDefault()} onClick={commit}>
          <PlusIcon />
        </Button>
      ) : null}
    </div>
  );
}

function LanguagePicker({ value, onChange }: { value: Language[]; onChange: (v: Language[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {(Object.entries(LANGUAGE_LABELS) as [Language, string][]).map(([lang, label]) => {
        const checked = value.includes(lang);
        return (
          <label
            key={lang}
            className={cn(
              "flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm transition-colors",
              checked ? "border-foreground/30 bg-secondary" : "hover:border-foreground/20",
            )}
          >
            <Checkbox checked={checked} onCheckedChange={(c) => onChange(c ? [...value, lang] : value.filter((l) => l !== lang))} />
            {label}
          </label>
        );
      })}
    </div>
  );
}
