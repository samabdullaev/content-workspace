"use server";

import { z } from "zod";
import { notificationHref, notificationText, type NotificationKind } from "@/lib/notification-text";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";

// The sidebar bell. Reads go through RLS (notifications_own_select: only your own rows); marking read
// goes through mark_notifications_read() (supabase/migrations/*_notifications_inbox.sql), the only
// write users have on this table.

export type InboxEntry = {
  id: number;
  kind: NotificationKind;
  text: string;
  href: string;
  brand: string | null;
  createdAt: string;
  read: boolean;
};
export type Inbox = { entries: InboxEntry[]; unread: number };

const LIMIT = 20;

export async function loadInbox(): Promise<Inbox> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { entries: [], unread: 0 };
  const t = await getT();

  const [list, unread] = await Promise.all([
    supabase
      .from("notifications")
      .select("id, kind, project_id, item_id, payload, created_at, read_at, item:content_items(title), project:projects(name)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(LIMIT),
    supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).is("read_at", null),
  ]);
  if (list.error) throw new Error(list.error.message);
  if (unread.error) throw new Error(unread.error.message);

  // Who acted, for "Aziza asked you to review…". Profiles RLS shows only people you share a brand with.
  const actorIds = [
    ...new Set(
      list.data
        .map((n) => (n.payload && typeof n.payload === "object" && !Array.isArray(n.payload) ? n.payload.actor_id : null))
        .filter((id): id is string => typeof id === "string"),
    ),
  ];
  const names = new Map<string, string>();
  if (actorIds.length > 0) {
    const { data: people } = await supabase.from("profiles").select("id, full_name").in("id", actorIds);
    for (const p of people ?? []) if (p.full_name?.trim()) names.set(p.id, p.full_name.trim());
  }

  const entries = list.data.map((n) => {
    const actorId = n.payload && typeof n.payload === "object" && !Array.isArray(n.payload) ? n.payload.actor_id : null;
    return {
      id: n.id,
      kind: n.kind,
      text: notificationText({
        kind: n.kind,
        title: n.item?.title ?? null,
        actor: typeof actorId === "string" ? (names.get(actorId) ?? null) : null,
        payload: n.payload,
      }, t),
      href: notificationHref(n.project_id, n.item_id),
      brand: n.project?.name ?? null,
      createdAt: n.created_at,
      read: n.read_at !== null,
    };
  });
  return { entries, unread: unread.count ?? 0 };
}

const idsSchema = z.array(z.number().int().positive()).max(100).optional();

/** Marks the given notifications (or all of yours) read. */
export async function markInboxRead(ids?: number[]): Promise<{ error?: string }> {
  const t = await getT();
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success) return { error: t("Unknown notification.") };
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_notifications_read", parsed.data ? { p_ids: parsed.data } : {});
  if (error) return { error: t("Couldn't mark them as read. Try again.") };
  return {};
}
