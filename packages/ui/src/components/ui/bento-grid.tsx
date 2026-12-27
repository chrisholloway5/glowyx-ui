"use client";

import { cn } from "cn";
import {
  Children,
  type CSSProperties,
  createContext,
  createElement,
  Fragment,
  forwardRef,
  isValidElement,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { closePlan, planTiles, readPlan } from "../../lib/bento-grid-plan.js";
import { cardClasses } from "../../lib/card-classes.js";
import {
  combine,
  layoutWriter,
  type RespondTo,
  type Responsive,
  type Space,
  type Steps,
  stepsOf,
} from "../../lib/layout-props.js";
import { textClasses } from "../../lib/type-classes.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { Grid } from "./grid.js";
import { LinkArea, LinkOverlay } from "./link-overlay.js";
import { SectionItemTitle, type SectionItemTitleOwnProps } from "./section-parts.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const warned = new Set<string>();

function warnOnce(message: string): void {
  try {
    if (warned.has(message) || process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  warned.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

type Level = 1 | 2 | 3 | 4 | 5 | 6;
type Placement = "top" | "bottom" | "side" | "behind";

export interface BentoTileOwnProps {
  /**
   * How much of the grid it takes: one cell, two beside each other, two below each other, two by two, or
   * a whole row. Never more columns than there are. Default `"sm"`.
   */
  size?: "sm" | "wide" | "tall" | "lg" | "full" | undefined;
  /** So many columns in place of those of `size`, or `"full"` for all of them. */
  columnSpan?: Responsive<number | "full"> | undefined;
  /** So many rows in place of those of `size`. */
  rowSpan?: Responsive<number> | undefined;
  /** Its name in the `layout` of the grid. */
  area?: string | undefined;
  /**
   * The surface: that of a card, a quiet one, a card with light from the side of its picture, the
   * brand's colour, or none. Default `"surface"`.
   */
  variant?: "surface" | "muted" | "glow" | "primary" | "plain" | undefined;
  /** Makes the whole tile one link, which is called by the title of its BentoTileText. */
  href?: string | undefined;
}

type Asked = Pick<BentoTileOwnProps, "size" | "columnSpan" | "rowSpan" | "area">;

/** What a grid tells one of its tiles. */
interface Place {
  asked: Asked;
  className: string;
  style: CSSProperties;
  isItem: boolean;
  headingLevel: Level | undefined;
}
const PlaceContext = createContext<Place | null>(null);

/** Columns and rows. */
const sizes: Record<NonNullable<BentoTileOwnProps["size"]>, readonly [number | "full", number]> = {
  sm: [1, 1],
  wide: [2, 1],
  tall: [1, 2],
  lg: [2, 2],
  full: ["full", 1],
};

/** The tiles, out of their fragments. In each of those the keys begin anew, so that of its own goes before. */
function tilesIn(
  children: ReactNode,
  around = "",
): { key: string; tile: ReactNode; asked: Asked }[] {
  return Children.toArray(children).flatMap((child, at) => {
    const element = unwrapElement(child);
    if (!isValidElement<Asked & { children?: ReactNode }>(element))
      return { key: `${around}${at}`, tile: child, asked: {} };
    const key = `${around}${element.key}`;
    return element.type === Fragment
      ? tilesIn(element.props.children, key)
      : { key, tile: child, asked: element.props };
  });
}

const count = (value: number) => (Number.isInteger(value) && value > 0 ? value : undefined);

/** One part of what was worked out for each width, without the widths at which it stays as it was. */
function changesOf<Made>(steps: Steps<Made>, read: (made: Made) => string): Steps<string> {
  let last: string | undefined;
  return stepsOf(steps as Responsive<Made>, (made) => {
    const value = read(made);
    if (value === last) return undefined;
    last = value;
    return value;
  });
}

export interface BentoGridOwnProps {
  /** How many equal columns. Default `{ base: 1, sm: 2, lg: 4 }`. */
  columns?: Responsive<number> | undefined;
  /**
   * A drawn plan: a text for each row, with the `area` of a tile for each column. From its width on it
   * takes the place of `columns` and of the sizes: `{ lg: ["big big a", "big big b"] }`. A dot is a cell
   * that stays empty.
   */
  layout?: Responsive<readonly string[]> | undefined;
  /**
   * The least height of a row, which grows with what is in it. `"equal"` makes all rows as high as the
   * highest. In one column each tile is as high as what is in it. Default `44`, which is 11rem.
   */
  rowHeight?: Responsive<"auto" | "equal" | Space> | undefined;
  /** The room between the tiles. Default `4`. */
  gap?: Responsive<Space> | undefined;
  /** Lets tiles grow over the room that is left beside and below them. Default `true`. */
  fill?: boolean | undefined;
  /** The level of the tiles' titles. Default: one below the title of the Section it stands in. */
  headingLevel?: Level | undefined;
  /** What the widths in the other props are widths of. Default `"screen"`. */
  respondTo?: RespondTo | undefined;
}

export type BentoGridProps = BentoGridOwnProps & Omit<PartProps<"div">, keyof BentoGridOwnProps>;

/**
 * Tiles of different sizes that close to a full rectangle at every width, in the order in which they are
 * written. With `render={<ul />}` it is a list, and its tiles are the items.
 */
export const BentoGrid = forwardRef<HTMLElement, BentoGridProps>(function BentoGrid(
  {
    columns = { base: 1, sm: 2, lg: 4 },
    layout,
    rowHeight = 44,
    gap = 4,
    fill = true,
    headingLevel,
    respondTo = "screen",
    className,
    style,
    children,
    ...props
  },
  ref,
) {
  const tiles = tilesIn(children);
  if (tiles.length === 0) return null;

  const counts = stepsOf(columns, count);
  const plans = stepsOf(
    // An array is one plan, and not one for each width.
    (Array.isArray(layout) ? { base: layout } : layout) as typeof layout,
    (rows) => {
      const plan = readPlan(rows);
      if (typeof plan !== "string") return { plan };
      warnOnce(`BentoGrid: it can't use its layout, as ${plan}.`);
      return undefined;
    },
  );
  const spans = tiles.map(({ asked }) => {
    const [across, down] = sizes[asked.size ?? "sm"] ?? sizes.sm;
    return {
      columns: stepsOf(asked.columnSpan ?? across, (each) =>
        each === "full" ? Number.POSITIVE_INFINITY : count(each),
      ),
      rows: stepsOf(asked.rowSpan ?? down, count),
    };
  });
  const areas = new Set(tiles.flatMap(({ asked }) => asked.area ?? []));

  const steps = combine(
    [counts, plans, ...spans.flatMap(({ columns, rows }) => [columns, rows])],
    (now) => {
      const drawn = now(plans);
      const plan = drawn && closePlan(drawn.plan, areas);
      const width = plan?.[0]?.length ?? now(counts) ?? 1;
      const wanted = spans.map(({ columns, rows }) => ({
        columns: Math.min(now(columns) ?? 1, width),
        // One below the other, they need no more room than what is in them.
        rows: width === 1 ? 1 : (now(rows) ?? 1),
      }));
      const named = new Set(plan?.flat());
      const areaOf = (at: number) => {
        const area = tiles[at]?.asked.area;
        return area && named.has(area) ? area : undefined;
      };
      // Those that the plan has no place for go on below it.
      const { spans: closed, hole } = planTiles(
        wanted.filter((_, at) => !areaOf(at)),
        width,
        { fill },
      );
      if (fill && hole)
        warnOnce(
          `BentoGrid: with ${width} columns there is a hole in row ${hole.row + 1}, column ${hole.column + 1}${hole.tile === undefined ? "" : `, where tile ${hole.tile + 1} doesn't fit`}. Give that one another size or another place.`,
        );
      return {
        width,
        areas: plan ? plan.map((line) => `"${line.join(" ")}"`).join(" ") : "none",
        tiles: tiles.map((_, at) => {
          const area = areaOf(at);
          if (area) return [area, area];
          const { columns, rows } = closed.shift() ?? { columns: 1, rows: 1 };
          return [`span ${columns}`, `span ${rows}`];
        }),
      };
    },
  );

  const widths = stepsOf(steps as Responsive<{ width: number }>, ({ width }) => width);
  const heights = stepsOf(rowHeight, (each) => each);
  const grid = layoutWriter(respondTo);
  if (layout)
    grid.write(
      "bento-areas",
      "[grid-template-areas:var(--glowyx-bento-areas)]",
      changesOf(steps, ({ areas }) => areas),
    );

  const element = unwrapElement(props.render);
  const isList = isValidElement(element) && (element.type === "ul" || element.type === "ol");

  return (
    <Grid
      ref={ref}
      data-slot="bento-grid"
      // Safari forgets that it is a list once the bullets are gone.
      role={isList ? "list" : undefined}
      {...props}
      columns={widths}
      rowHeight={combine([widths, heights], (now) =>
        now(widths) === 1 ? "auto" : (now(heights) ?? "auto"),
      )}
      gap={gap}
      respondTo={respondTo}
      className={cn("w-full", isList && "list-none", grid.classes, className)}
      style={{ ...grid.style, ...style }}
    >
      {tiles.map(({ key, tile, asked }, at) => {
        const { classes, style, write } = layoutWriter(respondTo);
        write(
          "bento-column",
          "col-(--glowyx-bento-column)",
          changesOf(steps, ({ tiles }) => tiles[at]?.[0] ?? "auto"),
        );
        write(
          "bento-row",
          "row-(--glowyx-bento-row)",
          changesOf(steps, ({ tiles }) => tiles[at]?.[1] ?? "auto"),
        );
        return (
          <PlaceContext.Provider
            key={key}
            value={{ asked, className: cn(classes), style, isItem: isList, headingLevel }}
          >
            {tile}
          </PlaceContext.Provider>
        );
      })}
    </Grid>
  );
});

interface Tile {
  href: string | undefined;
  media: Placement | undefined;
  headingLevel: Level | undefined;
  /** Called by the title that is the tile's link. */
  name: () => void;
}
const TileContext = createContext<Tile | null>(null);

/** Where the picture stands: the words, the surface and the share of the room go by it. */
function mediaIn(children: ReactNode): Placement | undefined {
  for (const child of Children.toArray(children)) {
    const element = unwrapElement(child);
    if (!isValidElement<BentoTileMediaOwnProps>(element)) continue;
    // A component of somebody's own with the media in it hands the placement on.
    if (typeOf(element) === BentoTileMedia || element.props.placement)
      return element.props.placement ?? "top";
  }
  return undefined;
}

/** The edge that catches the light, which only a dark surface shows. */
const edge =
  "inset-shadow-[0_1px_0_color-mix(in_oklab,--theme(--color-foreground)_calc(10%_*_var(--glow-dark,0)),transparent)]";

const variants: Record<NonNullable<BentoTileOwnProps["variant"]>, string> = {
  surface: edge,
  // A clear line stays: it is what forced colours leave of the shape.
  muted: "border-transparent bg-muted shadow-none",
  glow: cn(
    edge,
    "before:absolute before:inset-0 before:-z-1 before:content-['']",
    "before:bg-[radial-gradient(100%_130%_at_var(--glowyx-bento-light,50%_0%),color-mix(in_oklab,var(--glow-1,--theme(--color-primary))_calc(22%_+_14%_*_var(--glow-dark,0)),transparent),transparent)]",
    "data-[media=bottom]:[--glowyx-bento-light:50%_100%] data-[media=side]:[--glowyx-bento-light:100%_50%] rtl:data-[media=side]:[--glowyx-bento-light:0%_50%]",
    "before:opacity-70 before:transition-opacity before:duration-300 hover:before:opacity-100 motion-reduce:before:transition-none forced-colors:before:hidden print:before:hidden",
  ),
  /*
   * What is in it takes its colours from the tile's two, under names of their own: on one element
   * `--primary` can't be made from `--primary`. Red and green can't be read on every brand's colour, so
   * they go as well: the words say what they mean. Not in a drawing that fills the media: it has a ground
   * of its own.
   */
  primary: cn(
    "border-transparent bg-primary text-primary-foreground shadow-none [print-color-adjust:exact]",
    "[--glowyx-bento-brand:var(--primary)] [--glowyx-bento-ink:var(--primary-foreground)]",
    "*:not-has-[>svg]:[--glowyx-bento-tint:color-mix(in_oklab,var(--glowyx-bento-ink)_10%,var(--glowyx-bento-brand))]",
    "*:not-has-[>svg]:[--background:var(--glowyx-bento-brand)] *:not-has-[>svg]:[--foreground:var(--glowyx-bento-ink)] *:not-has-[>svg]:[--card:var(--glowyx-bento-brand)] *:not-has-[>svg]:[--card-foreground:var(--glowyx-bento-ink)]",
    "*:not-has-[>svg]:[--primary:var(--glowyx-bento-ink)] *:not-has-[>svg]:[--primary-foreground:var(--glowyx-bento-brand)] *:not-has-[>svg]:[--primary-hover:initial] *:not-has-[>svg]:[--primary-active:initial] *:not-has-[>svg]:[--ring:var(--glowyx-bento-ink)]",
    "*:not-has-[>svg]:[--muted:var(--glowyx-bento-tint)] *:not-has-[>svg]:[--muted-foreground:var(--glowyx-bento-ink)] *:not-has-[>svg]:[--secondary:var(--glowyx-bento-tint)] *:not-has-[>svg]:[--secondary-foreground:var(--glowyx-bento-ink)] *:not-has-[>svg]:[--accent:var(--glowyx-bento-tint)] *:not-has-[>svg]:[--accent-foreground:var(--glowyx-bento-ink)]",
    "*:not-has-[>svg]:[--border:color-mix(in_oklab,var(--glowyx-bento-ink)_30%,var(--glowyx-bento-brand))] *:not-has-[>svg]:[--input:color-mix(in_oklab,var(--glowyx-bento-ink)_60%,var(--glowyx-bento-brand))]",
    "*:not-has-[>svg]:[--destructive:var(--glowyx-bento-ink)] *:not-has-[>svg]:[--destructive-foreground:var(--glowyx-bento-brand)] *:not-has-[>svg]:[--success:var(--glowyx-bento-ink)] *:not-has-[>svg]:[--success-foreground:var(--glowyx-bento-brand)]",
  ),
  plain:
    "gap-x-6 border-transparent bg-transparent shadow-none *:data-[slot=bento-tile-media]:rounded-(--glowyx-radius-media,--theme(--radius-xl)) *:data-[slot=bento-tile-text]:px-0",
};

/** How the words and the picture share the tile. */
const shares: Record<Placement, string> = {
  top: "",
  bottom: "",
  // Beside each other where there is room for two of 12rem, or else one below the other.
  side: "grid auto-rows-[1fr] grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] grid-rows-[auto]",
  behind: "grid grid-cols-[minmax(0,1fr)]",
};

export type BentoTileProps = BentoTileOwnProps & Omit<PartProps<"div">, keyof BentoTileOwnProps>;

/**
 * One tile. The grid reads its size from the props of its own children: a component of yours around a
 * tile takes them too.
 */
export const BentoTile = forwardRef<HTMLElement, BentoTileProps>(function BentoTile(
  {
    size = "sm",
    columnSpan,
    rowSpan,
    area,
    variant = "surface",
    href,
    className,
    style,
    children,
    ...props
  },
  ref,
) {
  const place = useContext(PlaceContext);
  const media = mediaIn(children);
  const { asked, headingLevel } = place ?? {};
  const isNamed = useRef(false);
  const tile = useMemo<Tile>(
    () => ({
      href,
      media,
      headingLevel,
      name() {
        isNamed.current = true;
      },
    }),
    [href, media, headingLevel],
  );

  const isUnseen =
    asked !== undefined &&
    (size !== (asked.size ?? "sm") ||
      area !== asked.area ||
      (columnSpan === undefined) !== (asked.columnSpan === undefined) ||
      (rowSpan === undefined) !== (asked.rowSpan === undefined));
  useEffect(() => {
    if (isUnseen)
      warnOnce(
        "BentoTile: its grid can't see its size, as it stands in a component of its own. Give that component the same size, columnSpan, rowSpan or area.",
      );
    // The effects of what is in the tile have run by now.
    if (href !== undefined && !isNamed.current)
      warnOnce(
        `BentoTile: nothing leads to "${href}", as the tile has no BentoTileText with a title, which would be the link.`,
      );
  }, [isUnseen, href]);

  return (
    <LinkArea
      ref={ref}
      render={place?.isItem ? <li /> : undefined}
      lift
      data-slot="bento-tile"
      data-variant={variant}
      data-size={size}
      data-media={media}
      {...props}
      className={cn(
        cardClasses,
        "gap-0 overflow-clip py-0",
        variants[variant],
        media && shares[media],
        place?.className,
        className,
      )}
      style={{ ...place?.style, ...style }}
    >
      <TileContext.Provider value={tile}>{children}</TileContext.Provider>
    </LinkArea>
  );
});

export interface BentoTileMediaOwnProps {
  /**
   * Above the words, below them, at the end of their lines, or behind them. At the side it needs a tile of
   * 24rem: in a narrower one it is below. Default `"top"`.
   */
  placement?: Placement | undefined;
  /** Lets it run out towards the words. Default `false`. */
  fade?: boolean | undefined;
}

export type BentoTileMediaProps = BentoTileMediaOwnProps &
  Omit<PartProps<"div">, keyof BentoTileMediaOwnProps>;

const stands: Record<Placement, string> = {
  top: "order-first",
  bottom: "order-last justify-end",
  side: "order-last",
  behind: "dark col-start-1 row-start-1",
};

const fades: Record<Placement, string> = {
  top: "[mask-image:linear-gradient(to_bottom,black_55%,transparent)]",
  bottom: "[mask-image:linear-gradient(to_top,black_55%,transparent)]",
  // The words are beside it or above it, so it runs out on both sides. A mask doesn't turn with the page.
  side: "[mask-composite:intersect] [mask-image:linear-gradient(to_left,black_70%,transparent),linear-gradient(to_top,black_70%,transparent)] rtl:[mask-image:linear-gradient(to_right,black_70%,transparent),linear-gradient(to_top,black_70%,transparent)]",
  behind: "",
};

/**
 * What a tile shows beside its words. A picture directly in it fills it and is cut to it. Anything else,
 * such as a chart, keeps its height, and the tile grows with it.
 */
export const BentoTileMedia = forwardRef<HTMLElement, BentoTileMediaProps>(function BentoTileMedia(
  { placement = "top", fade = false, ...props },
  ref,
) {
  return usePart(
    "div",
    "bento-tile-media",
    cn(
      "relative flex min-w-0 flex-[999_0_auto] flex-col justify-center overflow-clip",
      "[&>:is(img,svg,picture,video,[data-slot=image])]:absolute [&>:is(img,svg,picture,video,[data-slot=image])]:inset-0 [&>:is(img,svg,picture,video,[data-slot=image])]:size-full [&>:is(img,svg,picture,video,[data-slot=image])]:rounded-none [&>:is(img,video)]:object-cover [&>picture>img]:size-full [&>picture>img]:object-cover",
      // Lower than this nobody sees what is on it.
      "has-[>:is(img,svg,picture,video,[data-slot=image])]:min-h-40",
      "transition-[filter] duration-200 motion-reduce:transition-none [[data-link-area]:has([data-slot=link-overlay]:hover)_&]:brightness-105",
      stands[placement],
      fade && fades[placement],
    ),
    props,
    ref,
    { "data-placement": placement },
  );
});

export interface BentoTileTextOwnProps {
  /** What the tile is about, as a heading. */
  title?: ReactNode | undefined;
  /** A sentence or two about it. */
  description?: ReactNode | undefined;
  /** A small picture at the head of the tile, for the eye only. */
  icon?: ReactNode | undefined;
  /** The size of the title. Default `"sm"`. */
  size?: SectionItemTitleOwnProps["size"] | undefined;
  /** Where the lines begin. Default `"start"`. */
  align?: "start" | "center" | undefined;
  /** The level of this title, in place of the grid's `headingLevel`. */
  headingLevel?: Level | undefined;
}

export type BentoTileTextProps = BentoTileTextOwnProps &
  Omit<PartProps<"div">, keyof BentoTileTextOwnProps>;

/**
 * The words of a tile, and after them what you put into it. They stand at its foot, so that those of
 * neighbours are level, and the icon at its head.
 */
export const BentoTileText = forwardRef<HTMLElement, BentoTileTextProps>(function BentoTileText(
  { title, description, icon, size = "sm", align = "start", headingLevel, children, ...props },
  ref,
) {
  const tile = useContext(TileContext);
  const level = headingLevel ?? tile?.headingLevel;
  const href = title ? tile?.href : undefined;
  const name = tile?.name;
  useEffect(() => {
    if (href !== undefined) name?.();
  }, [href, name]);

  return usePart(
    "div",
    "bento-tile-text",
    cn(
      "flex min-w-0 flex-auto flex-col justify-end gap-1.5 wrap-break-word p-(--glowyx-card-pad,var(--glowyx-pad-card,--spacing(6)))",
      align === "center" && "items-center text-center",
      // Light words need 60% black on a white picture. It is there from the first line on, and runs out
      // in the empty room above it.
      tile?.media === "behind" &&
        "dark z-1 col-start-1 row-start-1 self-end bg-[linear-gradient(to_top,rgb(0_0_0/0.8),rgb(0_0_0/0.6)_calc(100%_-_4.5rem),rgb(0_0_0/0.3)_calc(100%_-_2.25rem),transparent)] pt-18 text-foreground [print-color-adjust:exact] *:[--muted-foreground:var(--foreground)] forced-colors:bg-[Canvas] forced-colors:pt-(--glowyx-card-pad,var(--glowyx-pad-card,--spacing(6)))",
    ),
    {
      ...props,
      children: (
        <>
          {icon && (
            <span
              aria-hidden="true"
              data-slot="bento-tile-icon"
              className="mb-auto flex pb-4 text-primary [&>svg:not([class*='size-'])]:size-6"
            >
              {icon}
            </span>
          )}
          {title && (
            <SectionItemTitle
              data-slot="bento-tile-title"
              size={size}
              render={level && createElement(`h${level}`)}
            >
              {href === undefined ? title : <LinkOverlay href={href}>{title}</LinkOverlay>}
            </SectionItemTitle>
          )}
          {description && (
            <p
              data-slot="bento-tile-description"
              className={textClasses({ size: "body-sm", tone: "muted", wrap: "pretty" })}
            >
              {description}
            </p>
          )}
          {children}
        </>
      ),
    },
    ref,
    { "data-align": align },
  );
});
