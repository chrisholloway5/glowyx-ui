import { CodeBox } from "./code/code-box";
import { type CodeLang, colorCode } from "./code/color";
import { htmlOf } from "./code/runs";

export type { CodeLang };

interface CodeBlockProps {
  code: string;
  lang: CodeLang;
  /** A file name shown above the code. */
  title?: string;
}

/**
 * Highlighted code, coloured from the theme, with a Copy button. Highlighting happens at build time and
 * the code stands in the page's HTML: a whole file is a `LateCode`.
 */
export async function CodeBlock({ code, lang, title }: CodeBlockProps) {
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      {title ? (
        <figcaption className="wrap-anywhere font-medium font-mono text-code text-muted-foreground">
          {title}
        </figcaption>
      ) : null}
      <CodeBox
        html={htmlOf(await colorCode(code, lang))}
        // On a phone the few lines wrap, so that nothing is hidden at their ends.
        className="max-sm:[&_pre]:whitespace-pre-wrap max-sm:[&_pre]:wrap-anywhere"
      />
    </figure>
  );
}
