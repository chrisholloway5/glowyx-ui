import {
  createCssVariablesTheme,
  createHighlighter,
  createJavaScriptRegexEngine,
  type Highlighter,
} from "shiki";
import { codeColorVars } from "./code-colors";
import { CopyButton } from "./copy-button";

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

interface CodeBlockProps {
  code: string;
  lang: CodeLang;
  /** A file name shown above the code. */
  title?: string;
}

/** Highlighted code, coloured from the theme, with a Copy button. Highlighting happens at build time. */
export async function CodeBlock({ code, lang, title }: CodeBlockProps) {
  const source = code.trimEnd();
  const html = (await getHighlighter()).codeToHtml(source, {
    lang,
    theme: "glowyx",
    // Without a limit: on a busy machine a line that took too long would lose its colours.
    tokenizeTimeLimit: 0,
  });
  return (
    <figure className="flex min-w-0 flex-col gap-2" style={codeColorVars}>
      {title ? (
        <figcaption className="font-medium font-mono text-code text-muted-foreground">
          {title}
        </figcaption>
      ) : null}
      {/* The strip for the Copy button is outside the part that scrolls, so no code runs under it. */}
      <div className="relative rounded-lg border border-border bg-(--shiki-background) pe-11 has-[pre:focus-visible]:ring-[3px] has-[pre:focus-visible]:ring-ring">
        <div
          className="font-mono text-code leading-relaxed [&_pre:focus-visible]:outline-hidden [&_pre]:overflow-x-auto [&_pre]:rounded-s-lg [&_pre]:py-3 [&_pre]:ps-4"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: shiki escapes the code; the source is this repo's own files
          dangerouslySetInnerHTML={{ __html: html }}
        />
        <CopyButton code={source} />
      </div>
    </figure>
  );
}
