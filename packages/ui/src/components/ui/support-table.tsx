"use client";

import { cn } from "cn";
import { CheckIcon, CircleHelpIcon, ContrastIcon, MinusIcon } from "lucide-react";
import {
  type CSSProperties,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useElementSize } from "../../hooks/use-element-size.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  isNote,
  isSameSupport,
  runsOf,
  type SupportState,
  type SupportTableColumn,
  type SupportTableRow,
  supportCell,
  supportColumns,
  supportShare,
} from "../../lib/support-table-rows.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";
import { FootnoteList, FootnoteRef, Footnotes } from "./footnotes.js";
import type { HeadingProps } from "./heading.js";
import { Label } from "./label.js";
import { Link } from "./link.js";
import { NativeSelect } from "./native-select.js";
import { Switch } from "./switch.js";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table.js";

export type {
  SupportCell,
  SupportState,
  SupportTableColumn,
  SupportTableRow,
} from "../../lib/support-table-rows.js";

/** The words that the table writes itself. */
export interface SupportTableLabels {
  /** Default "Yes". */
  yes: string;
  /** Default "Partly". */
  partly: string;
  /** Default "No". */
  no: string;
  /** Default "Not known". */
  unknown: string;
  /** Below the sign. Default "since 17.2". */
  since: (since: string) => string;
  /** The head of the first column. Default "Feature". */
  feature: string;
  /** The head of the column with the sum of `share`. Default "Share". */
  share: string;
  /** Below that sum, for those who have only a part of it. Default "+ 2.1% partly". */
  partlyShare: (share: string) => string;
  /** The switch. Default "Only differences". */
  differences: string;
  /** Beside the switch while it is on. Default "3 rows are the same". */
  hidden: (count: number) => string;
  /** In place of the rows when none differs. Default "They are the same in all of this". */
  allSame: string;
  /** The name of the list that changes the column on a phone. Default "Show". */
  column: string;
  /** The name of the list that explains the signs. Default "Signs". */
  legend: string;
  /** The heading of the notes. Default "Notes". */
  notes: string;
  /** What a screen reader says before the number of a note. Default "Note". */
  note: string;
  /** The way back from a note. Default "Back to reference 1", or "Back to reference 1, place 2". */
  back: (note: string, place: number | undefined) => string;
  /** Without rows or columns. Default "Nothing to show yet". */
  empty: string;
}

const defaultLabels: SupportTableLabels = {
  yes: "Yes",
  partly: "Partly",
  no: "No",
  unknown: "Not known",
  since: (since) => `since ${since}`,
  feature: "Feature",
  share: "Share",
  partlyShare: (share) => `+ ${share} partly`,
  differences: "Only differences",
  hidden: (count) =>
    count === 0
      ? "No row is the same"
      : count === 1
        ? "1 row is the same"
        : `${count} rows are the same`,
  allSame: "They are the same in all of this",
  column: "Show",
  legend: "Signs",
  notes: "Notes",
  note: "Note",
  back: (note, place) =>
    `Back to reference ${note}${place === undefined ? "" : `, place ${place}`}`,
  empty: "Nothing to show yet",
};

export interface SupportTableOwnProps {
  /** Names the table for screen readers, such as "Browser support of CSS". */
  label: string;
  /** Where the features are looked for: browsers, versions or plans. */
  columns: readonly SupportTableColumn[];
  /** The features, each with a state by the id of the column. */
  rows: readonly SupportTableRow[];
  /** Whether the notes stand below the table, or show where their number is pressed. Default `"below"`. */
  notes?: "below" | "popover" | undefined;
  /** Whether rows that are the same everywhere are left out, when you keep it yourself. */
  differencesOnly?: boolean | undefined;
  /** Whether they are left out at first. Default `false`. */
  defaultDifferencesOnly?: boolean | undefined;
  /** Runs when somebody presses the switch. */
  onDifferencesOnlyChange?: ((differencesOnly: boolean) => void) | undefined;
  /** Shows the switch, with two columns or more. Default `true`. */
  showDifferencesSwitch?: boolean | undefined;
  /** On a phone, the id of the column that is shown, when you keep it yourself. */
  column?: string | undefined;
  /** On a phone, the column that is shown at first, such as the visitor's browser. Default: the first. */
  defaultColumn?: string | undefined;
  /** Runs when somebody takes another column there. */
  onColumnChange?: ((id: string) => void) | undefined;
  /** How much of your audience each column has, in percent by its id. Gives each feature its sum. */
  share?: Readonly<Record<string, number>> | undefined;
  /** Explains the signs below the table. Default `true`. */
  legend?: boolean | undefined;
  /** How much room the rows have. Default `"comfortable"`. */
  density?: "comfortable" | "compact" | undefined;
  /** The most height the table takes, in px or as CSS. It then scrolls under its head. */
  maxHeight?: number | string | undefined;
  /** The level of the heading over the notes. Default `3`. */
  headingLevel?: HeadingProps["level"] | undefined;
  /** The language of the numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<SupportTableLabels> | undefined;
}

export type SupportTableProps = SupportTableOwnProps &
  Omit<PartProps<"div">, keyof SupportTableOwnProps | "children">;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    // No bundler, so no process: nobody is developing here.
    return false;
  }
}

const signs: Record<SupportState, { Icon: typeof CheckIcon; tone: Tone }> = {
  yes: { Icon: CheckIcon, tone: "success" },
  partly: { Icon: ContrastIcon, tone: "warning" },
  no: { Icon: MinusIcon, tone: "error" },
  unknown: { Icon: CircleHelpIcon, tone: "default" },
};
const order = Object.keys(signs) as SupportState[];

function Sign({ state }: { state: SupportState }) {
  const { Icon, tone } = signs[state];
  return (
    <span
      aria-hidden="true"
      data-slot="support-table-sign"
      data-state={state}
      className={cn(
        toneRing[tone],
        "inline-flex size-6 shrink-0 items-center justify-center rounded-full [print-color-adjust:exact] in-data-[density=compact]:size-5",
        // On its own tint the tone alone is too pale for a sign.
        "text-[color-mix(in_oklab,var(--glowyx-tone)_75%,var(--foreground))]",
        // What isn't known has no fill: it is an open question, and no answer.
        state !== "unknown" && "bg-[color-mix(in_oklab,var(--glowyx-tone)_16%,transparent)]",
      )}
    >
      <Icon
        data-slot="support-table-icon"
        className={cn(
          state === "unknown"
            ? "size-5 in-data-[density=compact]:size-4.5"
            : "size-4 in-data-[density=compact]:size-3.5",
          (state === "yes" || state === "no") && "stroke-3",
          state === "partly" && "[&>path]:fill-current",
        )}
      />
    </span>
  );
}

/** Below this width of its own, in rem, one column stands beside the names. As in the classes below. */
const NARROW = 28;
/** So many columns always have room. */
const FEW = 2;
const hiddenNarrow = "@max-md/support-table:hidden";

/**
 * Which features work where, since when, and with what limits. With little room one column shows at a time,
 * and a list over the table takes another one there.
 */
export const SupportTable = forwardRef<HTMLElement, SupportTableProps>(function SupportTable(
  {
    label,
    columns: given,
    rows,
    notes: place = "below",
    differencesOnly: givenOnly,
    defaultDifferencesOnly = false,
    onDifferencesOnlyChange,
    showDifferencesSwitch = true,
    column: givenColumn,
    defaultColumn,
    onColumnChange,
    share,
    legend = true,
    density = "comfortable",
    maxHeight,
    headingLevel = 3,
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

  // ---- Which columns there are, and which of them has the room of a phone.

  const all = useMemo(() => supportColumns(given), [given]);
  const ids = all.map(({ id }) => id);
  const [wanted, setWanted] = useControllableState({
    value: givenColumn,
    defaultValue: defaultColumn ?? "",
    onValueChange: onColumnChange,
    name: "column",
  });
  const chosen = ids.includes(wanted) ? wanted : ids[0];
  const listId = useId();
  const notesId = useId();
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef as ForwardedRef<HTMLElement>);
  // Nothing has a width where nothing is laid out.
  const width = useElementSize(root)?.width || undefined;
  const canNarrow = all.length > FEW;
  const isNarrow =
    canNarrow &&
    width !== undefined &&
    width < NARROW * (Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
  // On a server all are there and CSS hides them. Then they go, and with them the numbers of their notes.
  const columns = isNarrow ? all.filter(({ id }) => id === chosen) : all;
  const others = (id: string) => canNarrow && id !== chosen && hiddenNarrow;

  // ---- Which rows.

  const canDiffer = all.length > 1;
  const isSame = (row: SupportTableRow) => canDiffer && isSameSupport(row, ids);
  const shown = only ? rows.filter((row) => !isSame(row)) : rows;
  const hidden = rows.length - shown.length;

  // ---- The notes, each once.

  const notes = useMemo(() => {
    const found = new Map<ReactNode, string>();
    for (const row of rows) {
      for (const { id } of all) {
        const { note } = supportCell(row, id);
        if (isNote(note) && !found.has(note)) found.set(note, `n${found.size + 1}`);
      }
    }
    return found;
  }, [rows, all]);
  const items = useMemo(() => [...notes].map(([content, id]) => ({ id, content })), [notes]);
  /** Those that can be seen now, in the order of their numbers. */
  const met = new Set<ReactNode>();
  const states = new Set<SupportState>();
  for (const row of shown) {
    for (const { id } of columns) {
      const { state, note } = supportCell(row, id);
      states.add(state);
      if (notes.has(note)) met.add(note);
    }
  }

  useEffect(() => {
    if (!isDevelopment()) return;
    const bare = rows.flatMap((row) =>
      all
        .map(({ id }) => ({ id, ...supportCell(row, id) }))
        .filter(({ state, note }) => state === "partly" && !isNote(note))
        .map(({ id }) => `${row.id} in ${id}`),
    );
    if (bare.length === 0) return;
    console.warn(
      `Glowyx UI: SupportTable has cells that are "partly" and have no note, so nobody learns what is missing: ${bare.slice(0, 5).join(", ")}${bare.length > 5 ? " and more" : ""}.`,
    );
  }, [rows, all]);

  // ---- The parts of the table.

  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  // A pinned one has the name of its group in its own head, as it leaves the others behind.
  const pinned = columns.filter((column) => column.pinned);
  const loose = columns.filter((column) => !column.pinned);
  const hasHeads = !isNarrow && loose.some(({ group }) => group !== undefined);
  const starts = new Set(
    runsOf(columns)
      .slice(1)
      .map(({ items: [first] }) => first?.id),
  );
  /** A line where another group begins. */
  const edge = (id: string) =>
    hasHeads &&
    starts.has(id) &&
    "border-border border-s-(length:--glowyx-table-line,var(--glowyx-line,1px))";
  const hasShare = share !== undefined && !isNarrow;
  const count = columns.length + (hasShare ? 2 : 1);
  const pinOf = ({ pinned }: SupportTableColumn) => (pinned && !isNarrow ? "start" : undefined);
  const headCell = "h-auto py-2 text-foreground whitespace-normal wrap-anywhere";
  const center = cn("text-center", canNarrow && "@max-md/support-table:text-start");

  const head = (column: SupportTableColumn, isUnder: boolean) => (
    <TableHead
      key={column.id}
      scope="col"
      rowSpan={hasHeads && !isUnder ? 2 : undefined}
      pin={pinOf(column)}
      className={cn(headCell, center, edge(column.id), others(column.id))}
    >
      <span
        data-slot="support-table-column"
        className={cn(
          "inline-flex max-w-full flex-col items-center gap-1 [&>svg]:size-5",
          canNarrow && "@max-md/support-table:items-start",
        )}
      >
        {column.icon}
        {(column.pinned || !hasHeads) && column.group !== undefined && (
          <bdi data-slot="support-table-column-group">{column.group} </bdi>
        )}
        <bdi>{column.label}</bdi>
      </span>
    </TableHead>
  );

  const cellOf = (row: SupportTableRow, column: SupportTableColumn) => {
    const { state, since, note } = supportCell(row, column.id);
    const id = notes.get(note);
    return (
      <TableCell
        key={column.id}
        pin={pinOf(column)}
        data-state={state}
        className={cn(center, edge(column.id), others(column.id))}
      >
        <span
          data-slot="support-table-support"
          className={cn(
            // As much room before the sign as behind it, where the number of a note stands.
            "relative grid grid-cols-[1fr_auto_1fr] items-center before:content-['']",
            canNarrow && "@max-md/support-table:flex @max-md/support-table:before:hidden",
          )}
        >
          <Sign state={state} />
          <span className="flex min-w-0 items-center" data-slot="support-table-more">
            <span
              data-slot="support-table-word"
              className={cn(
                "sr-only",
                canNarrow &&
                  "@max-md/support-table:not-sr-only @max-md/support-table:ms-2! @max-md/support-table:wrap-anywhere",
              )}
            >
              {words[state]}
            </span>
            {id !== undefined && <FootnoteRef id={id} className="px-0.5" />}
          </span>
        </span>
        {since && (
          <>
            {" "}
            <span
              data-slot="support-table-since"
              className={cn(
                "mt-0.5 block text-muted-foreground text-xs tabular-nums wrap-anywhere",
                canNarrow && "@max-md/support-table:ms-8",
              )}
            >
              <bdi>{words.since(since)}</bdi>
            </span>
          </>
        )}
      </TableCell>
    );
  };

  const shareOf = (row: SupportTableRow, parts: Readonly<Record<string, number>>) => {
    const { yes, partly } = supportShare(row, parts);
    return { yes: percent.format(yes / 100), partly: partly > 0 && percent.format(partly / 100) };
  };
  /** In a column of its own, or below the name of the feature where there is no room for one. */
  const shareCell = ({ yes, partly }: ReturnType<typeof shareOf>) => (
    <TableCell pin="end" numeric className={cn("font-medium", canNarrow && hiddenNarrow)}>
      <bdi suppressHydrationWarning>{yes}</bdi>
      {partly && (
        <>
          {" "}
          <span
            data-slot="support-table-partly-share"
            className="block font-normal text-muted-foreground text-xs"
          >
            <bdi suppressHydrationWarning>{words.partlyShare(partly)}</bdi>
          </span>
        </>
      )}
    </TableCell>
  );
  const shareLine = ({ yes, partly }: ReturnType<typeof shareOf>) => (
    <span
      data-slot="support-table-share"
      className={cn(
        "block font-normal text-muted-foreground text-xs tabular-nums",
        !isNarrow && "@md/support-table:hidden",
      )}
    >
      {words.share} <bdi suppressHydrationWarning>{yes}</bdi>{" "}
      {partly && <bdi suppressHydrationWarning>{words.partlyShare(partly)}</bdi>}
    </span>
  );
  /** A server doesn't know the room, so it writes both and CSS shows one. */
  const mayBeNarrow = isNarrow || (canNarrow && width === undefined);

  const table = (
    <Table
      aria-label={label}
      size={density === "compact" ? "sm" : "md"}
      stickyHeader={maxHeight === undefined ? "page" : true}
      maxHeight={maxHeight}
      containerClassName="rounded-none"
      className={cn(
        "table-fixed min-w-[calc(var(--glowyx-support-table-name,10rem)+var(--glowyx-support-table-count)*var(--glowyx-support-table-column,5.5rem))]",
        canNarrow
          ? "@max-md/support-table:min-w-0"
          : "@max-md/support-table:min-w-[calc(var(--glowyx-support-table-name,7rem)+var(--glowyx-support-table-count)*var(--glowyx-support-table-column,4.5rem))]",
      )}
      style={{ "--glowyx-support-table-count": count - 1 } as CSSProperties}
    >
      <TableHeader>
        <TableRow>
          <TableHead
            scope="col"
            rowSpan={hasHeads ? 2 : undefined}
            pin="start"
            className={cn(
              headCell,
              all.length > 5 ? "w-(--glowyx-support-table-name,10rem)" : "w-1/3",
              canNarrow && "@max-md/support-table:w-1/2",
            )}
          >
            {words.feature}
          </TableHead>
          {hasHeads
            ? [
                pinned.map((column) => head(column, false)),
                runsOf(loose).map(({ group, items: [first, ...rest] }) =>
                  first === undefined ? null : group === undefined ? (
                    [first, ...rest].map((column) => head(column, false))
                  ) : (
                    <TableHead
                      key={first.id}
                      scope="colgroup"
                      colSpan={rest.length + 1}
                      className={cn(
                        headCell,
                        "pb-0 font-semibold",
                        edge(first.id),
                        canNarrow && hiddenNarrow,
                      )}
                    >
                      {/* It stays in sight over its columns while they scroll. Not the bdi itself: that has a direction of its own. */}
                      <span
                        data-slot="support-table-group"
                        className="sticky"
                        style={{
                          insetInlineStart: `calc(var(--glowyx-support-table-name, 10rem) + ${pinned.length} * var(--glowyx-support-table-column, 5.5rem) + 0.75rem)`,
                        }}
                      >
                        <bdi>{group}</bdi>
                      </span>
                    </TableHead>
                  ),
                ),
              ]
            : columns.map((column) => head(column, false))}
          {hasShare && (
            <TableHead
              scope="col"
              rowSpan={hasHeads ? 2 : undefined}
              pin="end"
              numeric
              className={cn(headCell, canNarrow && hiddenNarrow)}
            >
              {words.share}
            </TableHead>
          )}
        </TableRow>
        {hasHeads && (
          <TableRow>
            {loose.filter(({ group }) => group !== undefined).map((column) => head(column, true))}
          </TableRow>
        )}
      </TableHeader>
      {runsOf(shown).map(({ group, items: run }) => (
        <TableBody key={run[0]?.id}>
          {group !== undefined && (
            <TableRow>
              <TableHead scope="rowgroup" colSpan={count} className={cn(headCell, "pt-5")}>
                <span data-slot="support-table-row-group" className="sticky start-3 font-semibold">
                  {group}
                </span>
              </TableHead>
            </TableRow>
          )}
          {run.map((row) => (
            <TableRow key={row.id}>
              <TableHead
                scope="row"
                pin="start"
                className={cn(headCell, density === "compact" && "py-1.5")}
              >
                {row.href === undefined ? row.label : <Link href={row.href}>{row.label}</Link>}
                {row.description != null && (
                  <span
                    data-slot="support-table-description"
                    className="block font-normal text-muted-foreground text-xs"
                  >
                    {row.description}
                  </span>
                )}
                {share && mayBeNarrow && shareLine(shareOf(row, share))}
              </TableHead>
              {columns.map((column) => (
                <Fragment key={column.id}>{cellOf(row, column)}</Fragment>
              ))}
              {hasShare && shareCell(shareOf(row, share))}
            </TableRow>
          ))}
        </TableBody>
      ))}
      {shown.length === 0 && (
        <TableBody>
          <TableRow>
            <TableCell colSpan={count} className="py-8 text-center text-muted-foreground">
              {words.allSame}
            </TableCell>
          </TableRow>
        </TableBody>
      )}
    </Table>
  );

  const hasSwitch = showDifferencesSwitch && canDiffer;
  const isEmpty = rows.length === 0 || all.length === 0;
  return usePart(
    "div",
    "support-table",
    "@container/support-table relative flex w-full min-w-0 flex-col gap-3 [contain-intrinsic-inline-size:min(18rem,75vw)]",
    {
      ...props,
      children: isEmpty ? (
        <p
          data-slot="support-table-empty"
          className="rounded-md border border-border border-dashed px-4 py-10 text-center text-muted-foreground text-sm"
        >
          {words.empty}
        </p>
      ) : (
        <Footnotes
          notes={items}
          idPrefix={notesId}
          preview={place === "popover" ? "popover" : "none"}
          noteLabel={words.note}
        >
          {(hasSwitch || mayBeNarrow) && (
            <div
              data-slot="support-table-bar"
              className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 print:hidden"
            >
              {hasSwitch && (
                <Label>
                  <Switch
                    checked={only}
                    onCheckedChange={(next) => {
                      setOnly(next);
                      if (next) announce(words.hidden(rows.filter(isSame).length));
                    }}
                  />
                  {words.differences}
                </Label>
              )}
              {hasSwitch && only && (
                <span data-slot="support-table-hidden" className="text-muted-foreground text-sm">
                  {words.hidden(hidden)}
                </span>
              )}
              {mayBeNarrow && (
                <div
                  data-slot="support-table-choice"
                  className={cn(
                    "flex min-w-0 basis-full items-center gap-2",
                    !isNarrow && "@md/support-table:hidden",
                  )}
                >
                  <Label htmlFor={listId}>{words.column}</Label>
                  <NativeSelect
                    id={listId}
                    className="min-w-0 flex-1"
                    value={chosen}
                    onValueChange={(next) => setWanted(next)}
                  >
                    {all.map(({ id, group, label: name }) => (
                      <option key={id} value={id}>
                        {group === undefined ? name : `${group} ${name}`}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              )}
            </div>
          )}
          {table}
          {legend && states.size > 0 && (
            <ul
              // biome-ignore lint/a11y/noRedundantRoles: Safari takes a list without its signs for none
              role="list"
              data-slot="support-table-legend"
              aria-label={words.legend}
              className={cn(
                "m-0 flex list-none flex-wrap gap-x-4 gap-y-1.5 p-0 text-muted-foreground text-sm",
                // There the words stand beside the signs.
                canNarrow && hiddenNarrow,
              )}
            >
              {order
                .filter((state) => states.has(state))
                .map((state) => (
                  <li
                    key={state}
                    data-slot="support-table-legend-item"
                    className="flex items-center gap-1.5"
                  >
                    <Sign state={state} />
                    {words[state]}
                  </li>
                ))}
            </ul>
          )}
          {place === "below" ? (
            <FootnoteList title={words.notes} headingLevel={headingLevel} backLabel={words.back} />
          ) : (
            met.size > 0 && (
              // Paper can't be pressed, and without scripts the numbers lead here.
              <ol
                data-slot="support-table-printed"
                className="m-0 hidden list-inside list-decimal p-0 text-sm noscript:block print:block"
              >
                {[...met].map((note) => (
                  <li
                    key={notes.get(note)}
                    id={`${notesId}-${notes.get(note)}`}
                    data-slot="support-table-printed-note"
                  >
                    {note}
                  </li>
                ))}
              </ol>
            )
          )}
          {region}
        </Footnotes>
      ),
    },
    ref as unknown as ForwardedRef<HTMLElement>,
    { "data-density": density },
  );
});
