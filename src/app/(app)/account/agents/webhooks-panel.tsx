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
import { Switch } from "@/components/ui/switch";
import { SUBSCRIBABLE_EVENTS, WEBHOOK_EVENT_LABELS, type SubscribableEvent } from "@/lib/webhooks/events";
import { useT } from "@/components/i18n/i18n-provider";
import { createWebhook, deleteWebhook, sendTestEvent, setWebhookActive } from "./actions";
import { formatWhen, type BrandOption, type DeliveryRow, type WebhookRow } from "./agents-view";

const STATUS_BADGE: Record<DeliveryRow["status"], { label: string; variant: "secondary" | "destructive" | "outline" }> = {
  delivered: { label: "Delivered", variant: "secondary" },
  pending: { label: "Retrying", variant: "outline" },
  failed: { label: "Failed", variant: "destructive" },
};

function AddWebhookForm({ projectId, onSecret }: { projectId: string; onSecret: (secret: string) => void }) {
  const router = useRouter();
  const t = useT();
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState<SubscribableEvent[]>(["post.published", "post.failed"]);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createWebhook({ projectId, url, events });
      if (res.error || !res.secret) return void toast.error(res.error ?? t("Couldn't add the webhook."));
      setUrl("");
      onSecret(res.secret);
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="webhook-url">{t("Endpoint URL")}</Label>
        <Input
          id="webhook-url"
          type="url"
          inputMode="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://hooks.zapier.com/hooks/catch/…"
        />
        <p className="text-xs text-muted-foreground">{t("A public https address. Postbrain doesn’t follow redirects and waits up to 5 seconds.")}</p>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{t("Events")}</legend>
        {SUBSCRIBABLE_EVENTS.map((event) => (
          <Label key={event} className="flex cursor-pointer items-start gap-2 font-normal">
            <Checkbox
              className="mt-0.5"
              checked={events.includes(event)}
              onCheckedChange={(checked) => setEvents((prev) => (checked ? [...prev, event] : prev.filter((x) => x !== event)))}
            />
            <span className="flex flex-col">
              <span className="text-sm font-medium">{t(WEBHOOK_EVENT_LABELS[event].label)}</span>
              <span className="text-xs text-muted-foreground">{t(WEBHOOK_EVENT_LABELS[event].hint)}</span>
            </span>
          </Label>
        ))}
      </fieldset>
      <div>
        <Button type="submit" disabled={pending || !url.trim() || events.length === 0}>
          {pending ? t("Checking the URL…") : t("Add webhook")}
        </Button>
      </div>
    </form>
  );
}

function WebhookItem({ hook }: { hook: WebhookRow }) {
  const router = useRouter();
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  const act = (fn: () => Promise<{ error?: string }>, done?: string) =>
    startTransition(async () => {
      const res = await fn();
      if (res.error) return void toast.error(res.error);
      if (done) toast(done);
      router.refresh();
    });

  return (
    <li className="flex flex-col gap-3 rounded-lg border bg-card p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <code className="font-mono text-xs break-all">{hook.url}</code>
          <div className="flex flex-wrap gap-1">
            {hook.events.map((e) => (
              <Badge key={e} variant="outline">
                {t(WEBHOOK_EVENT_LABELS[e].label)}
              </Badge>
            ))}
          </div>
        </div>
        <Label className="flex items-center gap-2 font-normal">
          <Switch checked={hook.active} disabled={pending} onCheckedChange={(on) => act(() => setWebhookActive(hook.id, on))} />
          {hook.active ? t("On") : t("Paused")}
        </Label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={pending || !hook.active}
          onClick={() =>
            startTransition(async () => {
              const res = await sendTestEvent(hook.id);
              if (res.error) return void toast.error(res.error);
              if (res.delivered) toast.success(res.detail);
              else toast.error(t("Test not delivered: {detail}", { detail: res.detail ?? "" }));
              router.refresh();
            })
          }
        >
          {t("Send test event")}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>
          {t("Delete")}
        </Button>
      </div>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Delete this webhook?")}</AlertDialogTitle>
            <AlertDialogDescription>{t("Postbrain stops sending events to it, and its delivery history is removed.")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={pending}
              onClick={() => {
                setConfirming(false);
                act(() => deleteWebhook(hook.id), t("Webhook deleted"));
              }}
            >
              {t("Delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}

function Deliveries({ rows, hosts }: { rows: DeliveryRow[]; hosts: Map<string, string> }) {
  const t = useT();
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{t("Nothing sent yet. Use Send test event to try it.")}</p>;
  return (
    <ul className="flex flex-col divide-y">
      {rows.map((d) => {
        const badge = STATUS_BADGE[d.status];
        return (
          <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span className="flex flex-wrap items-center gap-2">
              <Badge variant={badge.variant}>{t(badge.label)}</Badge>
              <span className="font-medium">{t(WEBHOOK_EVENT_LABELS[d.event].label)}</span>
              <span className="text-xs text-muted-foreground">{t("to {host}", { host: hosts.get(d.webhook_id) ?? t("a deleted webhook") })}</span>
            </span>
            <span className="text-xs text-muted-foreground">
              {formatWhen(d.created_at)} · {t(d.attempts === 1 ? "{count} try" : "{count} tries", { count: d.attempts })}
              {d.last_status_code ? ` · HTTP ${d.last_status_code}` : ""}
              {d.status === "pending" && d.attempts > 0 ? ` · ${t("next {when}", { when: formatWhen(d.next_attempt_at) })}` : ""}
              {d.status !== "delivered" && d.last_error ? ` · ${d.last_error}` : ""}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function WebhooksPanel({ brands, webhooks, deliveries }: { brands: BrandOption[]; webhooks: WebhookRow[]; deliveries: DeliveryRow[] }) {
  const t = useT();
  const editable = brands.filter((b) => b.role === "owner" || b.role === "editor");
  const [brandId, setBrandId] = useState<string | null>(editable[0]?.id ?? null);
  const [secret, setSecret] = useState<string | null>(null);

  if (!brandId) {
    return <p className="max-w-3xl text-sm text-muted-foreground">{t("Webhooks are set per brand by its owners and editors. You don’t own or edit a brand yet.")}</p>;
  }
  const hooks = webhooks.filter((w) => w.project_id === brandId);
  const hosts = new Map(webhooks.map((w) => [w.id, new URL(w.url).host]));

  return (
    <div className="grid max-w-3xl gap-4">
      {editable.length > 1 ? (
        <RadioGroup value={brandId} onValueChange={(v) => setBrandId(String(v))} aria-label={t("Brand")} className="flex flex-wrap gap-2">
          {editable.map((b) => (
            <Label
              key={b.id}
              className="flex cursor-pointer items-center gap-2 rounded-full border bg-card px-3 py-1.5 font-normal has-data-checked:border-foreground has-data-checked:bg-panel"
            >
              <RadioGroupItem value={b.id} />
              {b.name}
            </Label>
          ))}
        </RadioGroup>
      ) : null}
      {secret ? (
        <Card className="border-foreground">
          <CardHeader>
            <CardTitle>{t("Copy the signing secret now")}</CardTitle>
            <CardDescription>
              {t("Use it to check the X-Postbrain-Signature header on every request (see docs/api.md). It’s shown only this once.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 overflow-x-auto rounded-lg border bg-muted/50 p-2 font-mono text-xs whitespace-nowrap">{secret}</code>
              <CopyButton text={secret} label={t("signing secret")} />
            </div>
            <div>
              <Button variant="outline" onClick={() => setSecret(null)}>
                {t("I saved it")}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>{t("Webhooks")}</CardTitle>
          <CardDescription>
            {t("Postbrain sends a signed JSON POST when something happens on this brand. Failed sends are retried after 1, 5, 30 and 120 minutes.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {hooks.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {hooks.map((h) => (
                <WebhookItem key={h.id} hook={h} />
              ))}
            </ul>
          ) : null}
          {hooks.length < 5 ? <AddWebhookForm key={brandId} projectId={brandId} onSecret={setSecret} /> : (
            <p className="text-sm text-muted-foreground">{t("This brand has the maximum of 5 webhooks.")}</p>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("Recent deliveries")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Deliveries rows={deliveries.filter((d) => d.project_id === brandId)} hosts={hosts} />
        </CardContent>
      </Card>
    </div>
  );
}
