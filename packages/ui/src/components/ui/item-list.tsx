"use client";

import { cn } from "cn";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type MouseEventHandler,
  type ReactNode,
  useContext,
  useId,
  useMemo,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";

type Variant = "lines" | "separated" | "card" | "plain";
type Size = "sm" | "md" | "lg";
type Columns = "1" | "auto";

export interface ItemListChangeDetails {
  /** The press that chose the row. */
  event: MouseEvent<HTMLElement>;
}

interface List {
  variant: Variant;
  size: Size;
  columns: Columns;
  selected: string | null;
  select: (value: string, details: ItemListChangeDetails) => void;
}

const ListContext = createContext<List>({
  variant: "lines",
  size: "md",
  columns: "1",
  selected: null,
  select: () => {},
});

/** Whether the first line between rows is clipped off, or a gap stands between them. */
const stacks: Record<Variant, string> = {
  // Each row draws the line above it a pixel outside itself. That of the topmost ones is cut off here, however
  // many columns there are and whichever rows are hidden.
  lines: "gap-x-6 overflow-clip",
  card: "overflow-clip",
  separated: "gap-2",
  plain: "gap-x-2 gap-y-0.5",
};

const stackClasses = ({ variant, columns }: Pick<List, "variant" | "columns">) =>
  cn(
    "m-0 w-full min-w-0 list-none p-0",
    columns === "1"
      ? "flex flex-col"
      : "grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))]",
    stacks[variant],
  );

export interface ItemListOwnProps {
  /**
   * What holds the rows together: `lines` draws a line between them, `card` puts all of them on one card,
   * `separated` makes a small card of each, `plain` draws nothing. Default `"lines"`.
   */
  variant?: Variant | undefined;
  /** The least height of a row: `sm` 44px, `md` 56px, `lg` 72px. Default `"md"`. */
  size?: Size | undefined;
  /** `auto` sets the rows side by side, as many as have 18rem each. Default `"1"`. */
  columns?: Columns | undefined;
  /** The `value` of the chosen row, for a list beside a detail pane. `null` for none. */
  selectedValue?: string | null | undefined;
  /** The `value` of the row that is chosen at first. Default `null`. */
  defaultSelectedValue?: string | null | undefined;
  /** Called when somebody chooses another row. */
  onSelectedValueChange?: ((value: string, details: ItemListChangeDetails) => void) | undefined;
}

export type ItemListProps = ItemListOwnProps & PartProps<"ul">;

/** A list of `Item`s, or of `ItemListGroup`s. Without a row in it, it draws nothing. */
export const ItemList = forwardRef<HTMLElement, ItemListProps>(function ItemList(
  {
    variant = "lines",
    size = "md",
    columns = "1",
    selectedValue,
    defaultSelectedValue = null,
    onSelectedValueChange,
    children,
    ...props
  },
  ref,
) {
  const [selected, select] = useControllableState<string | null, [ItemListChangeDetails]>({
    value: selectedValue,
    defaultValue: defaultSelectedValue,
    // Rows choose themselves, so it is never null.
    onValueChange: onSelectedValueChange as (
      value: string | null,
      details: ItemListChangeDetails,
    ) => void,
    name: "selectedValue",
  });
  const list = useMemo<List>(
    () => ({ variant, size, columns, selected, select }),
    [variant, size, columns, selected, select],
  );
  return usePart(
    "ul",
    "item-list",
    cn(
      stackClasses(list),
      variant === "card" &&
        "rounded-(--glowyx-item-list-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-line,1px) border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs",
      // Groups that are all empty leave no frame behind.
      "not-has-[li:not([data-slot=item-list-group])]:hidden",
    ),
    { ...props, children: <ListContext.Provider value={list}>{children}</ListContext.Provider> },
    ref,
    // Safari takes the role from a list without bullets.
    { role: "list", "data-variant": variant, "data-size": size },
  );
});

export interface ItemListGroupOwnProps {
  /** The heading above the rows, which names them as a list of their own. */
  label?: ReactNode | undefined;
  /** Keeps the heading in sight while its rows scroll past. Default `false`. */
  sticky?: boolean | undefined;
  /** The level of the heading. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
}

export type ItemListGroupProps = ItemListGroupOwnProps & PartProps<"li">;

const groupLabels: Record<Variant, string> = {
  lines: "border-border border-b bg-background",
  card: "border-border border-b bg-[color-mix(in_oklab,--theme(--color-muted)_60%,--theme(--color-card))]",
  separated: "bg-background",
  plain: "bg-background",
};

/** `Item`s that belong together, under a heading. Without a row in it, it isn't shown. */
export const ItemListGroup = forwardRef<HTMLElement, ItemListGroupProps>(function ItemListGroup(
  { label, sticky = false, headingLevel = 3, children, ...props },
  ref,
) {
  const list = useContext(ListContext);
  const id = useId();
  const Heading = `h${headingLevel}` as const;
  const hasLabel = label != null && label !== false && label !== "";
  return usePart(
    "li",
    "item-list-group",
    cn(
      "col-span-full min-w-0 not-has-[li]:hidden",
      list.variant === "card"
        ? "[[data-slot=item-list-group]~&]:border-border [[data-slot=item-list-group]~&]:border-t"
        : "[[data-slot=item-list-group]~&]:mt-4",
    ),
    {
      ...props,
      children: (
        <>
          {hasLabel && (
            <Heading
              id={id}
              data-slot="item-list-group-label"
              className={cn(
                "wrap-anywhere m-0 px-3 py-1.5 font-medium text-muted-foreground text-xs leading-4",
                groupLabels[list.variant],
                sticky && "sticky top-[var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))] z-10",
              )}
            >
              {label}
            </Heading>
          )}
          <ul
            // biome-ignore lint/a11y/noRedundantRoles: Safari takes the role from a list without bullets.
            role="list"
            data-slot="item-list-group-items"
            aria-labelledby={hasLabel ? id : undefined}
            className={cn(
              stackClasses(list),
              // What takes the focus on the way up stops below the heading and not under it.
              sticky &&
                "[&_:is(a,button,input,select,textarea,[tabindex])]:scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))_+_3rem)]",
            )}
          >
            {children}
          </ul>
        </>
      ),
    },
    ref,
    { "data-sticky": sticky ? "" : undefined },
  );
});

type Handler = MouseEventHandler<HTMLElement>;

interface Row {
  /** What the title does, if pressing the row does something. */
  press: "link" | "button" | null;
  href: string | undefined;
  onClick: Handler;
  selected: boolean;
  disabled: boolean;
}

const RowContext = createContext<Row | null>(null);

export interface ItemOwnProps {
  /** Its name in the list's `selectedValue`. A row with a value can be chosen. */
  value?: string | undefined;
  /** Makes the title a link that is pressed anywhere in the row. */
  href?: string | undefined;
  /** Makes the title a button that is pressed anywhere in the row. With `href`, runs before the link. */
  onClick?: Handler | undefined;
  /** Marks the row as the chosen one. Default: whether its `value` is the list's `selectedValue`. */
  selected?: boolean | undefined;
  /** Mutes the row, and its title can't be pressed. Its actions have a `disabled` of their own. Default `false`. */
  disabled?: boolean | undefined;
}

export type ItemProps = ItemOwnProps & Omit<PartProps<"li">, keyof ItemOwnProps>;

const rowSizes: Record<Size, string> = {
  sm: "min-h-(--glowyx-item-list-height,--spacing(11)) py-1 [--glowyx-item-media:var(--glowyx-item-list-picture-size,--spacing(7))]",
  md: "min-h-(--glowyx-item-list-height,--spacing(14)) py-2 [--glowyx-item-media:var(--glowyx-item-list-picture-size,--spacing(9))]",
  lg: "min-h-(--glowyx-item-list-height,--spacing(18)) py-3 [--glowyx-item-media:var(--glowyx-item-list-picture-size,--spacing(12))]",
};

const hairline =
  // From the text to the edge: the grid area holds it, and `auto` ends at the edge of the row.
  "before:-top-px before:pointer-events-none before:absolute before:inset-x-0 before:col-start-2 before:col-end-auto before:h-px before:bg-border forced-colors:before:bg-[CanvasText]";

const rowVariants: Record<Variant, string> = {
  lines: hairline,
  card: hairline,
  separated:
    "rounded-(--glowyx-item-list-radius,--theme(--radius-lg)) border border-border bg-card text-card-foreground shadow-foreground/6 shadow-xs",
  plain: "rounded-(--glowyx-item-list-radius,--theme(--radius-md))",
};

/** Whether a click was made with a key that opens the link somewhere else. */
const opensElsewhere = (event: MouseEvent) =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/**
 * One row. With `href`, `onClick` or a `value`, its `ItemTitle` is the link or the button, and can be
 * pressed anywhere in the row. Other controls in the row lie above that and work by themselves.
 */
export const Item = forwardRef<HTMLElement, ItemProps>(function Item(
  { value, href, onClick, selected: ownSelected, disabled = false, children, ...props },
  ref,
) {
  const { variant, size, columns, selected: chosen, select } = useContext(ListContext);
  const selected = ownSelected ?? (value !== undefined && value === chosen);
  const press =
    href !== undefined ? "link" : onClick || value !== undefined ? ("button" as const) : null;
  const row: Row = {
    press,
    href,
    selected,
    disabled,
    onClick: (event) => {
      onClick?.(event);
      if (value === undefined || event.defaultPrevented) return;
      // A link that opens in another tab leaves this page as it is.
      if (press === "link" && opensElsewhere(event)) return;
      select(value, { event });
    },
  };
  return usePart(
    "li",
    "item",
    cn(
      // The container is the row, since a list may have several columns.
      "group/item @container/item relative isolate grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto_auto] content-center px-3",
      // A container has no width of its own: without this one, it is 0 wide in a parent that shrinks to fit.
      "[contain-intrinsic-inline-size:min(18rem,65vw)]",
      rowSizes[size],
      rowVariants[variant],
      // The corners of the card, where a row stands in one. With several columns only the first surely does.
      variant === "card" &&
        (columns === "1"
          ? "first:rounded-t-[inherit] last:rounded-b-[inherit]"
          : "first:rounded-ss-[inherit]"),
      press && [
        // The row shows the focus, inside itself: a card would cut it off. The line under the title says that
        // it is the title's and no action's.
        "-outline-offset-3 outline-ring has-[[data-slot=item-title]:focus-visible]:outline-(length:--glowyx-ring-width,3px)",
        "[:where(&)_:where(:is(a,button,input,select,textarea,summary,label,[role=button],[role=checkbox],[role=switch],[role=radio]):not([data-slot=item-title]))]:relative [:where(&)_:where(:is(a,button,input,select,textarea,summary,label,[role=button],[role=checkbox],[role=switch],[role=radio]):not([data-slot=item-title]))]:z-1",
      ],
      press &&
        !disabled &&
        !selected &&
        "transition-colors duration-150 hover:bg-muted/50 has-[[data-slot=item-title]:active]:bg-muted motion-reduce:transition-none",
      // The bar says it without the colour too.
      selected &&
        "bg-primary/12 after:absolute after:inset-y-0 after:start-0 after:w-[3px] after:bg-primary forced-colors:after:bg-[Highlight]",
      selected && variant === "separated" && "overflow-clip",
      selected && variant === "plain" && "after:inset-y-2 after:rounded-full",
    ),
    { ...props, children: <RowContext.Provider value={row}>{children}</RowContext.Provider> },
    ref,
    {
      "data-selected": selected ? "" : undefined,
      "data-disabled": disabled ? "" : undefined,
      // On the title if that takes the focus, or a screen reader would say it twice.
      "aria-current": selected && !press ? "true" : undefined,
    },
  );
});

/** Beside a text of several lines, the picture and the time stand at its first one. */
const besideLongText = "self-center group-has-data-lines/item:self-start";

export interface ItemMediaOwnProps {
  /** The shape of an icon's tile and of an image. An Avatar has a shape of its own. Default `"square"`. */
  shape?: "square" | "circle" | undefined;
}

export type ItemMediaProps = ItemMediaOwnProps & PartProps<"div">;

/**
 * What stands before the text: an icon, an image, an `Avatar`, an `IconTile` or a `Checkbox`. All but the
 * checkbox are as large as the row's size says, or as `--glowyx-item-media`.
 */
export const ItemMedia = forwardRef<HTMLElement, ItemMediaProps>(function ItemMedia(
  { shape = "square", ...props },
  ref,
) {
  return usePart(
    "div",
    "item-media",
    cn(
      "col-start-1 row-span-2 row-start-1 me-3 flex shrink-0 items-center gap-3",
      besideLongText,
      "[&>:is(svg,img,[data-slot=avatar],[data-slot=icon-tile])]:size-(--glowyx-item-media) [&>:is(svg,img)]:shrink-0 [&>:is(img,[data-slot=sample-picture])]:object-cover",
      shape === "circle"
        ? "[&>:is(svg,img)]:rounded-full"
        : "[&>:is(svg,img)]:rounded-[calc(var(--radius)*0.625)]",
      // An icon is its own tile. A drawing with a name in data-slot is a picture.
      "[&>svg:not([data-slot])]:box-border [&>svg:not([data-slot])]:bg-muted [&>svg:not([data-slot])]:p-[calc(var(--glowyx-item-media)*0.24)] [&>svg:not([data-slot])]:text-muted-foreground",
      "group-data-disabled/item:grayscale group-data-disabled/item:[&>svg:not([data-slot])]:opacity-60",
    ),
    props,
    ref,
    { "data-shape": shape },
  );
});

export type ItemContentProps = PartProps<"div">;

/** Holds the title and the description, and takes the room that the other parts leave. */
export const ItemContent = forwardRef<HTMLElement, ItemContentProps>(
  function ItemContent(props, ref) {
    return usePart(
      "div",
      "item-content",
      cn(
        "col-start-2 row-span-2 row-start-1 flex min-w-0 flex-col",
        besideLongText,
        // With the time below it, the two halves of the row, above and below its middle: a picture may be
        // higher than both together.
        "@max-[20rem]/item:group-has-data-[slot=item-meta]/item:row-span-1 @max-[20rem]/item:group-has-data-[slot=item-meta]/item:self-end",
      ),
      props,
      ref,
    );
  },
);

const cut = { 1: "truncate", 2: "line-clamp-2", 3: "line-clamp-3" };

export interface ItemTitleOwnProps {
  /** After how many lines a long title is cut. Default `1`. */
  lines?: 1 | 2 | 3 | undefined;
}

export type ItemTitleProps = ItemTitleOwnProps & Omit<PartProps<"a">, "href" | "onClick">;

/**
 * What the row is. In a row with `href`, `onClick` or a `value` it is the link or the button; for a
 * router's link pass `render={<Link href="…" />}` and give the `Item` the same `href`.
 */
export const ItemTitle = forwardRef<HTMLElement, ItemTitleProps>(function ItemTitle(
  { lines = 1, render, ...props },
  ref,
) {
  const { size } = useContext(ListContext);
  const row = useContext(RowContext);
  const { press, disabled = false } = row ?? {};
  // A router's link would still lead somewhere.
  const isDeadLink = press === "link" && disabled;
  const own =
    press === "link"
      ? disabled
        ? { role: "link", "aria-disabled": true }
        : { href: row?.href, onClick: row?.onClick }
      : press === "button"
        ? { type: "button", disabled, onClick: row?.onClick }
        : undefined;
  return usePart(
    (press === "link" ? "a" : press === "button" ? "button" : "div") as "a",
    "item-title",
    cn(
      "wrap-anywhere m-0 min-w-0 max-w-full text-start font-medium text-foreground",
      size === "lg" ? "text-base leading-6" : "text-sm leading-5",
      cut[lines],
      press &&
        "static cursor-(--glowyx-cursor-action,pointer) border-0 bg-transparent p-0 no-underline before:absolute before:inset-0 before:content-[''] focus-visible:underline focus-visible:underline-offset-4 focus-visible:outline-hidden",
      disabled && "text-muted-foreground forced-colors:text-[GrayText]",
      disabled && press && "cursor-(--glowyx-cursor-disabled,not-allowed)",
    ),
    { ...props, render: isDeadLink ? undefined : render },
    ref as ForwardedRef<HTMLElement>,
    { ...own, "aria-current": press && row?.selected ? "true" : undefined },
  );
});

/**
 * The description lies above the title's area, so that its text can be selected. A press on it is one on
 * the row all the same.
 */
function pressTitle(event: MouseEvent<HTMLElement>) {
  const { currentTarget, target } = event;
  if (event.defaultPrevented) return;
  const control = (target as Element).closest("a,button,input,select,textarea,label,summary");
  if (control && currentTarget.contains(control)) return;
  // Somebody has just selected some of it.
  if (currentTarget.ownerDocument.getSelection()?.isCollapsed === false) return;
  const title = currentTarget
    .closest("[data-slot=item]")
    ?.querySelector<HTMLElement>("[data-slot=item-title]");
  if (!title) return;
  title.focus({ preventScroll: true });
  const { ctrlKey, metaKey, shiftKey, altKey } = event;
  title.dispatchEvent(
    new window.MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      ctrlKey,
      metaKey,
      shiftKey,
      altKey,
    }),
  );
}

export interface ItemDescriptionOwnProps {
  /** After how many lines a long text is cut. Default `1`. */
  lines?: 1 | 2 | 3 | undefined;
}

export type ItemDescriptionProps = ItemDescriptionOwnProps & PartProps<"p">;

/** A line of detail below the title. */
export const ItemDescription = forwardRef<HTMLElement, ItemDescriptionProps>(
  function ItemDescription({ lines = 1, ...props }, ref) {
    const { size } = useContext(ListContext);
    const row = useContext(RowContext);
    const pressed = Boolean(row?.press) && !row?.disabled;
    return usePart(
      "p",
      "item-description",
      cn(
        "wrap-anywhere m-0 min-w-0 max-w-full text-muted-foreground",
        size === "sm" ? "text-xs leading-4" : "text-sm leading-5",
        cut[lines],
        pressed && "relative z-1 cursor-(--glowyx-cursor-action,pointer) self-start",
      ),
      props,
      ref,
      { "data-lines": lines > 1 ? lines : undefined, onClick: pressed ? pressTitle : undefined },
    );
  },
);

export type ItemMetaProps = PartProps<"div">;

/** A time, a count or a `Badge` at the end of the row; below the title where the row is narrow. */
export const ItemMeta = forwardRef<HTMLElement, ItemMetaProps>(function ItemMeta(props, ref) {
  return usePart(
    "div",
    "item-meta",
    cn(
      "col-start-3 row-span-2 row-start-1 ms-3 flex items-center gap-2 whitespace-nowrap text-muted-foreground text-xs tabular-nums leading-5",
      besideLongText,
      "@max-[20rem]/item:col-start-2 @max-[20rem]/item:row-span-1 @max-[20rem]/item:row-start-2 @max-[20rem]/item:ms-0 @max-[20rem]/item:mt-1 @max-[20rem]/item:self-start @max-[20rem]/item:flex-wrap @max-[20rem]/item:whitespace-normal",
    ),
    props,
    ref,
  );
});

export interface ItemActionsOwnProps {
  /**
   * When they can be seen. `hover` shows them under the pointer and while the focus is in the row, and
   * always on a screen without a pointer that hovers. Default `"always"`.
   */
  visibility?: "always" | "hover" | undefined;
}

export type ItemActionsProps = ItemActionsOwnProps & PartProps<"div">;

/** Buttons, a menu or a `Switch` at the end of the row. Name each with the item: "Remove Ana Silva". */
export const ItemActions = forwardRef<HTMLElement, ItemActionsProps>(function ItemActions(
  { visibility = "always", ...props },
  ref,
) {
  return usePart(
    "div",
    "item-actions",
    cn(
      "relative z-1 col-start-4 row-span-2 row-start-1 ms-3 flex items-center gap-1 self-center",
      visibility === "hover" && [
        "transition-opacity duration-150 motion-reduce:transition-none",
        // They keep their room, so that nothing moves, and stay while a menu of theirs is open.
        "[@media(hover:hover)]:[&:not([data-slot=item]:is(:hover,:focus-within)_*,:has([data-popup-open],[aria-expanded=true]))]:opacity-0",
      ],
    ),
    props,
    ref,
    { "data-visibility": visibility },
  );
});
