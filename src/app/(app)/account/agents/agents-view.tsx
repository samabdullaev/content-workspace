"use client";

import { useState } from "react";
import { CopyButton } from "@/app/(app)/projects/[projectId]/library/copy-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Database } from "@/lib/supabase/database.types";
import { useT } from "@/components/i18n/i18n-provider";
import { KeysPanel } from "./keys-panel";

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

/** Example prompts, with the open brand's name when there is one (never another brand's). */
function prompts(brand: string | null): { lang: string; text: string }[] {
  const en = brand ?? "my brand";
  const uz = brand ?? "brendim";
  return [
    { lang: "English", text: `Plan next week's posts for ${en} and draft them in our voice.` },
    { lang: "English", text: `Write Friday's ${brand ? `${brand} ` : ""}post yourself from the brand brain and submit it to Postbrain.` },
    { lang: "English", text: `Read the ${en} brand brain and market brief, then suggest 5 post ideas we haven't covered.` },
    { lang: "English", text: "Which posts are waiting for review this week? Summarise them for me." },
    { lang: "Oʻzbekcha", text: `${uz} uchun keyingi haftaga postlar rejasini tuz va ularni bizning uslubimizda yoz.` },
    { lang: "Oʻzbekcha", text: `${uz} bozor tahlilini oʻqib, 5 ta yangi post gʻoyasini taklif qil.` },
    { lang: "Oʻzbekcha", text: "Tasdiqlangan postlarni payshanba soat 10:00 ga rejalashtir." },
  ];
}

export function ConnectPanel({ mcpUrl, freshKey, brandName = null }: { mcpUrl: string; freshKey: string | null; brandName?: string | null }) {
  const t = useT();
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
          <CardTitle>{t("Connect your assistant")}</CardTitle>
          <CardDescription>
            {freshKey
              ? t("Your new key is filled in below. Copy the snippet for your tool now: the key won't be shown again.")
              : t(
                  "Create a key in Settings → API keys first, then paste it where it says <your key>. Your assistant writes with your tokens; Postbrain keeps the brain and learns from your corrections — we never read your chats.",
                )}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <Snippet label="Claude Code (terminal)" text={claudeCode} />
          <Snippet label="Cursor (~/.cursor/mcp.json)" text={cursor} />
          <Snippet label="Claude Desktop (claude_desktop_config.json, needs Node.js)" text={desktop} />
          <p className="text-sm text-muted-foreground">
            {t("Other tools (ChatGPT developer mode, Windsurf, your own agent): add a remote MCP server with the URL")}{" "}
            <code className="rounded bg-muted px-1 font-mono text-xs">{mcpUrl}</code> {t("and the header")}{" "}
            <code className="rounded bg-muted px-1 font-mono text-xs">Authorization: Bearer &lt;your key&gt;</code>
            {t(", if the tool lets you set one.")}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("Try asking")}</CardTitle>
          <CardDescription>
            {t(
              "Your assistant reads the brand brain first, writes the draft itself and sends it to Postbrain for checks, so it doesn't use your Postbrain credits. When you correct it (“no hype words”), it proposes a rule you approve in Brain.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-2">
            {prompts(brandName).map((p) => (
              <li key={p.text} className="flex items-start justify-between gap-3 rounded-lg border bg-card p-3">
                <span className="text-sm">
                  <span className="mr-2 text-xs text-muted-foreground">{p.lang}</span>
                  {p.text}
                </span>
                <CopyButton text={p.text} label={t("prompt")} />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

/** Settings → API keys. "Set up my assistant" shows the connect snippets right here, with the new key filled in. */
export function KeysView({ mcpUrl, brands, keys }: { mcpUrl: string; brands: BrandOption[]; keys: KeyRow[] }) {
  // A key just created on this page, kept in memory only (it's never shown again after you leave).
  const [freshKey, setFreshKey] = useState<string | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <KeysPanel brands={brands} keys={keys} onCreated={(key) => setFreshKey(key)} onShowSetup={() => setSetupOpen(true)} />
      {setupOpen ? <ConnectPanel mcpUrl={mcpUrl} freshKey={freshKey} /> : null}
    </div>
  );
}
