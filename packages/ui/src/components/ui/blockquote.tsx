import { cn } from "cn";
import {
  Children,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type JSX,
  type ReactNode,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { textClasses } from "../../lib/type-classes.js";

export interface BlockquoteOwnProps {
  /**
   * What sets it apart: a line at its start, a large quotation mark, a card, or, for an `epigraph` before a
   * chapter, a narrow column at the end side. Default `"line"`.
   */
  variant?: "line" | "marks" | "card" | "epigraph" | undefined;
  /** The size of the words. An epigraph's are a step smaller. Default `"md"`. */
  size?: "md" | "lg" | undefined;
  /** `center` is for a quotation of up to three lines. Default `"start"`. */
  align?: "start" | "center" | undefined;
}

export type BlockquoteProps = BlockquoteOwnProps & PartProps<"figure">;

const sizes = {
  md: textClasses({ size: "body-lg", wrap: "pretty" }),
  // The size of a title with the lines of a text: it may be several of them.
  lg: cn(
    textClasses({ size: "title-lg", weight: "normal", wrap: "pretty" }),
    "leading-[calc(1.45+var(--glowyx-text-leading-extra,0))]",
  ),
} as const;

const epigraphSizes = {
  md: textClasses({ size: "body", wrap: "pretty" }),
  lg: textClasses({ size: "body-lg", wrap: "pretty" }),
} as const;

// The two lines are borders, which printers and forced colours keep.
const looks = {
  line: {
    start:
      "ps-5 before:absolute before:inset-y-0.5 before:start-0 before:rounded-full before:border-(color:--glowyx-blockquote-fill,--theme(--color-primary))/60 before:border-s-(length:--glowyx-blockquote-line,3px)",
    center:
      "pt-6 before:absolute before:inset-x-0 before:top-0 before:mx-auto before:w-12 before:rounded-full before:border-(color:--glowyx-blockquote-fill,--theme(--color-primary))/60 before:border-t-(length:--glowyx-blockquote-line,3px)",
  },
  // Beside the words from 28rem on, and above them where there is less: a percentage is one of the width
  // around it, so the brackets are a large number on one side of 28rem and a negative one on the other.
  marks: {
    start:
      "ps-[clamp(0rem,calc((100%-28rem)*999),3.5rem)] pt-[clamp(0rem,calc((28rem-100%)*999),2.5rem)]",
    center: "pt-11",
  },
  card: {
    start:
      "rounded-(--glowyx-blockquote-radius,--theme(--radius-xl)) border border-border bg-card p-(--glowyx-blockquote-pad,--spacing(6)) text-card-foreground shadow-foreground/6 shadow-xs",
    center:
      "rounded-(--glowyx-blockquote-radius,--theme(--radius-xl)) border border-border bg-card p-(--glowyx-blockquote-pad,--spacing(6)) text-card-foreground shadow-foreground/6 shadow-xs",
  },
  epigraph: {
    start: "ms-auto w-fit max-w-[min(100%,24rem)]",
    center: "mx-auto w-fit max-w-[min(100%,24rem)]",
  },
} as const;

/** The room between the paragraphs of a quotation, also where the page gives them margins of their own. */
const paragraphs = "[&>p+p]:mt-[0.8em] [&>p]:my-0";

/** The parts and words in what was passed as children. */
const partsIn = (node: ReactNode): ReactNode[] =>
  Children.toArray(node).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? partsIn(child.props.children)
      : [child],
  );

const isA = (node: ReactNode, part: unknown) => isValidElement(node) && node.type === part;

/**
 * What somebody else said or wrote. With a BlockquoteSource it is a figure that the source names. With words
 * alone, it is the blockquote itself.
 */
export const Blockquote = forwardRef<HTMLElement, BlockquoteProps>(function Blockquote(
  { variant = "line", size = "md", align = "start", children, ...props },
  ref,
) {
  const parts = partsIn(children);
  const hasText = parts.some((part) => isA(part, BlockquoteText));
  const hasSource = parts.some((part) => isA(part, BlockquoteSource));
  // A component of the page's own beside the text is taken for its source.
  const isFigure = hasSource || (hasText && !parts.every((part) => isA(part, BlockquoteText)));

  let content = children;
  if (hasSource && !hasText) {
    // The source mustn't stand in the blockquote, and the words must.
    const all = Children.toArray(children);
    content = (
      <>
        <BlockquoteText>{all.filter((part) => !isA(part, BlockquoteSource))}</BlockquoteText>
        {all.filter((part) => isA(part, BlockquoteSource))}
      </>
    );
  }

  return usePart(
    (isFigure ? "figure" : hasText ? "div" : "blockquote") as "figure" &
      keyof JSX.IntrinsicElements,
    "blockquote",
    cn(
      "group/blockquote not-prose wrap-break-word relative min-w-0 text-foreground",
      (variant === "epigraph" ? epigraphSizes : sizes)[size],
      looks[variant][align],
      align === "center" && "text-balance text-center",
      variant === "epigraph" && "[font-style:var(--glowyx-text-slant,italic)]",
      !hasText && !hasSource && paragraphs,
    ),
    {
      ...props,
      children:
        variant === "marks" ? (
          <>
            <svg
              data-slot="blockquote-mark"
              aria-hidden="true"
              viewBox="0 0 40 30"
              className={cn(
                "pointer-events-none absolute top-0.5 h-7.5 w-10 fill-current text-[color-mix(in_oklab,var(--glowyx-blockquote-fill,var(--glow-1,var(--primary)))_30%,transparent)] rtl:-scale-x-100 forced-colors:text-[CanvasText]",
                align === "center" ? "inset-x-0 mx-auto" : "start-0",
              )}
            >
              <path d="M9 30a9 9 0 0 1-9-9C0 10.5 6 3 15.5 0L17 3.4C11.5 5.6 8.6 8.6 8 12.1A9 9 0 1 1 9 30zM31 30a9 9 0 0 1-9-9C22 10.5 28 3 37.5 0L39 3.4C33.5 5.6 30.6 8.6 30 12.1A9 9 0 1 1 31 30z" />
            </svg>
            {content}
          </>
        ) : (
          content
        ),
    },
    ref,
    { "data-variant": variant, "data-size": size, "data-align": align },
  );
});

export interface BlockquoteTextOwnProps {
  /** Sets quotation marks around the words, those of the language that `lang` names. Default `false`. */
  quoteMarks?: boolean | undefined;
}

export type BlockquoteTextProps = BlockquoteTextOwnProps & PartProps<"blockquote">;

// Each paragraph opens with a mark, and only the last one closes: `no-close-quote` counts without drawing.
// French has a thin space inside its marks, which browsers leave out. As a margin no line can break at it.
const marks = cn(
  "[quotes:auto]",
  "[&:not(:has(>p))]:after:content-[close-quote] [&:not(:has(>p))]:before:content-[open-quote]",
  "[&>p:last-of-type]:after:content-[close-quote] [&>p:not(:last-of-type)]:after:content-[no-close-quote] [&>p]:before:content-[open-quote]",
  "[&:lang(fr):not(:has(>p))]:after:ms-[0.2em] [&:lang(fr):not(:has(>p))]:before:me-[0.2em] [&:lang(fr)>p]:after:ms-[0.2em] [&:lang(fr)>p]:before:me-[0.2em]",
);

/** The words that are quoted, and nothing else. `cite` is the address they come from, which nobody sees. */
export const BlockquoteText = forwardRef<HTMLElement, BlockquoteTextProps>(function BlockquoteText(
  { quoteMarks = false, children, ...props },
  ref,
) {
  return usePart(
    "blockquote",
    "blockquote-text",
    cn("wrap-break-word min-w-0", !quoteMarks && paragraphs),
    {
      ...props,
      // Browsers take the marks from the language around the element that has them: so not from this one.
      children: quoteMarks ? (
        <div data-slot="blockquote-words" className={cn(paragraphs, marks)}>
          {children}
        </div>
      ) : (
        children
      ),
    },
    ref,
  );
});

export interface BlockquoteSourceOwnProps {
  /** Stands before the name instead of the dash, usually an Avatar. */
  picture?: ReactNode | undefined;
}

export type BlockquoteSourceProps = BlockquoteSourceOwnProps & PartProps<"figcaption">;

/** Who said it and where. The name of a work goes in a `cite`, and a link here is one that people see. */
export const BlockquoteSource = forwardRef<HTMLElement, BlockquoteSourceProps>(
  function BlockquoteSource({ picture, children, ...props }, ref) {
    const hasPicture = picture != null && picture !== false;
    return usePart(
      "figcaption",
      "blockquote-source",
      cn(
        "wrap-break-word mt-3 min-w-0 not-italic [&_cite]:[font-style:var(--glowyx-text-slant,italic)]",
        textClasses({ size: "body-sm", tone: "muted" }),
        hasPicture
          ? "mt-4 flex items-center gap-3 group-data-[align=center]/blockquote:justify-center"
          : "before:me-[0.6em] before:inline-block before:w-[1.25em] before:border-current before:border-t before:align-[0.3em]",
        "group-data-[variant=epigraph]/blockquote:group-data-[align=start]/blockquote:justify-end group-data-[variant=epigraph]/blockquote:group-data-[align=start]/blockquote:text-end",
      ),
      {
        ...props,
        children: hasPicture ? (
          <>
            {picture}
            <span data-slot="blockquote-name" className="min-w-0">
              {children}
            </span>
          </>
        ) : (
          children
        ),
      },
      ref,
    );
  },
);

export type InlineQuoteProps = PartProps<"q">;

/**
 * A few quoted words inside a sentence, with the marks of that sentence's language, also when `lang` says that
 * the words are in another.
 */
export const InlineQuote = forwardRef<HTMLElement, InlineQuoteProps>(function InlineQuote(
  { lang, children, ...props },
  ref,
) {
  return usePart(
    "q",
    "inline-quote",
    "[quotes:auto] before:content-[open-quote] after:content-[close-quote] [:lang(fr)>&]:after:ms-[0.2em] [:lang(fr)>&]:before:me-[0.2em]",
    {
      ...props,
      // Safari takes the marks from the language of the q itself, so that is said inside of it.
      children: lang ? (
        <span data-slot="inline-quote-words" lang={lang}>
          {children}
        </span>
      ) : (
        children
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});
