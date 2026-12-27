import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  type CodeLanguage,
  type CodeToken,
  codeTokenClasses,
  highlightCode,
} from "../../lib/highlight-code.js";
import {
  CodeBlockCopy,
  type CodeBlockCopyOwnProps,
  type CodeBlockCopyProps,
  CodeBlockFrame,
} from "./code-block-parts.js";
import type { CodeFrameOwnProps } from "./code-frame.js";
import { Tabs, TabsContent, TabsList, type TabsProps, TabsTrigger } from "./tabs.js";

// Not a client module: a server component draws it, and the highlighter stays on the server.

export { CodeBlockCopy, type CodeBlockCopyOwnProps, type CodeBlockCopyProps };

/** What a marked line says: that it matters, came, went, or is the one to look at. */
export type CodeBlockMarkTone = "neutral" | "added" | "removed" | "focus";

/** The words that a code block writes itself. */
export interface CodeBlockLabels {
  /** The button that copies. Default `"Copy code"`. */
  copy: string;
  /** Default `"Copied"`. */
  copied: string;
  /** Default `"Not copied"`. */
  notCopied: string;
  /** The button that wraps the lines. Default `"Wrap lines"`. */
  wrap: string;
  /** The button that shows the rest. Default `"Show all 84 lines"`. */
  showAll: (lines: number) => string;
  /** The same button once all lines show. Default `"Show less"`. */
  showLess: string;
  /** The name of the row of tabs. Default `"Files"`. */
  files: string;
  /** What a screen reader reads before marked lines. Default `"Added:"`, for one. */
  markStart: (tone: CodeBlockMarkTone) => string;
  /** And after them. Default `"End of added lines"`, for one. */
  markEnd: (tone: CodeBlockMarkTone) => string;
}

/** Colours code. It answers with the pieces of each line, or with anything that React can draw. */
export type CodeHighlighter = (
  code: string,
  language: CodeLanguage | (string & {}) | undefined,
) => CodeToken[][] | ReactNode;

/** How the lines are drawn. */
interface LineProps {
  /**
   * What it is written in: `"tsx"`, `"css"`, `"bash"`, `"json"` and others. Without it, or in one that
   * the highlighter doesn't know, the lines have no colours.
   */
  language?: CodeLanguage | (string & {}) | undefined;
  /** Numbers the lines. The numbers aren't copied. Default `false`. */
  lineNumbers?: boolean | undefined;
  /** The number of the first line. Default `1`. */
  startLine?: number | undefined;
  /** The lines to mark, by the numbers they have: `"3,7-9"`. */
  markLines?: string | undefined;
  /** What the mark says. `"focus"` greys out the other lines. Default `"neutral"`. */
  markTone?: CodeBlockMarkTone | undefined;
  /** Reads `+` and `-` at the start of a line as added and removed. Default `false`. */
  diff?: boolean | undefined;
  /**
   * Your own highlighter. It runs where the block is drawn: on the server in a server component. Default:
   * `highlightCode`, which knows ten languages.
   */
  highlight?: CodeHighlighter | undefined;
}

/** What Code Frame does with the lines. */
type FrameProps = Pick<
  CodeFrameOwnProps,
  | "maxLines"
  | "open"
  | "defaultOpen"
  | "onOpenChange"
  | "wrap"
  | "defaultWrap"
  | "onWrapChange"
  | "wrapToggle"
>;

interface SharedProps extends LineProps, FrameProps {
  /** The text: `sm` 12px, `md` 13px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words it writes itself. Those you leave out stay in English. */
  labels?: Partial<CodeBlockLabels> | undefined;
}

export interface CodeBlockFile
  extends Pick<LineProps, "language" | "startLine" | "markLines" | "markTone" | "diff"> {
  /** The file's name, which stands on its tab. */
  title: string;
  code: string;
  /** What `value` calls it. Default: its title. */
  value?: string | undefined;
}

const defaultLabels: CodeBlockLabels = {
  copy: "Copy code",
  copied: "Copied",
  notCopied: "Not copied",
  wrap: "Wrap lines",
  showAll: (lines) => `Show all ${lines} lines`,
  showLess: "Show less",
  files: "Files",
  markStart: (tone) =>
    ({ neutral: "Marked:", added: "Added:", removed: "Removed:", focus: "In focus:" })[tone],
  markEnd: (tone) =>
    ({
      neutral: "End of marked lines",
      added: "End of added lines",
      removed: "End of removed lines",
      focus: "End of lines in focus",
    })[tone],
};

const languageNames: Record<string, string> = {
  tsx: "TypeScript",
  ts: "TypeScript",
  typescript: "TypeScript",
  jsx: "JavaScript",
  js: "JavaScript",
  javascript: "JavaScript",
  json: "JSON",
  jsonc: "JSON",
  css: "CSS",
  html: "HTML",
  xml: "XML",
  svg: "SVG",
  bash: "shell",
  sh: "shell",
  shell: "shell",
  zsh: "shell",
  python: "Python",
  py: "Python",
  sql: "SQL",
  yaml: "YAML",
  yml: "YAML",
  markdown: "Markdown",
  md: "Markdown",
  diff: "changes",
  patch: "changes",
};

/** What a block without a title is called. */
const nameOf = (language: string | undefined) => {
  const name = language && (languageNames[language.toLowerCase()] ?? language);
  return name ? `Code, ${name}` : "Code";
};

/** Whether a line has a mark, from a text such as `"3,7-9"`. */
function reader(marks: string | undefined): (line: number) => boolean {
  const ranges = [...(marks ?? "").matchAll(/(\d+)(?:\s*-\s*(\d+))?/g)].map(([, from, to]) => {
    const ends = [Number(from), Number(to ?? from)];
    return [Math.min(...ends), Math.max(...ends)] as const;
  });
  return (line) => ranges.some(([from, to]) => line >= from && line <= to);
}

const isTokens = (drawn: CodeToken[][] | ReactNode): drawn is CodeToken[][] =>
  Array.isArray(drawn) && drawn.length > 0 && drawn.every(Array.isArray);

/** The line without its first character. */
function withoutFirst(line: CodeToken[]): CodeToken[] {
  const [first, ...others] = line;
  return first ? [{ ...first, text: first.text.slice(1) }, ...others] : line;
}

/** Colours a diff in the language of what was changed, and gives each line its mark. */
function readDiff(text: string, color: (code: string) => CodeToken[][] | ReactNode) {
  const lines = text.split("\n");
  const heads = lines.map(
    (line, i) =>
      line.startsWith("@@") ||
      (line.startsWith("--- ") && lines[i + 1]?.startsWith("+++ ")) ||
      (line.startsWith("+++ ") && lines[i - 1]?.startsWith("--- ")),
  );
  const signs = lines.map((line, i) => (heads[i] ? "" : (/^[+-]/.exec(line)?.[0] ?? "")));
  // A space in place of the sign, so that the highlighter reads what the file says.
  const drawn = color(
    lines.map((line, i) => (heads[i] ? "" : signs[i] ? ` ${line.slice(1)}` : line)).join("\n"),
  );
  if (!isTokens(drawn)) return { drawn, signs };
  return {
    signs,
    drawn: lines.map((line, i): CodeToken[] => {
      if (heads[i]) return [{ text: line, kind: "comment" }];
      const sign = signs[i];
      if (!sign) return drawn[i] ?? [];
      return [
        { text: sign, kind: sign === "+" ? "inserted" : "deleted" },
        ...withoutFirst(drawn[i] ?? []),
      ];
    }),
  };
}

const markClasses: Record<CodeBlockMarkTone, string> = {
  neutral: "border-primary bg-primary/10",
  added: "border-success bg-success/10",
  removed: "border-destructive bg-destructive/10",
  focus: "border-transparent forced-colors:border-[Highlight]",
};

const lineClasses = [
  // The empty ones too are a line high.
  "block min-h-[1lh] pe-(--glowyx-code-block-end) ps-(--glowyx-code-block-start) [--glowyx-code-block-indent:2ch] [--glowyx-code-block-start:1rem]",
  // A line that goes on below does so behind the place where its words began.
  "group-data-wrap/code-frame:-indent-[calc(var(--glowyx-code-block-gutter)+var(--glowyx-code-block-indent))] group-data-wrap/code-frame:ps-[calc(var(--glowyx-code-block-start)+var(--glowyx-code-block-gutter)+var(--glowyx-code-block-indent))]",
].join(" ");

const textSizes = { sm: "text-xs/5", md: "text-[0.8125rem]/5.5" };

/** How much of a line's own indent the lines below it keep: all of it would leave a phone no room. */
const MOST_INDENT = 12;

function indentOf(line: CodeToken[]): number {
  const text = line.map((token) => token.text).join("");
  const space = /^[ \t]*/.exec(text)?.[0].replaceAll("\t", "  ").length ?? 0;
  return Math.min(space, MOST_INDENT);
}

export interface CodeBlockContentOwnProps extends SharedProps {
  /** The text. A line break at its very end isn't shown as an empty line. */
  code: string;
  /** The name of the box while it scrolls. Default: from the language, `"Code, TypeScript"`. */
  label?: string | undefined;
  /** Shows a button in the corner that copies the code. Default `false`. */
  copy?: boolean | undefined;
}

export type CodeBlockContentProps = CodeBlockContentOwnProps &
  Omit<PartProps<"div">, keyof CodeBlockContentOwnProps | "children">;

/** Puts the buttons into the middle of a single line, and lets the end of each be brought out from under them. */
function cornerClasses(copy: boolean, wrapToggle: boolean, size: "sm" | "md") {
  if (copy && !wrapToggle) {
    return size === "sm"
      ? "[--glowyx-code-block-end:3rem] [&_[data-slot=code-frame-actions]]:end-2.5 [&_[data-slot=code-frame-actions]]:top-2.5"
      : "[--glowyx-code-block-end:3rem] [&_[data-slot=code-frame-actions]]:end-2.75 [&_[data-slot=code-frame-actions]]:top-2.75";
  }
  return cn(
    copy
      ? "[--glowyx-code-block-end:6rem]"
      : wrapToggle
        ? "[--glowyx-code-block-end:3.5rem]"
        : "[--glowyx-code-block-end:1rem]",
    size === "sm"
      ? "[&_[data-slot=code-frame-actions]]:top-1.5"
      : "[&_[data-slot=code-frame-actions]]:top-1.75",
  );
}

function Lines({
  code,
  language,
  lineNumbers = false,
  startLine = 1,
  markLines,
  markTone = "neutral",
  diff = false,
  highlight = highlightCode as CodeHighlighter,
  keepIndent,
  words,
}: LineProps & { code: string; keepIndent: boolean; words: CodeBlockLabels }) {
  const color = (text: string) => highlight(text, language);
  const { drawn, signs } = diff ? readDiff(code, color) : { drawn: color(code), signs: [] };
  if (!isTokens(drawn)) {
    return (
      <div data-slot="code-block-lines" className="pe-(--glowyx-code-block-end) ps-4">
        {drawn}
      </div>
    );
  }

  const isMarked = reader(markLines);
  const tones = drawn.map((_, i): CodeBlockMarkTone | undefined => {
    if (isMarked(startLine + i)) return markTone;
    return signs[i] ? (signs[i] === "+" ? "added" : "removed") : undefined;
  });
  const hasFocus = tones.includes("focus");
  const last = drawn.length - 1;
  const digits = Math.max(
    ...[startLine, startLine + last].map((line) => String(Math.trunc(line)).length),
  );
  const style = {
    "--glowyx-code-block-gutter": lineNumbers ? `calc(${digits}ch + 1.25rem)` : "0px",
  } as CSSProperties;

  return (
    <pre data-slot="code-block-lines" style={style}>
      <code data-slot="code-block-code" className="block">
        {drawn.map((tokens, i) => {
          const line = startLine + i;
          const tone = tones[i];
          const dimmed = hasFocus && tone !== "focus";
          const indent = keepIndent ? indentOf(tokens) : 0;
          return (
            <span
              key={line}
              data-slot="code-block-line"
              data-line={line}
              data-mark={tone}
              style={
                indent > 0
                  ? ({ "--glowyx-code-block-indent": `${indent + 2}ch` } as CSSProperties)
                  : undefined
              }
              className={cn(
                lineClasses,
                tone && [
                  "border-s-2 [--glowyx-code-block-start:0.875rem] [print-color-adjust:exact]",
                  markClasses[tone],
                ],
                dimmed && "text-muted-foreground",
              )}
            >
              {lineNumbers && (
                // By CSS and hidden: neither copied nor read before every line.
                <span
                  aria-hidden="true"
                  data-slot="code-block-number"
                  data-number={line}
                  className="inline-block w-(--glowyx-code-block-gutter) select-none pe-5 text-end indent-0 text-muted-foreground tabular-nums before:content-[attr(data-number)]"
                />
              )}
              {tone && tone !== tones[i - 1] && (
                <span data-slot="code-block-mark-label" className="sr-only select-none">
                  {`${words.markStart(tone)} `}
                </span>
              )}
              {tokens.map(({ text, kind }, place) => {
                const classes = dimmed ? "" : codeTokenClasses[kind];
                return classes ? (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a piece is known by its place alone
                  <span key={place} className={classes}>
                    {text}
                  </span>
                ) : (
                  text
                );
              })}
              {tone && tone !== tones[i + 1] && (
                <span data-slot="code-block-mark-label" className="sr-only select-none">
                  {` ${words.markEnd(tone)}`}
                </span>
              )}
              {/* In the line and not between two, where it would be a line of its own. */}
              {i < last && "\n"}
            </span>
          );
        })}
      </code>
    </pre>
  );
}

/** The lines, with their buttons in the corner or up in the header above them. */
const Content = forwardRef<HTMLDivElement, CodeBlockContentProps & { headed?: boolean }>(
  function Content(
    {
      code,
      language,
      lineNumbers,
      startLine,
      markLines,
      markTone,
      diff,
      highlight,
      size = "md",
      label = nameOf(language),
      copy = false,
      labels,
      wrapToggle = false,
      headed = false,
      className,
      ...props
    },
    ref,
  ) {
    const words = { ...defaultLabels, ...labels };
    const text = code.replace(/\r\n?/g, "\n").replace(/\n$/, "");
    const lines = text.split("\n").length;
    // Alone in the corner it is no higher than a line, so that it leaves a mark on the next one whole.
    const small = !headed && !wrapToggle;
    const mayWrap = Boolean(props.wrap || props.defaultWrap || wrapToggle);
    return (
      <CodeBlockFrame
        ref={ref}
        label={label}
        lines={lines}
        data-size={size}
        wrapToggle={wrapToggle}
        wrapLabel={words.wrap}
        showAll={words.showAll(lines)}
        showLessLabel={words.showLess}
        actions={
          copy && (
            <CodeBlockCopy
              code={code}
              size={small ? "xs" : "sm"}
              label={words.copy}
              copiedLabel={words.copied}
              errorLabel={words.notCopied}
            />
          )
        }
        className={cn(
          textSizes[size],
          "[tab-size:2]",
          // The lines have the padding in place of what is around them, so that a mark reaches both edges.
          "[&_[data-slot=code-frame-lines]]:px-0",
          headed
            ? "[--glowyx-code-block-end:1rem] [&_[data-slot=code-frame-actions]]:end-1 [&_[data-slot=code-frame-actions]]:-top-9"
            : cornerClasses(copy, wrapToggle, size),
          className,
        )}
        {...props}
      >
        <Lines
          {...{ language, lineNumbers, startLine, markLines, markTone, diff, highlight }}
          code={text}
          keepIndent={mayWrap}
          words={words}
        />
      </CodeBlockFrame>
    );
  },
);

/**
 * The lines of a code block: coloured, numbered and marked, in a box that scrolls. CodeBlock draws one by
 * itself. Take it for a block that you put together yourself.
 */
export const CodeBlockContent = forwardRef<HTMLDivElement, CodeBlockContentProps>(
  function CodeBlockContent(props, ref) {
    return <Content ref={ref} {...props} />;
  },
);

/** The room that a header leaves for the buttons of the lines below it. */
const headerRoom = (copy: boolean, wrapToggle: boolean) =>
  copy && wrapToggle ? "pe-20" : copy || wrapToggle ? "pe-11" : "";

export type CodeBlockHeaderProps = PartProps<"figcaption">;

/** The bar above the lines, for a file's name and what you put beside it. It is the block's caption. */
export const CodeBlockHeader = forwardRef<HTMLElement, CodeBlockHeaderProps>(
  function CodeBlockHeader(props, ref) {
    return usePart(
      "figcaption",
      "code-block-header",
      "flex min-h-10 min-w-0 items-center gap-2 border-border border-b py-1 pe-1 ps-4 text-muted-foreground text-sm [direction:ltr] [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
      props,
      ref,
    );
  },
);

type TabsDetails = Parameters<NonNullable<TabsProps["onValueChange"]>>[1];

interface FilesProps {
  /** The value of the file that shows. */
  value?: string | undefined;
  /** The value of the file that shows at the start. Default: the first one's. */
  defaultValue?: string | undefined;
  onValueChange?: ((value: string, details: TabsDetails) => void) | undefined;
}

export interface CodeBlockTabsOwnProps
  extends FilesProps,
    Omit<SharedProps, "language" | "startLine" | "markLines" | "markTone" | "diff"> {
  /** The files, each behind a tab with its title. */
  files: readonly CodeBlockFile[];
  /** Shows a button that copies the file. Default `false`. */
  copy?: boolean | undefined;
}

export type CodeBlockTabsProps = CodeBlockTabsOwnProps &
  Omit<TabsProps, keyof CodeBlockTabsOwnProps | "children" | "orientation">;

/**
 * Several files behind tabs. CodeBlock draws it when it has `files`. All of them stay in the page, so
 * each is found again where the reader left it.
 */
export const CodeBlockTabs = forwardRef<HTMLDivElement, CodeBlockTabsProps>(function CodeBlockTabs(
  {
    files,
    value,
    defaultValue,
    onValueChange,
    copy = false,
    className,
    // What is left goes to the lines, but for these of the element's own.
    size,
    labels,
    lineNumbers,
    highlight,
    maxLines,
    open,
    defaultOpen,
    onOpenChange,
    wrap,
    defaultWrap,
    onWrapChange,
    wrapToggle = false,
    ...props
  },
  ref,
) {
  const shared = { size, labels, lineNumbers, highlight, maxLines, copy, wrapToggle };
  const states = { open, defaultOpen, onOpenChange, wrap, defaultWrap, onWrapChange };
  const nameOfFile = (file: CodeBlockFile) => file.value ?? file.title;
  const first = files[0];
  return (
    <Tabs
      ref={ref}
      value={value}
      defaultValue={defaultValue ?? (first && nameOfFile(first))}
      onValueChange={onValueChange as TabsProps["onValueChange"]}
      className={cn("gap-0", className as string | undefined)}
      {...props}
    >
      <div
        data-slot="code-block-tabs-bar"
        className={cn(
          "flex min-w-0 border-border border-b ps-1 [direction:ltr]",
          headerRoom(copy, wrapToggle),
        )}
      >
        <TabsList
          aria-label={labels?.files ?? defaultLabels.files}
          className="-mb-px gap-0 rounded-none bg-transparent p-0 forced-colors:border-0 forced-colors:p-0"
        >
          {files.map((file) => (
            <TabsTrigger
              key={nameOfFile(file)}
              value={nameOfFile(file)}
              className="h-10 rounded-none px-3 font-mono font-normal text-[0.8125rem] after:inset-x-3 after:bottom-0 focus-visible:ring-inset data-active:bg-transparent data-active:shadow-none"
            >
              {file.title}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {files.map(({ title, value: name = title, ...file }) => (
        <TabsContent
          key={name}
          value={name}
          keepMounted
          // The button in it can be reached already.
          {...(copy && { tabIndex: -1 })}
          className="focus-visible:ring-inset"
        >
          <Content {...file} {...shared} {...states} label={title} headed />
        </TabsContent>
      ))}
    </Tabs>
  );
});

export interface CodeBlockOwnProps extends SharedProps, FilesProps {
  /** The text. Copying gives just this. */
  code?: string | undefined;
  /** The file's name, or another title. It stands above the lines and names the block. */
  title?: string | undefined;
  /** Several files behind tabs, in place of `code`. */
  files?: readonly CodeBlockFile[] | undefined;
  /** Shows a button that copies the code. Default `true`. */
  copy?: boolean | undefined;
  /** What is around it: a bordered card, a grey panel or nothing. Default `"card"`. */
  surface?: "card" | "muted" | "plain" | undefined;
  /** What the block is called. Default: its title, or from its language: `"Code, TypeScript"`. */
  label?: string | undefined;
  /** Your own arrangement of the parts, in place of `code` and `files`. */
  children?: ReactNode | undefined;
}

export type CodeBlockProps = CodeBlockOwnProps &
  Omit<PartProps<"figure">, keyof CodeBlockOwnProps | "aria-label">;

const surfaceClasses = {
  card: "overflow-hidden rounded-(--glowyx-code-block-radius,--theme(--radius-xl)) border border-border bg-card text-card-foreground [--glowyx-code-frame-background:var(--card)]",
  muted:
    "overflow-hidden rounded-(--glowyx-code-block-radius,--theme(--radius-xl)) bg-muted text-foreground [--glowyx-code-frame-background:var(--muted)] forced-colors:border",
  plain: "",
};

/**
 * Shows code with colours, line numbers, marked lines and a button that copies it. A server draws all of
 * it: only what scrolls, folds and copies runs in the browser.
 */
export const CodeBlock = forwardRef<HTMLElement, CodeBlockProps>(function CodeBlock(
  {
    code = "",
    language,
    title,
    files,
    value,
    defaultValue,
    onValueChange,
    lineNumbers,
    startLine,
    markLines,
    markTone,
    diff,
    highlight,
    size = "md",
    surface = "card",
    copy = true,
    maxLines,
    open,
    defaultOpen,
    onOpenChange,
    wrap,
    defaultWrap,
    onWrapChange,
    wrapToggle = false,
    labels,
    label: ownLabel,
    children,
    ...props
  },
  ref,
): ReactElement {
  const label = ownLabel ?? title ?? nameOf(files ? undefined : language);
  const shared = {
    ...{ lineNumbers, highlight, size, copy, labels, wrapToggle, maxLines },
    ...{ open, defaultOpen, onOpenChange, wrap, defaultWrap, onWrapChange },
  };
  let content = children;
  if (content === undefined && files) {
    content = <CodeBlockTabs {...shared} {...{ files, value, defaultValue, onValueChange }} />;
  } else if (content === undefined) {
    content = (
      <>
        {title !== undefined && (
          <CodeBlockHeader className={headerRoom(copy, wrapToggle)}>
            <span
              data-slot="code-block-title"
              className="min-w-0 wrap-anywhere font-mono text-[0.8125rem]"
            >
              {title}
            </span>
          </CodeBlockHeader>
        )}
        <Content
          {...shared}
          {...{ code, language, startLine, markLines, markTone, diff, label }}
          headed={title !== undefined}
        />
      </>
    );
  }
  return usePart(
    "figure",
    "code-block",
    // The browser's own room goes, and that of a Prose around it stays.
    cn("[:where(&)]:m-0 min-w-0", surfaceClasses[surface]),
    { ...props, children: content },
    ref as ForwardedRef<HTMLElement>,
    { "aria-label": label, "data-surface": surface, "data-size": size },
  );
});
