"use client";

import { FileImageIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, StarIcon, Trash2Icon } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { PlatformMark } from "@/components/app/platform-mark";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { deleteAsset, restoreAsset, setSignature } from "./actions";
import { AssetDialog, type DialogTarget } from "./asset-dialog";
import { CopyButton } from "./copy-button";
import { KIND_COPY, TEXT_ASSET_KINDS, type Asset, type LibraryChannel, type TextAssetKind } from "./fields";

type Tab = TextAssetKind | "files";

type RowProps = {
  asset: Asset;
  channels: LibraryChannel[];
  canEdit: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onStar: (on: boolean) => void;
};

type Change = { remove: string } | { star: string; on: boolean };

export function LibraryView({
  projectId,
  assets: serverAssets,
  channels,
  canEdit,
}: {
  projectId: string;
  assets: Asset[];
  channels: LibraryChannel[];
  canEdit: boolean;
}) {
  const [assets, changeOptimistic] = useOptimistic(serverAssets, (state: Asset[], change: Change) => {
    if ("remove" in change) return state.filter((a) => a.id !== change.remove);
    const target = state.find((a) => a.id === change.star);
    if (!target) return state;
    // One signature per scope: starring replaces the scope's previous one.
    return state.map((a) =>
      a.id === target.id
        ? { ...a, auto_append: change.on }
        : change.on && a.kind === "snippet" && a.channel_id === target.channel_id
          ? { ...a, auto_append: false }
          : a,
    );
  });
  const [, startTransition] = useTransition();
  const [tab, setTab] = useState<Tab>("snippet");
  const [dialog, setDialog] = useState<DialogTarget | null>(null);

  function remove(asset: Asset) {
    startTransition(async () => {
      changeOptimistic({ remove: asset.id });
      const res = await deleteAsset(projectId, asset.id);
      if (res.error || !res.asset) {
        toast.error(res.error ?? "Couldn't delete it.");
        return;
      }
      const deleted = res.asset;
      toast(`${KIND_COPY[deleted.kind].singular.replace(/^./, (c) => c.toUpperCase())} deleted`, {
        description: deleted.name,
        action: {
          label: "Undo",
          onClick: () => {
            startTransition(async () => {
              const undo = await restoreAsset(projectId, deleted);
              if (undo.error) toast.error(undo.error);
            });
          },
        },
      });
    });
  }

  function star(asset: Asset, on: boolean) {
    startTransition(async () => {
      changeOptimistic({ star: asset.id, on });
      const res = await setSignature(projectId, asset.id, on);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      const scope = asset.channel_id ? `${channels.find((c) => c.id === asset.channel_id)?.name ?? "this channel"} posts` : "every new post";
      toast.success(on ? `“${asset.name}” is added to ${scope}` : `“${asset.name}” is no longer added automatically`);
    });
  }

  const byKind = (kind: TextAssetKind) => assets.filter((a) => a.kind === kind);

  return (
    <>
      {canEdit ? null : (
        <p className="rounded-xl border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          You can read the Library. Owners and editors can change it.
        </p>
      )}
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="min-w-0 gap-4">
        <TabsList className="h-auto w-full max-w-full justify-start overflow-x-auto sm:w-fit">
          {TEXT_ASSET_KINDS.map((kind) => (
            <TabsTrigger key={kind} value={kind} className="flex-none">
              {KIND_COPY[kind].label} <span className="text-xs text-muted-foreground tabular-nums">{byKind(kind).length}</span>
            </TabsTrigger>
          ))}
          <TabsTrigger value="files" className="flex-none">
            Files
          </TabsTrigger>
        </TabsList>

        {TEXT_ASSET_KINDS.map((kind) => (
          <TabsContent key={kind} value={kind}>
            <KindSection
              kind={kind}
              assets={byKind(kind)}
              channels={channels}
              canEdit={canEdit}
              onAdd={() => setDialog({ kind, asset: null })}
              onEdit={(asset) => setDialog({ kind, asset })}
              onDelete={remove}
              onStar={star}
            />
          </TabsContent>
        ))}
        <TabsContent value="files">
          <FilesComingNext />
        </TabsContent>
      </Tabs>

      {dialog ? (
        <AssetDialog
          key={dialog.asset?.id ?? `new-${dialog.kind}`}
          projectId={projectId}
          target={dialog}
          channels={channels}
          onClose={() => setDialog(null)}
        />
      ) : null}
    </>
  );
}

function KindSection({
  kind,
  assets,
  channels,
  canEdit,
  onAdd,
  onEdit,
  onDelete,
  onStar,
}: {
  kind: TextAssetKind;
  assets: Asset[];
  channels: LibraryChannel[];
  canEdit: boolean;
  onAdd: () => void;
  onEdit: (asset: Asset) => void;
  onDelete: (asset: Asset) => void;
  onStar: (asset: Asset, on: boolean) => void;
}) {
  const copy = KIND_COPY[kind];
  const Row = kind === "snippet" ? SnippetRow : kind === "glossary" ? GlossaryRow : ReferenceRow;
  return (
    <section aria-label={copy.label} className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{copy.empty}</p>
        {canEdit ? (
          <Button type="button" size="sm" onClick={onAdd}>
            <PlusIcon />
            Add {copy.singular}
          </Button>
        ) : null}
      </div>
      {assets.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          No {copy.label.toLowerCase()} yet.{canEdit ? ` Add your first ${copy.singular}.` : ""}
        </p>
      ) : (
        <ul className={cn("grid gap-3", kind !== "glossary" && "lg:grid-cols-2")}>
          {assets.map((asset) => (
            <Row
              key={asset.id}
              asset={asset}
              channels={channels}
              canEdit={canEdit}
              onEdit={() => onEdit(asset)}
              onDelete={() => onDelete(asset)}
              onStar={(on) => onStar(asset, on)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function SnippetRow({ asset, channels, canEdit, onEdit, onDelete, onStar }: RowProps) {
  const channel = channels.find((c) => c.id === asset.channel_id);
  const scope = channel ? `every new ${channel.name} post` : "every new post";
  return (
    <li className={cn("flex min-w-0 flex-col gap-3 rounded-xl border p-3 sm:p-4", asset.auto_append && "border-foreground/30")}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="font-medium break-words">{asset.name}</h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            {channel ? (
              <>
                <PlatformMark platform={channel.platform} channelName={channel.name} />
                <span className="truncate">{channel.name} only</span>
              </>
            ) : (
              "All channels"
            )}
          </p>
        </div>
        <RowMenu name={asset.name} canEdit={canEdit} onEdit={onEdit} onDelete={onDelete} />
      </div>
      <pre className="rounded-lg bg-muted/50 p-3 font-sans text-sm leading-relaxed break-words whitespace-pre-wrap">{asset.text_value}</pre>
      <div className="flex flex-wrap items-center gap-2">
        <CopyButton text={asset.text_value} label={asset.name} />
        {canEdit ? (
          <Button
            type="button"
            variant={asset.auto_append ? "secondary" : "outline"}
            size="sm"
            aria-pressed={asset.auto_append}
            title={asset.auto_append ? `Added to ${scope} and to AI drafts. Click to stop.` : `Signature: add it to ${scope} and to AI drafts`}
            onClick={() => onStar(!asset.auto_append)}
          >
            <StarIcon className={cn(asset.auto_append && "fill-current text-[#d98a00]")} />
            {asset.auto_append ? "Added to every new post" : "Add to every new post"}
          </Button>
        ) : asset.auto_append ? (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <StarIcon className="size-3.5 fill-current text-[#d98a00]" aria-hidden="true" /> Added to {scope}
          </span>
        ) : null}
      </div>
    </li>
  );
}

function GlossaryRow({ asset, canEdit, onEdit, onDelete }: RowProps) {
  return (
    <li className="flex items-start gap-2 rounded-xl border px-3 py-2.5 sm:px-4">
      <div className="min-w-0 flex-1">
        <p className="font-medium break-words">{asset.name}</p>
        {asset.text_value ? <p className="mt-0.5 text-sm break-words text-muted-foreground">{asset.text_value}</p> : null}
      </div>
      <RowMenu name={asset.name} canEdit={canEdit} onEdit={onEdit} onDelete={onDelete} />
    </li>
  );
}

const PREVIEW_CHARS = 400;

function ReferenceRow({ asset, canEdit, onEdit, onDelete }: RowProps) {
  const [expanded, setExpanded] = useState(false);
  const long = asset.text_value.length > PREVIEW_CHARS;
  const shown = long && !expanded ? `${asset.text_value.slice(0, PREVIEW_CHARS).trimEnd()}…` : asset.text_value;
  return (
    <li className="flex min-w-0 flex-col gap-2 rounded-xl border p-3 sm:p-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="font-medium break-words">{asset.name}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">Style only, never copied</p>
        </div>
        <RowMenu name={asset.name} canEdit={canEdit} onEdit={onEdit} onDelete={onDelete} />
      </div>
      <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{shown}</p>
      {long ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="self-start text-sm font-medium underline-offset-4 hover:underline"
        >
          {expanded ? "Show less" : "Show the whole post"}
        </button>
      ) : null}
    </li>
  );
}

function RowMenu({ name, canEdit, onEdit, onDelete }: { name: string; canEdit: boolean; onEdit: () => void; onDelete: () => void }) {
  if (!canEdit) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button type="button" variant="ghost" size="icon-sm" className="-mt-1 -mr-1.5 text-muted-foreground" aria-label={`Actions for ${name}`} />}
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem onClick={onEdit}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function FilesComingNext() {
  return (
    <section aria-label="Files" className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card/60 px-6 py-12 text-center">
      <FileImageIcon className="size-8 text-muted-foreground" aria-hidden="true" />
      <h2 className="font-heading text-lg font-semibold">Files (logos, photos, documents): coming next</h2>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
        Uploads aren&apos;t built yet. Next up: event photos you can attach to a Telegram post, then logos, brand colours and documents.
        For now, the Library holds text.
      </p>
    </section>
  );
}
