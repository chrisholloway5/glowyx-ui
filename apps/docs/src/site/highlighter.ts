import {
  createCssVariablesTheme,
  createHighlighter,
  createJavaScriptRegexEngine,
  type Highlighter,
} from "shiki";
import { codeClasses } from "./code-colors";

export type CodeLang = "tsx" | "ts" | "bash" | "css" | "json" | "html";

const theme = createCssVariablesTheme({ name: "glowyx" });
let highlighter: Promise<Highlighter> | undefined;

function getHighlighter(): Promise<Highlighter> {
  highlighter ??= createHighlighter({
    themes: [theme],
    langs: ["tsx", "ts", "bash", "css", "json", "html"],
    engine: createJavaScriptRegexEngine(),
  });
  return highlighter;
}

const escapeHtml = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/**
 * Code as HTML, in as few bytes as it takes: words of one colour that follow each other share a
 * span, and those in the colour of the text have none. Highlighting happens at build time.
 */
export async function highlight(code: string, lang: CodeLang): Promise<string> {
  const { tokens } = (await getHighlighter()).codeToTokens(code.trimEnd(), {
    lang,
    theme: "glowyx",
    // Without a limit: on a busy machine a line that took too long would lose its colours.
    tokenizeTimeLimit: 0,
  });
  const lines = tokens.map((line) => {
    const parts: { name: string; text: string }[] = [];
    for (const { color = "", content } of line) {
      const name = codeClasses[/--shiki-([\w-]+)/.exec(color)?.[1] ?? ""] ?? "";
      const last = parts.at(-1);
      // A space has no colour, so it goes with what stands before it.
      if (last && (last.name === name || !content.trim())) last.text += content;
      else parts.push({ name, text: content });
    }
    return parts
      .map(({ name, text }) =>
        name && text.trim() ? `<span class="${name}">${escapeHtml(text)}</span>` : escapeHtml(text),
      )
      .join("");
  });
  // It takes the focus, so that the arrow keys can scroll it.
  return `<pre tabindex="0"><code>${lines.join("\n")}</code></pre>`;
}
