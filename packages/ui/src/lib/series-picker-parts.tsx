/** The chosen lines of Series Picker, and the row under its list. */
import { X } from "lucide-react";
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
            onClick={() => onRemove(item)}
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
