"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { CopyButton } from "@/app/(app)/projects/[projectId]/library/copy-button";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useT } from "@/components/i18n/i18n-provider";
import { createApiKey, revokeApiKey } from "./actions";
import { formatWhen, type BrandOption, type KeyRow } from "./agents-view";

type Scope = KeyRow["scope"];

const SCOPES: { value: Scope; label: string; hint: string }[] = [
  { value: "read", label: "Read only", hint: "Brands, brand brain, market research, posts and channels." },
  { value: "write", label: "Read and write", hint: "Also add ideas, write drafts, edit text, send for review and schedule approved posts. Only on brands where you're an owner or editor." },
];

const choiceClass =
  "flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-3 font-normal transition-colors hover:border-foreground/25 has-data-checked:border-foreground has-data-checked:bg-panel";

function CreateKeyForm({ brands, onCreated }: { brands: BrandOption[]; onCreated: (key: string) => void }) {
  const router = useRouter();
  const t = useT();
  const [name, setName] = useState("");
  const [scope, setScope] = useState<Scope>("write");
  const [limit, setLimit] = useState<"all" | "some">("all");
  const [picked, setPicked] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createApiKey({ name, scope, projectIds: limit === "all" ? null : picked });
      if (res.error || !res.key) return void toast.error(res.error ?? t("Couldn't create the key."));
      setName("");
      setPicked([]);
      onCreated(res.key);
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="key-name">{t("Name")}</Label>
        <Input id="key-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("Claude Code on my laptop")} maxLength={60} />
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{t("Access")}</legend>
        <RadioGroup value={scope} onValueChange={(v) => setScope(v as Scope)} className="grid gap-2 sm:grid-cols-2">
          {SCOPES.map((s) => (
            <Label key={s.value} className={choiceClass}>
              <RadioGroupItem value={s.value} className="mt-0.5" />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold">{t(s.label)}</span>
                <span className="text-xs leading-snug text-muted-foreground">{t(s.hint)}</span>
              </span>
            </Label>
          ))}
        </RadioGroup>
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{t("Brands")}</legend>
        <RadioGroup value={limit} onValueChange={(v) => setLimit(v as "all" | "some")} className="grid gap-2 sm:grid-cols-2">
          <Label className={choiceClass}>
            <RadioGroupItem value="all" className="mt-0.5" />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold">{t("All my brands")}</span>
              <span className="text-xs text-muted-foreground">{t("Including brands you join later.")}</span>
            </span>
          </Label>
          <Label className={choiceClass}>
            <RadioGroupItem value="some" className="mt-0.5" />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold">{t("Only some brands")}</span>
              <span className="text-xs text-muted-foreground">{t("Pick them below.")}</span>
            </span>
          </Label>
        </RadioGroup>
        {limit === "some" ? (
          <div className="mt-1 flex flex-wrap gap-3">
            {brands.map((b) => (
              <Label key={b.id} className="flex cursor-pointer items-center gap-2 font-normal">
                <Checkbox
                  checked={picked.includes(b.id)}
                  onCheckedChange={(checked) =>
                    setPicked((prev) => (checked ? [...prev, b.id] : prev.filter((id) => id !== b.id)))
                  }
                />
                {b.name}
                <span className="text-xs text-muted-foreground">({t(b.role)})</span>
              </Label>
            ))}
          </div>
        ) : null}
      </fieldset>
      <div>
        <Button type="submit" disabled={pending || !name.trim() || (limit === "some" && picked.length === 0)}>
          {pending ? t("Creating…") : t("Create key")}
        </Button>
      </div>
    </form>
  );
}

function KeyItem({ k, brandNames }: { k: KeyRow; brandNames: Map<string, string> }) {
  const router = useRouter();
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const brands = k.project_ids ? k.project_ids.map((id) => brandNames.get(id) ?? t("a brand you left")).join(", ") : t("All my brands");

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          {k.name}
          <Badge variant="outline">{k.scope === "write" ? t("Read and write") : t("Read only")}</Badge>
          {k.revoked_at ? <Badge variant="destructive">{t("Revoked")}</Badge> : null}
        </span>
        <span className="text-xs text-muted-foreground">
          <code className="font-mono">{k.prefix}…</code> · {brands} ·{" "}
          {t("created {created} · last used {used}", {
            created: formatWhen(k.created_at),
            used: k.last_used_at ? formatWhen(k.last_used_at) : t("never"),
          })}
        </span>
      </div>
      {k.revoked_at ? null : (
        <>
          <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
            {t("Revoke")}
          </Button>
          <AlertDialog open={confirming} onOpenChange={setConfirming}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("Revoke “{name}”?", { name: k.name })}</AlertDialogTitle>
                <AlertDialogDescription>{t("Assistants using this key lose access right away. This can’t be undone.")}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      const res = await revokeApiKey(k.id);
                      if (res.error) return void toast.error(res.error);
                      setConfirming(false);
                      toast(t("Key revoked"));
                      router.refresh();
                    })
                  }
                >
                  {t("Revoke")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </li>
  );
}

export function KeysPanel({
  brands,
  keys,
  onCreated,
  onShowSetup,
}: {
  brands: BrandOption[];
  keys: KeyRow[];
  onCreated: (key: string) => void;
  onShowSetup: () => void;
}) {
  const t = useT();
  const [shown, setShown] = useState<string | null>(null);
  const brandNames = new Map(brands.map((b) => [b.id, b.name]));

  return (
    <div className="grid max-w-3xl gap-4">
      {shown ? (
        <Card className="border-foreground">
          <CardHeader>
            <CardTitle>{t("Copy your key now")}</CardTitle>
            <CardDescription>{t("This is the only time it’s shown. Treat it like a password: anyone with it can act as you on these brands.")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 overflow-x-auto rounded-lg border bg-muted/50 p-2 font-mono text-xs whitespace-nowrap">{shown}</code>
              <CopyButton text={shown} label={t("API key")} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={onShowSetup}>{t("Set up my assistant")}</Button>
              <Button variant="outline" onClick={() => setShown(null)}>
                {t("I saved it")}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>{t("New API key")}</CardTitle>
          <CardDescription>{t("A key acts as you. It can never do more than you can on a brand: reviewers’ keys stay read-only there.")}</CardDescription>
        </CardHeader>
        <CardContent>
          <CreateKeyForm
            brands={brands}
            onCreated={(key) => {
              setShown(key);
              onCreated(key);
            }}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("Your keys")}</CardTitle>
          <CardDescription>{t("Up to 10 active keys. Each one is limited to 60 requests a minute.")}</CardDescription>
        </CardHeader>
        <CardContent>
          {keys.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("No keys yet.")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {keys.map((k) => (
                <KeyItem key={k.id} k={k} brandNames={brandNames} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
