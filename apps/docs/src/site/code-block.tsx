import { CodeBox } from "./code/code-box";
import { type CodeLang, colorCode } from "./code/color";
import { htmlOf } from "./code/runs";

export type { CodeLang };

interface CodeBlockProps {
  code: string;
  lang: CodeLang;
  /** A file name shown above the code. */
  title?: string;
  /** Breaks long lines at every width: for a type, which nobody copies line by line. */
  wrap?: boolean;
}

/**
 * Highlighted code, coloured from the theme, with a Copy button. Highlighting happens at build time and
 * the code stands in the page's HTML: a whole file is a `LateCode`.
 */
export async function CodeBlock({ code, lang, title, wrap }: CodeBlockProps) {
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      {title ? (
        <figcaption className="wrap-anywhere font-medium font-mono text-code text-muted-foreground">
          {title}
        </figcaption>
      ) : null}
      <CodeBox
        html={htmlOf(await colorCode(code, lang))}
        {...(wrap && { className: "[&_pre]:whitespace-pre-wrap [&_pre]:wrap-anywhere" })}
      />
    </figure>
  );
}
