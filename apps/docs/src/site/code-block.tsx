interface CodeBlockProps {
  code: string;
  /** Names the language for assistive tech and, later, highlighting. */
  language?: string;
}

/** A block of code that scrolls sideways when a line is long. */
export function CodeBlock({ code, language }: CodeBlockProps) {
  return (
    <pre
      // Scrollable regions must be reachable by keyboard.
      // biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll long lines
      tabIndex={0}
      data-language={language}
      className="overflow-x-auto rounded-lg border border-border bg-muted px-4 py-3 font-mono text-[0.8125rem] leading-relaxed outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <code>{code}</code>
    </pre>
  );
}
