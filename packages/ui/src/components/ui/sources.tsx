"use client";

import { cn } from "cn";
import { ChevronDownIcon, FileTextIcon } from "lucide-react";
import {
  Children,
  createContext,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useContext,
  useMemo,
} from "react";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { formatDate } from "../../lib/date-format.js";
import { isPlainDate } from "../../lib/date-utils.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { safeUrl, sourceHost } from "../../lib/safe-url.js";
import { Badge } from "./badge.js";
import {
  Collapsible,
  CollapsibleContent,
  type CollapsibleProps,
  CollapsibleTrigger,
  type CollapsibleTriggerProps,
} from "./collapsible.js";
import { ScrollBox } from "./scroll-box.js";
import { ShowMore } from "./show-more.js";

type Variant = "stack" | "cards" | "list";
type Size = "sm" | "md";

export interface SourcesLabels {
  /** On the trigger. Default "4 sources". */
  count: (count: number) => string;
  /** How well a passage fits, in whole percent. Default "92% match". */
  score: (percent: number) => string;
  /** Beside a source that was read and not quoted. Default "Not quoted". */
  unused: string;
  /** For a source without a title and an address. Default "Untitled". */
  untitled: string;
  /** For screen readers, in a link that opens a new tab. Default "opens in a new tab". */
  newTab: string;
  /** Opens a long quote. Default "Show more". */
  more: string;
  /** Folds it again. Default "Show less". */
  less: string;
  /** For screen readers, behind those two. Default "of Opening hours". */
  quoteOf: (title: string) => string;
}

const englishLabels: SourcesLabels = {
  count: (count) => (count === 1 ? "1 source" : `${count} sources`),
  score: (percent) => `${percent}% match`,
  unused: "Not quoted",
  untitled: "Untitled",
  newTab: "opens in a new tab",
  more: "Show more",
  less: "Show less",
  quoteOf: (title) => `of ${title}`,
};

export interface SourcesOwnProps {
  /**
   * How the sources look once they are open: short rows in a box, tiles, or rows with their number in
   * front and room for a passage. Default `"stack"`.
   */
  variant?: Variant | undefined;
  /** Default `"md"`. */
  size?: Size | undefined;
  /** The words it writes itself, for a page in another language. */
  labels?: Partial<SourcesLabels> | undefined;
}

export type SourcesProps = SourcesOwnProps & CollapsibleProps;

interface SourcesState {
  variant: Variant;
  size: Size;
  labels: SourcesLabels;
  /** What stands in the list, for the trigger. */
  found: readonly SourceItemOwnProps[];
}

const SourcesContext = createContext<SourcesState>({
  variant: "stack",
  size: "md",
  labels: englishLabels,
  found: [],
});
/** The place of an item in its list, from 1. */
const PlaceContext = createContext(1);

type AnyElement = ReactElement<SourceItemOwnProps & { children?: ReactNode }>;

/**
 * The sources among the children. By their props and not by their type: from a server component the
 * type may be a promise of one, and a component of the caller's that takes the same props counts too.
 */
function sourcesIn(children: ReactNode): SourceItemOwnProps[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child)) return [];
    const { props } = child as AnyElement;
    if (child.type === SourcesTrigger) return [];
    return "href" in props || "title" in props ? [props] : sourcesIn(props.children);
  });
}

/**
 * Holds what an answer stands on. Put a SourcesTrigger in it, and a SourcesList with a SourceItem for
 * each page or document. Without a trigger pass `open`.
 */
export const Sources = forwardRef<HTMLDivElement, SourcesProps>(function Sources(
  { variant = "stack", size = "md", labels, className, children, ...props },
  ref,
) {
  const state = useMemo(
    () => ({
      variant,
      size,
      labels: { ...englishLabels, ...labels },
      found: sourcesIn(children),
    }),
    [variant, size, labels, children],
  );
  return (
    <SourcesContext.Provider value={state}>
      <Collapsible
        ref={ref}
        data-slot="sources"
        data-variant={variant}
        data-size={size}
        className={mergeClassName("min-w-0", className)}
        {...props}
      >
        {children}
      </Collapsible>
    </SourcesContext.Provider>
  );
});

/** What is known of a source, whatever of it is missing. */
function factsOf({ title, href, host }: SourceItemOwnProps) {
  const safe = safeUrl(href);
  const site = host ?? sourceHost(safe?.href);
  let address = href?.trim() ?? "";
  if (safe?.external) {
    const { pathname } = new URL(safe.href);
    address = sourceHost(safe.href) + pathname.replace(/\/$/, "");
  }
  // The site's own, also where somebody calls it by another name. A document has none.
  const [letter] = Array.from(sourceHost(safe?.href));
  return { safe, site, letter, name: title?.trim() || address || site };
}

const iconClasses =
  "inline-flex size-4 shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-muted font-medium text-[0.625rem] text-foreground uppercase leading-none forced-colors:border [&>img]:size-full [&>img]:object-cover [&>svg]:size-3";

/** The icon somebody gave, or the first letter of the site. Nobody is asked for one over the network. */
function SourceIcon({ source, className }: { source: SourceItemOwnProps; className?: string }) {
  return (
    <span aria-hidden="true" data-slot="source-icon" className={cn(iconClasses, className)}>
      {source.icon ?? factsOf(source).letter ?? <FileTextIcon />}
    </span>
  );
}

export interface SourcesTriggerOwnProps {
  /** How many sources there are, where they can't be counted: in a component of yours. */
  count?: number | undefined;
}

export type SourcesTriggerProps = SourcesTriggerOwnProps & CollapsibleTriggerProps;

const triggerSizes: Record<Size, string> = {
  sm: "min-h-7 gap-1.5 px-2 text-xs",
  md: "min-h-8 gap-2 px-2.5 text-[0.8125rem]",
};

/** Opens the list. It shows the first icons and how many there are, and nothing while there are none. */
export const SourcesTrigger = forwardRef<HTMLButtonElement, SourcesTriggerProps>(
  function SourcesTrigger({ count, className, children, ...props }, ref) {
    const { size, labels, found } = useContext(SourcesContext);
    const total = count ?? found.length;
    if (total === 0) return null;
    // Three pages of one site say no more than one.
    const sites = found.map((source) => factsOf(source).site || factsOf(source).name);
    const icons = found.filter((_, i) => sites.indexOf(sites[i] ?? "") === i).slice(0, 3);
    return (
      <CollapsibleTrigger
        ref={ref}
        data-slot="sources-trigger"
        className={mergeClassName(
          cn(
            "group/sources-trigger inline-flex max-w-full cursor-(--glowyx-cursor-action,pointer) items-center rounded-(--glowyx-radius-control,calc(var(--radius)*4)) border border-border bg-background py-0.5 text-muted-foreground tabular-nums",
            "transition-[color,border-color,box-shadow] duration-150 hover:border-input hover:text-foreground motion-reduce:transition-none",
            triggerSizes[size],
          ),
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            {icons.length > 0 && (
              <span data-slot="sources-icons" className="flex shrink-0">
                {icons.map((source, i) => (
                  <SourceIcon
                    // biome-ignore lint/suspicious/noArrayIndexKey: they are drawings without a state
                    key={i}
                    source={source}
                    className="not-first:-ms-1 ring-2 ring-background"
                  />
                ))}
              </span>
            )}
            <span data-slot="sources-count" className="min-w-0">
              {labels.count(total)}
            </span>
          </>
        )}
        <ChevronDownIcon
          aria-hidden="true"
          data-slot="sources-arrow"
          className="size-3.5 shrink-0 transition-transform duration-150 group-data-panel-open/sources-trigger:rotate-180 motion-reduce:transition-none"
        />
      </CollapsibleTrigger>
    );
  },
);

/** The items, also those in fragments, each with a key of its own. */
function itemsIn(children: ReactNode, path = ""): { key: string; item: ReactNode }[] {
  return Children.toArray(children).flatMap((item, i) => {
    const key = `${path}${isValidElement(item) ? item.key : i}`;
    return isValidElement<{ children?: ReactNode }>(item) && item.type === Fragment
      ? itemsIn(item.props.children, key)
      : [{ key, item }];
  });
}

export type SourcesListProps = PartProps<"ol">;

const listClasses: Record<Variant, string> = {
  stack:
    "rounded-(--glowyx-sources-radius,--theme(--radius-lg)) border border-border bg-card p-1 text-card-foreground",
  cards: "gap-3",
  list: "flex flex-col gap-4",
};

/** More tiles than this go in one row that scrolls. */
const MANY = 8;

/** The sources, in the order of their numbers. */
export const SourcesList = forwardRef<HTMLElement, SourcesListProps>(function SourcesList(
  { children, ...props },
  ref,
) {
  const { variant, labels } = useContext(SourcesContext);
  const items = itemsIn(children);
  const scrolls = variant === "cards" && items.length > MANY;
  const list = usePart(
    "ol",
    "sources-list",
    cn(
      "m-0 min-w-0 list-none p-0",
      listClasses[variant],
      variant === "cards" &&
        (scrolls ? "flex w-max" : "grid grid-cols-[repeat(auto-fill,minmax(min(14rem,100%),1fr))]"),
    ),
    {
      ...props,
      children: items.map(({ key, item }, i) => (
        <PlaceContext.Provider key={key} value={i + 1}>
          {item}
        </PlaceContext.Provider>
      )),
    },
    ref,
    // Safari takes a list without marks for no list.
    { role: "list" },
  );
  return (
    <CollapsibleContent data-slot="sources-content">
      {scrolls ? (
        <ScrollBox
          label={labels.count(items.length)}
          data-slot="sources-row"
          className="rounded-lg pt-3 pb-2 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset"
        >
          {list}
        </ScrollBox>
      ) : (
        <div data-slot="sources-room" className="pt-3 pb-1">
          {list}
        </div>
      )}
    </CollapsibleContent>
  );
});

export interface SourceItemOwnProps {
  /** Its title, as the page gives it. Default: its address. */
  title?: string | null | undefined;
  /**
   * Its address. One that isn't safe to follow, such as `javascript:…`, leaves the source as text. A
   * link to another site opens a new tab.
   */
  href?: string | null | undefined;
  /** Its number, by which the answer names it. Default: its place in the list. */
  index?: number | undefined;
  /** Where it comes from, in place of the name of the site: "Handbook, page 12". */
  host?: string | undefined;
  /** A picture or an icon. Default: the first letter of the site. None is fetched by itself. */
  icon?: ReactNode | undefined;
  /** When it was written. A day such as `"2026-12-24"` is put in the reader's own form. */
  date?: string | undefined;
  /** The passage that was used. */
  quote?: string | undefined;
  /** How well it fits the question, from 0 to 1. */
  score?: number | null | undefined;
  /** `false` for one that was read and not quoted. Default `true`. */
  used?: boolean | undefined;
  /** Where the link opens. Default: `"_blank"` for another site. */
  target?: string | undefined;
  /** Another element for the link: that of a router, or a button that opens the document. */
  render?: PartProps<"a">["render"] | undefined;
}

export type SourceItemProps = SourceItemOwnProps &
  Omit<PartProps<"li">, keyof SourceItemOwnProps | "children">;

const itemClasses: Record<Variant, Record<Size, string>> = {
  stack: {
    sm: "gap-2 px-2 py-1.5 text-xs",
    md: "gap-2.5 px-2 py-2 text-sm",
  },
  cards: {
    sm: "p-2.5 text-xs",
    md: "p-3 text-sm",
  },
  list: {
    sm: "gap-2 text-xs",
    md: "gap-2.5 text-sm",
  },
};

/** One page or document. Every other prop goes to the `li`, an `id` for the citations too. */
export const SourceItem = forwardRef<HTMLElement, SourceItemProps>(
  function SourceItem(source, ref) {
    const {
      title,
      href,
      index,
      host,
      icon,
      date,
      quote,
      score,
      used = true,
      target: ownTarget,
      render,
      ...props
    } = source;
    const { variant, size, labels } = useContext(SourcesContext);
    const { locale } = useDateSettings();
    const place = useContext(PlaceContext);
    const { safe, site, name } = factsOf({ title, href, host, icon });
    const heading = name || labels.untitled;
    const cards = variant === "cards";
    // An address that was refused isn't handed to somebody else's link either.
    const leads = safe !== null || (render !== undefined && !href);
    const target = ownTarget ?? (safe?.external && !render ? "_blank" : undefined);
    const percent =
      typeof score === "number" && Number.isFinite(score)
        ? Math.round(Math.min(1, Math.max(0, score)) * 100)
        : undefined;

    const words = (
      <>
        <span
          dir="auto"
          data-slot="source-title"
          className={cn(
            "font-medium",
            used ? "text-foreground" : "text-muted-foreground",
            leads &&
              "underline-offset-[0.2em] group-hover/source-link:underline group-focus-visible/source-link:underline",
            cards && "line-clamp-2",
          )}
        >
          {heading}
        </span>
        {site && site !== heading && (
          <>
            {" "}
            <span
              data-slot="source-host"
              className={cn(
                "flex items-center gap-1.5 text-muted-foreground text-xs",
                // Clear of the number.
                cards && "order-first min-h-4 pe-6",
              )}
            >
              {variant !== "stack" && <SourceIcon source={source} />}
              <bdi className={cn("min-w-0", cards && "truncate")} data-slot="source-host-name">
                {site}
              </bdi>
            </span>
          </>
        )}
        {target === "_blank" && leads && (
          <>
            {" "}
            <span data-slot="source-note" className="sr-only">
              {`(${labels.newTab})`}
            </span>
          </>
        )}
      </>
    );
    const linkClasses = cn(
      "relative flex max-w-full flex-col gap-0.5 rounded-sm text-start no-underline",
      cards && "static gap-1.5",
    );

    const meta = (date || percent !== undefined || !used) && (
      <div
        data-slot="source-facts"
        className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-xs tabular-nums"
      >
        {date &&
          (isPlainDate(date) ? (
            <time dateTime={date} suppressHydrationWarning>
              {formatDate(date, { locale })}
            </time>
          ) : (
            date
          ))}
        {percent !== undefined && (
          <span data-slot="source-score" className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              data-slot="source-score-bar"
              className="h-1 w-8 overflow-hidden rounded-full bg-muted [print-color-adjust:exact] forced-colors:border"
            >
              <span
                data-slot="source-score-fill"
                className="block h-full rounded-full bg-primary forced-colors:bg-[CanvasText]"
                style={{ width: `${percent}%` }}
              />
            </span>
            {labels.score(percent)}
          </span>
        )}
        {!used && (
          <Badge variant="outline" className="font-normal text-muted-foreground">
            {labels.unused}
          </Badge>
        )}
      </div>
    );

    return usePart(
      "li",
      "source-item",
      cn(
        "wrap-anywhere relative flex min-w-0 scroll-mt-4",
        itemClasses[variant][size],
        variant === "stack" && "rounded-md",
        cards && [
          "flex-col rounded-(--glowyx-sources-radius,--theme(--radius-lg)) border border-border bg-card text-card-foreground transition-[border-color] duration-150 has-[a:hover,button:hover]:border-input motion-reduce:transition-none",
          "[:where([data-slot=sources-row])_&]:w-56",
        ],
      ),
      {
        ...props,
        children: (
          <>
            <span
              data-slot="source-number"
              className={cn(
                "shrink-0 text-muted-foreground tabular-nums",
                variant === "list" && "min-w-[1.5em] text-end",
                variant === "stack" && "order-last ms-auto text-xs/5",
                cards && "absolute end-3 top-3 text-xs leading-4",
              )}
            >
              {index ?? place}
            </span>
            {variant === "stack" && <SourceIcon source={source} className="mt-0.5" />}
            <div data-slot="source-body" className="min-w-0 flex-1">
              {leads ? (
                <SourceLink
                  render={render}
                  {...(safe && { href: safe.href })}
                  {...(target && { target, rel: "noopener noreferrer" })}
                  className={cn(
                    "group/source-link m-0 cursor-(--glowyx-cursor-action,pointer) border-0 bg-transparent p-0 font-[inherit] text-inherit focus-visible:outline-hidden",
                    cards
                      ? // The whole tile is the link, and shows its focus: inside, or a row that scrolls would cut it off.
                        "w-full after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:rounded-lg focus-visible:after:ring-(length:--glowyx-ring-width,3px) focus-visible:after:ring-ring focus-visible:after:ring-inset"
                      : "w-fit focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    linkClasses,
                  )}
                >
                  {words}
                </SourceLink>
              ) : (
                <div data-slot="source-text" className={linkClasses}>
                  {words}
                </div>
              )}
              {meta}
              {quote &&
                (cards ? (
                  <p
                    dir="auto"
                    data-slot="source-quote"
                    className="mt-2 mb-0 line-clamp-3 text-muted-foreground text-xs/5"
                  >
                    {quote}
                  </p>
                ) : (
                  <blockquote
                    dir="auto"
                    data-slot="source-quote"
                    className="mx-0 mt-2 mb-0 border-border border-s-2 ps-3 text-muted-foreground leading-relaxed"
                  >
                    <ShowMore
                      size="sm"
                      moreLabel={labels.more}
                      lessLabel={labels.less}
                      hiddenLabel={labels.quoteOf(heading)}
                    >
                      {quote}
                    </ShowMore>
                  </blockquote>
                ))}
            </div>
          </>
        ),
      },
      ref,
      { "data-unused": used ? undefined : "" },
    );
  },
);

function SourceLink(props: PartProps<"a">) {
  return usePart("a", "source-link", "", props, null);
}
