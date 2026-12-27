"use client";

import { cn } from "cn";
import { SearchXIcon } from "lucide-react";
import {
  Children,
  type CSSProperties,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { focusTarget } from "../../lib/skip-link-target.js";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  type EmptyStateProps,
  EmptyStateTitle,
} from "./empty-state.js";
import {
  LoadMore,
  type LoadMoreLabels,
  type LoadMoreOwnProps,
  type LoadMoreProps,
} from "./load-more.js";
import { LoadingOverlay } from "./loading-overlay.js";
import { ProductCardSkeleton } from "./product-card.js";
import { Skeleton } from "./skeleton.js";

const isThere = (node: ReactNode) => node != null && typeof node !== "boolean" && node !== "";

/** "24 of 312 products", or "312 products" when all of them are there. */
function countProducts(loaded: number, total: number | undefined): string {
  // The numbers go with the words, and not with the visitor's language.
  const write = (count: number) => count.toLocaleString("en");
  if (total !== undefined && total > loaded) return `${write(loaded)} of ${write(total)} products`;
  if (loaded === 0) return "No products";
  return `${write(loaded)} ${loaded === 1 ? "product" : "products"}`;
}

export interface ProductGridItemOwnProps {
  /** A ProductCard, or a card of your own. It is as high as the highest in its row. */
  children?: ReactNode | undefined;
}

export type ProductGridItemProps = ProductGridItemOwnProps & Omit<PartProps<"li">, "children">;

// The ring is that of a card whose link has the focus.
const itemClasses =
  "wrap-break-word grid min-w-0 grid-cols-[minmax(0,1fr)] rounded-xl outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-2";

/** One product. */
export const ProductGridItem = forwardRef<HTMLElement, ProductGridItemProps>(
  function ProductGridItem(props, ref) {
    return usePart(
      "li",
      "product-grid-item",
      cn(
        itemClasses,
        // What is far from the window isn't laid out or painted, and keeps the height it had. Not where
        // that would cut off the ring of the focus at the edge of a card.
        "supports-[overflow-clip-margin:1px]:nth-[n+25]:[contain-intrinsic-block-size:auto_var(--glowyx-product-grid-height)] supports-[overflow-clip-margin:1px]:nth-[n+25]:[content-visibility:auto] supports-[overflow-clip-margin:1px]:nth-[n+25]:[overflow-clip-margin:0.5rem] print:[content-visibility:visible]!",
      ),
      props,
      ref,
    );
  },
);

export interface ProductGridWideOwnProps {
  /** Two columns, or all of a row. Where there are only two, both are the same. Default `"2"`. */
  span?: "2" | "row" | undefined;
}

export type ProductGridWideProps = ProductGridWideOwnProps & PartProps<"li">;

/**
 * A banner, or a product that is to stand out, among the others. Products from further on fill the gap
 * that it leaves beside it. In the document it stays where you put it. Leave a banner out where there is
 * no product.
 */
export const ProductGridWide = forwardRef<HTMLElement, ProductGridWideProps>(
  function ProductGridWide({ span = "2", ...props }, ref) {
    // All of the row, until the grid is known to have more than two columns.
    return usePart("li", "product-grid-wide", cn(itemClasses, "col-span-full"), props, ref, {
      "data-span": span,
    });
  },
);

/** Whether an empty part has come in the place of something else, and is no part of the page as it opened. */
const LateContext = createContext(false);

export interface ProductGridEmptyOwnProps
  extends Pick<EmptyStateProps, "size" | "variant" | "layout" | "live"> {
  /** Default `"No products found"`. */
  title?: ReactNode | undefined;
  /** What to do about it. Default `"Take a filter away, or look for something else."`. */
  description?: ReactNode | undefined;
  /** Default: a magnifying glass. `null` leaves it out. */
  icon?: ReactNode | undefined;
  /** Which heading the title is, for the outline of your page. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** The way on, such as a button that takes all filters away. One is enough. */
  children?: ReactNode | undefined;
}

export type ProductGridEmptyProps = ProductGridEmptyOwnProps &
  Omit<PartProps<"div">, keyof ProductGridEmptyOwnProps>;

/** What stands there without a product, and what to do next. */
export const ProductGridEmpty = forwardRef<HTMLElement, ProductGridEmptyProps>(
  function ProductGridEmpty(
    {
      title = "No products found",
      description = "Take a filter away, or look for something else.",
      icon = <SearchXIcon />,
      headingLevel = 3,
      live,
      size = "lg",
      children,
      ...props
    },
    ref,
  ) {
    const isLate = useContext(LateContext);
    const Heading = `h${headingLevel}` as const;
    return (
      <EmptyState ref={ref} size={size} live={live ?? isLate} {...props}>
        {isThere(icon) && <EmptyStateMedia>{icon}</EmptyStateMedia>}
        <EmptyStateTitle render={<Heading />}>{title}</EmptyStateTitle>
        {isThere(description) && <EmptyStateDescription>{description}</EmptyStateDescription>}
        {isThere(children) && <EmptyStateActions>{children}</EmptyStateActions>}
      </EmptyState>
    );
  },
);

export interface ProductGridLabels {
  /** Default "Loading products". */
  loading: string;
  /** Said when `busy` lasts. Default "Updating the products". */
  busy: string;
}

const defaultLabels: ProductGridLabels = {
  loading: "Loading products",
  busy: "Updating the products",
};

export interface ProductGridOwnProps {
  /**
   * How narrow a column may get, in px at the usual size of text: with larger text it grows. As many
   * columns stand side by side as fit. Default `220`, and `180` in `compact`, which has two columns on a
   * small phone too.
   */
  minColumn?: number | undefined;
  /** How many columns there are at most. Default `5`. */
  maxColumns?: number | undefined;
  /** So many columns at any width, in place of as many as fit. */
  columns?: number | undefined;
  /** The room between the products. Default `"comfortable"`. */
  density?: "comfortable" | "compact" | undefined;
  /**
   * Columns, or one below the other. Give your cards the orientation that goes with it. Default
   * `"grid"`.
   */
  view?: "grid" | "list" | undefined;
  /** The first products are on their way: placeholders stand there until they come. Default `false`. */
  loading?: boolean | undefined;
  /** How many placeholders. Default `8`. */
  placeholders?: number | undefined;
  /** One of them, for cards of another size or shape. Default: a ProductCardSkeleton. */
  placeholder?: ReactNode | undefined;
  /**
   * Others are on their way, for a filter or another order. What is there stays, pale, and can't be used
   * until they come. Default `false`.
   */
  busy?: boolean | undefined;
  /** What stands there without any children. Default: a ProductGridEmpty. `null` for nothing. */
  empty?: ReactNode | undefined;
  /** What stands below the products: a ProductGridMore, or a Pager. Not without any. */
  more?: ReactNode | undefined;
  /** The words, for another language. */
  labels?: Partial<ProductGridLabels> | undefined;
  /** A ProductGridItem for each product, with a `key`, and a ProductGridWide between them. */
  children?: ReactNode | undefined;
}

export type ProductGridProps = ProductGridOwnProps &
  Omit<PartProps<"div">, keyof ProductGridOwnProps>;

const whole = (count: number | undefined) =>
  count !== undefined && count >= 1 && count < 1000 ? Math.floor(count) : undefined;

const gap = "var(--product-grid-gap-x)";
/** How narrow one of two columns may get on a small phone, in px at the usual size of text. */
const SMALL = 112;

/** The columns of the grid. None is so wide that it would stand out of the box. */
function tracksOf(least: number, most: number, isCompact: boolean): string {
  const width = `${least / 16}rem`;
  // The hair less keeps what is lost by rounding from costing a column.
  const share = (columns: number) => `(100% - ${gap} * ${columns - 1}) / ${columns} - 0.1px`;
  const start = isCompact
    ? // Two on a small phone too, unless large text needs the room.
      `max(${Math.min(least, SMALL) / 16}rem, min(${width}, ${share(2)}))`
    : width;
  return `repeat(auto-fill, minmax(min(100%, max(${start}, ${share(most)})), 1fr))`;
}

/**
 * From which width of the grid, in rem, a wide item takes two columns. CSS can't count the columns, but
 * it needn't: with one or two of them such an item takes the whole row. So any width will do between the
 * first with two columns and the first with three, and one of these always is.
 */
const wideFrom = [
  [12, "@[12rem]/product-grid:*:data-[span='2']:col-span-2"],
  [16, "@[16rem]/product-grid:*:data-[span='2']:col-span-2"],
  [22, "@[22rem]/product-grid:*:data-[span='2']:col-span-2"],
  [30, "@[30rem]/product-grid:*:data-[span='2']:col-span-2"],
  [42, "@[42rem]/product-grid:*:data-[span='2']:col-span-2"],
  [58, "@[58rem]/product-grid:*:data-[span='2']:col-span-2"],
  [80, "@[80rem]/product-grid:*:data-[span='2']:col-span-2"],
] as const;

const densities = {
  comfortable:
    "[--product-grid-gap-x:var(--glowyx-product-grid-gap-x,1.5rem)] [--product-grid-gap-y:var(--glowyx-product-grid-gap-y,2rem)] [--glowyx-product-grid-height:24rem]",
  compact:
    "[--product-grid-gap-x:var(--glowyx-product-grid-gap-x,0.75rem)] [--product-grid-gap-y:var(--glowyx-product-grid-gap-y,1rem)] [--glowyx-product-grid-height:18rem]",
} as const;

/**
 * Products in as many columns as the grid itself has room for, beside filters or in a drawer too. It is
 * a list, and keeps what it shows while other products are on their way.
 */
export const ProductGrid = forwardRef<HTMLElement, ProductGridProps>(function ProductGrid(
  {
    density = "comfortable",
    minColumn = density === "compact" ? 180 : 220,
    maxColumns = 5,
    columns,
    view = "grid",
    loading = false,
    placeholders = 8,
    placeholder,
    busy = false,
    empty = <ProductGridEmpty />,
    more,
    labels,
    className,
    children,
    onFocus,
    "aria-label": label,
    "aria-labelledby": labelledBy,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const isCompact = density === "compact";
  const isList = view === "list";
  const hasProducts = Children.toArray(children).length > 0;
  const isLoading = loading && !hasProducts;
  const isEmpty = !loading && !hasProducts;

  const [wasEmpty, setWasEmpty] = useState(isEmpty);
  const [isLate, setIsLate] = useState(false);
  if (wasEmpty !== isEmpty) {
    setWasEmpty(isEmpty);
    setIsLate(true);
  }

  const root = useRef<HTMLElement>(null);
  const setRoot = useMergedRefs<HTMLElement>(ref, root);
  const list = useRef<HTMLUListElement>(null);
  const focusedAt = useRef(0);
  const goOnAt = (index: number) => {
    const items = isLoading ? [] : [...(list.current?.children ?? [])];
    const next = items[Math.min(index, items.length - 1)] ?? root.current;
    if (next) focusTarget(next as HTMLElement);
    return null;
  };
  // Whoever takes all filters away with the button of the empty part, or a product out of the list, goes
  // on with the product that has come in its place, and not at the top of the page.
  useFocusHandover(root, children, () => goOnAt(focusedAt.current));
  const goOnAtFirst = useStableCallback(() => goOnAt(0));
  useIsomorphicLayoutEffect(() => {
    // While others are on their way the overlay holds the focus, and still does when what had it is gone.
    const document = root.current?.getRootNode() as Document | ShadowRoot | undefined;
    if (!busy && document && document.activeElement === root.current) goOnAtFirst();
  }, [busy, goOnAtFirst]);

  const fixed = whole(columns);
  const least = Number.isFinite(minColumn) && minColumn > 0 ? minColumn : 220;
  const most = whole(maxColumns) ?? 5;
  const enoughForTwo = (2 * (isCompact ? Math.min(least, SMALL) : least)) / 16 + 1.5;
  const wide =
    (fixed ?? most) < 3
      ? undefined
      : fixed
        ? "*:data-[span='2']:col-span-2"
        : wideFrom.find(([width]) => width >= enoughForTwo)?.[1];
  const tracks = fixed ? `repeat(${fixed}, minmax(0, 1fr))` : tracksOf(least, most, isCompact);

  const goods = (
    <ul
      ref={list}
      // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets.
      role="list"
      data-slot="product-grid-list"
      aria-label={label}
      aria-labelledby={labelledBy}
      aria-busy={busy || isLoading || undefined}
      className={cn(
        "m-0 grid min-w-0 list-none gap-x-(--product-grid-gap-x) gap-y-(--product-grid-gap-y) p-0",
        isList
          ? "grid-cols-[minmax(0,1fr)]"
          : [
              "grid-cols-(--glowyx-product-grid-columns)",
              // Only then is there a hole to fill.
              "has-[>[data-span]]:grid-flow-row-dense",
              wide,
            ],
      )}
      style={{ "--glowyx-product-grid-columns": tracks } as CSSProperties}
    >
      {isLoading
        ? Array.from({ length: whole(placeholders) ?? 0 }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: they are all the same.
            <li key={index} aria-hidden="true" data-slot="product-grid-placeholder">
              {placeholder ?? (
                <ProductCardSkeleton
                  orientation={isList ? "horizontal" : "vertical"}
                  size={isCompact ? "sm" : "md"}
                />
              )}
            </li>
          ))
        : children}
    </ul>
  );

  return (
    <LoadingOverlay
      ref={setRoot}
      data-slot="product-grid"
      data-density={density}
      data-view={view}
      loading={busy}
      label={words.busy}
      slowLabel={null}
      // What has come can be used at once.
      minimum={0}
      variant="clear"
      indicator={null}
      className={cn(
        "@container/product-grid w-full min-w-0 [contain-intrinsic-inline-size:min(16rem,75vw)]",
        densities[density],
        isList && "[--glowyx-product-grid-height:9rem]",
        isList &&
          (isCompact
            ? "[--product-grid-gap-y:var(--glowyx-product-grid-gap-y,0.75rem)]"
            : "[--product-grid-gap-y:var(--glowyx-product-grid-gap-y,1.5rem)]"),
        "*:data-[slot=loading-overlay-content]:*:data-[slot=load-more]:mt-4",
        // Pale once the overlay says that it has lasted long enough to show.
        "*:data-[slot=loading-overlay-content]:*:transition-opacity *:data-[slot=loading-overlay-content]:*:duration-150 motion-reduce:*:data-[slot=loading-overlay-content]:*:transition-none",
        "has-[>[data-slot=loading-overlay-veil]]:*:data-[slot=loading-overlay-content]:*:opacity-50",
        className,
      )}
      onFocus={(event) => {
        onFocus?.(event);
        const items = [...(list.current?.children ?? [])];
        const index = items.findIndex((item) => item.contains(event.target));
        // From what stands below the products it goes on with the first new one.
        focusedAt.current = index < 0 ? items.length : index;
      }}
      {...props}
    >
      {isLoading && (
        <span data-slot="product-grid-loading" className="sr-only">
          {words.loading}
        </span>
      )}
      {isEmpty ? <LateContext.Provider value={isLate}>{empty}</LateContext.Provider> : goods}
      {hasProducts && more}
    </LoadingOverlay>
  );
});

export interface ProductGridCountLabels {
  /**
   * Default "24 of 312 products", and "312 products" when all are there or nobody knows how many there
   * are.
   */
  count: (loaded: number, total: number | undefined) => string;
}

export interface ProductGridCountOwnProps {
  /** How many are on the page. A placeholder stands there until you know it. */
  loaded?: number | undefined;
  /** How many there are in all. */
  total?: number | undefined;
  /** The words, for another language. */
  labels?: Partial<ProductGridCountLabels> | undefined;
}

export type ProductGridCountProps = ProductGridCountOwnProps &
  Omit<PartProps<"p">, keyof ProductGridCountOwnProps | "children">;

/** How many products there are. A change of filters has screen readers say it, once. */
export const ProductGridCount = forwardRef<HTMLElement, ProductGridCountProps>(
  function ProductGridCount({ loaded, total, labels, ...props }, ref) {
    const count = labels?.count ?? countProducts;
    const text = loaded === undefined ? undefined : count(loaded, total);
    const { announce, region } = useAnnounce();
    const last = useRef({ loaded, total });
    useEffect(() => {
      const before = last.current;
      last.current = { loaded, total };
      // By both numbers: a filter often fills the first page again, and only the total is another.
      if (text === undefined || (before.loaded === loaded && before.total === total)) return;
      // With none, a ProductGridEmpty says so and what to do. What was loaded in addition is said by
      // the button that did it.
      const isMore = before.loaded !== undefined && Number(loaded) > before.loaded;
      if (loaded === 0 || (isMore && before.total === total)) return;
      announce(text);
    }, [loaded, total, text, announce]);
    return usePart(
      "p",
      "product-grid-count",
      "relative m-0 min-w-0 text-muted-foreground text-sm tabular-nums wrap-break-word",
      {
        ...props,
        children: (
          <>
            {/* It begins with a number, which has no direction. */}
            {text !== undefined ? (
              <bdi data-slot="product-grid-count-text" suppressHydrationWarning>
                {text}
              </bdi>
            ) : (
              <span
                aria-hidden="true"
                data-slot="product-grid-count-loading"
                className="relative inline-block max-w-full"
              >
                <span data-slot="product-grid-count-room" className="invisible">
                  {count(24, 240)}
                </span>
                <Skeleton render={<span />} className="absolute inset-x-0 inset-y-[0.2em]" />
              </span>
            )}
            {region}
          </>
        ),
      },
      ref,
    );
  },
);

const moreLabels: LoadMoreLabels = {
  load: "Show more products",
  loading: "Loading products",
  retry: "Try again",
  error: "The next products didn't load.",
  end: "That's all of them",
  count: countProducts,
  added: (added, loaded, total) => {
    const more = `${added} more ${added === 1 ? "product" : "products"}`;
    return loaded === undefined ? more : `${more}, ${countProducts(loaded, total)}`;
  },
};

/** What Load More takes, whose place and look are settled here. */
export type ProductGridMoreOwnProps = Omit<LoadMoreOwnProps, "variant" | "at">;

export type ProductGridMoreProps = ProductGridMoreOwnProps &
  Omit<LoadMoreProps, keyof LoadMoreOwnProps>;

/**
 * A button that brings the next products, below how many there are already. The focus of somebody with a
 * keyboard goes to the first new one. Where all are there from the start it draws nothing.
 */
export const ProductGridMore = forwardRef<HTMLElement, ProductGridMoreProps>(
  function ProductGridMore({ hasMore, loaded, total, resetKey, labels, ...props }, ref) {
    const words = { ...moreLabels, ...labels };
    const [seen, setSeen] = useState({ resetKey, hasMore });
    const isOther = seen.resetKey !== resetKey;
    if (isOther || (hasMore && !seen.hasMore)) setSeen({ resetKey, hasMore });
    if (!hasMore && (isOther || !seen.hasMore)) return null;
    return (
      <LoadMore
        ref={ref}
        // Its name is read on the way to the button.
        role="group"
        aria-label={loaded === undefined ? undefined : words.count(loaded, total)}
        hasMore={hasMore}
        loaded={loaded}
        total={total}
        resetKey={resetKey}
        labels={words}
        {...props}
        variant="progress"
        suppressHydrationWarning
      />
    );
  },
);
