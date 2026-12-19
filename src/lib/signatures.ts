// Signatures: Library snippets starred with assets.auto_append. Pure rules shared by the composer (client)
// and AI drafts (server), so both pick and append the same text.
// Scope: a channel's own starred snippet wins over the brand-wide one (channel_id null). The DB allows at most
// one starred snippet per scope (index assets_one_signature_per_scope).

export type Signature = { id: string; name: string; text_value: string; channel_id: string | null };

/** The signature that applies to a post on this channel (null channel: brand-wide only). */
export function signatureFor<T extends Pick<Signature, "channel_id">>(signatures: T[], channelId: string | null): T | null {
  return (channelId ? signatures.find((s) => s.channel_id === channelId) : undefined) ?? signatures.find((s) => s.channel_id === null) ?? null;
}

/** Appends the signature after a blank line, word for word. Never twice; an empty body stays empty. */
export function appendSignature(body: string, signature: string | null | undefined): string {
  const sig = signature?.trim();
  const text = body.trimEnd();
  if (!sig || !text || text.endsWith(sig)) return body;
  return `${text}\n\n${sig}`;
}
