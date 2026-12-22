import {
  createCssVariablesTheme,
  createHighlighter,
  createJavaScriptRegexEngine,
  type Highlighter,
} from "shiki";
import { codeColorVars } from "./code-colors";
import { CopyButton } from "./copy-button";

export type CodeLang = "tsx" | "bash" | "css" | "json" | "html";

const theme = createCssVariablesTheme({ name: "glowyx" });
let highlighter: Promise<Highlighter> | undefined;

function getHighlighter(): Promise<Highlighter> {
  highlighter ??= createHighlighter({
    themes: [theme],
    langs: ["tsx", "bash", "css", "json", "html"],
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
  const html = (await getHighlighter()).codeToHtml(source, { lang, theme: "glowyx" });
  return (
    <figure className="flex min-w-0 flex-col gap-2" style={codeColorVars}>
      {title ? (
        <figcaption className="font-medium font-mono text-[0.8125rem] text-muted-foreground">
          {title}
        </figcaption>
      ) : null}
      <div className="relative">
        <div
          className="font-mono text-[0.8125rem] leading-relaxed [&_pre:focus-visible]:ring-[3px] [&_pre:focus-visible]:ring-ring/50 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-border [&_pre]:py-3 [&_pre]:pr-14 [&_pre]:pl-4 [&_pre]:outline-hidden"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: shiki escapes the code; the source is this repo's own files
          dangerouslySetInnerHTML={{ __html: html }}
        />
        <CopyButton code={source} />
      </div>
    </figure>
  );
}
