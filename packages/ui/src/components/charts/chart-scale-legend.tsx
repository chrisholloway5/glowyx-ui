import { cn } from "cn";
import { type ColorScale, noValueFill } from "../../lib/chart-color-scale.js";
import { colorOf, round } from "../../lib/chart-utils.js";

/** The widest row of steps in rem: it fits a card on a phone. */
const WIDEST = 16;
/** A step's least width in rem. */
const NARROWEST = 2;

/** About how wide a number is in rem, with the air beside it: digits are some 0.6em of the 0.75rem that `text-xs` is. */
const widthOf = (text: string) => text.length * 0.45 + 0.5;

/** Which borders between the steps have room for their number, and how wide a step is, in rem. */
function layOut(texts: readonly (string | null)[]): { step: number; shown: number[] } {
  const count = texts.length - 1;
  // Numbers stand centred under their border, but the first and the last stop at the row's ends.
  const reach = texts.map((text, i) => {
    const width = text === null ? 0 : widthOf(text);
    return i === 0 || i === count ? width : width / 2;
  });
  const clear = (i: number, j: number) => (reach[i] as number) + (reach[j] as number);
  const needed = texts.slice(1).map((_, i) => clear(i, i + 1));
  const step = Math.min(WIDEST / count, Math.max(NARROWEST, ...needed));
  // Counted from both ends, so that a diverging scale thins out evenly.
  for (let stride = 1; stride < count; stride++) {
    const inner = texts.flatMap((_, i) =>
      i > 0 && i < count && Math.min(i, count - i) % stride === 0 ? [i] : [],
    );
    const all = [0, ...inner, count];
    const fits = all.every((i, at) => {
      const before = all[at - 1];
      return before === undefined || (i - before) * step >= clear(before, i) - 1e-9;
    });
    if (fits) return { step, shown: inner };
  }
  return { step, shown: [] };
}

/** "0 to 10", "under 10", "40 and over"; a step with a single value in it is that number. */
const inWords = (from: string | null, to: string | null) => {
  if (from === null) return `under ${to}`;
  if (to === null) return `${from} and over`;
  return `${from} to ${to}`;
};

export interface ChartScaleLegendProps {
  /** Its data-slot, and the start of its parts': "heatmap-legend". */
  slot: string;
  scale: ColorScale;
  /** Writes a border's number. */
  format(value: number): string;
  /** Whether a value is missing in the data, which then has a swatch of its own. Default false. */
  noValue?: boolean | undefined;
  noValueLabel?: string | undefined;
  /** What stands at the steps: the number of each border, those of both ends alone, or `words`. Default "edges". */
  labels?: "edges" | "ends" | "words" | undefined;
  /** What stands before and after the steps with labels "words". Default "Less" and "More". */
  words?: readonly [string, string] | undefined;
  /** What a screen reader says of a step. An end is null where a threshold leaves the step open. */
  rangeLabel?: ((from: string | null, to: string | null) => string) | undefined;
  className?: string | undefined;
}

/**
 * The key to a colour scale: a row of its steps with the numbers where they change. To a screen reader it is a list of
 * ranges, because a chart's table has the values but not the steps.
 */
export function ChartScaleLegend({
  slot,
  scale: { edges, colors },
  format,
  noValue = false,
  noValueLabel = "No data",
  labels = "edges",
  words = ["Less", "More"],
  rangeLabel = inWords,
  className,
}: ChartScaleLegendProps) {
  const last = edges.length - 1;
  if (last < 1 && !noValue) return null;

  const texts = edges.map((edge) => (Number.isFinite(edge) ? format(edge) : null));
  const { step, shown } = last < 1 ? { step: 0, shown: [] } : layOut(texts);
  const width = step * last;
  const inWord = labels === "words";
  const inner = labels === "edges" ? shown : [];
  const number = (i: number) => (
    <bdi
      data-slot={`${slot}-number`}
      className="whitespace-nowrap tabular-nums"
      suppressHydrationWarning
    >
      {texts[i]}
    </bdi>
  );

  return (
    <div
      data-slot={slot}
      className={cn(
        "@container flex w-full min-w-0 flex-wrap items-start gap-x-4 gap-y-2 text-muted-foreground text-xs",
        className,
      )}
    >
      {last < 1 ? null : (
        <div
          data-slot={`${slot}-scale`}
          className={cn("max-w-full", inWord && "flex items-center gap-2")}
        >
          {inWord ? <span data-slot={`${slot}-word`}>{words[0]}</span> : null}
          <ul
            // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
            role="list"
            data-slot={`${slot}-steps`}
            className="flex max-w-full list-none gap-px"
            style={{ width: `${round(inWord ? NARROWEST * 0.6 * last : width)}rem` }}
          >
            {colors.map((color, i) => (
              <li key={color} data-slot={`${slot}-step`} className="relative min-w-0 flex-1">
                <span
                  aria-hidden="true"
                  data-slot={`${slot}-swatch`}
                  className="block h-2.5 bg-(--chart-color) [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText] [:first-child>&]:rounded-s-[calc(var(--radius)/4)] [:last-child>&]:rounded-e-[calc(var(--radius)/4)]"
                  style={colorOf(color)}
                />
                <span data-slot={`${slot}-range`} className="sr-only" suppressHydrationWarning>
                  {edges[i] === edges[i + 1]
                    ? texts[i]
                    : rangeLabel(texts[i] ?? null, texts[i + 1] ?? null)}
                </span>
              </li>
            ))}
          </ul>
          {inWord ? (
            <span data-slot={`${slot}-word`}>{words[1]}</span>
          ) : (
            <div
              aria-hidden="true"
              data-slot={`${slot}-numbers`}
              className="relative mt-1 flex min-h-4 justify-between"
            >
              {number(0)}
              {inner.map((i) => (
                <span
                  key={i}
                  data-slot={`${slot}-border`}
                  // In a row that has to shrink, only the ends are sure of their room.
                  className={cn(
                    "absolute top-0 flex w-0 justify-center",
                    width > 13
                      ? "@max-[16rem]:hidden"
                      : width > 10
                        ? "@max-[13rem]:hidden"
                        : "@max-[10rem]:hidden",
                  )}
                  style={{ insetInlineStart: `${round((i / last) * 100)}%` }}
                >
                  {number(i)}
                </span>
              ))}
              {edges[last] === edges[last - 1] ? null : number(last)}
            </div>
          )}
        </div>
      )}
      {noValue ? (
        <span data-slot={`${slot}-no-value`} className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden="true"
            data-slot={`${slot}-swatch`}
            className={cn(
              "h-2.5 w-4 shrink-0 rounded-[calc(var(--radius)/4)] border border-border [print-color-adjust:exact] forced-colors:border-[CanvasText]",
              noValueFill,
            )}
          />
          <span data-slot={`${slot}-label`} className="min-w-0 wrap-break-word">
            {noValueLabel}
          </span>
        </span>
      ) : null}
    </div>
  );
}
