/** Everything that writes into apps/docs/public before a build. A new writer is a file here and a line in this list. */
import type { AssetWriter } from "../pages/types.ts";
import { changelogFeed } from "./changelog.ts";
import { codeFiles } from "./code.ts";
import { fontFiles } from "./fonts.ts";
import { iconFiles } from "./icons.ts";
import { noScriptFile } from "./no-script.ts";
import { searchFiles } from "./search.ts";
import { templateRows } from "./templates.ts";
import { textFiles } from "./texts.ts";
import { themeFiles } from "./themes.ts";
import { wordFile } from "./words.ts";

export const assetWriters = {
  code: codeFiles,
  search: searchFiles,
  templates: templateRows,
  themes: themeFiles,
  icons: iconFiles,
  fonts: fontFiles,
  texts: textFiles,
  changelog: changelogFeed,
  words: wordFile,
  noScript: noScriptFile,
} as const satisfies Readonly<Record<string, AssetWriter>>;
