// Pure text edits used by the editor AI tools. The editor owns the body state and autosave;
// these only compute the next body.

/** Replaces the first non-empty line of the post. */
export function replaceOpening(body: string, line: string): string {
  const lines = body.split("\n");
  const i = lines.findIndex((l) => l.trim() !== "");
  if (i === -1) return line;
  lines[i] = line;
  return lines.join("\n");
}

/** Replaces the last non-empty line of the post. */
export function replaceEnding(body: string, line: string): string {
  const lines = body.split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].trim() !== "") {
      lines[i] = line;
      return lines.join("\n");
    }
  }
  return line;
}

/** Replaces body[index, index + quote.length) if it still holds the quote; otherwise the first occurrence. Null if gone. */
export function replaceAt(body: string, index: number, quote: string, replacement: string): string | null {
  const at = body.slice(index, index + quote.length) === quote ? index : body.indexOf(quote);
  if (at === -1) return null;
  return body.slice(0, at) + replacement + body.slice(at + quote.length);
}

export type DiffPart = { kind: "same" | "removed" | "added"; text: string };

/** Word-level diff (LCS) for short passages: before/after of a rewrite. */
export function wordDiff(before: string, after: string): DiffPart[] {
  const a = before.split(/(\s+)/);
  const b = after.split(/(\s+)/);
  // Long passages: show a plain removed/added pair instead of an O(n·m) table.
  if (a.length * b.length > 250_000) {
    return [
      { kind: "removed", text: before },
      { kind: "added", text: after },
    ];
  }
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const parts: DiffPart[] = [];
  const push = (kind: DiffPart["kind"], text: string) => {
    const last = parts[parts.length - 1];
    if (last?.kind === kind) last.text += text;
    else parts.push({ kind, text });
  };
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push("same", a[i]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      push("removed", a[i++]);
    } else {
      push("added", b[j++]);
    }
  }
  while (i < a.length) push("removed", a[i++]);
  while (j < b.length) push("added", b[j++]);
  return parts;
}
