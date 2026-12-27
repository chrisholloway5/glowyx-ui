"use client";

import { cn } from "cn";
import { CheckIcon, ChevronDownIcon, MinusIcon, PlusIcon, XIcon } from "lucide-react";
import {
  type CSSProperties,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  bestIn,
  isSameRow,
  known,
  type ProductCompareRow,
} from "../../lib/product-compare-rows.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { InfoTip } from "./info-tip.js";
import { Label } from "./label.js";
import { Link } from "./link.js";
import { NativeSelect } from "./native-select.js";
import { Switch } from "./switch.js";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table.js";

export type { ProductCompareRow } from "../../lib/product-compare-rows.js";

export interface ProductCompareItem {
  id: string;
  /** What it is called. It stays in sight at the top while the page scrolls. */
  name: string;
  /** Its own page. The name is a link then. */
  href?: string | undefined;
  /** Its picture. */
  image?: ReactNode | undefined;
  /** What stands below the picture, such as a Price. */
  detail?: ReactNode | undefined;
  /** What can be done with it, such as a Button. */
  action?: ReactNode | undefined;
}

export interface ProductCompareGroup {
  /** Its head, which folds it. Without one the rows just follow. Unique in the table. */
  label?: string | undefined;
  rows: readonly ProductCompareRow[];
  /** Whether it is unfolded at first. Default `true`. */
  defaultOpen?: boolean | undefined;
}

/** The words that the table writes itself. */
export interface ProductCompareLabels {
  /** The switch. Default "Only differences". */
  differences: string;
  /** Beside the switch while it is on. Default "3 rows are the same". */
  hidden: (count: number) => string;
  /** In place of the rows when none differs. Default "They are the same in all of this". */
  allSame: string;
  /** Default "Yes". */
  yes: string;
  /** Default "No". */
  no: string;
  /** For a value that is missing. Default "Not known". */
  unknown: string;
  /** Beside the best number of a row. Default "Best". */
  best: string;
  /** Over the product in `highlight`. Default "Recommended". */
  highlight: string;
  /** The head of the first column, for screen readers. Default "Feature". */
  feature: string;
  /** The head of the row with pictures and buttons, for screen readers. Default "Overview". */
  overview: string;
  /** The name of the small button behind a row's label. Default "About Weight". */
  about: (label: string) => string;
  /** On a phone, the name of the list that changes a column. Default "Product in column 1". */
  column: (position: number) => string;
  /** The name of the cross. Default "Remove Arlo 2". */
  remove: (name: string) => string;
  /** What a screen reader hears once it has gone. Default "Arlo 2 removed". */
  removed: (name: string) => string;
  /** The button of `onAdd`. Default "Add a product". */
  add: string;
  /** With no products. Default "Nothing to compare yet". */
  empty: string;
}

const defaultLabels: ProductCompareLabels = {
  differences: "Only differences",
  hidden: (count) =>
    count === 0
      ? "No row is the same"
      : count === 1
        ? "1 row is the same"
        : `${count} rows are the same`,
  allSame: "They are the same in all of this",
  yes: "Yes",
  no: "No",
  unknown: "Not known",
  best: "Best",
  highlight: "Recommended",
  feature: "Feature",
  overview: "Overview",
  about: (label) => `About ${label}`,
  column: (position) => `Product in column ${position}`,
  remove: (name) => `Remove ${name}`,
  removed: (name) => `${name} removed`,
  add: "Add a product",
  empty: "Nothing to compare yet",
};

export interface ProductCompareOwnProps {
  /** Names the table for screen readers, such as "Three cameras". */
  label: string;
  /** What is compared, in the order of the columns. */
  items: readonly ProductCompareItem[];
  /** The rows, in groups that fold. A single group without a label is a plain table. */
  groups: readonly ProductCompareGroup[];
  /** Whether rows that are the same for all are left out, when you keep it yourself. */
  differencesOnly?: boolean | undefined;
  /** Whether they are left out at first. Default `false`. */
  defaultDifferencesOnly?: boolean | undefined;
  /** Runs when somebody presses the switch. */
  onDifferencesOnlyChange?: ((differencesOnly: boolean) => void) | undefined;
  /** Shows the switch, with two products or more. Default `true`. */
  showDifferencesSwitch?: boolean | undefined;
  /** The id of a product whose column is tinted and marked as recommended. */
  highlight?: string | null | undefined;
  /** Runs with the id for a press on a product's cross: take it out of `items`. Without it there is none. */
  onRemove?: ((id: string) => void) | undefined;
  /** Runs for a press on the button that adds one. Without it there is none. */
  onAdd?: (() => void) | undefined;
  /** Rows of 48 or 36px. Default `"comfortable"`. */
  density?: "comfortable" | "compact" | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<ProductCompareLabels> | undefined;
}

export type ProductCompareProps = ProductCompareOwnProps &
  Omit<PartProps<"div">, keyof ProductCompareOwnProps | "children">;

/*
 * With little room each row is a grid of two columns, with its label above them. A grid is no table to
 * a browser any more, so every part says its role itself.
 */
const narrow = {
  block: "@max-xl/product-compare:block",
  row: "@max-xl/product-compare:grid @max-xl/product-compare:grid-cols-[repeat(var(--glowyx-product-compare-shown),minmax(0,1fr))]",
  label:
    "@max-xl/product-compare:col-span-full @max-xl/product-compare:border-b-0! @max-xl/product-compare:px-2 @max-xl/product-compare:pb-0 @max-xl/product-compare:after:hidden",
  whole: "@max-xl/product-compare:col-span-full @max-xl/product-compare:px-2",
  hidden: "@max-xl/product-compare:hidden",
};
const wideOnly = "@max-xl/product-compare:hidden";
const narrowOnly = "@xl/product-compare:hidden";

/** So many products stand side by side where there is little room. */
const SHOWN = 2;

/*
 * Over the background of a cell, which hides what scrolls below it. With little room the labels stand
 * between the values and would cut the band to pieces, so that only the top of the column has it.
 */
const tint =
  "[background-image:linear-gradient(--theme(--color-primary/8%),--theme(--color-primary/8%))]";
const tintWide = "@max-xl/product-compare:[background-image:none]";

const paddings = { comfortable: "py-3.5", compact: "py-2" };

/**
 * Products or plans side by side, row by row. With little room two of them show at a time, and a list
 * over each column takes another one there.
 */
export const ProductCompare = forwardRef<HTMLElement, ProductCompareProps>(function ProductCompare(
  {
    label,
    items,
    groups,
    differencesOnly: givenOnly,
    defaultDifferencesOnly = false,
    onDifferencesOnlyChange,
    showDifferencesSwitch = true,
    highlight,
    onRemove,
    onAdd,
    density = "comfortable",
    locale: givenLocale,
    labels,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const locale = useFormatLocale(givenLocale);
  const { announce, region } = useAnnounce();
  const [only, setOnly] = useControllableState({
    value: givenOnly,
    defaultValue: defaultDifferencesOnly,
    onValueChange: onDifferencesOnlyChange,
    name: "differencesOnly",
  });
  const [folded, setFolded] = useState<ReadonlySet<ProductCompareGroup["label"]>>(
    () =>
      new Set(groups.filter((group) => group.defaultOpen === false).map((group) => group.label)),
  );

  /** The ids as somebody has put them, by changing a column on a phone. */
  const [order, setOrder] = useState<readonly string[]>([]);
  const place = ({ id }: ProductCompareItem) =>
    order.includes(id) ? order.indexOf(id) : order.length;
  const columns = [...items].sort((one, other) => place(one) - place(other));
  const ids = columns.map(({ id }) => id);
  const isAlone = columns.length < 2;

  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef as ForwardedRef<HTMLElement>);
  const removed = useRef<{ at: number; id?: string | undefined; name: string }>({
    at: 0,
    name: "",
  });
  useFocusHandover(root, ids.join("\n"), () => {
    const crosses = root.current?.querySelectorAll<HTMLElement>(
      "[data-slot=product-compare-remove]",
    );
    return (
      crosses?.[Math.min(removed.current.at, crosses.length - 1)] ??
      root.current?.querySelector<HTMLElement>("[data-slot=product-compare-add]") ??
      root.current
    );
  });

  const sayRemoved = words.removed;
  useEffect(() => {
    // Only once it has gone: whoever keeps the products may ask first, or say no.
    const { id, name } = removed.current;
    if (id === undefined || items.some((item) => item.id === id)) return;
    removed.current.id = undefined;
    announce(sayRemoved(name));
  }, [items, sayRemoved, announce]);

  const rows = groups.map((group) => ({
    group,
    shown: group.rows
      .map((row) => ({ row, same: !isAlone && isSameRow(row, ids) }))
      .filter(({ same }) => !only || !same),
  }));
  const left = rows.reduce((count, { shown }) => count + shown.length, 0);
  const hidden = groups.reduce((count, group) => count + group.rows.length, 0) - left;

  const write = (value: ReactNode, format: Intl.NumberFormatOptions | undefined) => {
    if (value === true || value === false) {
      const Icon = value ? CheckIcon : MinusIcon;
      return (
        <span data-slot="product-compare-mark" className="relative inline-flex align-middle">
          <Icon
            aria-hidden="true"
            data-slot="product-compare-icon"
            className={cn("size-4.5", value ? "text-primary" : "text-muted-foreground")}
          />
          <span data-slot="product-compare-word" className="sr-only">
            {value ? words.yes : words.no}
          </span>
        </span>
      );
    }
    if (known(value) === null) {
      return (
        <span data-slot="product-compare-unknown" className="text-muted-foreground italic">
          {words.unknown}
        </span>
      );
    }
    if (typeof value === "number") {
      return (
        <bdi suppressHydrationWarning>{new Intl.NumberFormat(locale, format).format(value)}</bdi>
      );
    }
    return typeof value === "string" ? <bdi>{value}</bdi> : value;
  };

  const pad = paddings[density];
  const columnClasses = (index: number, id: string) =>
    cn(
      "align-top whitespace-normal wrap-break-word @max-xl/product-compare:px-2",
      index >= SHOWN && narrow.hidden,
      id === highlight && tint,
    );

  const hasOverview = columns.some(
    ({ id, image, detail, action }) => image || detail || action || id === highlight,
  );

  const table = (
    <Table
      role="table"
      aria-label={label}
      stickyHeader="page"
      containerClassName="rounded-none"
      className={cn(
        "table-fixed min-w-[calc(9rem+var(--glowyx-product-compare-count)*9rem)] @max-xl/product-compare:min-w-0",
        narrow.block,
      )}
      style={
        {
          "--glowyx-product-compare-count": columns.length,
          "--glowyx-product-compare-shown": Math.min(columns.length, SHOWN),
        } as CSSProperties
      }
    >
      <TableHeader role="rowgroup" className={narrow.block}>
        <TableRow role="row" className={narrow.row}>
          <TableHead
            role="columnheader"
            scope="col"
            pin="start"
            // A quarter of many columns would leave them little room, as it stays while they scroll.
            className={cn(columns.length > 3 ? "w-44" : "w-1/4 min-w-36", wideOnly)}
          >
            <span data-slot="product-compare-word" className="sr-only">
              {words.feature}
            </span>
          </TableHead>
          {columns.map((item, index) => (
            <TableHead
              // By its place, so that the focus stays on the list or the cross when the product changes.
              // biome-ignore lint/suspicious/noArrayIndexKey: as above
              key={index}
              role="columnheader"
              scope="col"
              className={cn("h-auto py-2 text-foreground", columnClasses(index, item.id))}
            >
              <span
                data-slot="product-compare-name"
                className={cn(
                  "flex min-h-7 min-w-0 items-center justify-between gap-1",
                  columns.length > SHOWN && "@max-xl/product-compare:flex-wrap",
                )}
              >
                <span
                  data-slot="product-compare-title"
                  className={cn(
                    "min-w-0 font-semibold wrap-anywhere",
                    columns.length > SHOWN && wideOnly,
                  )}
                >
                  {item.href === undefined ? (
                    <bdi>{item.name}</bdi>
                  ) : (
                    <Link href={item.href} variant="quiet" tone="default">
                      <bdi>{item.name}</bdi>
                    </Link>
                  )}
                </span>
                {columns.length > SHOWN && index < SHOWN && (
                  <NativeSelect
                    size="sm"
                    aria-label={words.column(index + 1)}
                    className={cn("min-w-[min(6rem,100%)] flex-1", narrowOnly)}
                    value={item.id}
                    onValueChange={(next) => {
                      const swapped = [...ids];
                      swapped[ids.indexOf(next)] = item.id;
                      swapped[index] = next;
                      setOrder(swapped);
                    }}
                  >
                    {items.map(({ id, name }) => (
                      <option key={id} value={id} disabled={ids.indexOf(id) === 1 - index}>
                        {name}
                      </option>
                    ))}
                  </NativeSelect>
                )}
                {onRemove && (
                  <Button
                    data-slot="product-compare-remove"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={words.remove(item.name)}
                    className="shrink-0 text-muted-foreground print:hidden"
                    onClick={() => {
                      removed.current = { at: index, id: item.id, name: item.name };
                      onRemove(item.id);
                    }}
                  >
                    <XIcon data-slot="product-compare-cross" />
                  </Button>
                )}
              </span>
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>

      {hasOverview && (
        <TableBody role="rowgroup" className={narrow.block}>
          <TableRow role="row" className={narrow.row}>
            <TableHead
              role="rowheader"
              scope="row"
              pin="start"
              className={cn("h-auto", narrow.label, "@max-xl/product-compare:p-0")}
            >
              <span data-slot="product-compare-word" className="sr-only">
                {words.overview}
              </span>
            </TableHead>
            {columns.map((item, index) => (
              <TableCell
                // biome-ignore lint/suspicious/noArrayIndexKey: the column's place, as in the head
                key={index}
                role="cell"
                className={cn("pt-2 pb-5", columnClasses(index, item.id))}
              >
                {/* What it holds is the product's own: a button that has been pressed goes with it. */}
                <div
                  key={item.id}
                  data-slot="product-compare-overview"
                  className="flex min-w-0 flex-col items-start gap-3"
                >
                  {item.id === highlight && <Badge>{words.highlight}</Badge>}
                  {item.image}
                  {item.detail}
                  {item.action}
                </div>
              </TableCell>
            ))}
          </TableRow>
        </TableBody>
      )}

      {rows.map(({ group, shown }, at) => {
        const isOpen = group.label === undefined || !folded.has(group.label);
        if (shown.length === 0) return null;
        return (
          <TableBody key={group.label ?? at} role="rowgroup" className={narrow.block}>
            {group.label !== undefined && (
              <TableRow role="row" className={narrow.row}>
                <TableHead
                  role="rowheader"
                  scope="rowgroup"
                  colSpan={columns.length + 1}
                  className={cn("h-auto pt-5 pb-1.5", narrow.whole)}
                >
                  <Button
                    data-slot="product-compare-group"
                    variant="ghost"
                    size="sm"
                    aria-expanded={isOpen}
                    className="sticky start-1 -ms-2 @max-xl/product-compare:static h-auto min-h-8 max-w-full justify-start gap-1.5 whitespace-normal px-2 text-start font-semibold text-foreground"
                    onClick={() =>
                      setFolded((last) => {
                        const next = new Set(last);
                        if (!next.delete(group.label)) next.add(group.label);
                        return next;
                      })
                    }
                  >
                    <ChevronDownIcon
                      data-slot="product-compare-chevron"
                      className={cn(
                        "transition-transform duration-150 motion-reduce:transition-none",
                        !isOpen && "-rotate-90 rtl:rotate-90",
                      )}
                    />
                    {group.label}
                  </Button>
                </TableHead>
              </TableRow>
            )}
            {isOpen &&
              shown.map(({ row, same }) => {
                const best = bestIn(row, ids);
                return (
                  <TableRow
                    key={row.label}
                    role="row"
                    data-same={same ? "" : undefined}
                    className={narrow.row}
                  >
                    <TableHead
                      role="rowheader"
                      scope="row"
                      pin="start"
                      className={cn(
                        "h-auto align-top font-normal whitespace-normal wrap-break-word",
                        pad,
                        narrow.label,
                      )}
                    >
                      {row.label}
                      {row.help != null && (
                        <InfoTip label={words.about(row.label)} size="sm">
                          {row.help}
                        </InfoTip>
                      )}
                    </TableHead>
                    {columns.map(({ id }, index) => (
                      <TableCell
                        // biome-ignore lint/suspicious/noArrayIndexKey: the column's place, as in the head
                        key={index}
                        role="cell"
                        data-best={best.has(id) ? "" : undefined}
                        className={cn(
                          pad,
                          "tabular-nums @max-xl/product-compare:pt-1",
                          same && "text-muted-foreground",
                          best.has(id) && "font-semibold",
                          columnClasses(index, id),
                          tintWide,
                        )}
                      >
                        <Fragment key={id}>{write(row.values[id], row.format)}</Fragment>
                        {best.has(id) && (
                          <>
                            {" "}
                            <Badge variant="outline">{words.best}</Badge>
                          </>
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
          </TableBody>
        );
      })}

      {left === 0 && hidden > 0 && (
        <TableBody role="rowgroup" className={narrow.block}>
          <TableRow role="row" className={narrow.row}>
            <TableCell
              role="cell"
              colSpan={columns.length + 1}
              className={cn("py-8 text-center text-muted-foreground", narrow.whole)}
            >
              {words.allSame}
            </TableCell>
          </TableRow>
        </TableBody>
      )}
    </Table>
  );

  const hasSwitch = showDifferencesSwitch && !isAlone;
  return usePart(
    "div",
    "product-compare",
    "@container/product-compare relative flex w-full min-w-0 flex-col gap-3 rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring [contain-intrinsic-inline-size:min(18rem,75vw)]",
    {
      // Takes the focus when the last product goes and nothing else is there.
      tabIndex: columns.length === 0 ? -1 : undefined,
      ...props,
      children: (
        <>
          {(hasSwitch || onAdd) && (
            <div
              data-slot="product-compare-bar"
              className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 print:hidden"
            >
              {hasSwitch && (
                <>
                  <Label>
                    <Switch
                      checked={only}
                      onCheckedChange={(next) => {
                        setOnly(next);
                        if (!next) return;
                        const same = groups.flatMap((group) => group.rows);
                        announce(words.hidden(same.filter((row) => isSameRow(row, ids)).length));
                      }}
                    />
                    {words.differences}
                  </Label>
                  {only && (
                    <span
                      data-slot="product-compare-hidden"
                      className="text-muted-foreground text-sm"
                    >
                      {words.hidden(hidden)}
                    </span>
                  )}
                </>
              )}
              {onAdd && (
                <Button
                  data-slot="product-compare-add"
                  variant="outline"
                  size="sm"
                  className="ms-auto"
                  onClick={onAdd}
                >
                  <PlusIcon />
                  {words.add}
                </Button>
              )}
            </div>
          )}
          {columns.length > 0 ? (
            table
          ) : (
            <p
              data-slot="product-compare-empty"
              className="rounded-md border border-border border-dashed px-4 py-10 text-center text-muted-foreground text-sm"
            >
              {words.empty}
            </p>
          )}
          {region}
        </>
      ),
    },
    ref as unknown as ForwardedRef<HTMLElement>,
    { "data-density": density },
  );
});
