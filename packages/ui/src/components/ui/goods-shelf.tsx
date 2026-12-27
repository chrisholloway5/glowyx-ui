"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { LinkArea, LinkOverlay, type LinkOverlayProps } from "./link-overlay.js";

/** How large a thing is as it stands there, in centimetres or any other measure, the same for all. */
export interface GoodsShelfSize {
  width: number;
  height: number;
}

/** What is drawn lowest, as a part of the tallest: below that nobody would see what it is. */
const LEAST = 0.22;

const isSize = (size: GoodsShelfSize | null | undefined): size is GoodsShelfSize =>
  size != null && size.width > 0 && size.height > 0;

interface Scale {
  tallest: number;
  widest: number;
  /** Whether all are drawn to one scale. */
  isTrue: boolean;
  drawn: (size: GoodsShelfSize | null | undefined) => GoodsShelfSize;
}

/**
 * All to one scale, as long as the smallest can still be seen. Beside something five times as high the
 * small ones are drawn larger than life, by a rule that keeps their order: a mug never passes a jug.
 */
function scaleOf(sizes: readonly (GoodsShelfSize | null | undefined)[]): Scale {
  const known = sizes.filter(isSize);
  const heights = known.map(({ height }) => height);
  const tallest = Math.max(...heights, 0) || 1;
  const least = (Math.min(...heights, tallest) || tallest) / tallest;
  const power = least < LEAST ? Math.log(LEAST) / Math.log(least) : 1;
  const drawn: Scale["drawn"] = (size) => {
    // One that nobody has measured stands there as a middling thing.
    if (!isSize(size)) return { width: tallest * 0.6, height: tallest * 0.6 };
    const height = tallest * Math.min(size.height / tallest, 1) ** power;
    return { width: (size.width * height) / size.height, height };
  };
  return {
    tallest,
    widest: Math.max(...sizes.map((size) => drawn(size).width), 0) || tallest,
    isTrue: power === 1,
    drawn,
  };
}

const ShelfContext = createContext<Scale>(scaleOf([]));

export interface GoodsShelfOwnProps {
  /** The sizes of all that stand on it, which its scale is worked out from. One without a size is `null`. */
  sizes: readonly (GoodsShelfSize | null | undefined)[];
  /** How high the boards stand above each other, and how many goods find room on one. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Leaves the end of a board free that isn't full, or spreads what is there over whole boards. Default `"start"`. */
  arrange?: "start" | "spread" | undefined;
  /** A GoodsShelfItem for each, with a `key`. */
  children?: ReactNode | undefined;
}

export type GoodsShelfProps = GoodsShelfOwnProps & Omit<PartProps<"ul">, keyof GoodsShelfOwnProps>;

const roomFor = {
  sm: "[--goods-shelf-height:var(--glowyx-goods-shelf-height,8rem)] [--goods-shelf-column:8.5rem]",
  md: "[--goods-shelf-height:var(--glowyx-goods-shelf-height,12rem)] [--goods-shelf-column:11.5rem]",
  lg: "[--goods-shelf-height:var(--glowyx-goods-shelf-height,16rem)] [--goods-shelf-column:15rem]",
};

// Two beside each other on a phone, and one where the text is so large that two would have no room.
const least = "max(6.5rem,min(50%,var(--goods-shelf-column)))";
const tracks = (kind: "fill" | "fit", width: string) =>
  `repeat(auto-${kind},minmax(min(100%,${width}),1fr))`;

/**
 * All on one board where they fit, else on two or more that are equally full: the width of a column is
 * that of the first number of columns that has room. A number that would leave one thing alone on the
 * last board is passed over for a smaller one that doesn't. Where none is left it has to be alone: seven
 * things on three columns, or any odd number on two.
 */
function spread(count: number): string {
  const boards = Array.from({ length: Math.ceil(count / 2) }, (_, at) => at + 1);
  const columns = [...new Set(boards.map((many) => Math.ceil(count / many)))];
  const isWhole = (each: number) => count % each !== 1;
  const leastWhole = Math.min(...columns.filter(isWhole));
  const [last = 1, ...more] = columns
    .filter((each) => each > 1 && (isWhole(each) || each < leastWhole))
    .reverse();
  // A little less than its share, or a browser that rounds up finds room for one less.
  const share = (columns: number) => `99.9%/${columns}`;
  return tracks(
    "fit",
    more.reduce(
      (narrower, columns) =>
        `max(${share(columns)},min((${columns}*${least} - 100%)*9999,${narrower}))`,
      `max(${share(last)},${least})`,
    ),
  );
}

/**
 * Goods on boards that run from edge to edge, each as large beside the others as it is in life. The wall
 * is whatever is behind it.
 */
export const GoodsShelf = forwardRef<HTMLElement, GoodsShelfProps>(function GoodsShelf(
  { sizes, size = "md", arrange = "start", style, ...props },
  ref,
) {
  const scale = useMemo(() => scaleOf(sizes), [sizes]);
  const list = usePart(
    "ul",
    "goods-shelf",
    cn(
      // The boards are longer than the list, and end where it does.
      "isolate m-0 grid min-w-0 list-none gap-y-(--glowyx-goods-shelf-gap,2.5rem) overflow-x-clip p-0",
      "grid-cols-(--goods-shelf-columns)",
      roomFor[size],
    ),
    {
      // Safari takes the role from a list without bullets.
      role: "list",
      ...props,
      style: {
        "--goods-shelf-tallest": scale.tallest,
        "--goods-shelf-widest": scale.widest,
        "--goods-shelf-columns":
          arrange === "spread" ? spread(sizes.length) : tracks("fill", least),
        ...style,
      } as CSSProperties,
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-size": size, "data-scale": scale.isTrue ? "true" : "eased" },
  );
  return <ShelfContext.Provider value={scale}>{list}</ShelfContext.Provider>;
});

// By the height of the board, or by the width of the column when the widest thing needs more than that.
const unit =
  "min(var(--goods-shelf-height)/var(--goods-shelf-tallest),86cqw/var(--goods-shelf-widest))";
const boardHeight = "var(--glowyx-goods-shelf-board-height,0.875rem)";

export type GoodsShelfItemProps = PartProps<"li">;

/** One thing: its GoodsShelfGood, and the GoodsShelfTag that hangs from the board below it. */
export const GoodsShelfItem = forwardRef<HTMLElement, GoodsShelfItemProps>(function GoodsShelfItem(
  { children, ...props },
  ref,
) {
  return usePart(
    "li",
    "goods-shelf-item",
    cn(
      "group/goods-shelf-item grid min-w-0 grid-cols-1 gap-y-0",
      // A board is as high above the next one as the highest thing on it needs. A browser without a
      // subgrid gives all of them the same height.
      "supports-[grid-template-rows:subgrid]:row-span-2 supports-[grid-template-rows:subgrid]:grid-rows-subgrid",
    ),
    {
      ...props,
      children: (
        <>
          {/* Each piece is much too long, so the boards have no end: neither before the first thing nor
                after the last. All are of one colour, so nobody sees where they lie over each other. */}
          <div
            aria-hidden="true"
            data-slot="goods-shelf-board"
            className={cn(
              "col-start-1 row-start-1 -mx-[100vw] self-end",
              "[--goods-shelf-board:var(--glowyx-goods-shelf-board,color-mix(in_oklab,var(--foreground)_18%,var(--glowyx-section-ground,var(--background))))]",
              // Its upper side, which the light falls on, and its edge.
              "relative border-(--goods-shelf-board) border-b-[0.5625rem] bg-[color-mix(in_oklab,var(--goods-shelf-board)_70%,white)] forced-colors:border-[CanvasText]",
              // Its shadow on the wall.
              "after:absolute after:inset-x-0 after:top-[calc(100%+0.5625rem)] after:h-3 after:bg-linear-to-b after:from-[color-mix(in_oklab,black_12%,var(--glowyx-section-ground,var(--background)))] after:to-(--glowyx-section-ground,var(--background))",
            )}
            style={{ height: boardHeight }}
          />
          <LinkArea
            data-slot="goods-shelf-area"
            className="z-1 col-start-1 row-span-2 row-start-1 grid min-w-0 grid-cols-1 gap-y-0 rounded-md outline-offset-0 supports-[grid-template-rows:subgrid]:grid-rows-subgrid"
          >
            {children}
          </LinkArea>
        </>
      ),
    },
    ref,
  );
});

export interface GoodsShelfGoodOwnProps {
  /** How large it is in life. Leave it out when nobody has measured it. */
  size?: GoodsShelfSize | null | undefined;
  /** Steps it back, for what is sold out. Default `false`. */
  dimmed?: boolean | undefined;
  /** A picture of the thing alone, with a clear ground, that fills its box and stands at its foot. */
  children?: ReactNode | undefined;
}

export type GoodsShelfGoodProps = GoodsShelfGoodOwnProps &
  Omit<PartProps<"div">, keyof GoodsShelfGoodOwnProps>;

/** The thing itself, as large as its size says beside the others. */
export const GoodsShelfGood = forwardRef<HTMLElement, GoodsShelfGoodProps>(function GoodsShelfGood(
  { size, dimmed = false, children, style, ...props },
  ref,
) {
  const { width, height } = useContext(ShelfContext).drawn(size);
  return usePart(
    "div",
    "goods-shelf-good",
    "@container min-w-0 self-end",
    {
      ...props,
      // With the room that its board takes below it.
      style: { paddingBottom: boardHeight, ...style },
      children: (
        <div
          data-slot="goods-shelf-stand"
          className="flex h-(--goods-shelf-stand) items-end justify-center pt-2 supports-[grid-template-rows:subgrid]:h-auto"
          style={
            {
              "--goods-shelf-stand": `calc(var(--goods-shelf-tallest)*${unit} + 0.5rem)`,
            } as CSSProperties
          }
        >
          <div
            data-slot="goods-shelf-thing"
            className={cn(
              // It stands on the upper side of the board, a little behind its edge.
              "relative top-1 min-w-0 *:size-full",
              "transition-transform duration-200 ease-out motion-safe:group-hover/goods-shelf-item:-translate-y-1.5",
              dimmed && "opacity-45",
            )}
            style={{
              width: `calc(${width.toFixed(3)}*${unit})`,
              height: `calc(${height.toFixed(3)}*${unit})`,
            }}
          >
            {children}
          </div>
        </div>
      ),
    },
    ref,
    { "data-dimmed": dimmed || undefined },
  );
});

export type GoodsShelfTagProps = PartProps<"div">;

/** The paper tag that hangs from the board: a GoodsShelfName, the price, and what else has to be said. */
export const GoodsShelfTag = forwardRef<HTMLElement, GoodsShelfTagProps>(function GoodsShelfTag(
  { children, ...props },
  ref,
) {
  return usePart(
    "div",
    "goods-shelf-tag",
    cn(
      "mx-1.5 -mt-1.5 flex h-fit w-fit min-w-0 max-w-[calc(100%-0.75rem)] flex-col items-center gap-0.5 justify-self-center px-3 pt-1.5 pb-2 text-center",
      "rounded-(--glowyx-goods-shelf-radius,0.25rem) border border-border bg-card text-card-foreground text-sm shadow-sm",
    ),
    {
      ...props,
      children: (
        <>
          <span
            aria-hidden="true"
            data-slot="goods-shelf-pin"
            className="mb-0.5 size-1.5 shrink-0 rounded-full border border-border bg-(--glowyx-section-ground,var(--background))"
          />
          {children}
        </>
      ),
    },
    ref,
  );
});

export interface GoodsShelfNameOwnProps {
  /** Which heading it is, for the outline of your page. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** Classes for the heading. */
  className?: string | undefined;
}

/** What isn't named above goes to the link, the ref too. */
export type GoodsShelfNameProps = GoodsShelfNameOwnProps &
  Omit<LinkOverlayProps, keyof GoodsShelfNameOwnProps>;

/**
 * What the thing is called, and its link, which covers all of the item. Pass `href`, or your router's
 * link as `render`. Without either it is the name alone.
 */
export const GoodsShelfName = forwardRef<HTMLElement, GoodsShelfNameProps>(function GoodsShelfName(
  { headingLevel = 3, className, ...props },
  ref,
) {
  const Heading = `h${headingLevel}` as const;
  return (
    <Heading
      data-slot="goods-shelf-name"
      className={cn("m-0 min-w-0 max-w-full font-medium text-sm/5 wrap-anywhere", className)}
    >
      {props.href == null && !props.render ? props.children : <LinkOverlay ref={ref} {...props} />}
    </Heading>
  );
});
