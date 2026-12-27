"use client";

import { cn } from "cn";
import { CheckIcon, XIcon } from "lucide-react";
import { Children, createContext, forwardRef, type ReactNode, useContext } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { textClasses } from "../../lib/type-classes.js";

type Marker = "disc" | "dash" | "number" | "letter" | "roman" | "check" | "cross" | "none";
type Tone = "muted" | "primary" | "success";
type Spacing = "tight" | "normal" | "roomy";

/** What a list tells its items and the lists in them. */
interface ListLook {
  marker: Marker;
  tone: Tone | undefined;
  spacing: Spacing;
}

const ListContext = createContext<ListLook | null>(null);

/** The mark of a list in another that doesn't name its own. */
const nextMarker: Record<Marker, Marker> = {
  disc: "dash",
  dash: "disc",
  number: "letter",
  letter: "roman",
  roman: "number",
  check: "dash",
  cross: "dash",
  none: "disc",
};

/** Also as an attribute, so that the letters are there where the styles aren't: in a mail, or pasted. */
const numbered: { [Key in Marker]?: "1" | "a" | "i" } = { number: "1", letter: "a", roman: "i" };

/**
 * The browser writes the numbers itself, so start, reversed and value hold and a screen reader says
 * them. It hangs them outside their items, in a column that the unseen numbers before and after the items
 * hold open: the last is the widest, and the one before the first is when the list counts down.
 */
const numberColumn =
  "grid-cols-[minmax(1.5em,max-content)_minmax(0,1fr)] before:invisible before:col-start-1 before:row-start-1 before:h-0 before:overflow-hidden before:pe-[0.35em] before:tabular-nums after:invisible after:col-start-1 after:row-start-1 after:h-0 after:overflow-hidden after:pe-[0.35em] after:tabular-nums";

const listClasses: Record<Marker, string> = {
  disc: "list-none grid-cols-[auto_minmax(0,1fr)] gap-x-(--glowyx-list-mark-gap,0.625em)",
  dash: "list-none grid-cols-[auto_minmax(0,1fr)] gap-x-(--glowyx-list-mark-gap,0.625em)",
  check: "list-none grid-cols-[auto_minmax(0,1fr)] gap-x-(--glowyx-list-mark-gap,0.625em)",
  cross: "list-none grid-cols-[auto_minmax(0,1fr)] gap-x-(--glowyx-list-mark-gap,0.625em)",
  none: "list-none grid-cols-[auto_minmax(0,1fr)] gap-x-(--glowyx-list-mark-gap,0.625em)",
  // The digits are those of the page's language where language-styles.css says which.
  number:
    "list-[var(--glowyx-text-digits,decimal)] before:content-[counter(list-item,var(--glowyx-text-digits,decimal))'.'] after:content-[counter(list-item,var(--glowyx-text-digits,decimal))'.']",
  letter:
    "list-[lower-alpha] before:content-[counter(list-item,lower-alpha)'.'] after:content-[counter(list-item,lower-alpha)'.']",
  // The eighth is wider than the last of up to seventeen.
  roman:
    "list-[lower-roman] after:content-[counter(list-item,lower-roman)'.'] has-[>:nth-child(8)]:before:content-['viii.']",
};

const spacings: Record<Spacing, string> = {
  tight: "gap-y-(--glowyx-list-gap,0.125em)",
  normal: "gap-y-(--glowyx-list-gap,0.5em)",
  roomy: "gap-y-(--glowyx-list-gap,1em)",
};

/** The way to a list inside an item is that to the next item. */
const nestedSpacings: Record<Spacing, string> = {
  tight: "mt-(--glowyx-list-gap,0.125em)",
  normal: "mt-(--glowyx-list-gap,0.5em)",
  roomy: "mt-(--glowyx-list-gap,1em)",
};

const sizes = {
  sm: textClasses({ size: "body-sm" }),
  md: textClasses({ size: "body" }),
  lg: textClasses({ size: "body-lg" }),
} as const;

const toneText: Record<Tone, string> = {
  muted: "text-muted-foreground",
  primary: "text-primary",
  success: "text-success",
};

const toneNumber: Record<Tone, string> = {
  muted: "[&::marker]:text-muted-foreground",
  primary: "[&::marker]:font-medium [&::marker]:text-primary",
  success: "[&::marker]:font-medium [&::marker]:text-success",
};

const toneDisk: Record<Tone, string> = {
  muted: "bg-muted-foreground/15",
  primary: "bg-primary/15",
  success: "bg-success/15",
};

export interface ListOwnProps {
  /**
   * The mark before each item. `number`, `letter` and `roman` make an `ol`, the others a `ul`. Default
   * `"disc"`; in another list, the mark that follows the outer one's.
   */
  marker?: Marker | undefined;
  /** The number of the first item, for a list that counts. Default 1. */
  start?: number | undefined;
  /** Counts down, for a list that counts. Default `false`. */
  reversed?: boolean | undefined;
  /** The room between the items. Default `"normal"`; in another list, the outer one's. */
  spacing?: Spacing | undefined;
  /** The size of the text. Default `"md"`; in another list, the text around it. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The colour of the marks. Default `"muted"`, and `"success"` for `check`; in another list, the outer one's. */
  tone?: Tone | undefined;
}

export type ListProps = ListOwnProps & Omit<PartProps<"ol">, keyof ListOwnProps | "type">;

/** A list for text. Without an item it draws nothing. */
export const List = forwardRef<HTMLElement, ListProps>(function List(
  { marker: ownMarker, start, reversed, spacing: ownSpacing, size, tone: ownTone, ...props },
  ref,
) {
  const outer = useContext(ListContext);
  const marker = ownMarker ?? (outer ? nextMarker[outer.marker] : "disc");
  const spacing = ownSpacing ?? outer?.spacing ?? "normal";
  const tone = ownTone ?? outer?.tone;
  const type = numbered[marker];
  const textSize = size ?? (outer ? undefined : "md");

  const list = usePart(
    type ? "ol" : "ul",
    "list",
    cn(
      // An item may be a component that draws nothing.
      // In a grid or a flex row it may be higher than its items, which must not drift apart in it.
      "grid min-w-0 content-start empty:hidden",
      type && numberColumn,
      listClasses[marker],
      spacings[spacing],
      textSize && sizes[textSize],
      outer && nestedSpacings[spacing],
    ),
    props,
    ref,
    {
      "data-marker": marker,
      "data-spacing": spacing,
      "data-size": textSize,
      "data-tone": tone ?? (marker === "check" ? "success" : "muted"),
      // Safari takes a list without the browser's own marks for no list.
      ...(type ? { type, start, reversed } : { role: "list" }),
    },
  );
  if (Children.toArray(props.children).length === 0) return null;
  return <ListContext.Provider value={{ marker, tone, spacing }}>{list}</ListContext.Provider>;
});

/** A mark that is drawn: it stands on the first line's base line, whatever size that line has. */
function drawnMark(marker: Marker, tone: Tone) {
  if (marker === "disc") {
    // Borders and not backgrounds, which forced colours and most printers leave out.
    return (
      <span
        data-slot="list-disc"
        className="inline-block size-0 rounded-full border-[0.1875em] border-current align-[0.125em]"
      />
    );
  }
  if (marker === "dash") {
    return (
      <span
        data-slot="list-dash"
        className="inline-block h-0 w-[0.625em] border-current border-t-[0.09375em] align-[0.28em]"
      />
    );
  }
  const Icon = marker === "check" ? CheckIcon : XIcon;
  return (
    <span
      data-slot="list-disk"
      className={cn(
        "-my-1 inline-flex size-[1.25em] items-center justify-center rounded-full align-[-0.05em] [&_svg]:size-[0.8125em] [print-color-adjust:exact]",
        toneDisk[tone],
      )}
    >
      <Icon strokeWidth={2.5} />
    </span>
  );
}

export interface ListItemOwnProps {
  /** Another mark than the list's: a `cross` among checks, or `none`. Default: the list's. */
  marker?: "disc" | "dash" | "check" | "cross" | "none" | undefined;
  /** A picture instead of the mark, such as an icon. It is for the eye only: see `markerLabel`. */
  icon?: ReactNode | undefined;
  /** The number of this item in a list that counts. The items after it go on from there. */
  value?: number | undefined;
  /**
   * What the mark says to screen readers, before the item's words. Default `"Yes"` for `check`, `"No"`
   * for `cross`, and nothing for the others. `""` leaves it out.
   */
  markerLabel?: string | undefined;
}

export type ListItemProps = ListItemOwnProps & Omit<PartProps<"li">, keyof ListItemOwnProps>;

/** One item of a `List`: text, paragraphs, or another list. */
export const ListItem = forwardRef<HTMLElement, ListItemProps>(function ListItem(
  { marker: ownMarker, icon, value, markerLabel, children, ...props },
  ref,
) {
  const list = useContext(ListContext);
  const marker = ownMarker ?? list?.marker ?? "disc";
  const tone = list?.tone ?? (marker === "check" ? "success" : "muted");
  const counts = numbered[list?.marker ?? "disc"] !== undefined;
  const hasIcon = icon != null && icon !== false;
  const isNumber = numbered[marker] !== undefined && !hasIcon;
  const hasMark = hasIcon || marker !== "none";
  const label = markerLabel ?? (hasIcon ? "" : { check: "Yes", cross: "No" }[marker as string]);

  const mark = !isNumber && hasMark && (
    <span
      data-slot="list-marker"
      className={cn(
        // Relative for the hidden word, which would otherwise escape a scrolling container.
        "relative select-none whitespace-nowrap",
        hasIcon &&
          "[&_svg:not([class*='size-'])]:size-[1.125em] [&_svg]:inline-block [&_svg]:align-[-0.1875em]",
        toneText[tone],
        // In a list that counts, the item stands in the second column, and its mark hangs before it.
        counts && "absolute end-full pe-[0.25em]",
      )}
    >
      <span aria-hidden="true">{hasIcon ? icon : drawnMark(marker, tone)}</span>
      {label && (
        <span data-slot="list-marker-label" className="sr-only">
          {label}
        </span>
      )}
    </span>
  );

  return usePart(
    "li",
    "list-item",
    cn(
      "wrap-break-word min-w-0",
      counts
        ? [
            // The padding widens the gap that browsers leave after a number.
            "relative col-start-2 ps-(--glowyx-list-mark-gap,0.25em)",
            isNumber
              ? ["[&::marker]:tabular-nums", toneNumber[tone]]
              : // It keeps its number, unseen, so that the next one is right.
                "list-none",
          ]
        : [
            // Among items with a mark, one without starts where their text does.
            hasMark || (list?.marker ?? "none") === "none" ? "col-span-full" : "col-start-2",
            hasMark &&
              "grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-[inherit] supports-[grid-template-columns:subgrid]:grid-cols-subgrid",
          ],
    ),
    {
      ...props,
      children:
        counts || !hasMark ? (
          <>
            {mark}
            {children}
          </>
        ) : (
          <>
            {mark}
            <div data-slot="list-content" className="wrap-break-word min-w-0">
              {children}
            </div>
          </>
        ),
    },
    ref,
    {
      ...(counts &&
        value !== undefined && {
          value,
          // Chrome numbers the item by its value and doesn't tell the counter, which the column's width needs.
          style: { counterSet: `list-item ${value}` },
        }),
    },
  );
});
