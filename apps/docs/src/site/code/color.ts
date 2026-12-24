import {
  createCssVariablesTheme,
  createHighlighter,
  createJavaScriptRegexEngine,
  type Highlighter,
} from "shiki";
import type { Ink, Runs } from "./runs.ts";

/** Colours code, while the site is built. For server files and plain Node: shiki stays out of the browser. */

export type CodeLang = "tsx" | "ts" | "bash" | "css" | "json" | "html";

const theme = createCssVariablesTheme({ name: "glowyx" });
let highlighter: Promise<Highlighter> | undefined;

/** What the theme calls each token, as an ink. */
const inks: Readonly<Record<string, Ink>> = {
  "token-keyword": "k",
  "token-link": "k",
  "token-string": "s",
  "token-string-expression": "s",
  "token-constant": "c",
  "token-punctuation": "p",
  "token-comment": "m",
};

const inkOf = (color = ""): Ink => inks[/--shiki-([\w-]+)/.exec(color)?.[1] ?? ""] ?? "f";

/** The code without the empty lines at its end, in as few runs as show it. */
export async function colorCode(code: string, lang: CodeLang): Promise<Runs> {
  highlighter ??= createHighlighter({
    themes: [theme],
    langs: ["tsx", "ts", "bash", "css", "json", "html"],
    engine: createJavaScriptRegexEngine(),
  });
  const { tokens } = (await highlighter).codeToTokens(code.trimEnd(), {
    lang,
    theme: "glowyx",
    // Without a limit: on a busy machine a line that took too long would lose its colours.
    tokenizeTimeLimit: 0,
  });
  const runs: [Ink, string][] = [];
  const add = (ink: Ink, text: string) => {
    const last = runs.at(-1);
    // A space looks the same in every ink.
    if (last && (last[0] === ink || !text.trim())) last[1] += text;
    else runs.push([ink, text]);
  };
  tokens.forEach((line, index) => {
    if (index > 0) add("f", "\n");
    for (const { content, color } of line) add(inkOf(color), content);
  });
  return runs;
}

const langs: Readonly<Record<string, CodeLang>> = {
  tsx: "tsx",
  ts: "ts",
  css: "css",
  json: "json",
  html: "html",
};

/** The language of a file by its ending, or `undefined` for one that isn't text to show. */
export const langOf = (path: string): CodeLang | undefined =>
  langs[path.slice(path.lastIndexOf(".") + 1)];
