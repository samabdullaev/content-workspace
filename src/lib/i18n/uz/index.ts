// Uzbek UI strings, one file per area, merged here (common first, so an area can override a word in context).
// Keys are the exact English text passed to t(). Glossary: docs/i18n-glossary.md
import { brain } from "./brain";
import { brand } from "./brand";
import { common } from "./common";
import { editor } from "./editor";
import { landing } from "./landing";
import { planning } from "./planning";
import { shell } from "./shell";

export const UZ: Record<string, string> = { ...common, ...shell, ...landing, ...planning, ...editor, ...brand, ...brain };
