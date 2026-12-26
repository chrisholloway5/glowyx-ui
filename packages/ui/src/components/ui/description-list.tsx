import { cn } from "cn";
import {
  Children,
  type CSSProperties,
  cloneElement,
  forwardRef,
  isValidElement,
  type ReactNode,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { CopyButton } from "./copy-button.js";
import { Truncate } from "./truncate.js";

type Layout = "stacked" | "side" | "between" | "table" | "inline";
type Size = "sm" | "md" | "lg";
type Columns = 1 | 2 | 3 | "auto";

/** One name and its value, as data. */
export interface DescriptionListItem {
  /** Tells it from the others when they change places. Default: its place. */
  id?: string | undefined;
  term: ReactNode;
  value?: ReactNode | undefined;
  /** Stands before the term. */
  icon?: ReactNode | undefined;
  /** How many columns it takes. */
  span?: number | "full" | undefined;
  /** The text that a button behind the value copies. */
  copy?: string | undefined;
}

export interface DescriptionListOwnProps {
  /**
   * Where a value stands: under its term, beside it, at the far end of the line, in a table with lines, or
   * right behind it with all pairs in one wrapping line. In a list narrower than 24rem `side` and `table`
   * put it under the term. Default `"stacked"`.
   */
  layout?: Layout | undefined;
  /**
   * How many pairs stand beside each other where there is room; `"auto"` takes as many as fit. The layouts
   * `between` and `inline` have no columns. Default `1`.
   */
  columns?: Columns | undefined;
  /** The size of the text and of the gaps. Default `"md"`. */
  size?: Size | undefined;
  /** Draws lines between the pairs. The layout `table` always has them. Default `false`. */
  lines?: boolean | undefined;
  /** The width of the terms in `side` and `table`, and never more than two fifths. Default `"10rem"`. */
  termWidth?: string | undefined;
  /** The pairs as data, in place of `DescriptionItem`s. */
  items?: readonly DescriptionListItem[] | undefined;
  /** What the `items` show without a value. Default: a dash. */
  empty?: ReactNode | undefined;
  /** What screen readers read for that dash. Default `"No value"`. */
  emptyLabel?: string | undefined;
  /** Names the copy buttons of the `items` after their terms. Default: "Copy order number". */
  copyLabel?: ((term: string) => string) | undefined;
}

export type DescriptionListProps = DescriptionListOwnProps & PartProps<"dl">;

/**
 * All of the layout stands on the list and reaches its pairs from there, so that no part needs to know
 * another one and all of them work in a server component. `:where` lets a class on a part win. The list
 * is the container that its pairs ask how wide it is; for its own columns it can't ask itself, so those
 * are worked out from the widths. `:not(br)` fits them all and weighs as much as one element: margins,
 * paddings and lines need that much, or the reset in styles.css or in an app takes them away.
 */
const layoutClasses: Record<Layout, string> = {
  stacked: "[:where(&)>*]:flex [:where(&)>*]:flex-col [:where(&)>*]:gap-0.5",
  side: cn(
    "[:where(&)>*]:grid [:where(&)>*]:content-start [:where(&)>*]:gap-y-0.5",
    "@min-[24rem]/description-list:[:where(&)>*]:grid-cols-[minmax(0,min(var(--glowyx-description-list-term),40%))_minmax(0,1fr)] @min-[24rem]/description-list:[:where(&)>*]:gap-x-4",
    "@min-[24rem]/description-list:[:where(&)>*>:where(dd)]:col-start-2",
    // Beside all of its values, or a long term would push the second one down. No gap between the rows,
    // since each of the twelve would have one, also those without a value.
    "@min-[24rem]/description-list:[:where(&)>*]:gap-y-0 @min-[24rem]/description-list:[:where(&)>*>:where(dd:not(:first-of-type)):not(br)]:mt-0.5",
    "@min-[24rem]/description-list:[:where(&)>:where(:has(>dd~dd))>:where(dt)]:row-span-12",
  ),
  between: cn(
    "[:where(&)>*]:grid [:where(&)>*]:items-baseline [:where(&)>*]:grid-cols-[minmax(0,1fr)_fit-content(60%)] [:where(&)>*]:gap-x-4 [:where(&)>*>:where(dd:not(:first-of-type)):not(br)]:mt-0.5",
    "[:where(&)>*>:where(dd)]:col-start-2 [:where(&)>*>:where(dd)]:justify-end [:where(&)>*>:where(dd)]:text-end [:where(&)>*>:where(dd)]:tabular-nums",
    "[:where(&)>:where(:has(>dd~dd))>:where(dt)]:row-span-12",
  ),
  table: cn(
    "overflow-hidden rounded-(--glowyx-description-list-radius,--theme(--radius-lg)) border border-border",
    "[:where(&)>*]:grid [:where(&)>*]:content-start",
    "[:where(&)>*>:where(dt)]:bg-muted/50",
    "@min-[24rem]/description-list:[:where(&)>*]:grid-cols-[minmax(0,min(var(--glowyx-description-list-term),40%))_minmax(0,1fr)] @min-[24rem]/description-list:[:where(&)>*]:content-stretch",
    "@min-[24rem]/description-list:[:where(&)>*>:where(dd)]:col-start-2 @min-[24rem]/description-list:[:where(&)>*>:where(dt)]:border-border @min-[24rem]/description-list:[:where(&)>*>:where(dt):not(br)]:border-e",
    "@min-[24rem]/description-list:[:where(&)>:where(:has(>dd~dd))>:where(dt)]:row-span-12",
    // Each pair draws the line below it and the one at its end. The outer ones lie outside the box, which
    // cuts them off, so none is doubled, and a last row that isn't full is closed all the same.
    "[:where(&)>:not(br)]:-me-px [:where(&)>:not(br)]:-mb-px [:where(&)>*]:border-border [:where(&)>:not(br)]:border-e [:where(&)>:not(br)]:border-b",
  ),
  inline: "[:where(&)>*]:flex [:where(&)>*]:items-baseline [:where(&)>*]:gap-1.5",
};

/** Terms are a step smaller only where they stand over their value: in one line both have one size. */
const textClasses: Record<Size, string> = {
  sm: "text-[0.8125rem]/5",
  md: "text-sm/6",
  lg: "text-base/6",
};
const stackedTerms: Record<Size, string> = {
  sm: "[:where(&)>*>:where(dt)]:text-xs/4",
  md: "[:where(&)>*>:where(dt)]:text-[0.8125rem]/5",
  lg: "[:where(&)>*>:where(dt)]:text-sm/5",
};

const gaps: Record<Size, string> = {
  sm: "gap-y-(--glowyx-description-list-gap,--spacing(2))",
  md: "gap-y-(--glowyx-description-list-gap,--spacing(3))",
  lg: "gap-y-(--glowyx-description-list-gap,--spacing(4))",
};
const linedPairs: Record<Size, string> = {
  sm: "[:where(&)>:not(br)]:py-2",
  md: "[:where(&)>:not(br)]:py-3",
  lg: "[:where(&)>:not(br)]:py-4",
};
const cells: Record<Size, string> = {
  sm: "[:where(&)>*>:not(br)]:px-2.5 [:where(&)>*>:not(br)]:py-1.5",
  md: "[:where(&)>*>:not(br)]:px-3 [:where(&)>*>:not(br)]:py-2",
  lg: "[:where(&)>*>:not(br)]:px-4 [:where(&)>*>:not(br)]:py-3",
};

/**
 * The line under the last row lies on the last pixel, which this cuts off, whichever pairs are in it. Two,
 * since the list may end between pixels.
 */
const lineClasses =
  "[clip-path:inset(-100vmax_-100vmax_2px)] [:where(&)>*]:border-border [:where(&)>:not(br)]:border-b";

/**
 * As many columns as asked for, and fewer where one would get narrower than it can be read. A pixel less
 * than the exact share, or a browser that rounds would leave the last one out.
 */
const columnClasses = {
  // Pairs one above the other are as wide as 14rem, those beside each other as 20rem.
  stacked: {
    1: "grid-cols-1",
    2: "gap-x-8 grid-cols-[repeat(auto-fill,minmax(min(100%,max(14rem,(100%_-_2rem)/2_-_1px)),1fr))]",
    3: "gap-x-8 grid-cols-[repeat(auto-fill,minmax(min(100%,max(14rem,(100%_-_4rem)/3_-_1px)),1fr))]",
    auto: "gap-x-8 grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))]",
  },
  side: {
    1: "grid-cols-1",
    2: "gap-x-8 grid-cols-[repeat(auto-fill,minmax(min(100%,max(20rem,(100%_-_2rem)/2_-_1px)),1fr))]",
    3: "gap-x-8 grid-cols-[repeat(auto-fill,minmax(min(100%,max(20rem,(100%_-_4rem)/3_-_1px)),1fr))]",
    auto: "gap-x-8 grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))]",
  },
  table: {
    1: "grid-cols-1",
    2: "grid-cols-[repeat(auto-fill,minmax(min(100%,max(20rem,100%/2_-_1px)),1fr))]",
    3: "grid-cols-[repeat(auto-fill,minmax(min(100%,max(20rem,100%/3_-_1px)),1fr))]",
    auto: "grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))]",
  },
} satisfies Record<string, Record<Columns, string>>;

/** A span takes effect where so many columns fit. One that is larger would make the grid add columns. */
const spanClasses = {
  stacked:
    "@min-[30rem]/description-list:[:where(&)>:where([data-span])]:col-span-2 @min-[46rem]/description-list:[:where(&:not([data-columns='2']))>:where([data-span='3'])]:col-span-3!",
  side: "@min-[42rem]/description-list:[:where(&)>:where([data-span])]:col-span-2 @min-[64rem]/description-list:[:where(&:not([data-columns='2']))>:where([data-span='3'])]:col-span-3!",
  table:
    "@min-[40rem]/description-list:[:where(&)>:where([data-span])]:col-span-2 @min-[60rem]/description-list:[:where(&:not([data-columns='2']))>:where([data-span='3'])]:col-span-3!",
};
const fullSpan = "[:where(&)>:where([data-span=full])]:col-span-full!";

/** "Order number" in the middle of a sentence, but "IBAN" and "PayPal account" as they are. */
function inSentence(term: string): string {
  const [first = ""] = term.split(/\s/, 1);
  const isPlain = first.length > 1 && first.slice(1) === first.slice(1).toLowerCase();
  return isPlain ? term.charAt(0).toLowerCase() + term.slice(1) : term;
}
const copyTerm = (term: string) => (term ? `Copy ${inSentence(term)}` : "Copy");

/** The words in some children. What a component draws can't be seen from here. */
function textOf(children: ReactNode): string {
  let text = "";
  Children.forEach(children, (child) => {
    if (typeof child === "string" || typeof child === "number") text += child;
    else if (isValidElement<{ children?: ReactNode }>(child)) text += textOf(child.props.children);
  });
  return text.trim();
}

/** What React draws nothing for, or only spaces. 0 is a value. */
const isNothing = (value: ReactNode) =>
  Children.toArray(value).every((part) => typeof part === "string" && part.trim() === "");

/**
 * Names and values of one thing, as a real `dl`. Give it `items`, or `DescriptionItem`s with a term and one
 * or more values in each. How it lays them out follows its own width and not the window's.
 */
export const DescriptionList = forwardRef<HTMLElement, DescriptionListProps>(
  function DescriptionList(
    {
      layout = "stacked",
      columns = 1,
      size = "md",
      lines = false,
      termWidth = "10rem",
      items,
      empty,
      emptyLabel,
      copyLabel = copyTerm,
      style,
      children,
      ...props
    },
    ref,
  ) {
    const isInline = layout === "inline";
    const isTable = layout === "table";
    const hasColumns = !isInline && layout !== "between";
    const family = layout === "side" || layout === "table" ? layout : "stacked";
    return usePart(
      "dl",
      "description-list",
      cn(
        "m-0 min-w-0",
        textClasses[size],
        isInline
          ? "flex flex-wrap gap-x-6 gap-y-1"
          : "@container/description-list grid w-full content-start [:where(&)>*]:min-w-0",
        layoutClasses[layout],
        layout === "stacked" && stackedTerms[size],
        isTable && cells[size],
        !isInline && !isTable && (lines ? [lineClasses, linedPairs[size]] : gaps[size]),
        hasColumns && columnClasses[family][columns],
        hasColumns && columns !== 1 && [spanClasses[family], fullSpan],
      ),
      {
        ...props,
        style: {
          ...((layout === "side" || isTable) && { "--glowyx-description-list-term": termWidth }),
          ...style,
        } as CSSProperties,
        children: items
          ? items.map(({ id, term, value, icon, span, copy }, at) => (
              <DescriptionItem key={id ?? at} span={span}>
                <DescriptionTerm icon={icon}>{term}</DescriptionTerm>
                <DescriptionValue
                  empty={empty}
                  emptyLabel={emptyLabel}
                  copy={copy}
                  copyLabel={copyLabel(textOf(term))}
                >
                  {value}
                </DescriptionValue>
              </DescriptionItem>
            ))
          : children,
      },
      ref,
      {
        "data-layout": layout,
        "data-columns": hasColumns ? columns : undefined,
        "data-size": size,
        "data-lines": (lines && !isInline) || isTable ? "" : undefined,
      },
    );
  },
);

export interface DescriptionItemOwnProps {
  /**
   * How many columns it takes, up to those there are, and at most 3. `"full"` takes the whole row. Default
   * `1`.
   */
  span?: number | "full" | undefined;
}

export type DescriptionItemProps = DescriptionItemOwnProps & PartProps<"div">;

/** One term with its value, or with several. */
export const DescriptionItem = forwardRef<HTMLElement, DescriptionItemProps>(
  function DescriptionItem({ span = 1, children, ...props }, ref) {
    const parts = Children.toArray(children);
    const term = parts.find((part) => isValidElement(part) && part.type === DescriptionTerm);
    // The value's button is named after its term, which the value itself doesn't know.
    const named = parts.map((part) => {
      if (!isValidElement<DescriptionValueProps>(part) || part.type !== DescriptionValue)
        return part;
      if (part.props.copy === undefined || part.props.copyLabel !== undefined) return part;
      return cloneElement(part, { copyLabel: copyTerm(textOf(term)) });
    });
    return usePart("div", "description-item", "", { ...props, children: named }, ref, {
      "data-span": span === "full" ? span : span >= 2 ? Math.min(3, Math.trunc(span)) : undefined,
    });
  },
);

export interface DescriptionTermOwnProps {
  /** Stands before the words, and is hidden from screen readers. */
  icon?: ReactNode | undefined;
}

export type DescriptionTermProps = DescriptionTermOwnProps & PartProps<"dt">;

/** The name of the value. */
export const DescriptionTerm = forwardRef<HTMLElement, DescriptionTermProps>(
  function DescriptionTerm({ icon, children, ...props }, ref) {
    const hasIcon = icon != null && icon !== false;
    return usePart(
      "dt",
      "description-term",
      cn("min-w-0 wrap-anywhere text-muted-foreground", hasIcon && "flex items-start gap-2"),
      {
        ...props,
        children: hasIcon ? (
          <>
            <span
              aria-hidden="true"
              data-slot="description-term-icon"
              className="flex h-[1lh] shrink-0 items-center [&_svg:not([class*='size-'])]:size-4"
            >
              {icon}
            </span>
            <span data-slot="description-term-text" className="min-w-0">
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

export interface DescriptionValueOwnProps {
  /** Shown when there is no value: `null`, `undefined`, `true`, `false` or a blank text. Default: a dash. */
  empty?: ReactNode | undefined;
  /** What screen readers read for that dash. Default `"No value"`. */
  emptyLabel?: string | undefined;
  /** Adds a button that copies this text. */
  copy?: string | undefined;
  /** The button's name. Default: "Copy" and the term in the same `DescriptionItem`. */
  copyLabel?: string | undefined;
  /** Keeps it on one line, and cuts what doesn't fit. A plain text shows whole in a tooltip. Default `false`. */
  truncate?: boolean | undefined;
}

export type DescriptionValueProps = DescriptionValueOwnProps & PartProps<"dd">;

/** The value. `0` is one; without any it shows a dash. */
export const DescriptionValue = forwardRef<HTMLElement, DescriptionValueProps>(
  function DescriptionValue(
    {
      empty,
      emptyLabel = "No value",
      copy,
      copyLabel = "Copy",
      truncate = false,
      children,
      ...props
    },
    ref,
  ) {
    const isEmpty = isNothing(children);
    const canCopy = Boolean(copy) && !isEmpty;
    const isText = typeof children === "string" || typeof children === "number";

    let content = children;
    if (isEmpty) {
      content = empty ?? (
        <>
          <span aria-hidden="true">–</span>
          <span data-slot="description-value-empty" className="sr-only">
            {emptyLabel}
          </span>
        </>
      );
    } else if (truncate) {
      content = isText ? (
        <Truncate className="align-top">{String(children)}</Truncate>
      ) : (
        <span data-slot="description-value-line" className="block min-w-0 truncate">
          {children}
        </span>
      );
    }

    return usePart(
      "dd",
      "description-value",
      cn(
        "m-0 min-w-0 wrap-anywhere text-foreground",
        isEmpty && "relative text-muted-foreground",
        canCopy && "flex items-start gap-1",
      ),
      {
        ...props,
        children: canCopy ? (
          <>
            <span data-slot="description-value-text" className="min-w-0">
              {content}
            </span>
            {/* As high as a line of text, so that the pairs keep their distance. */}
            <span data-slot="description-value-copy" className="flex h-[1lh] shrink-0 items-center">
              <CopyButton
                value={copy ?? ""}
                label={copyLabel}
                size="xs"
                className="text-muted-foreground"
              />
            </span>
          </>
        ) : (
          content
        ),
      },
      ref,
      { "data-empty": isEmpty ? "" : undefined },
    );
  },
);
