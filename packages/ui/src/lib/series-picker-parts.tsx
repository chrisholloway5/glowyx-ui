/** The options of Series Picker, its chosen lines, and the row under its list. */
import { cn } from "cn";
import { Check, X } from "lucide-react";
import { ChartSwatch } from "../components/charts/chart-legend.js";
import { Button } from "../components/ui/button.js";
import { SegmentedControl, SegmentedControlItem } from "../components/ui/segmented-control.js";

type Row<T> = { header: string; item?: undefined } | { header?: undefined; item: T };

/** The list's rows: each group's heading and its series, in the order in which the groups first come. */
export function seriesRows<T extends { group?: string | undefined }>(
  found: readonly T[],
): Row<T>[] {
  const groups = new Map<string, T[]>();
  for (const item of found) {
    const name = item.group ?? "";
    groups.set(name, [...(groups.get(name) ?? []), item]);
  }
  return [...groups].flatMap(([name, items]) => [
    ...(name ? [{ header: name }] : []),
    ...items.map((item) => ({ item })),
  ]);
}

/** The drawn rows, gathered by the group they are in. */
export function seriesRuns<R extends { index: number }>(
  drawn: readonly R[],
  rows: readonly Row<{ group?: string | undefined }>[],
): { name: string; rows: R[] }[] {
  const runs: { name: string; rows: R[] }[] = [];
  for (const row of drawn) {
    const data = rows[row.index];
    const name = data?.header ?? data?.item?.group ?? "";
    const last = runs.at(-1);
    if (last && last.name === name) last.rows.push(row);
    else runs.push({ name, rows: [row] });
  }
  return runs;
}

/** One series in the list. The search field has the focus and the keys. */
export function SeriesPickerOption({
  id,
  label,
  detail,
  chosen,
  isActive,
  isOff,
  reason,
  place,
  count,
  onPoint,
  onLeave,
  onPress,
}: {
  id: string;
  label: string;
  detail: string | undefined;
  /** "chosen, 3 of 8", or undefined for one that isn't. */
  chosen: string | undefined;
  isActive: boolean;
  isOff: boolean;
  /** The id of the sentence that says why it is off. */
  reason: string | undefined;
  place: number;
  count: number;
  onPoint: () => void;
  onLeave: () => void;
  onPress: () => void;
}) {
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the search field has the keys
    <div
      id={id}
      role="option"
      tabIndex={-1}
      aria-selected={chosen !== undefined}
      aria-disabled={isOff || undefined}
      aria-describedby={reason}
      aria-setsize={count}
      aria-posinset={place}
      data-slot="series-picker-option"
      data-active={isActive || undefined}
      className={cn(
        "flex min-h-8 min-w-0 cursor-default items-center gap-2 rounded-sm px-2 py-1 data-active:bg-accent data-active:text-accent-foreground forced-colors:data-active:outline-2 forced-colors:data-active:outline-[Highlight] forced-colors:data-active:-outline-offset-2",
        isOff && "text-muted-foreground forced-colors:text-[GrayText]",
      )}
      onPointerMove={(event) => event.pointerType === "touch" || isActive || onPoint()}
      // Not when the list moves on under a mouse that rests: the keys have lit another line by then.
      onPointerLeave={() => isActive && onLeave()}
      // The focus stays in the search.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onPress}
    >
      <span
        data-slot="series-picker-check"
        aria-hidden="true"
        className="flex size-4 shrink-0 items-center justify-center rounded-xs border border-input"
      >
        {chosen ? <Check data-slot="series-picker-tick" className="size-3" /> : null}
      </span>
      <span data-slot="series-picker-text" className="min-w-0 flex-1 wrap-anywhere">
        <bdi data-slot="series-picker-label">{label}</bdi>
        {detail ? (
          <span data-slot="series-picker-detail" className="block text-muted-foreground text-xs">
            <bdi data-slot="series-picker-detail-text">{detail}</bdi>
          </span>
        ) : null}
      </span>
      {chosen ? (
        <span data-slot="series-picker-rank" className="sr-only" suppressHydrationWarning>
          {chosen}
        </span>
      ) : null}
    </div>
  );
}

interface Chosen {
  id: string;
  label: string;
  color?: string | undefined;
}

export function SeriesPickerChosen<T extends Chosen>({
  chosen,
  colors,
  words,
  disabled,
  onOnly,
  onRemove,
  onHover,
}: {
  chosen: readonly T[];
  colors: Record<string, string>;
  words: { onlyShort: string; only: (name: string) => string; remove: (name: string) => string };
  disabled: boolean;
  onOnly: (item: T) => void;
  onRemove: (item: T) => void;
  onHover: ((id: string | null) => void) | undefined;
}) {
  if (!chosen.length) return null;
  return (
    <ul data-slot="series-picker-chosen" className="m-0 flex list-none flex-col gap-1 p-0">
      {chosen.map((item) => (
        <li
          key={item.id}
          data-slot="series-picker-chip"
          data-series={item.id}
          className="flex min-w-0 items-center gap-2"
          onPointerEnter={(event) => event.pointerType === "touch" || onHover?.(item.id)}
          onPointerLeave={() => onHover?.(null)}
          onFocus={() => onHover?.(item.id)}
          onBlur={() => onHover?.(null)}
        >
          <ChartSwatch swatch="dot" index={0} color={item.color ?? colors[item.id]} />
          <bdi data-slot="series-picker-chip-label" className="min-w-0 flex-1 wrap-anywhere">
            {item.label}
          </bdi>
          {chosen.length > 1 ? (
            <Button
              variant="ghost"
              size="sm"
              data-slot="series-picker-only"
              aria-label={words.only(item.label)}
              disabled={disabled}
              focusableWhenDisabled
              onClick={() => onOnly(item)}
            >
              {words.onlyShort}
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="icon-xs"
            data-slot="series-picker-remove"
            aria-label={words.remove(item.label)}
            disabled={disabled}
            focusableWhenDisabled
            onClick={() => {
              // The row goes from under the pointer, and nothing says so.
              onHover?.(null);
              onRemove(item);
            }}
          >
            <X aria-hidden="true" />
          </Button>
        </li>
      ))}
    </ul>
  );
}

/** How the other lines are shown, and the way back to the first choice. */
export function SeriesPickerFoot({
  start,
  changed,
  rest,
  onRestChange,
  words,
  disabled,
  choose,
}: {
  start: readonly string[] | undefined;
  changed: boolean;
  rest: "pale" | "hidden";
  onRestChange: ((rest: "pale" | "hidden") => void) | undefined;
  words: { rest: string; pale: string; hidden: string; reset: string };
  disabled: boolean;
  choose: (ids: string[]) => void;
}) {
  if (!onRestChange && start === undefined) return null;
  return (
    <div
      data-slot="series-picker-foot"
      className="flex flex-wrap items-center justify-between gap-2"
    >
      {onRestChange ? (
        <SegmentedControl<"pale" | "hidden">
          aria-label={words.rest}
          size="sm"
          disabled={disabled}
          value={rest}
          onValueChange={onRestChange}
        >
          <SegmentedControlItem value="pale">{words.pale}</SegmentedControlItem>
          <SegmentedControlItem value="hidden">{words.hidden}</SegmentedControlItem>
        </SegmentedControl>
      ) : null}
      {start !== undefined ? (
        <Button
          variant="ghost"
          size="sm"
          data-slot="series-picker-reset"
          disabled={disabled || !changed}
          focusableWhenDisabled
          onClick={() => choose([...start])}
        >
          {words.reset}
        </Button>
      ) : null}
    </div>
  );
}
