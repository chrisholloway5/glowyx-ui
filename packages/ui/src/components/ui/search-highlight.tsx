import { cn } from "cn";
import { Fragment, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type FindTextOptions, findText } from "../../lib/find-text.js";
import { type TextChildren, textOf } from "../../lib/text-pieces.js";

type Tone = "sun" | "brand" | "success" | "error";
type Variant = "fill" | "underline" | "bold";

/**
 * Whole classes for each look. A fill brings the page's text colour, on which it keeps 4.5:1 in both modes
 * also where the text around it is muted; dark mode takes more of the colour, or nobody would see it.
 * Yellow is too light for a line on white, so there it is an amber.
 */
const markClasses: Record<Variant, Record<Tone, string>> = {
  fill: {
    sun: "bg-[color-mix(in_oklab,var(--glowyx-search-highlight-fill,var(--glow-3,oklch(0.87_0.16_95)))_calc(55%_-_15%_*_var(--glow-dark,0)),transparent)]",
    brand:
      "bg-[color-mix(in_oklab,--theme(--color-primary)_calc(18%_+_22%_*_var(--glow-dark,0)),transparent)]",
    success:
      "bg-[color-mix(in_oklab,--theme(--color-success)_calc(20%_+_15%_*_var(--glow-dark,0)),transparent)]",
    error:
      "bg-[color-mix(in_oklab,--theme(--color-destructive)_calc(16%_+_24%_*_var(--glow-dark,0)),transparent)]",
  },
  underline: {
    sun: "decoration-[color-mix(in_oklab,var(--glowyx-search-highlight-fill,--theme(--color-warning))_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))]",
    brand: "decoration-primary",
    success: "decoration-success",
    error: "decoration-destructive",
  },
  bold: {
    sun: "text-foreground",
    brand: "text-primary",
    success: "text-success",
    error: "text-destructive",
  },
};

const variantClasses: Record<Variant, string> = {
  // No room at the sides: letters must not move when a mark comes. Each line of a long one has round corners.
  fill: "box-decoration-clone rounded-(--glowyx-search-highlight-radius,2px) text-foreground [print-color-adjust:exact] forced-colors:bg-[Mark] forced-colors:text-[MarkText]",
  underline:
    "bg-transparent text-inherit underline decoration-(length:--glowyx-search-highlight-line,2px) underline-offset-[0.2em]",
  bold: "bg-transparent font-bold",
};

export interface MarkOwnProps {
  /** The colour. Default `"sun"`, a pale yellow. */
  tone?: Tone | undefined;
  /**
   * `fill` lies behind the letters and moves none of them; `underline` and `bold` can also be told
   * without colour. Default `"fill"`.
   */
  variant?: Variant | undefined;
}

export type MarkProps = MarkOwnProps & PartProps<"mark">;

/** Marked words, as with a felt pen. */
export const Mark = forwardRef<HTMLElement, MarkProps>(function Mark(
  { tone = "sun", variant = "fill", ...props },
  ref,
) {
  return usePart(
    "mark",
    "mark",
    cn(variantClasses[variant], markClasses[variant][tone]),
    props,
    ref,
    { "data-tone": tone, "data-variant": variant },
  );
});

/** A place in the text, as `text.slice(start, end)`. */
export interface SearchHighlightRange {
  start: number;
  end: number;
}

export interface SearchHighlightOwnProps
  extends MarkOwnProps,
    Pick<FindTextOptions, "locale" | "wholeWords" | "matchCase" | "matchAccents"> {
  /** The text to search in. It is shown as it is: tags in it are letters like all others. */
  children?: TextChildren | undefined;
  /**
   * What somebody searched for. Each word of a string counts for itself; each string of a list is one
   * phrase. Empty, the text has no marks.
   */
  query?: string | readonly string[] | undefined;
  /** The places to mark, when a server has found them already. `query` is then left aside. */
  ranges?: readonly SearchHighlightRange[] | undefined;
  /**
   * Shows only about so many characters around the first mark, with dots where text is left out. Without
   * a mark it is the start of the text. Default: all of it.
   */
  excerpt?: number | undefined;
}

export type SearchHighlightProps = SearchHighlightOwnProps &
  Omit<PartProps<"span">, keyof SearchHighlightOwnProps>;

/** Places from elsewhere, in order, inside the text and joined where they overlap. */
function tidy(ranges: readonly SearchHighlightRange[], length: number): SearchHighlightRange[] {
  const inside = ranges
    .map(({ start, end }) => ({
      start: Math.max(0, Math.floor(start)),
      end: Math.min(length, Math.floor(end)),
    }))
    .filter(({ start, end }) => end > start)
    .sort((a, b) => a.start - b.start);
  const joined: SearchHighlightRange[] = [];
  for (const range of inside) {
    const last = joined.at(-1);
    if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
    else joined.push(range);
  }
  return joined;
}

/** The nearest place at or before `at` that cuts no emoji and no letter from its accent. */
function wholeSign(text: string, at: number): number {
  if (at <= 0 || at >= text.length) return Math.min(Math.max(at, 0), text.length);
  // Firefox before 125 has none. There only halves of a character are kept together.
  if (typeof Intl.Segmenter !== "function")
    return at - Number(/[\udc00-\udfff]/.test(text.charAt(at)));
  // A window is enough: no sign is longer, and a whole book would take its time.
  const from = Math.max(0, at - 64);
  const signs = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
    text.slice(from, at + 64),
  );
  return from + (signs.containing(at - from)?.index ?? at - from);
}

/** How far a cut may move to fall between words. Longer words, and scripts without spaces, are cut. */
const FAR = 24;

/** The part of the text to show: about `size` characters, most of them after the first mark. */
function cutOut(text: string, first: SearchHighlightRange | undefined, size: number) {
  const room = Math.max(1, Math.floor(size));
  if (!(text.length > room)) return { from: 0, to: text.length };
  const mark = first ?? { start: 0, end: 0 };
  const spare = Math.max(0, room - (mark.end - mark.start));
  let from = Math.max(0, mark.start - Math.floor(spare / 3));
  const to = Math.min(text.length, Math.max(from + room, mark.end));
  // Near the end of the text there is more room before the mark.
  from = Math.max(0, Math.min(from, to - room));

  let start = from;
  if (from > 0 && /\S/.test(text.charAt(from - 1))) {
    const space = text.slice(from, Math.min(mark.start, from + FAR)).search(/\s/);
    start = space >= 0 ? from + space : wholeSign(text, from);
  }
  let end = to;
  if (to < text.length && /\S/.test(text.charAt(to))) {
    const back = Math.max(mark.end, to - FAR, start + 1);
    const space = text.slice(back, to).search(/\s\S*$/);
    end = space >= 0 ? back + space : Math.max(mark.end, wholeSign(text, to));
  }
  while (start < mark.start && /\s/.test(text.charAt(start))) start += 1;
  while (end > mark.end && end > start && /\s/.test(text.charAt(end - 1))) end -= 1;
  return { from: start, to: end };
}

/**
 * A text with the words marked that somebody searched for: in any case, with accents or without. It has
 * no state, so a server can draw it, and never reads the text as HTML.
 */
export const SearchHighlight = forwardRef<HTMLElement, SearchHighlightProps>(
  function SearchHighlight(
    {
      children,
      query = "",
      ranges,
      excerpt,
      locale,
      wholeWords,
      matchCase,
      matchAccents,
      tone,
      variant,
      ...props
    },
    ref,
  ) {
    const text = textOf(children);
    const places = ranges
      ? tidy(ranges, text.length)
      : findText(text, query, { locale, wholeWords, matchCase, matchAccents });
    const { from, to } =
      excerpt === undefined ? { from: 0, to: text.length } : cutOut(text, places[0], excerpt);
    const shown = places.filter(({ start, end }) => start < to && end > from);

    let at = from;
    const pieces = shown.map(({ start, end }) => {
      const before = text.slice(at, start);
      at = Math.min(end, to);
      return (
        <Fragment key={start}>
          {before}
          <Mark tone={tone} variant={variant}>
            {text.slice(start, at)}
          </Mark>
        </Fragment>
      );
    });
    const dots = { before: from > 0 ? "…" : "", after: to < text.length ? "…" : "" };

    return usePart(
      "span",
      "search-highlight",
      "wrap-break-word",
      {
        ...props,
        // One string where nothing is marked, so that the page has one text and not three.
        children:
          pieces.length === 0 ? (
            `${dots.before}${text.slice(at, to)}${dots.after}`
          ) : (
            // A page translator puts elements of its own in place of text, and React then throws when it
            // takes one away. So other marks come in an element that is new as a whole.
            <span
              key={`${shown.map(({ start, end }) => `${start}-${end}`)} ${from}-${to} ${text}`}
              data-slot="search-highlight-text"
            >
              {dots.before}
              {pieces}
              {`${text.slice(at, to)}${dots.after}`}
            </span>
          ),
      },
      ref,
    );
  },
);
