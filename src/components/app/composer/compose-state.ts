// Pure state rules of the write-once composer: which text a channel gets, which text the editor is editing,
// and what is saved. Signatures come from src/lib/signatures.ts, the same rules AI drafts use.

import type { YoutubeFields } from "@/lib/platform-specs";
import { appendSignature, signatureFor, type Signature } from "@/lib/signatures";

/** "all" = the text every channel shares; a channel id = that channel's tab. */
export type Tab = "all" | string;

/** Key for "no channel picked" (a post that can't publish yet), used for signature on/off. */
export const NO_CHANNEL = "none";

export type ComposeState = {
  text: string;
  /** Channels with their own text. Missing = "Same as all". */
  custom: Record<string, string>;
  /** YouTube extras written by "Adapt with AI", kept for the save. */
  youtube: Record<string, YoutubeFields>;
  /** Signatures the user removed, per channel key. */
  signatureOff: Record<string, boolean>;
};

export const EMPTY_STATE: ComposeState = { text: "", custom: {}, youtube: {}, signatureOff: {} };

export function isCustom(state: ComposeState, channelId: string) {
  return Object.hasOwn(state.custom, channelId);
}

/** The text a channel's version is written in, before its signature. */
export function textFor(state: ComposeState, channelId: string | null) {
  return channelId && isCustom(state, channelId) ? state.custom[channelId] : state.text;
}

/** The signature that will be added for this channel (null when none is starred or it was removed). */
export function activeSignature(state: ComposeState, signatures: Signature[], channelId: string | null) {
  const signature = signatureFor(signatures, channelId);
  return signature && !state.signatureOff[channelId ?? NO_CHANNEL] ? signature : null;
}

/** The exact text saved for a channel: its text plus its signature. */
export function finalBody(state: ComposeState, signatures: Signature[], channelId: string | null) {
  return appendSignature(textFor(state, channelId), activeSignature(state, signatures, channelId)?.text_value);
}

/** Which text the editor on the left is bound to for the open tab. */
export function editTarget(state: ComposeState, tab: Tab): "all" | string {
  return tab !== "all" && isCustom(state, tab) ? tab : "all";
}

/** Any text at all (shared or custom), i.e. the post is a draft, not just an idea. */
export function hasText(state: ComposeState, channelIds: string[]) {
  return Boolean(state.text.trim()) || channelIds.some((id) => isCustom(state, id) && state.custom[id].trim());
}
