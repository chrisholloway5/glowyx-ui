"use client";

import { cn } from "cn";
import {
  createContext,
  Fragment,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useContext,
  useMemo,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { cardClasses } from "../../lib/card-classes.js";
import { formatDate } from "../../lib/date-format.js";
import type { PlainDate } from "../../lib/date-utils.js";
import { safeUrl } from "../../lib/safe-url.js";
import { textClasses } from "../../lib/type-classes.js";
import { Badge, type BadgeProps } from "./badge.js";
import { BlockquoteText } from "./blockquote.js";
import { Link } from "./link.js";
import { PersonMedia } from "./person-parts.js";
import { Mark } from "./search-highlight.js";
import { ShowMore } from "./show-more.js";

/** Who said it. */
export interface TestimonialSpeaker {
  name: string;
  /** "Head chef". */
  role?: string | undefined;
  company?: string | undefined;
  /** The address of a photo, or an element that fills the box, such as a `SamplePortrait`. */
  picture?: string | ReactElement | undefined;
}

/** What a customer said about you. */
export interface Testimonial {
  id: string;
  /** Their own words, without quotation marks. An empty line begins a new paragraph. */
  text: string;
  /** A passage of `text` that is marked. It has to be in it word for word. */
  highlight?: string | undefined;
  person: TestimonialSpeaker;
  /** Where the original can be read. */
  source?: { label: string; href: string } | undefined;
  /** When it was said: "2026-03", or "2026-03-14". */
  date?: string | undefined;
  /** The language of the text, where it isn't that of the page: "de". */
  lang?: string | undefined;
  /** What a reader ought to know about the two of you: "Was given a year for free". */
  disclosure?: string | undefined;
  /** Nobody has said this yet. The word Sample stands beside it until you delete this line. */
  sample?: boolean | undefined;
}

type Align = "start" | "center";
type Size = "sm" | "md" | "lg";
type Marks = "none" | "language";

/** The words that these parts write themselves. */
export interface TestimonialLabels {
  /** Beside a quote that nobody has said. Default "Sample". */
  sample: string;
  /** The button under a cut text. Default "Read more". */
  more: string;
  /** The same button when all of it shows. Default "Show less". */
  less: string;
  /** What only screen readers add to that button. Default "of the quote by Ines Farrow". */
  quoteBy: (name: string) => string;
  /** Between the role and the company. Default ", ". */
  separator: string;
}

const englishLabels: TestimonialLabels = {
  sample: "Sample",
  more: "Read more",
  less: "Show less",
  quoteBy: (name) => `of the quote by ${name}`,
  separator: ", ",
};

interface Figure {
  quote?: Testimonial | undefined;
  align: Align;
  size: Size;
  marks: Marks;
  maxLines?: number | undefined;
  locale: Intl.LocalesArgument;
  labels: TestimonialLabels;
}

const FigureContext = createContext<Figure>({
  align: "start",
  size: "md",
  marks: "none",
  locale: "en-US",
  labels: englishLabels,
});

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

/** Says once for each that a highlight isn't in its quote. */
function warnAboutHighlight(highlight: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  if (warned.has(highlight)) return;
  warned.add(highlight);
  console.warn(
    `Glowyx UI: the highlight "${highlight.slice(0, 80)}" isn't in its quote word for word, so nothing is marked. A highlight can't say more than the quote does.`,
  );
}

export type SampleNoticeProps = BadgeProps;

/** Says that something is an example, and not the word of a customer. Children take the place of "Sample". */
export const SampleNotice = forwardRef<HTMLElement, SampleNoticeProps>(function SampleNotice(
  { children, ...props },
  ref,
) {
  const { labels } = useContext(FigureContext);
  return (
    <Badge ref={ref} variant="outline" data-slot="sample-notice" {...props}>
      {children ?? labels.sample}
    </Badge>
  );
});

export interface TestimonialTextOwnProps {
  /** Default: that of the figure. */
  quote?: Testimonial | undefined;
  /** Quotation marks around it, those of the text's language. Default: those of the figure, or `"none"`. */
  marks?: Marks | undefined;
  /** Cuts it after so many lines, and adds a button that shows the rest. Default: that of the figure. */
  maxLines?: number | undefined;
}

export type TestimonialTextProps = TestimonialTextOwnProps & PartProps<"blockquote">;

const textSizes = {
  sm: textClasses({ size: "body-sm", wrap: "pretty" }),
  md: textClasses({ size: "body", wrap: "pretty" }),
  // The size of a title with the lines of a text: there are several of them.
  lg: cn(
    textClasses({ size: "title-xl", weight: "medium", wrap: "balance" }),
    "leading-[calc(1.35+var(--glowyx-text-leading-extra,0))]",
  ),
} as const;

/** The text in its paragraphs, with the highlight marked where it occurs first. */
function wordsOf({ text, highlight }: Testimonial): ReactNode {
  const wanted = highlight?.trim();
  const paragraphs = text.trim().split(/\n\s*\n/);
  const found = wanted ? paragraphs.findIndex((paragraph) => paragraph.includes(wanted)) : -1;
  if (wanted && found < 0) warnAboutHighlight(wanted);
  const drawn = paragraphs.map((paragraph, i) => {
    if (!wanted || i !== found) return paragraph;
    const at = paragraph.indexOf(wanted);
    return (
      <Fragment key="marked">
        {paragraph.slice(0, at)}
        <Mark tone="brand">{wanted}</Mark>
        {paragraph.slice(at + wanted.length)}
      </Fragment>
    );
  });
  if (drawn.length === 1) return drawn[0];
  // biome-ignore lint/suspicious/noArrayIndexKey: the paragraphs of one text, in its order
  return drawn.map((paragraph, i) => <p key={i}>{paragraph}</p>);
}

/**
 * The customer's words. Children take their place. Cut, they have a button below that names whose they are,
 * and that is there only when something really is cut.
 */
export const TestimonialText = forwardRef<HTMLElement, TestimonialTextProps>(
  function TestimonialText({ quote: own, marks, maxLines, className, children, ...props }, ref) {
    const figure = useContext(FigureContext);
    const quote = own ?? figure.quote;
    const lines = maxLines ?? figure.maxLines;
    const { labels } = figure;
    const text = (
      <BlockquoteText
        ref={ref}
        data-slot="testimonial-text"
        cite={safeUrl(quote?.source?.href)?.href}
        lang={quote?.lang}
        // In another language it may run the other way.
        dir={quote?.lang ? "auto" : undefined}
        quoteMarks={(marks ?? figure.marks) === "language"}
        className={cn("w-full", textSizes[figure.size], className)}
        {...props}
      >
        {children ?? (quote && wordsOf(quote))}
      </BlockquoteText>
    );
    if (!lines) return text;
    return (
      <ShowMore
        data-slot="testimonial-cut"
        lines={lines}
        tolerance={2}
        align={figure.align}
        moreLabel={labels.more}
        lessLabel={labels.less}
        hiddenLabel={labels.quoteBy(quote?.person.name ?? "")}
        className="w-full"
      >
        {text}
      </ShowMore>
    );
  },
);

export interface TestimonialPersonOwnProps {
  /** Default: that of the figure. */
  quote?: Testimonial | undefined;
  /** Where the portrait stands: before the name, or above it. Default `"start"`, and `"top"` in the centre. */
  picture?: "start" | "top" | "none" | undefined;
}

export type TestimonialPersonProps = TestimonialPersonOwnProps & PartProps<"figcaption">;

const portraits = {
  start: { sm: "w-8", md: "w-10", lg: "w-12" },
  top: { sm: "w-10", md: "w-12", lg: "w-16" },
} as const;

/**
 * Who said it, as the caption that names the figure: put it first or last in it. What is missing leaves no
 * comma and no gap. Children come last, such as a TestimonialSource.
 */
export const TestimonialPerson = forwardRef<HTMLElement, TestimonialPersonProps>(
  function TestimonialPerson({ quote: own, picture: place, children, ...props }, ref) {
    const { quote: outer, align, size, labels } = useContext(FigureContext);
    const quote = own ?? outer;
    const { name = "", role, company, picture } = quote?.person ?? {};
    const side = place ?? (align === "center" ? "top" : "start");
    const small = textClasses({ size: size === "lg" ? "body" : "body-sm" });
    return usePart(
      "figcaption",
      "testimonial-person",
      cn(
        "flex w-full min-w-0",
        side === "top" ? "flex-col gap-2.5" : "gap-3",
        align === "center" && (side === "top" ? "items-center text-center" : "justify-center"),
      ),
      {
        ...props,
        children: (
          <>
            {picture && side !== "none" && (
              <PersonMedia
                person={{ id: quote?.id ?? "", name, picture }}
                shape="circle"
                className={cn(
                  "shrink-0 self-start",
                  side === "top" && align === "center" && "self-center",
                  portraits[side][size],
                )}
              />
            )}
            <div
              data-slot="testimonial-person-text"
              className={cn(
                "wrap-break-word min-w-0 max-w-full",
                side !== "top" && "self-center",
                small,
              )}
            >
              <div data-slot="testimonial-name" className="font-semibold">
                <bdi translate="no">{name}</bdi>
              </div>
              {(role || company) && (
                <div data-slot="testimonial-role" className="text-muted-foreground">
                  {role}
                  {role && company && labels.separator}
                  {company && <bdi translate="no">{company}</bdi>}
                </div>
              )}
              {/* In the colour of the text: it is there to be seen. */}
              {quote?.disclosure && (
                <div data-slot="testimonial-disclosure">{quote.disclosure}</div>
              )}
              {children}
            </div>
          </>
        ),
      },
      ref,
      { "data-picture": side },
    );
  },
);

export interface TestimonialSourceOwnProps {
  /** Default: that of the figure. */
  quote?: Testimonial | undefined;
  /** The language of the date. Default: that of the figure, or `"en-US"`. */
  locale?: Intl.LocalesArgument | undefined;
}

export type TestimonialSourceProps = TestimonialSourceOwnProps & PartProps<"div">;

/** A month or a day in the locale's own way, and nothing for a text that is neither. */
function writtenDate(date: string, locale: Intl.LocalesArgument): string {
  try {
    return formatDate(date.slice(0, 10) as PlainDate, { locale });
  } catch {
    return "";
  }
}

/** Where the original can be read, and when it was said. Without either it draws nothing. */
export const TestimonialSource = forwardRef<HTMLElement, TestimonialSourceProps>(
  function TestimonialSource({ quote: own, locale, children, ...props }, ref) {
    const figure = useContext(FigureContext);
    const { source, date = "" } = own ?? figure.quote ?? {};
    const written = writtenDate(date, locale ?? figure.locale);
    const href = safeUrl(source?.href)?.href;
    const part = usePart(
      "div",
      "testimonial-source",
      cn("text-muted-foreground", textClasses({ size: "body-sm" })),
      {
        ...props,
        children: children ?? (
          <>
            {source &&
              (href ? (
                <Link href={href} tone="muted">
                  {source.label}
                </Link>
              ) : (
                source.label
              ))}
            {source && written && figure.labels.separator}
            {written && (
              <time dateTime={date.slice(0, 10)} suppressHydrationWarning>
                {written}
              </time>
            )}
          </>
        ),
      },
      ref,
    );
    return children || source || written ? part : null;
  },
);

export interface TestimonialFigureOwnProps {
  /** What was said, and by whom. */
  quote: Testimonial;
  /** Where the words stand. In the centre the portrait is above the name. Default `"start"`. */
  align?: Align | undefined;
  /** The size of the words. `lg` is for one quote alone on the page. Default `"md"`. */
  size?: Size | undefined;
  /** What it stands on: the page, a card, or a quiet ground. Default `"plain"`. */
  surface?: "plain" | "card" | "muted" | undefined;
  /** Quotation marks around the words, those of their language. Default `"none"`. */
  marks?: Marks | undefined;
  /** Cuts the words after so many lines, and adds a button that shows the rest. By default they aren't cut. */
  maxLines?: number | undefined;
  /** The language of the date. Default `"en-US"`. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words that it writes itself, for another language. */
  labels?: Partial<TestimonialLabels> | undefined;
}

export type TestimonialFigureProps = TestimonialFigureOwnProps & PartProps<"figure">;

const pad = "p-(--glowyx-card-pad,var(--glowyx-pad-card,--spacing(6)))";

const surfaces = {
  plain: "",
  card: cn(cardClasses, pad),
  muted: `rounded-(--glowyx-card-radius,var(--glowyx-radius-card,--theme(--radius-xl))) bg-muted forced-colors:border ${pad}`,
} as const;

const gaps = { sm: "gap-4", md: "gap-5", lg: "gap-8" } as const;

/**
 * One customer's words with who said them. Children place the parts themselves. A sample says so whatever is
 * in it, until its line is deleted.
 */
export const TestimonialFigure = forwardRef<HTMLElement, TestimonialFigureProps>(
  function TestimonialFigure(
    {
      quote,
      align = "start",
      size = "md",
      surface = "plain",
      marks = "none",
      maxLines,
      locale = "en-US",
      labels: ownLabels,
      children,
      ...props
    },
    ref,
  ) {
    const figure = useMemo<Figure>(
      () => ({
        quote,
        align,
        size,
        marks,
        maxLines,
        locale,
        labels: { ...englishLabels, ...ownLabels },
      }),
      [quote, align, size, marks, maxLines, locale, ownLabels],
    );
    return usePart(
      "figure",
      "testimonial",
      cn(
        surfaces[surface],
        // As high as its cell, with the caption at the foot, so that those of a row are in line.
        "flex h-full min-w-0 flex-col [&>figcaption:last-child]:mt-auto",
        gaps[size],
        align === "center" && "items-center text-center",
        // Longer lines of this size are hard to read.
        size === "lg" && ["max-w-[min(100%,52rem)]", align === "center" && "mx-auto"],
      ),
      {
        ...props,
        children: (
          <FigureContext.Provider value={figure}>
            {quote.sample && <SampleNotice />}
            {children ?? (
              <>
                <TestimonialText />
                <TestimonialPerson>
                  <TestimonialSource />
                </TestimonialPerson>
              </>
            )}
          </FigureContext.Provider>
        ),
      },
      ref,
      { "data-size": size, "data-surface": surface, "data-align": align },
    );
  },
);
