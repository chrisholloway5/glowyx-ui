"use client";

import { cn } from "cn";
import {
  Children,
  type CSSProperties,
  Fragment,
  forwardRef,
  isValidElement,
  type Key,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useRef,
} from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import {
  combine,
  layoutWriter,
  type Responsive,
  type Space,
  type Steps,
  stepsOf,
} from "../../lib/layout-props.js";
import { type MasonryPlan, masonryPlan } from "../../lib/masonry-plan.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { Grid, type GridOwnProps, type GridProps } from "./grid.js";

export interface MasonryOwnProps<Item>
  extends Pick<GridOwnProps, "minItemWidth" | "maxColumns" | "gap" | "respondTo"> {
  /** What the cards show, in the order in which people read it. */
  items?: readonly Item[] | undefined;
  /** Draws the card of one item. Or the cards themselves, without `items`. */
  children?: (ReactNode | ((item: Item, index: number) => ReactNode)) | undefined;
  /**
   * What tells an item from the others. Default: the item itself when it is a text or a number, else its
   * place in the list.
   */
  getKey?: ((item: Item, index: number) => Key) | undefined;
  /** So many columns, or a number for each width. Without it there are as many as fit. */
  columns?: Responsive<number> | undefined;
  /**
   * `"balanced"` puts the next card into the shortest column. `"rows"` deals the cards out in turn, so
   * that each row reads in order, and the columns end where they end. Default `"balanced"`.
   */
  order?: "balanced" | "rows" | undefined;
  /**
   * How much shorter than the next column another one has to be before a card goes there, in px. Default
   * 16.
   */
  tolerance?: number | undefined;
  /**
   * About how high a card will be, in px. A server packs the cards by that, so that little moves later.
   * For `columns`: it can't know how many of a least width will fit.
   */
  estimate?: ((item: Item, index: number) => number) | undefined;
  /** Fades new cards in, and lets the others glide when some come or go. Default false. */
  animate?: boolean | undefined;
}

export type MasonryProps<Item = unknown> = MasonryOwnProps<Item> &
  Omit<
    GridProps,
    | keyof MasonryOwnProps<Item>
    // A wall has neither rows nor cells.
    | "rows"
    | "rowHeight"
    | "rowGap"
    | "columnGap"
    | "fit"
    | "align"
    | "justify"
    | "dense"
  >;

interface Look {
  tolerance: number;
  /** Whether cards glide when some come or go. */
  glides: boolean;
}

/** What a server makes of the guesses for one width. */
interface Guess extends MasonryPlan {
  count: number;
}

/** What was done last. */
interface Packed extends Guess {
  tolerance: number;
  cards: readonly HTMLElement[];
}

const GLIDE = 200;
const px = (value: string) => Number.parseFloat(value) || 0;

/** Packs the cards that are in `host` now. */
function pack(
  host: HTMLElement,
  { tolerance, glides }: Look,
  last: Packed | undefined,
  isNewWidth: boolean,
): Packed | undefined {
  const cards = [...host.children] as HTMLElement[];
  const isSeen = cards.map((card) => card.getBoundingClientRect().top < window.innerHeight);
  // A card in a column that is gone would make the grid add one.
  if (isNewWidth) for (const card of cards) card.style.gridArea = "";

  const { gridTemplateColumns, columnGap, display, direction } = getComputedStyle(host);
  const tracks = gridTemplateColumns.split(" ");
  const count = tracks.length;
  if (count < 2) {
    host.style.gridTemplateRows = "";
    host.style.rowGap = "";
    for (const card of cards) card.style.gridArea = "";
    return undefined;
  }

  const styles = cards.map((card) => getComputedStyle(card));
  const isSame = last?.count === count && last.tolerance === tolerance;
  const changed = isSame ? cards.findIndex((card, at) => card !== last.cards[at]) : -1;
  const gap = px(columnGap);
  // One that people see keeps its column, whatever grows: only what is below it moves. Those further down
  // are packed anew. At first the columns are those that the server has guessed, and none is kept for
  // another order.
  const kept = isSame
    ? last.columns
    : last && last.tolerance !== tolerance
      ? []
      : styles.map((each) => Number(each.gridColumnStart) - 1);
  const until = isSeen.lastIndexOf(true) + 1;
  const plan = masonryPlan(
    styles.map(({ blockSize }) => px(blockSize)),
    { count, gap, tolerance, kept: kept.slice(0, changed < 0 ? until : Math.min(changed, until)) },
  );

  // Some browsers stack the cards themselves, and only have to be told the columns.
  const stacks = display.includes("lanes");
  host.style.gridTemplateRows = stacks ? "" : plan.rows.map((row) => `${row}px`).join(" ");
  host.style.rowGap = stacks ? "" : "0px";
  const step = (px(tracks[0] ?? "") + gap) * (direction === "rtl" ? -1 : 1);
  const isMoving =
    glides &&
    isSame &&
    changed >= 0 &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  cards.forEach((card, at) => {
    const column = plan.columns[at] ?? 0;
    const top = plan.tops[at] ?? 0;
    card.style.gridArea = stacks ? `auto / ${column + 1}` : (plan.areas[at] ?? "");
    const from = isMoving ? last.cards.indexOf(card) : -1;
    const x = ((last?.columns[from] ?? column) - column) * step;
    const y = (last?.tops[from] ?? top) - top;
    if (x || y) {
      card.animate?.([{ translate: `${x}px ${y}px` }, { translate: "0px 0px" }], {
        duration: GLIDE,
        easing: "ease-out",
        // One that still glides goes on from where it is.
        composite: "add",
      });
    }
  });
  return { ...plan, cards, count, tolerance };
}

/** Packs the cards in `host` before they are painted, whenever one of them or the room changes its size. */
function packer(host: HTMLElement) {
  const watched = new Set<Element>();
  let look: Look;
  let last: Packed | undefined;
  let width = 0;
  let isAsked = false;
  let frame = 0;

  const observer = new ResizeObserver((entries) => {
    const before = width;
    for (const { target, contentBoxSize } of entries) {
      if (target === host) width = contentBoxSize[0]?.inlineSize ?? 0;
      else isAsked = true;
    }
    const isNewWidth = width !== before;
    // Nothing has a height in a tab that is closed. It comes back here when that opens.
    if (width === 0 || !(isAsked || isNewWidth)) return;
    isAsked = false;
    // Its own height changes now. That is no news, and the browser would report a loop.
    observer.unobserve(host);
    last = pack(host, look, last, isNewWidth);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => observer.observe(host));
  });

  return {
    host,
    /** After each render: the cards may be others. */
    ask(now: Look) {
      look = now;
      isAsked = true;
      for (const card of watched) {
        if (card.parentNode === host) continue;
        observer.unobserve(card);
        watched.delete(card);
      }
      for (const card of host.children) {
        if (watched.has(card)) continue;
        observer.observe(card);
        watched.add(card);
      }
      // Off first: the browser says nothing about one that it watches already.
      observer.unobserve(host);
      observer.observe(host);
    },
    stop() {
      cancelAnimationFrame(frame);
      observer.disconnect();
    },
  };
}

/** The children, out of their fragments. In each of those the keys begin anew, so its own goes before. */
function cardsIn(children: ReactNode, around = ""): [Key, ReactNode][] {
  return Children.toArray(children).flatMap((child, at): [Key, ReactNode][] => {
    const element = unwrapElement(child);
    if (!isValidElement<{ children?: ReactNode }>(element)) return [[`${around}${at}`, child]];
    const key = `${around}${element.key}`;
    return element.type === Fragment ? cardsIn(element.props.children, key) : [[key, child]];
  });
}

const isKey = (item: unknown): item is string | number =>
  typeof item === "string" || typeof item === "number";

/** What may stand in the element that `render` names. */
function itemTag(render: MasonryProps["render"]): "li" | "div" {
  const element = unwrapElement(render);
  const type = isValidElement(element) ? element.type : undefined;
  return type === "ul" || type === "ol" || type === "menu" ? "li" : "div";
}

/** A gap in px, as well as a server can know it. */
function pxOf(space: Space): number {
  const text = String(space).trim();
  const unit = text.endsWith("rem") ? 16 : text.endsWith("px") ? 1 : 4;
  return Number.parseFloat(text) * unit || 0;
}

/** Whether the caller's classes leave the display alone, as `hidden` doesn't. */
const isGrid = (className: string | undefined) => cn("grid", className).split(" ").includes("grid");

const Wall = forwardRef<HTMLElement, MasonryProps>(function Masonry(
  {
    items = [],
    children,
    getKey,
    columns,
    minItemWidth = columns === undefined ? 64 : undefined,
    gap = 6,
    order = "balanced",
    tolerance = 16,
    estimate,
    animate = false,
    className,
    style,
    ...props
  },
  forwardedRef,
) {
  const isDrawn = typeof children === "function";
  const cards = isDrawn
    ? items.map((item, at): [Key, ReactNode] => [
        getKey?.(item, at) ?? (isKey(item) ? item : at),
        children(item, at),
      ])
    : cardsIn(children);
  const slack = order === "rows" ? Number.POSITIVE_INFINITY : tolerance;

  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs(root, forwardedRef);
  const packing = useRef<ReturnType<typeof packer> | null>(null);
  // After each render, since only the page says whether the cards are the same.
  useIsomorphicLayoutEffect(() => {
    const host = root.current;
    if (packing.current?.host !== host) {
      packing.current?.stop();
      packing.current = host && typeof ResizeObserver !== "undefined" ? packer(host) : null;
    }
    packing.current?.ask({ tolerance: slack, glides: animate });
  });
  useIsomorphicLayoutEffect(
    () => () => {
      packing.current?.stop();
      packing.current = null;
    },
    [],
  );

  // What a server can do: rows in the shares of the guesses, all as high as the fullest one needs.
  const guesses =
    isDrawn && estimate && minItemWidth === undefined
      ? // Whole numbers, and none without a height: two cards would lie on each other.
        items.map((item, at) => {
          const guess = estimate(item, at);
          return Number.isFinite(guess) ? Math.max(1, Math.round(guess)) : 1;
        })
      : [];
  const isGuessed = guesses.length > 0;
  const counts = stepsOf(columns, (count) =>
    Number.isInteger(count) && count > 0 ? count : undefined,
  );
  const gaps = stepsOf(gap, pxOf);
  const plans: Steps<Guess> = isGuessed
    ? combine([counts, gaps], (now) => {
        const count = now(counts) ?? 1;
        return {
          count,
          ...masonryPlan(guesses, { count, gap: Math.round(now(gaps) ?? 0), tolerance: slack }),
        };
      })
    : {};
  const guessed = (read: (plan: Guess) => string) => stepsOf(plans as Responsive<Guess>, read);
  const wall = layoutWriter(props.respondTo);
  wall.write(
    "masonry-rows",
    "not-supports-[display:grid-lanes]:grid-rows-(--glowyx-masonry-rows)",
    guessed(({ count, rows }) =>
      count > 1 ? rows.map((row) => `minmax(0,${row}fr)`).join(" ") : "none",
    ),
  );

  const Tag = itemTag(props.render);
  return (
    <Grid
      data-slot="masonry"
      data-order={order}
      // Safari forgets that it is a list once the bullets are gone.
      role={Tag === "li" ? "list" : undefined}
      {...props}
      ref={ref}
      columns={columns}
      minItemWidth={minItemWidth}
      gap={gap}
      align="start"
      className={cn(
        isGrid(className) && "supports-[display:grid-lanes]:[display:grid-lanes]",
        "[flow-tolerance:var(--glowyx-masonry-tolerance)]",
        // On paper the columns have another width, so what was measured is wrong there.
        "print:grid-rows-none! print:gap-y-(--glowyx-gap)!",
        isGuessed && "not-supports-[display:grid-lanes]:gap-y-0",
        wall.classes,
        className,
      )}
      style={
        {
          "--glowyx-masonry-tolerance": Number.isFinite(slack) ? `${slack}px` : "infinite",
          ...wall.style,
          ...style,
        } as CSSProperties
      }
    >
      {cards.map(([key, card], at) => {
        const own = layoutWriter(props.respondTo);
        own.write(
          "masonry-area",
          "not-supports-[display:grid-lanes]:[grid-area:var(--glowyx-masonry-area)]",
          guessed(({ count, areas }) => (count > 1 && areas[at]) || "auto"),
        );
        // A gap between the rows would count wherever a card begins in another column. So each card has
        // its own below it, but for the last one of a column.
        own.write(
          "masonry-foot",
          "not-supports-[display:grid-lanes]:mb-(--glowyx-masonry-foot) print:mb-0!",
          guessed(({ rows, areas }) =>
            areas[at]?.endsWith(` ${rows.length + 1}`) ? "0px" : "var(--glowyx-gap)",
          ),
        );
        return (
          <Tag
            key={key}
            data-slot="masonry-item"
            className={cn(
              "grid min-w-0 list-none grid-cols-[minmax(0,1fr)] empty:hidden",
              "print:break-inside-avoid print:[grid-area:auto]!",
              animate &&
                "transition-[opacity,translate] duration-200 ease-out starting:translate-x-0 starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none",
              own.classes,
            )}
            style={own.style}
          >
            {card}
          </Tag>
        );
      })}
    </Grid>
  );
});

/**
 * Packs cards of different heights into columns without holes between them. What is read and reached
 * with Tab stays in the order of the list, and near the rows that one sees.
 */
export const Masonry = Wall as <Item>(
  props: MasonryProps<Item> & RefAttributes<HTMLElement>,
) => ReactElement;
