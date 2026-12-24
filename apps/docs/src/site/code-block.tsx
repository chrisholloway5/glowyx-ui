import { CodeBox } from "./code-box";
import { type CodeLang, highlight } from "./highlighter";

/** Highlighted code, coloured from the theme, with a Copy button. For a file, see `CodeFile`. */
export async function CodeBlock({ code, lang, title }: CodeBlockProps) {
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      {title ? (
        <figcaption className="font-medium font-mono text-code text-muted-foreground">
          {title}
        </figcaption>
      ) : null}
      <CodeBox html={await highlight(code, lang)} />
    </figure>
  );
}

interface CodeBlockProps {
  code: string;
  lang: CodeLang;
  /** A file name shown above the code. */
  title?: string;
}
