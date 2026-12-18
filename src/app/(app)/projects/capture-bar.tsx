"use client";

import { CheckIcon, ChevronDownIcon, CornerDownLeftIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { SelectField } from "@/components/app/controls/select-field";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { PROJECT_TYPE_LABELS, RUBRIC_COLOR_STYLES } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { captureIdea, undoCapture } from "./actions";
import { BrandTile, Kbd } from "./brand-bits";

type Enums = Database["public"]["Enums"];
export type CaptureBrand = { id: string; name: string; type: Enums["project_type"] };
export type CaptureRubric = { id: string; projectId: string; name: string; color: Enums["rubric_color"] };

export const CAPTURE_INPUT_ID = "quick-capture";
const LAST_BRAND_KEY = "postbrain:capture-brand";
// "#sa" right before the caret, at the start of the text or after whitespace.
const HASH_TOKEN = /(^|\s)#([\p{L}\p{N}_-]*)$/u;

function subscribeStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function normalise(s: string) {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

export function CaptureBar({ brands, rubrics }: { brands: CaptureBrand[]; rubrics: CaptureRubric[] }) {
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [caret, setCaret] = useState(0);
  const [pickedBrandId, setBrandId] = useState<string | null>(null);
  const [rubricId, setRubricId] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // The last brand used is a UI preference, so localStorage is its home.
  const savedBrandId = useSyncExternalStore(subscribeStorage, () => window.localStorage.getItem(LAST_BRAND_KEY), () => null);
  const brandId = pickedBrandId ?? savedBrandId;
  const brand = brands.find((b) => b.id === brandId) ?? brands[0];
  const brandRubrics = rubrics.filter((r) => r.projectId === brand?.id);

  const token = useMemo(() => HASH_TOKEN.exec(text.slice(0, caret)), [text, caret]);
  const tokenMatches = useMemo(() => {
    if (!token) return [];
    const q = normalise(token[2]);
    return brands.filter((b) => normalise(b.name).startsWith(q)).slice(0, 5);
  }, [token, brands]);

  function chooseBrand(id: string) {
    setBrandId(id);
    setRubricId("");
  }

  function pickFromToken(id: string) {
    if (!token) return;
    const start = token.index + token[1].length;
    const next = (text.slice(0, start) + text.slice(caret)).replace(/[ \t]{2,}/g, " ");
    chooseBrand(id);
    setText(next);
    setCaret(start);
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(start, start);
    });
  }

  function save() {
    const value = text.trim();
    if (!value || !brand || pending) return;
    setError(null);
    startTransition(async () => {
      const res = await captureIdea({ projectId: brand.id, text: value, rubricId: rubricId || null });
      if (res.error || !res.id) {
        setError(res.error ?? "Couldn't save. Try again.");
        return;
      }
      const itemId = res.id;
      window.localStorage.setItem(LAST_BRAND_KEY, brand.id);
      setText("");
      setCaret(0);
      textareaRef.current?.focus();
      toast.success(`Idea saved to ${brand.name}`, {
        duration: 6000,
        action: { label: "Open", onClick: () => router.push(`/projects/${brand.id}/items/${itemId}`) },
        cancel: {
          label: "Undo",
          onClick: async () => {
            const undo = await undoCapture(itemId);
            if (undo.error) toast.error(undo.error);
            else toast("Idea removed");
          },
        },
      });
    });
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.nativeEvent.isComposing) return;
    if (tokenMatches.length > 0 && (e.key === "Enter" || e.key === "Tab") && !e.shiftKey) {
      e.preventDefault();
      pickFromToken(tokenMatches[0].id);
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      save();
    }
    if (e.key === "Escape") textareaRef.current?.blur();
  }

  if (!brand) return null;

  return (
    <section aria-label="Quick capture" className="rounded-2xl border bg-card p-3 shadow-[0_1px_2px_rgba(17,17,17,0.04)] focus-within:border-foreground/25">
      <label htmlFor={CAPTURE_INPUT_ID} className="sr-only">
        New idea
      </label>
      <Textarea
        id={CAPTURE_INPUT_ID}
        ref={textareaRef}
        rows={1}
        value={text}
        readOnly={pending}
        placeholder="Drop a raw idea, a link or a story…"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "quick-capture-error" : undefined}
        onChange={(e) => {
          setText(e.target.value);
          setCaret(e.target.selectionStart);
          if (error) setError(null);
        }}
        onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
        onKeyDown={onKeyDown}
        className="max-h-[7.5rem] min-h-10 resize-none border-0 bg-transparent px-2 py-2 text-[15px] shadow-none focus-visible:ring-0 md:text-[15px] dark:bg-transparent"
      />

      {tokenMatches.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 px-2 pb-2 text-xs text-muted-foreground">
          <span>Save to</span>
          {tokenMatches.map((b, i) => (
            <button
              key={b.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pickFromToken(b.id)}
              className={cn(
                "inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2 py-0.5 text-foreground hover:border-foreground/25",
                i === 0 && "border-foreground/40 bg-panel",
              )}
            >
              <BrandTile name={b.name} size="xs" />
              {b.name}
              {i === 0 ? <Kbd>⏎</Kbd> : null}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 border-t pt-2.5">
        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger
            render={
              <Button variant="outline" size="sm" className="max-sm:h-10" aria-label={`Brand: ${brand.name}. Change brand`}>
                <BrandTile name={brand.name} size="xs" />
                <span className="max-w-36 truncate">{brand.name}</span>
                <ChevronDownIcon className="text-muted-foreground" />
              </Button>
            }
          />
          <PopoverContent align="start" className="w-64 p-0">
            <Command>
              {brands.length > 5 ? <CommandInput placeholder="Find a brand…" /> : null}
              <CommandList>
                <CommandEmpty>No brand found.</CommandEmpty>
                <CommandGroup heading="Save ideas to">
                  {brands.map((b) => (
                    <CommandItem
                      key={b.id}
                      value={`${b.name} ${b.id}`}
                      onSelect={() => {
                        chooseBrand(b.id);
                        setPickerOpen(false);
                        textareaRef.current?.focus();
                      }}
                      className="min-h-10 cursor-pointer"
                    >
                      <BrandTile name={b.name} size="sm" />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">{b.name}</span>
                        <span className="text-xs text-muted-foreground">{PROJECT_TYPE_LABELS[b.type]}</span>
                      </span>
                      {b.id === brand.id ? <CheckIcon className="ml-auto" /> : null}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        {brandRubrics.length > 0 ? (
          <SelectField
            key={brand.id}
            aria-label="Rubric"
            value={rubricId}
            onValueChange={setRubricId}
            placeholder="No rubric"
            className="h-8 w-auto max-w-44 text-[0.8125rem] data-[size=default]:h-8 max-sm:h-10 max-sm:data-[size=default]:h-10"
            options={[
              { value: "", label: "No rubric" },
              ...brandRubrics.map((r) => ({ value: r.id, label: r.name, dotClassName: RUBRIC_COLOR_STYLES[r.color].className })),
            ]}
          />
        ) : null}

        <span className="hidden text-xs text-muted-foreground md:inline">
          Type <Kbd>#</Kbd> to pick a brand · <Kbd>⇧⏎</Kbd> new line
        </span>

        <Button size="sm" className="ml-auto max-sm:h-10" disabled={!text.trim() || pending} onClick={save}>
          {pending ? "Saving…" : "Save idea"}
          <Kbd className="border-white/25 bg-white/10 text-white">
            <CornerDownLeftIcon className="size-3" />
          </Kbd>
        </Button>
      </div>

      {error ? (
        <p id="quick-capture-error" role="alert" className="px-2 pt-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
