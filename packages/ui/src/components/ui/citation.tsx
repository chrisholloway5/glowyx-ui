"use client";

import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon, TriangleAlertIcon } from "lucide-react";
import {
  Children,
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
  useRef,
  useState,
} from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { formatDate } from "../../lib/date-format.js";
import { isPlainDate } from "../../lib/date-utils.js";
import { safeUrl, sourceHost } from "../../lib/safe-url.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { Button } from "./button.js";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "./hover-card.js";
import { PreviewCard, PreviewCardContent, PreviewCardTrigger } from "./preview-card.js";

/** A page or a document that an answer stands on. All of it may be missing. */
export interface CitationSource {
  /** Its title, as the page gives it. Default: its address. */
  title?: string | null | undefined;
  /** Its address. One that isn't safe to follow, such as `javascript:…`, is no link. */
  href?: string | null | undefined;
  /** Where it comes from, in place of the name of the site: "Handbook, page 12". */
  host?: string | undefined;
  /** The passage that was used. */
  quote?: string | undefined;
  /** A picture or an icon. None is fetched by itself. */
  icon?: ReactNode | undefined;
  /** When it was written. A day such as `"2026-12-24"` is put in the reader's own form. */
  date?: string | undefined;
  /** Its number, among several. Default: one more than that of the source before it. */
  index?: number | undefined;
}

/** The words of Citation. `mark` is what one sees of it: "1", "1–3" or "example.org". */
export interface CitationLabels {
  /** The name of a mark. Default "Source 1: Opening hours". */
  source: (mark: string, title: string) => string;
  /** The name of a mark for several. Default "Sources 1–3". */
  sources: (mark: string) => string;
  /** The name of one that hasn't arrived. Default "Source 1, still to come". */
  pending: (mark: string) => string;
  /** With `support="partial"`, in the name and on the card. Default "Backs only a part of this". */
  partial: string;
  /** With `support="none"`, on a chip. Default "No source". */
  none: string;
  /** With `support="none"`, as its name and on the card. Default "No source was found for this". */
  noneFound: string;
  /** For a source with neither a title nor an address. Default "Untitled". */
  untitled: string;
  /** For screen readers, on a link that opens a new tab. Default "opens in a new tab". */
  newTab: string;
  /** Default "Previous source". */
  previous: string;
  /** Default "Next source". */
  next: string;
  /** Which of several is shown. Default "2 of 3". */
  position: (place: number, count: number) => string;
}

const english: CitationLabels = {
  source: (mark, title) => `Source ${mark}: ${title}`,
  sources: (mark) => `Sources ${mark}`,
  pending: (mark) => `Source ${mark}, still to come`,
  partial: "Backs only a part of this",
  none: "No source",
  noneFound: "No source was found for this",
  untitled: "Untitled",
  newTab: "opens in a new tab",
  previous: "Previous source",
  next: "Next source",
  position: (place, count) => `${place} of ${count}`,
};

export interface CitationOwnProps {
  /** The number of its source, or of the first of several. Default 1. */
  index?: number | undefined;
  /** What it shows, in place of the number or the name of the site. */
  label?: string | undefined;
  /** What it stands for. Without one it is grey and no link, until the source arrives. */
  source?: CitationSource | null | undefined;
  /** Several in one mark. The card then goes from one to the next. */
  sources?: readonly CitationSource[] | undefined;
  /** A small number, or a pill with the name of the site. Default `"number"`. */
  variant?: "number" | "chip" | undefined;
  /**
   * How well the source backs the sentence. `"partial"` has a dashed line and says so on the card.
   * `"none"` is a warning that nothing was found, whatever `source` says. Default `"full"`.
   */
  support?: "full" | "partial" | "none" | undefined;
  /** For text of 14 or of 16px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Leaves the number in a text that people copy, in square brackets. Default `false`. */
  copyable?: boolean | undefined;
  /**
   * Shows the source in your app, such as beside the chat. A press then calls it and follows no link.
   * With Ctrl or Command, and from the browser's own menu, the link still opens.
   */
  onOpenSource?: ((source: CitationSource, event: SyntheticEvent) => void) | undefined;
  /** Your router's link, for a source on your own site. */
  render?: PartProps<"a">["render"] | undefined;
  /** The words it writes itself, for a page in another language. */
  labels?: Partial<CitationLabels> | undefined;
}

export type CitationProps = CitationOwnProps &
  Omit<ComponentPropsWithoutRef<"a">, keyof CitationOwnProps | "children" | "href" | "target">;

/** What is known of a source, whatever of it is missing. */
function factsOf({ title, href, host, quote }: CitationSource) {
  const safe = safeUrl(href);
  const site = host ?? sourceHost(safe?.href);
  return {
    safe,
    site,
    title: title?.trim() || (href?.trim() ?? "") || site,
    isKnown: Boolean(title || href || host || quote),
  };
}

/** The sources with what is known of them and their numbers, from `first` on. */
function numbered(sources: readonly CitationSource[], first: number) {
  let number = first - 1;
  return sources.map((source) => {
    number = source.index ?? number + 1;
    return { ...factsOf(source), source, number };
  });
}

/** The numbers in order, three or more in a row as "1–3". Of a long list only its beginning. */
function inShort(numbers: readonly number[]): string {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b);
  const runs: number[][] = [];
  for (const number of sorted) {
    const run = runs.at(-1);
    if (run && number === (run.at(-1) ?? 0) + 1) run.push(number);
    else runs.push([number]);
  }
  const parts = runs.flatMap((run) =>
    run.length > 2 ? [`${run[0]}–${run.at(-1)}`] : run.map(String),
  );
  return parts.length > 4 ? `${parts[0]} +${sorted.length - 1}` : parts.join(", ");
}

/** A press that a link in the page answers by itself: for a new tab, a new window or a file. */
const isForBrowser = (event: MouseEvent | KeyboardEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

const markClasses = {
  shared: [
    "relative font-medium text-muted-foreground no-underline",
    // Clear, so that forced colours draw it.
    "border border-transparent bg-muted",
    // Or its few signs are drawn in two places where people read from right to left.
    "[unicode-bidi:isolate]",
    // 24px for a finger, however small it looks.
    "after:absolute after:inset-x-[min(0px,calc((100%-1.5rem)/2))] after:inset-y-[min(0px,calc((100%-1.5rem)/2))]",
  ],
  // Inline and not a box of its own: only then no line ends between it and the word before.
  number:
    "ms-[0.2em] inline whitespace-nowrap rounded-[0.35em] px-[0.35em] py-[0.15em] align-[0.12em] leading-none tabular-nums",
  chip: "mx-[0.2em] inline-flex max-w-(--glowyx-citation-width,--spacing(44)) items-center gap-1 rounded-full px-2 py-px align-middle leading-[1.35] [&_img]:size-3 [&_img]:rounded-full [&_svg]:size-3 [&_svg]:shrink-0",
  sm: "text-[0.6875rem]",
  md: "text-xs",
  press:
    "cursor-(--glowyx-cursor-action,pointer) transition-colors duration-150 hover:bg-primary hover:text-primary-foreground focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring data-popup-open:bg-primary data-popup-open:text-primary-foreground motion-reduce:transition-none forced-colors:hover:border-[Highlight] forced-colors:data-popup-open:border-[Highlight]",
  partial: "border-muted-foreground/70 border-dashed",
  none: "bg-transparent text-foreground border-[color-mix(in_oklab,--theme(--color-warning)_calc(65%_+_35%_*_var(--glow-dark,0)),--theme(--color-warning-foreground))] hover:bg-muted hover:text-foreground data-popup-open:bg-muted data-popup-open:text-foreground",
};

/**
 * A small mark in a sentence that shows which source backs it. The pointer and the focus show a card
 * about the source, a press opens it. Write it without a space after the word: it then never begins a line.
 */
export const Citation = forwardRef<HTMLElement, CitationProps>(function Citation(
  {
    index = 1,
    label,
    source,
    sources = source ? [source] : [],
    variant = "number",
    support = "full",
    size = "md",
    copyable = false,
    onOpenSource,
    render,
    labels,
    className,
    onClick,
    onPointerDown,
    ...props
  },
  ref,
) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(0);
  /** Whether it is a finger that presses. It has no hover, so it gets the card first. */
  const isFinger = useRef(false);
  const words = { ...english, ...labels };

  const all = numbered(sources, index);
  const [first] = all;
  const isNone = support === "none";
  const isPending = !isNone && !all.some(({ isKnown }) => isKnown);

  const more = all.length > 1 ? ` +${all.length - 1}` : "";
  const site = first?.site || first?.title;
  const mark =
    label ??
    (variant === "chip" && site
      ? site + more
      : inShort(all.length > 0 ? all.map((each) => each.number) : [index]));
  const note = support === "partial" ? `, ${words.partial}` : "";
  const name = isNone
    ? words.noneFound
    : (all.length > 1 ? words.sources(mark) : words.source(mark, first?.title || words.untitled)) +
      note;

  const icon = isNone ? (
    <TriangleAlertIcon
      aria-hidden="true"
      data-slot="citation-icon"
      className={variant === "number" ? "inline-block size-[1em] align-[-0.12em]" : undefined}
    />
  ) : (
    variant === "chip" && first?.source.icon
  );
  const text = !isNone ? mark : variant === "chip" ? words.none : "";
  // A word joiner: no line ends between it and what is before, not even after a sign such as "。".
  const joiner = variant === "number" ? "\u2060" : "";
  const children = (
    <>
      {variant === "chip" && icon}
      <span
        data-slot="citation-mark"
        // Drawn by the style sheet, so that a text that people copy has no numbers. With
        // `user-select: none` a triple click would only take the text up to the first of them.
        data-text={copyable ? joiner : joiner + text}
        className={cn("before:content-[attr(data-text)]", variant === "chip" && "min-w-0 truncate")}
      >
        {copyable && text && (
          <>
            <span data-slot="citation-bracket" className="text-[0px]">
              [
            </span>
            {text}
            <span data-slot="citation-bracket" className="text-[0px]">
              ]
            </span>
          </>
        )}
      </span>
      {variant === "number" && icon}
    </>
  );
  const own = {
    "data-slot": "citation",
    "data-variant": variant,
    "data-support": support,
    className: cn(
      markClasses.shared,
      markClasses[variant],
      markClasses[size],
      !isPending && markClasses.press,
      support !== "full" && markClasses[support],
      isPending && "opacity-60",
      className,
    ),
  };

  if (isPending) {
    return (
      <span
        ref={ref}
        role="img"
        aria-label={words.pending(mark)}
        {...own}
        data-pending=""
        {...({ onClick, onPointerDown, ...props } as ComponentPropsWithoutRef<"span">)}
      >
        {children}
      </span>
    );
  }

  const openSource = (each: CitationSource, event: MouseEvent | KeyboardEvent) => {
    if (!onOpenSource || event.defaultPrevented || isForBrowser(event)) return;
    event.preventDefault();
    setOpen(false);
    onOpenSource(each, event);
  };
  /** What a link to a source needs, and a button where only your app can open it. */
  const wayTo = ({ safe, source: each }: (typeof all)[number]): PartProps<"a"> | undefined => {
    if (!safe && !onOpenSource) return undefined;
    return {
      render,
      onClick: (event: MouseEvent) => openSource(each, event),
      ...(safe
        ? {
            href: safe.href,
            ...(safe.external &&
              !render &&
              !onOpenSource && { target: "_blank", rel: "noopener noreferrer" }),
          }
        : {
            role: "button",
            tabIndex: 0,
            onKeyDown: (event: KeyboardEvent) => {
              if (event.key === "Enter" || event.key === " ") openSource(each, event);
            },
          }),
    };
  };

  const at = Math.min(shown, all.length - 1);
  const card = (
    <>
      {support !== "full" && (
        <p
          data-slot="citation-support"
          className="m-0 flex items-center gap-1.5 text-muted-foreground text-xs/4"
        >
          <TriangleAlertIcon
            aria-hidden="true"
            data-slot="citation-icon"
            className="size-3.5 shrink-0"
          />
          {isNone ? words.noneFound : words.partial}
        </p>
      )}
      {!isNone && (
        // All in one place, as high as the highest: the buttons below stay under the pointer.
        <div data-slot="citation-sources" className="grid min-w-0">
          {all.map((each, i) => (
            <Details
              // biome-ignore lint/suspicious/noArrayIndexKey: they only grow at the end, and hold no state
              key={i}
              source={each.source}
              site={each.site}
              title={each.title || words.untitled}
              number={all.length > 1 && variant === "number" ? each.number : undefined}
              way={each.isKnown ? wayTo(each) : undefined}
              newTab={words.newTab}
              hidden={i !== at}
            />
          ))}
        </div>
      )}
      {!isNone && all.length > 1 && (
        <div
          data-slot="citation-steps"
          className="-mx-1 -mb-1 flex items-center justify-between border-border border-t pt-2"
        >
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={words.previous}
            disabled={at === 0}
            focusableWhenDisabled
            onClick={() => setShown(at - 1)}
          >
            <ChevronLeftIcon
              aria-hidden="true"
              data-slot="citation-arrow"
              className="rtl:-scale-x-100"
            />
          </Button>
          <span
            role="status"
            dir="auto"
            data-slot="citation-position"
            className="text-muted-foreground text-xs tabular-nums"
          >
            {words.position(at + 1, all.length)}
            <span
              data-slot="citation-words"
              className="sr-only"
            >{`: ${all[at]?.title || words.untitled}`}</span>
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={words.next}
            disabled={at === all.length - 1}
            focusableWhenDisabled
            onClick={() => setShown(at + 1)}
          >
            <ChevronRightIcon
              aria-hidden="true"
              data-slot="citation-arrow"
              className="rtl:-scale-x-100"
            />
          </Button>
        </div>
      )}
    </>
  );

  const way = !isNone && all.length === 1 && first ? wayTo(first) : undefined;
  if (!way || !first) {
    // Nothing that one press could open: a button, and its card takes the focus.
    return (
      <HoverCard openDelay={300} open={open} onOpenChange={setOpen}>
        <HoverCardTrigger
          ref={ref as ForwardedRef<HTMLButtonElement>}
          nativeButton={false}
          render={<span />}
          aria-label={name}
          {...own}
          {...({ onClick, onPointerDown, ...props } as ComponentPropsWithoutRef<"button">)}
        >
          {children}
        </HoverCardTrigger>
        <HoverCardContent
          side="top"
          aria-label={name}
          data-slot="citation-card"
          className={isNone ? "w-max" : undefined}
        >
          {card}
        </HoverCardContent>
      </HoverCard>
    );
  }

  return (
    <PreviewCard open={open} onOpenChange={setOpen}>
      <PreviewCardTrigger
        ref={ref as ForwardedRef<HTMLAnchorElement>}
        delay={300}
        closeDelay={200}
        aria-label={way.target ? `${name} (${words.newTab})` : name}
        {...own}
        {...(way as ComponentPropsWithoutRef<"a">)}
        {...props}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          isFinger.current = event.pointerType === "touch";
        }}
        onClick={(event) => {
          onClick?.(event);
          // A screen reader's own press has no place, and goes straight to the source.
          const isTap = isFinger.current && !open && event.detail > 0;
          if (!isTap) openSource(first.source, event);
          else if (!event.defaultPrevented) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {children}
      </PreviewCardTrigger>
      <PreviewCardContent
        side="top"
        data-slot="citation-card"
        className="flex flex-col gap-3 text-sm"
      >
        {card}
      </PreviewCardContent>
    </PreviewCard>
  );
});

interface DetailsProps {
  source: CitationSource;
  site: string;
  title: string;
  number: number | undefined;
  way: PartProps<"a"> | undefined;
  newTab: string;
  hidden: boolean;
}

/** One source on the card. */
function Details({ source, site, title, number, way, newTab, hidden }: DetailsProps) {
  const { locale } = useDateSettings();
  const { icon, date, quote } = source;
  const words = (
    <span dir="auto" data-slot="citation-title-text">
      {title}
      {way?.target && <span data-slot="citation-words" className="sr-only">{` (${newTab})`}</span>}
    </span>
  );
  return (
    <div
      data-slot="citation-source"
      aria-hidden={hidden || undefined}
      className={cn("col-start-1 row-start-1 flex min-w-0 flex-col gap-1.5", hidden && "invisible")}
    >
      {(number !== undefined || icon || (site && site !== title) || date) && (
        <div
          data-slot="citation-facts"
          className="flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs/4 [&_img]:size-4 [&_img]:rounded-full [&_svg]:size-4 [&_svg]:shrink-0"
        >
          {number !== undefined && (
            <span
              data-slot="citation-number"
              className="rounded-sm bg-muted px-1 font-medium tabular-nums"
            >
              {number}
            </span>
          )}
          {icon}
          <bdi data-slot="citation-site" className="min-w-0 truncate">
            {site !== title && site}
          </bdi>
          {date && (
            <span data-slot="citation-date" className="ms-auto shrink-0">
              {isPlainDate(date) ? (
                <time dateTime={date}>{formatDate(date, { locale })}</time>
              ) : (
                date
              )}
            </span>
          )}
        </div>
      )}
      {way ? (
        <Title {...way}>{words}</Title>
      ) : (
        <div data-slot="citation-title" className={titleClasses}>
          {words}
        </div>
      )}
      {quote && (
        <blockquote
          dir="auto"
          data-slot="citation-quote"
          className="m-0 line-clamp-5 border-border border-s-2 ps-3 text-[0.8125rem]/5 text-muted-foreground"
        >
          {quote}
        </blockquote>
      )}
    </div>
  );
}

const titleClasses = "wrap-anywhere line-clamp-3 font-semibold text-sm/5";

function Title(props: PartProps<"a">) {
  return usePart(
    "a",
    "citation-title",
    cn(
      titleClasses,
      "cursor-(--glowyx-cursor-action,pointer) rounded-xs text-inherit underline-offset-4 hover:underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    ),
    props,
    null,
  );
}

export interface CitationGroupOwnProps {
  /** The Citations. Anything else among them isn't shown. */
  children?: ReactNode | undefined;
  /** How well they back the sentence together. Default: as well as the best of them. */
  support?: CitationOwnProps["support"] | undefined;
}
export type CitationGroupProps = CitationGroupOwnProps &
  Omit<CitationProps, keyof CitationGroupOwnProps | "source" | "sources" | "index">;

/** The props of the Citations among the children, also of those in fragments. */
function citationsIn(children: ReactNode): CitationOwnProps[] {
  return Children.toArray(children).flatMap((child) => {
    const element = unwrapElement(child);
    if (!isValidElement(element)) return [];
    const { props } = element as ReactElement<CitationOwnProps & { children?: ReactNode }>;
    if (element.type === Fragment) return citationsIn(props.children);
    return typeOf(element) === Citation ? [props] : [];
  });
}

/** Puts Citations that stand together into one mark: "1–3", or "example.org +2". */
export const CitationGroup = forwardRef<HTMLElement, CitationGroupProps>(function CitationGroup(
  { children, support, ...props },
  ref,
) {
  const all = citationsIn(children);
  if (all.length === 0) return null;
  const degrees = ["full", "partial", "none"] as const;
  return (
    <Citation
      ref={ref}
      support={
        support ?? degrees.find((degree) => all.some((each) => (each.support ?? "full") === degree))
      }
      sources={all.flatMap(({ index, source, sources }): CitationSource[] => {
        const [first = {}, ...others] = sources ?? [source ?? {}];
        return [{ ...first, index: first.index ?? index }, ...others];
      })}
      {...props}
    />
  );
});
