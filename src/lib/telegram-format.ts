// Postbrain's small formatting markup for post bodies, and the ONE parser that reads it.
// Spec: docs/research/product/features-telegram.md #1.
//
//   **bold**   *italic*   ~~strike~~   ||spoiler||   [label](https://…)
//   "> " at the start of a line → quote   ">> " → expandable quote   \* \| \~ \[ \> → the character itself
//
// One tree, three outputs: Telegram `{ text, entities }` (sent with entities and no parse_mode, so nothing
// needs escaping), the editor's preview (telegram-rich-text.tsx walks the same tree) and plain text for
// length checks and for platforms without formatting. Markers without a partner stay as literal text and
// are reported by formatIssues(), so the editor can say so before approve or schedule.
// No imports on purpose: this file runs in the browser, on the server and under `node --test`.

export type InlineMark = "bold" | "italic" | "strike" | "spoiler";
export type InlineNode =
  | { type: "text"; text: string; unmatched?: boolean }
  | { type: InlineMark; children: InlineNode[] }
  | { type: "link"; url: string; valid: boolean; children: InlineNode[] };
export type BlockNode = { type: "paragraph" | "quote" | "expandable_quote"; children: InlineNode[] };

export type TelegramEntity = {
  type: "bold" | "italic" | "strikethrough" | "spoiler" | "text_link" | "blockquote" | "expandable_blockquote";
  offset: number;
  length: number;
  url?: string;
};

const MARKERS: { mark: InlineMark; token: string }[] = [
  { mark: "bold", token: "**" },
  { mark: "strike", token: "~~" },
  { mark: "spoiler", token: "||" },
  { mark: "italic", token: "*" },
];
const ESCAPABLE = new Set(["\\", "*", "~", "|", "[", "]", "(", ")", ">", "_"]);
const isSpace = (c: string | undefined) => c === undefined || /\s/.test(c);

/** Links the preview and Telegram accept. Telegram itself takes http(s) and tg: links. */
export function isAllowedLink(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "tg:") return true;
    return (parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

function opensAt(s: string, i: number, token: string) {
  if (!s.startsWith(token, i)) return false;
  const next = s[i + token.length];
  if (isSpace(next)) return false;
  // A single * that is really the start of ** is bold's business, not italic's.
  return !(token === "*" && next === "*");
}

function closesAt(s: string, i: number, token: string) {
  return s.startsWith(token, i) && !isSpace(s[i - 1]);
}

class InlineParser {
  private failed = new Set<string>();
  private s: string;
  constructor(s: string) {
    this.s = s;
  }

  parse(from: number, closer: string | null, active: ReadonlySet<string>): { nodes: InlineNode[]; end: number } | null {
    const { s } = this;
    const nodes: InlineNode[] = [];
    let buffer = "";
    const flush = () => {
      if (buffer) nodes.push({ type: "text", text: buffer });
      buffer = "";
    };
    let i = from;
    while (i < s.length) {
      if (closer && (buffer || nodes.length) && closesAt(s, i, closer)) {
        // In "***x***" the italic closes on the first *, bold on the last two.
        flush();
        return { nodes, end: i + closer.length };
      }
      const c = s[i];
      if (c === "\\" && ESCAPABLE.has(s[i + 1] ?? "")) {
        buffer += s[i + 1];
        i += 2;
        continue;
      }
      if (c === "[" && !active.has("link")) {
        const link = this.link(i, active);
        if (link) {
          flush();
          nodes.push(link.node);
          i = link.end;
          continue;
        }
      }
      const marker = MARKERS.find((m) => !active.has(m.mark) && opensAt(s, i, m.token));
      if (marker) {
        const key = `${marker.mark}:${i}`;
        const inner = this.failed.has(key) ? null : this.parse(i + marker.token.length, marker.token, new Set([...active, marker.mark]));
        flush();
        if (inner) {
          nodes.push({ type: marker.mark, children: inner.nodes });
          i = inner.end;
        } else {
          this.failed.add(key);
          nodes.push({ type: "text", text: marker.token, unmatched: true });
          i += marker.token.length;
        }
        continue;
      }
      buffer += c;
      i += 1;
    }
    if (closer) return null;
    flush();
    return { nodes, end: i };
  }

  /** [label](url) with no spaces in the url. Anything else (e.g. a "[slot]") stays plain text. */
  private link(i: number, active: ReadonlySet<string>) {
    const key = `link:${i}`;
    if (this.failed.has(key)) return null;
    const label = this.parse(i + 1, "]", new Set([...active, "link"]));
    const match = label && /^\(([^()\s]+)\)/.exec(this.s.slice(label.end));
    if (!label || !match) {
      this.failed.add(key);
      return null;
    }
    const url = match[1];
    return { node: { type: "link", url, valid: isAllowedLink(url), children: label.nodes } as InlineNode, end: label.end + match[0].length };
  }
}

const QUOTE_LINE = /^(>>?)(?: |$)/;

/** Body → blocks. Consecutive quote lines of the same kind form one quote. */
export function parseBody(body: string): BlockNode[] {
  const groups: { type: BlockNode["type"]; lines: string[] }[] = [];
  for (const line of body.replace(/\r\n?/g, "\n").split("\n")) {
    const quote = QUOTE_LINE.exec(line);
    const type: BlockNode["type"] = quote ? (quote[1] === ">>" ? "expandable_quote" : "quote") : "paragraph";
    const text = quote ? line.slice(quote[0].length) : line;
    const last = groups.at(-1);
    if (last && last.type === type) last.lines.push(text);
    else groups.push({ type, lines: [text] });
  }
  return groups.map((g) => ({ type: g.type, children: new InlineParser(g.lines.join("\n")).parse(0, null, new Set())!.nodes }));
}

const ENTITY_TYPES = {
  bold: "bold",
  italic: "italic",
  strike: "strikethrough",
  spoiler: "spoiler",
  link: "text_link",
  quote: "blockquote",
  expandable_quote: "expandable_blockquote",
} as const;

/**
 * Body → what Telegram's sendMessage/editMessageText take. Offsets and lengths are UTF-16 code units,
 * which is what JS string lengths count, so emoji (surrogate pairs) and ʻ are measured the way Telegram does.
 * Leading and trailing whitespace is trimmed (Telegram trims it too, which would shift the offsets).
 */
export function toTelegram(body: string): { text: string; entities: TelegramEntity[] } {
  let text = "";
  const entities: TelegramEntity[] = [];
  const walk = (nodes: InlineNode[]) => {
    for (const node of nodes) {
      if (node.type === "text") {
        text += node.text;
        continue;
      }
      const offset = text.length;
      walk(node.children);
      if (node.type === "link" && !node.valid) continue;
      entities.push({ type: ENTITY_TYPES[node.type], offset, length: text.length - offset, ...(node.type === "link" ? { url: node.url } : {}) });
    }
  };
  parseBody(body).forEach((block, index) => {
    if (index > 0) text += "\n";
    const offset = text.length;
    walk(block.children);
    if (block.type !== "paragraph") entities.push({ type: ENTITY_TYPES[block.type], offset, length: text.length - offset });
  });

  const lead = text.length - text.trimStart().length;
  const trimmed = text.trim();
  const clamped = entities
    .map((e) => {
      const start = Math.max(e.offset - lead, 0);
      const end = Math.min(e.offset - lead + e.length, trimmed.length);
      return { ...e, offset: start, length: end - start };
    })
    .filter((e) => e.length > 0 && trimmed.slice(e.offset, e.offset + e.length).trim().length > 0)
    // Outer entities first, as Telegram returns them.
    .sort((a, b) => a.offset - b.offset || b.length - a.length);
  return { text: trimmed, entities: clamped };
}

/**
 * Body without markup. `withLinks` keeps link targets as "label (url)" for platforms that can't hide a
 * URL behind a word (LinkedIn, Instagram, X); quotes keep their "> " there too.
 */
export function toPlain(body: string, { withLinks = false }: { withLinks?: boolean } = {}): string {
  if (!withLinks) return toTelegram(body).text;
  const walk = (nodes: InlineNode[]): string =>
    nodes
      .map((n) => {
        if (n.type === "text") return n.text;
        const inner = walk(n.children);
        return n.type === "link" ? `${inner} (${n.url})` : inner;
      })
      .join("");
  return parseBody(body)
    .map((b) => {
      const text = walk(b.children);
      return b.type === "paragraph" ? text : text.split("\n").map((l) => `> ${l}`).join("\n");
    })
    .join("\n")
    .trim();
}

const MARK_NAMES: Record<string, string> = { "**": "bold", "*": "italic", "~~": "strikethrough", "||": "spoiler" };

/** Problems that block approve, schedule and send, worded for the person writing the post. */
export function formatIssues(body: string): string[] {
  const issues: string[] = [];
  const walk = (nodes: InlineNode[]) => {
    for (const node of nodes) {
      if (node.type === "text") {
        if (node.unmatched) {
          issues.push(`A ${MARK_NAMES[node.text] ?? "formatting"} mark ${node.text} isn't closed. Close it, remove it, or put a \\ before it to keep it as text.`);
        }
        continue;
      }
      if (node.type === "link" && !node.valid) {
        issues.push(`The link "${node.url.slice(0, 60)}" isn't a web address. Links must start with https://.`);
      }
      walk(node.children);
    }
  };
  for (const block of parseBody(body)) walk(block.children);
  return [...new Set(issues)];
}
