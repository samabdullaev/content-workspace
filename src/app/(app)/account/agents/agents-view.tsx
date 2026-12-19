"use client";

import { useState } from "react";
import { CopyButton } from "@/app/(app)/projects/[projectId]/library/copy-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Database } from "@/lib/supabase/database.types";
import { KeysPanel } from "./keys-panel";
import { WebhooksPanel } from "./webhooks-panel";

type Tables = Database["public"]["Tables"];
export type MemberRole = Database["public"]["Enums"]["member_role"];
export type BrandOption = { id: string; name: string; role: MemberRole };
export type KeyRow = Pick<Tables["api_keys"]["Row"], "id" | "name" | "prefix" | "scope" | "project_ids" | "last_used_at" | "revoked_at" | "created_at">;
export type WebhookRow = Pick<Tables["webhooks"]["Row"], "id" | "project_id" | "url" | "events" | "active" | "created_at">;
export type DeliveryRow = Pick<
  Tables["webhook_deliveries"]["Row"],
  "id" | "webhook_id" | "project_id" | "event" | "status" | "attempts" | "last_status_code" | "last_error" | "next_attempt_at" | "delivered_at" | "created_at"
>;

/** Dates in brand time (Tashkent, src/lib/dates.ts), so server and browser render the same text. */
export function formatWhen(iso: string | null) {
  if (!iso) return "never";
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Tashkent",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function Snippet({ label, text }: { label: string; text: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        <CopyButton text={text} label={label} />
      </div>
      <pre className="overflow-x-auto rounded-lg border bg-muted/50 p-3 font-mono text-xs leading-relaxed whitespace-pre">{text}</pre>
    </div>
  );
}

const PROMPTS: { lang: string; text: string }[] = [
  { lang: "English", text: "Plan next week's posts for UzTech and draft them in our voice." },
  { lang: "English", text: "Write Friday's UzTech post yourself from the brand brain and submit it to Postbrain." },
  { lang: "English", text: "Read the Saydly brand brain and market brief, then suggest 5 post ideas we haven't covered." },
  { lang: "English", text: "Which posts are waiting for review this week? Summarise them for me." },
  { lang: "Oʻzbekcha", text: "UzTech uchun keyingi haftaga postlar rejasini tuz va ularni bizning uslubimizda yoz." },
  { lang: "Oʻzbekcha", text: "Saydly bozor tahlilini oʻqib, 5 ta yangi post gʻoyasini taklif qil." },
  { lang: "Oʻzbekcha", text: "Tasdiqlangan postlarni payshanba soat 10:00 ga rejalashtir." },
];

function ConnectPanel({ mcpUrl, freshKey }: { mcpUrl: string; freshKey: string | null }) {
  const key = freshKey ?? "<your key>";
  const claudeCode = `claude mcp add --transport http postbrain ${mcpUrl} --header "Authorization: Bearer ${key}"`;
  const cursor = JSON.stringify({ mcpServers: { postbrain: { url: mcpUrl, headers: { Authorization: `Bearer ${key}` } } } }, null, 2);
  const desktop = JSON.stringify(
    {
      mcpServers: {
        postbrain: {
          command: "npx",
          args: ["-y", "mcp-remote", mcpUrl, "--header", "Authorization:${POSTBRAIN_AUTH}"],
          env: { POSTBRAIN_AUTH: `Bearer ${key}` },
        },
      },
    },
    null,
    2,
  );

  return (
    <div className="grid max-w-3xl gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Connect your assistant</CardTitle>
          <CardDescription>
            {freshKey
              ? "Your new key is filled in below. Copy the snippet for your tool now: the key won't be shown again."
              : "Create a key in the API keys tab first, then paste it where it says <your key>. Your assistant writes with your tokens; Postbrain keeps the brain and learns from your corrections — we never read your chats."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <Snippet label="Claude Code (terminal)" text={claudeCode} />
          <Snippet label="Cursor (~/.cursor/mcp.json)" text={cursor} />
          <Snippet label="Claude Desktop (claude_desktop_config.json, needs Node.js)" text={desktop} />
          <p className="text-sm text-muted-foreground">
            Other tools (ChatGPT developer mode, Windsurf, your own agent): add a remote MCP server with the URL{" "}
            <code className="rounded bg-muted px-1 font-mono text-xs">{mcpUrl}</code> and the header{" "}
            <code className="rounded bg-muted px-1 font-mono text-xs">Authorization: Bearer &lt;your key&gt;</code>, if the tool
            lets you set one.
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Try asking</CardTitle>
          <CardDescription>
            Your assistant reads the brand brain first, writes the draft itself and sends it to Postbrain for checks, so it doesn&apos;t use your
            Postbrain AI actions. When you correct it (&ldquo;no hype words&rdquo;), it proposes a rule you approve in Brain.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-2">
            {PROMPTS.map((p) => (
              <li key={p.text} className="flex items-start justify-between gap-3 rounded-lg border bg-card p-3">
                <span className="text-sm">
                  <span className="mr-2 text-xs text-muted-foreground">{p.lang}</span>
                  {p.text}
                </span>
                <CopyButton text={p.text} label="prompt" />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

export function AgentsView({
  mcpUrl,
  brands,
  keys,
  webhooks,
  deliveries,
}: {
  mcpUrl: string;
  brands: BrandOption[];
  keys: KeyRow[];
  webhooks: WebhookRow[];
  deliveries: DeliveryRow[];
}) {
  const [tab, setTab] = useState<string>("agents");
  // A key just created on this page, kept in memory only so the Agents tab can fill in the snippets.
  const [freshKey, setFreshKey] = useState<string | null>(null);

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
      <TabsList>
        <TabsTrigger value="agents">Agents</TabsTrigger>
        <TabsTrigger value="keys">API keys</TabsTrigger>
        <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
      </TabsList>
      <TabsContent value="agents" className="pt-3">
        <ConnectPanel mcpUrl={mcpUrl} freshKey={freshKey} />
      </TabsContent>
      <TabsContent value="keys" className="pt-3">
        <KeysPanel
          brands={brands}
          keys={keys}
          onCreated={(key) => setFreshKey(key)}
          onShowSetup={() => setTab("agents")}
        />
      </TabsContent>
      <TabsContent value="webhooks" className="pt-3">
        <WebhooksPanel brands={brands} webhooks={webhooks} deliveries={deliveries} />
      </TabsContent>
    </Tabs>
  );
}
