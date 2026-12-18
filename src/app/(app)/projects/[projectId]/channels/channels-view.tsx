"use client";

import { useActionState, useEffect, useRef, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LANGUAGE_LABELS, PLATFORMS } from "@/lib/constants";
import type { Database } from "@/lib/supabase/database.types";
import { addChannel, deleteChannel, type ActionState } from "./actions";

type Channel = Pick<Database["public"]["Tables"]["channels"]["Row"], "id" | "platform" | "name" | "handle" | "language" | "role" | "external_id">;

const selectClass = "h-8 rounded-lg border bg-transparent px-2 text-sm";

function ChannelRow({ projectId, channel }: { projectId: string; channel: Channel }) {
  const [pending, startTransition] = useTransition();
  const platform = PLATFORMS[channel.platform];
  return (
    <li className="flex flex-wrap items-center gap-3 py-3.5">
      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">{platform.label}</span>
      <div className="min-w-0 flex-1">
        <div className="font-medium">
          {channel.name} {channel.handle ? <span className="text-muted-foreground">{channel.handle}</span> : null}
        </div>
        <div className="text-xs text-muted-foreground">
          {LANGUAGE_LABELS[channel.language]}
          {channel.role ? ` · ${channel.role}` : ""}
        </div>
      </div>
      <span className="text-xs text-muted-foreground">
        {platform.publishes ? (channel.external_id ? "Connected" : "Not connected yet") : "Copy-ready posts"}
      </span>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        aria-label={`Remove channel ${channel.name}`}
        onClick={() => startTransition(() => deleteChannel(projectId, channel.id))}
      >
        Remove
      </Button>
    </li>
  );
}

export function ChannelsView({ projectId, channels }: { projectId: string; channels: Channel[] }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(addChannel.bind(null, projectId), {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="font-heading text-base font-semibold">Channels</h2>
        {channels.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">No channels yet. Add where this brand publishes.</p>
        ) : (
          <ul className="divide-y">
            {channels.map((channel) => (
              <ChannelRow key={channel.id} projectId={projectId} channel={channel} />
            ))}
          </ul>
        )}
      </section>
      <form ref={formRef} action={action} className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
        <h2 className="font-heading text-base font-semibold">Add a channel</h2>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="platform">Platform</Label>
          <select id="platform" name="platform" defaultValue="telegram" className={selectClass}>
            {Object.entries(PLATFORMS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" placeholder="e.g. UzTech UK" maxLength={80} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="handle">Handle</Label>
          <Input id="handle" name="handle" placeholder="@UzTechUK" maxLength={120} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="language">Language</Label>
          <select id="language" name="language" defaultValue="uz" className={selectClass}>
            {Object.entries(LANGUAGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="role">Role</Label>
          <Input id="role" name="role" placeholder="e.g. Community core, every CTA points here" maxLength={200} />
        </div>
        {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add channel"}
        </Button>
      </form>
    </div>
  );
}
