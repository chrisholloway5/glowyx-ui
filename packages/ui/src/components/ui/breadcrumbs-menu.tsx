"use client";

import { cn } from "cn";
import { ArrowLeftIcon, CheckIcon, EllipsisIcon } from "lucide-react";
import { forwardRef, type ReactElement, type ReactNode, useRef, useSyncExternalStore } from "react";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useOverflowItems } from "../../hooks/use-overflow-items.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import {
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsPage,
  type BreadcrumbsProps,
  BreadcrumbsSeparator,
} from "./breadcrumbs.js";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLinkItem,
  MenuTrigger,
  type MenuTriggerProps,
} from "./menu.js";
import { ScrollFade } from "./scroll-fade.js";

/** One page of a trail, or of a menu in it. */
export interface BreadcrumbsEntry {
  label: string;
  /** Its address. Without one it is text, and greyed in a menu. */
  href?: string | undefined;
  /** Stands before the label. */
  icon?: ReactNode | undefined;
  /** In a menu of neighbours, marks the one people are in. The last entry of a trail needs no mark. */
  current?: boolean | undefined;
}

type RenderLink = (entry: BreadcrumbsEntry) => ReactElement;

/** Your router's link brings its address itself; ours gets it from the entry. */
const linkProps = (entry: BreadcrumbsEntry, renderLink: RenderLink | undefined) =>
  renderLink ? { render: renderLink(entry) } : { href: entry.href };

export interface BreadcrumbsMenuOwnProps {
  /** The pages it lists, from top to bottom. */
  items: readonly BreadcrumbsEntry[];
  /** Accessible name of the button, read after any text in it. Default "More pages". */
  label?: string | undefined;
  /** Draws an entry with your router's link: `(entry) => <Link to={entry.href} />`. */
  renderLink?: RenderLink | undefined;
}
export type BreadcrumbsMenuProps = BreadcrumbsMenuOwnProps &
  Omit<MenuTriggerProps, "handle" | "payload">;

/**
 * A small button in a `BreadcrumbsItem` that opens a menu of pages: those a trail leaves out, or the
 * neighbours of one, such as the other projects. Its children take the place of the three dots.
 */
export const BreadcrumbsMenu = forwardRef<HTMLButtonElement, BreadcrumbsMenuProps>(
  function BreadcrumbsMenu(
    { items, label = "More pages", renderLink, className, children, ...props },
    ref,
  ) {
    return (
      <Menu>
        <MenuTrigger
          ref={ref}
          data-slot="breadcrumbs-menu"
          className={mergeClassName(
            [
              "relative inline-flex h-6 min-w-6 shrink-0 cursor-(--glowyx-cursor-action,pointer) items-center justify-center gap-1 rounded-sm bg-muted px-1 text-inherit",
              "hover:text-foreground data-popup-open:text-foreground forced-colors:border",
              "focus-visible:outline-hidden transition-[color,box-shadow] duration-150 focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring motion-reduce:transition-none",
              "[&>svg]:size-4 [&>svg]:shrink-0",
            ],
            className,
          )}
          {...props}
        >
          {children ?? <EllipsisIcon aria-hidden="true" />}
          <span data-slot="breadcrumbs-menu-label" className="sr-only">
            {label}
          </span>
        </MenuTrigger>
        <MenuContent align="start">
          {items.map((entry, index) => {
            const content = (
              <>
                {entry.icon}
                <span data-slot="breadcrumbs-menu-text">{entry.label}</span>
                {entry.current && (
                  <CheckIcon
                    aria-hidden="true"
                    data-slot="breadcrumbs-menu-check"
                    className="ms-auto"
                  />
                )}
              </>
            );
            const key = `${index} ${entry.href}`;
            return entry.href === undefined ? (
              <MenuItem key={key} disabled>
                {content}
              </MenuItem>
            ) : (
              <MenuLinkItem
                key={key}
                aria-current={entry.current ? "true" : undefined}
                {...linkProps(entry, renderLink)}
              >
                {content}
              </MenuLinkItem>
            );
          })}
        </MenuContent>
      </Menu>
    );
  },
);

const PHONE = "(width < 40rem)";

const hasMatchMedia = () => typeof window.matchMedia === "function";

function subscribeToPhone(onChange: () => void): () => void {
  if (!hasMatchMedia()) return () => {};
  const list = window.matchMedia(PHONE);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
}

/** The same width as `max-sm:` in the classes. Always `false` on a server. */
const useIsPhone = () =>
  useSyncExternalStore(
    subscribeToPhone,
    () => hasMatchMedia() && window.matchMedia(PHONE).matches,
    () => false,
  );

function absolute(href: string | undefined, base: string | undefined): string | undefined {
  if (href === undefined) return undefined;
  try {
    const url = new URL(href, base);
    return /^https?:$/.test(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** The trail as search engines read it, or `undefined` while an address isn't known in full. */
function listData(items: readonly BreadcrumbsEntry[], base: string | undefined) {
  const list = items.map(({ label, href }, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: label,
    item: absolute(href, base),
  }));
  // Only the page itself may go without its address.
  const known = items.every(
    ({ href }, index) =>
      list[index]?.item !== undefined || (index === items.length - 1 && href === undefined),
  );
  if (!known) return undefined;
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: list,
    // A label with "</script>" in it would end the element.
  }).replaceAll("<", "\\u003c");
}

export interface BreadcrumbsTrailOwnProps {
  /** The pages from the first to the current one. */
  items: readonly BreadcrumbsEntry[];
  /**
   * When the middle folds into a menu: `"width"` when there is no room, `"count"` when there are more
   * than `max` entries, `"none"` never, so that a long trail wraps. Default `"width"`, or `"count"`
   * with a `max`.
   */
  fold?: "width" | "count" | "none" | undefined;
  /** With `fold="count"`, how many entries stay, 3 or more. Default `4`. */
  max?: number | undefined;
  /**
   * What a window under 640px shows: `"parent"` only a link back to the page above, `"scroll"` the
   * whole trail in a row that scrolls, `"fold"` what fits. Default `"parent"`.
   */
  phone?: "parent" | "scroll" | "fold" | undefined;
  /** The mark between two entries. Default `"arrow"`. */
  separator?: "arrow" | "slash" | "dot" | undefined;
  /** The size of the text: `"sm"` is 12px, `"md"` 14px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** Draws an entry with your router's link: `(entry) => <Link to={entry.href} />`. */
  renderLink?: RenderLink | undefined;
  /**
   * Adds the trail as data for search engines. They want whole addresses: pass your site's, such as
   * `"https://example.com"`, or `true` when the entries have whole ones already. Default `false`.
   */
  structuredData?: boolean | string | undefined;
  /** Accessible name of the button that opens the folded entries. Default "More pages". */
  moreLabel?: string | undefined;
  /** The link back on a phone. Default ``(page) => `Back to ${page}` ``. */
  backLabel?: string | ((page: string) => string) | undefined;
}
export type BreadcrumbsTrailProps = BreadcrumbsTrailOwnProps & Omit<BreadcrumbsProps, "children">;

/**
 * Who gives way first once nothing is left to fold: the page above, then the first, last the current
 * one. So far apart, because a name that gives way by a fraction of a pixel has its dots already.
 */
const shrinking = {
  parent: "min-w-8 shrink-[1e10]",
  first: "min-w-5 shrink-[1e5]",
  current: "min-w-8 shrink-1",
};

/**
 * A whole trail from a list of pages. Its middle folds into a menu while there is no room for it, and
 * a phone gets a link back to the page above. Without an entry it draws nothing.
 */
export const BreadcrumbsTrail = forwardRef<HTMLElement, BreadcrumbsTrailProps>(
  function BreadcrumbsTrail(
    {
      items,
      max,
      fold = max === undefined ? "width" : "count",
      phone = "parent",
      separator = "arrow",
      size = "md",
      renderLink,
      structuredData = false,
      moreLabel,
      backLabel = (page) => `Back to ${page}`,
      className,
      ...props
    },
    ref,
  ) {
    const count = items.length;
    const last = count - 1;
    const hydrated = useHydrated();
    const isPhone = useIsPhone();
    const own = { parent: fold, scroll: "none", fold: "width" } as const;
    const now = isPhone ? own[phone] : fold;

    const isKept = (index: number) => index === 0 || index >= last - 1;
    const overflow = useOverflowItems({
      count,
      direction: "start",
      priority: (index) => (now !== "width" || isKept(index) ? Number.POSITIVE_INFINITY : 0),
    });
    const tooMany = now === "count" ? Math.max(0, count - Math.max(3, Math.trunc(max ?? 4))) : 0;
    const isFolded = (index: number) =>
      now === "width" ? overflow.hidden.has(index) : index > 0 && index <= tooMany;
    const folded = items.filter((_, index) => isFolded(index));
    // While something can still fold, the names keep their width: else they would shorten first.
    const shortens = now === "count" || (now === "width" && folded.length >= count - 3);

    const list = useRef<HTMLElement>(null);
    const listRef = useMergedRefs<HTMLElement>(list, overflow.ref);
    const scrolls = isPhone && phone === "scroll";
    useIsomorphicLayoutEffect(() => {
      const row = list.current;
      if (!scrolls || !row) return;
      // The end is what people look for. From right to left the browser counts down from 0.
      row.scrollLeft =
        getComputedStyle(row).direction === "rtl" ? -row.scrollWidth : row.scrollWidth;
    }, [scrolls, count]);

    if (count === 0) return null;

    /** The nearest page above that has an address. */
    const above = items
      .slice(0, last)
      .reverse()
      .find((entry) => entry.href !== undefined);
    const hasBack = phone === "parent" && above !== undefined;
    const data = structuredData
      ? listData(items, structuredData === true ? undefined : structuredData)
      : undefined;

    return (
      <Breadcrumbs
        ref={ref}
        // As wide as there is room. As wide as its content, it could never unfold in a flex row.
        className={cn("w-full min-w-0", className)}
        {...props}
      >
        {hasBack && (
          <BreadcrumbsLink
            data-slot="breadcrumbs-back"
            className={cn(
              "inline-flex max-w-full items-center gap-1.5 py-1 text-muted-foreground sm:hidden",
              size === "sm" ? "text-xs" : "text-sm",
            )}
            {...linkProps(above, renderLink)}
          >
            <ArrowLeftIcon
              aria-hidden="true"
              data-slot="breadcrumbs-back-icon"
              className="size-4 shrink-0 rtl:rotate-180"
            />
            <span data-slot="breadcrumbs-back-label" className="truncate">
              {typeof backLabel === "string" ? backLabel : backLabel(above.label)}
            </span>
          </BreadcrumbsLink>
        )}
        <BreadcrumbsList
          ref={listRef}
          size={size}
          render={
            phone === "scroll" ? (
              <ScrollFade axis="x" render={<ol />} className="[scrollbar-width:none]" />
            ) : undefined
          }
          className={cn(
            hasBack && "max-sm:hidden",
            fold === "width" && "flex-nowrap",
            phone !== "parent" && "max-sm:flex-nowrap",
            phone === "scroll" && "max-sm:-m-1 max-sm:p-1",
            // One line that is cut off, until it is known what fits. Then the focus rings need the room.
            fold === "width" && !hydrated && "overflow-hidden",
            phone === "fold" && !hydrated && "max-sm:overflow-hidden",
            // Elsewhere nothing scrolls, and the box that could would cut the focus rings off.
            phone === "scroll" && hydrated && "sm:overflow-visible",
          )}
        >
          {items.map((entry, index) => {
            const isLast = index === last;
            const part = isLast ? "current" : index === last - 1 ? "parent" : "first";
            const content = (
              <>
                {entry.icon}
                <span
                  data-slot="breadcrumbs-text"
                  className={cn("min-w-0", shortens && "truncate")}
                >
                  {entry.label}
                </span>
              </>
            );
            const classes =
              "inline-flex min-w-0 items-center gap-1.5 py-0.5 [&>svg]:size-4 [&>svg]:shrink-0";
            const title = shortens ? entry.label : undefined;
            const item = (
              <BreadcrumbsItem
                // biome-ignore lint/suspicious/noArrayIndexKey: an entry is its place in the trail, and labels may repeat
                key={index}
                ref={overflow.itemRef(index)}
                hidden={now === "count" && isFolded(index)}
                className={cn(
                  now === "none" ? "" : shortens && isKept(index) ? shrinking[part] : "shrink-0",
                  scrolls && "shrink-0",
                  now === "count" && isFolded(index) && "[&[hidden]]:hidden",
                )}
              >
                {index > 0 && <BreadcrumbsSeparator variant={separator} render={<span />} />}
                {isLast ? (
                  <BreadcrumbsPage className={classes} title={title}>
                    {content}
                  </BreadcrumbsPage>
                ) : entry.href === undefined ? (
                  <span data-slot="breadcrumbs-place" className={classes} title={title}>
                    {content}
                  </span>
                ) : (
                  <BreadcrumbsLink
                    className={classes}
                    title={title}
                    {...linkProps(entry, renderLink)}
                  >
                    {content}
                  </BreadcrumbsLink>
                )}
              </BreadcrumbsItem>
            );
            return index === 0 && folded.length > 0
              ? [
                  item,
                  <BreadcrumbsItem
                    key="more"
                    ref={now === "width" ? overflow.moreRef : undefined}
                    className="shrink-0"
                  >
                    <BreadcrumbsSeparator variant={separator} render={<span />} />
                    <BreadcrumbsMenu items={folded} label={moreLabel} renderLink={renderLink} />
                  </BreadcrumbsItem>,
                ]
              : item;
          })}
        </BreadcrumbsList>
        {data && (
          <script
            type="application/ld+json"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: React would write quotes as entities; "<" is escaped above
            dangerouslySetInnerHTML={{ __html: data }}
          />
        )}
      </Breadcrumbs>
    );
  },
);
