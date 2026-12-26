"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, useMemo, useRef } from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useChartCursor } from "../../hooks/use-chart-cursor.js";
import { useElementSize } from "../../hooks/use-element-size.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { longestText } from "../../lib/chart-axis-math.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { exactFormat, round } from "../../lib/chart-utils.js";
import { vennPicture } from "../../lib/venn-circles.js";
import { vennAspect, vennPlot } from "../../lib/venn-labels.js";
import { type VennMask, vennNumbers } from "../../lib/venn-sets.js";
import { ChartFigure, ChartFigurePlot, type ChartFigureProps } from "./chart-figure.js";
import { ChartLegend } from "./chart-legend.js";
import { ChartTooltip } from "./chart-tooltip.js";
import { MarkAction } from "./mark-action.js";
import { VennPlot } from "./venn-plot.js";

/** A group of people or things. */
export interface VennSet {
  /** Without a "&", which joins the ids of a part. */
  id: string;
  label: string;
  /** How many it holds, with those that are in other sets, too. */
  size?: number | undefined;
  /** Any CSS colour. Default the chart colours in order. */
  color?: string | undefined;
}

/** What two or three sets have in common. */
export interface VennOverlap {
  /** Their ids. */
  sets: readonly string[];
  /** How many are in all of them, with those that are in the third, too. */
  size?: number | undefined;
  /** A name of its own. Default made of the sets' names. */
  label?: string | undefined;
}

/** What lies in exactly these sets. */
export interface VennPart {
  sets: readonly string[];
  /** Such as "Only Mail" or "Mail and Chat". */
  label: string;
  /** Null in a picture without numbers. */
  size: number | null;
  /** The size as it is written, and its share of everything, or "". */
  text: string;
  share: string;
  items: readonly string[];
}

export interface VennDiagramOwnProps
  extends Omit<ChartFigureProps, "animate" | "noValueLabel" | "indexLabel"> {
  /** Two or three. Of more the first three are drawn, and a line says so. */
  sets: readonly VennSet[];
  overlaps?: readonly VennOverlap[] | undefined;
  /** Areas that are as large as the numbers. False draws equal circles, for ideas in place of numbers. Default true. */
  proportional?: boolean | undefined;
  /** Words inside the parts, by the ids of their sets: { mail: [...], "mail&chat": [...] }. They need `proportional={false}`. */
  items?: Readonly<Record<string, readonly string[]>> | undefined;
  /** What is written in the parts. Default "count". */
  showValues?: "count" | "share" | "none" | undefined;
  /** Whether the sets are named above as well, with the dashes of their edges. Default false. */
  legend?: boolean | undefined;
  /** The picked part by the ids of its sets, "mail" or "mail&chat". With it or `onValueChange` parts can be picked. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** Called with the picked part, and with null when it is pressed again. */
  onValueChange?: ((value: string | null, part: VennPart | null) => void) | undefined;
  /**
   * Names a part from the labels of its sets, and how many sets there are. Default "Only Mail", "Mail and Chat", "Only Mail
   * and Chat" and "All three".
   */
  partLabel?: ((labels: readonly string[], count: number) => string) | undefined;
  /** With a place for {share}. Default "{share} of all". */
  ofAllLabel?: string | undefined;
  /** Stands below when a part is more than a tenth off. Default "Approximate: circles can't show all of these numbers exactly." */
  approximateLabel?: string | undefined;
  /** Stands below when there are more than three sets. Default "Only the first three sets are drawn." */
  moreSetsLabel?: string | undefined;
  /** In the table, for a number that can't be, with places for {given} and {used}. Default "{given} given, {used} drawn". */
  wrongLabel?: string | undefined;
  /** The summary for screen readers, with places for {part}, {value}, {share} and {total}. Default "{total} in all. Largest part: {part}, {value}." */
  largestLabel?: string | undefined;
  /** Headers in the table. Default "Part", "Count", "Share" and "Items". */
  partHeader?: string | undefined;
  countHeader?: string | undefined;
  shareHeader?: string | undefined;
  itemsHeader?: string | undefined;
  /** The button below. Default "Select {name}" and "Deselect {name}". */
  actionText?: ((name: string, picked: boolean) => string) | undefined;
  /** What stands there before a part was pointed at. Default "Point at a part to select it". */
  hintLabel?: string | undefined;
}

export type VennDiagramProps = VennDiagramOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "venn-diagram";

/** The most the plot grows to, and how wide it is taken for before a browser has measured it, in rem. */
const widths = {
  sm: { most: "max-w-(--glowyx-venn-diagram-width,--spacing(72))", rem: 18 },
  md: { most: "max-w-(--glowyx-venn-diagram-width,--spacing(104))", rem: 26 },
  lg: { most: "max-w-(--glowyx-venn-diagram-width,--spacing(144))", rem: 36 },
} as const;

const nameParts = (labels: readonly string[], count: number) => {
  const joined = labels.join(" and ");
  if (count === 3 && labels.length === 3) return "All three";
  return labels.length === count ? joined : `Only ${joined}`;
};

/** Two or three groups and what they have in common. */
export const VennDiagram = forwardRef<HTMLElement, VennDiagramProps>(function VennDiagram(
  {
    sets: givenSets,
    overlaps = [],
    proportional = true,
    items,
    showValues = "count",
    legend = false,
    value,
    defaultValue,
    onValueChange,
    partLabel = nameParts,
    ofAllLabel = "{share} of all",
    approximateLabel = "Approximate: circles can't show all of these numbers exactly.",
    moreSetsLabel = "Only the first three sets are drawn.",
    wrongLabel = "{given} given, {used} drawn",
    largestLabel = "{total} in all. Largest part: {part}, {value}.",
    partHeader = "Part",
    countHeader = "Count",
    shareHeader = "Share",
    itemsHeader = "Items",
    actionText = (name, picked) => `${picked ? "Deselect" : "Select"} ${name}`,
    hintLabel = "Point at a part to select it",
    size = "md",
    format,
    locale: givenLocale,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const sets = givenSets.slice(0, 3);
  const count = sets.length;
  /** 0 for a name that isn't there. */
  const maskOf = (ids: readonly string[]): VennMask =>
    ids.reduce((mask, id) => {
      const place = sets.findIndex((set) => set.id === id);
      return place < 0 || mask < 0 ? -1 : mask | (1 << place);
    }, 0);
  const inSets = <T,>(mask: VennMask, list: readonly T[]) => list.filter((_, i) => mask & (1 << i));
  const idOf = (mask: VennMask) =>
    inSets(
      mask,
      sets.map(({ id }) => id),
    ).join("&");

  const read = vennNumbers(
    sets.map((set) => set.size),
    overlaps.flatMap(({ sets: ids, size: shared }) => {
      const mask = maskOf(ids);
      return mask > 0 && mask & (mask - 1) ? [{ mask, size: shared }] : [];
    }),
  );
  const hasNumbers = read.total > 0;
  const number = exactFormat(read.parts, locale, format);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
  const words = new Map(
    proportional
      ? []
      : Object.entries(items ?? {}).map(([ids, list]) => [maskOf(ids.split("&")), list] as const),
  );

  const labels = sets.map(({ label }) => label);
  const nameOf = (mask: VennMask) =>
    overlaps.find(({ sets: ids, label }) => label && maskOf(ids) === mask)?.label ??
    partLabel(inSets(mask, labels), count);
  const partOf = (mask: VennMask): VennPart => {
    const own = read.parts[mask] as number;
    return {
      sets: inSets(
        mask,
        sets.map(({ id }) => id),
      ),
      label: nameOf(mask),
      size: hasNumbers ? own : null,
      text: hasNumbers ? number.format(own) : "",
      share: hasNumbers ? percent.format(own / read.total) : "",
      items: words.get(mask) ?? [],
    };
  };
  // Sets and overlaps are mostly written in place, and new at every render. Their numbers are what the circles depend on.
  const numbers = JSON.stringify([read.sizes, read.parts]);
  const {
    circles,
    masks: seen,
    approximate,
  } = useMemo(() => {
    const [sizes, own] = JSON.parse(numbers) as [number[], number[]];
    return vennPicture(sizes, own, proportional);
  }, [numbers, proportional]);
  // The largest comes first.
  const masks = [...seen].sort(
    (a, b) => (read.parts[b] as number) - (read.parts[a] as number) || a - b,
  );
  const parts = masks.map((mask) => {
    const { text, share, items: list } = partOf(mask);
    const own = showValues === "none" ? "" : showValues === "share" ? share : text;
    const texts = [
      list,
      [list.length > 0 ? new Intl.NumberFormat(locale).format(list.length) : own],
    ];
    return { mask, texts: texts.filter((lines) => lines.length > 0 && lines[0] !== "") };
  });

  const plotRef = useRef<HTMLDivElement>(null);
  const emRef = useRef<HTMLSpanElement>(null);
  const measured = useElementSize(plotRef)?.width;
  const em = useElementSize(emRef, { round: false })?.height || 14;
  const width = measured || (widths[size].rem * em) / 0.875;
  const aspect = seen.length > 0 ? vennAspect(circles) : 1;
  const written = JSON.stringify([labels, parts]);
  const layout = useMemo(() => {
    const [names, texts] = JSON.parse(written) as [string[], typeof parts];
    // The digit is a little over half as wide as the letters are high, and so are most letters.
    const wide = (text: string) => (longestText([text]) * 0.6 + 0.5) * em;
    const line = em * 1.43;
    return vennPlot({
      circles,
      names: names.map(wide),
      parts: texts.map((part) => ({
        mask: part.mask,
        texts: part.texts.map((lines) => ({
          width: Math.max(...lines.map(wide)),
          height: lines.length * line,
        })),
      })),
      width,
      height: width / aspect,
      line,
    });
  }, [written, circles, aspect, width, em]);
  const height = width / aspect;

  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, undefined);
  const canPick = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const pickedMask = picked === null ? undefined : maskOf(picked.split("&"));
  const pick = (mask: VennMask) => {
    const next = mask === pickedMask ? null : idOf(mask);
    setPicked(next);
    onValueChange?.(next, next === null ? null : partOf(mask));
  };

  const cursor = useChartCursor({
    items: masks.map(idOf),
    plotRef,
    start: Math.max(0, masks.indexOf(pickedMask ?? 0)),
    locate: (pointer) => {
      const [x, y] = [(pointer.x / pointer.width) * width, (pointer.y / pointer.height) * height];
      const under = layout.circles.reduce(
        (mask, circle, i) =>
          Math.hypot(circle.x - x, circle.y - y) < circle.r ? mask | (1 << i) : mask,
        0,
      );
      const hit = masks.indexOf(under);
      return hit < 0 ? null : hit;
    },
    textAt: (i) => {
      const { label, text, share, items: list } = partOf(masks[i] as number);
      const said = [...(hasNumbers ? [text, fillTemplate(ofAllLabel, { share })] : []), ...list];
      return said.length > 0 ? `${label}: ${said.join(", ")}` : label;
    },
    onPick: canPick ? (i) => pick(masks[i] as number) : undefined,
  });
  const active = cursor.active === null ? undefined : masks[cursor.active];
  const last = cursor.index === null ? undefined : masks[cursor.index];
  const spot = cursor.active === null ? undefined : layout.parts[cursor.active]?.at;
  const shown = active === undefined ? undefined : partOf(active);
  const hasWords = words.size > 0;
  const largest = masks[0];

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      empty={seen.length === 0}
      summaryText={
        hasNumbers && largest !== undefined
          ? fillTemplate(largestLabel, {
              part: nameOf(largest),
              value: partOf(largest).text,
              share: partOf(largest).share,
              total: number.format(read.total),
            })
          : undefined
      }
      table={{
        head: [
          partHeader,
          ...(hasNumbers ? [countHeader, shareHeader] : []),
          ...(hasWords ? [itemsHeader] : []),
        ],
        rows: [
          ...masks.map((mask) => {
            const { label, text, share, items: list } = partOf(mask);
            return {
              header: label,
              cells: [...(hasNumbers ? [text, share] : []), ...(hasWords ? [list.join(", ")] : [])],
            };
          }),
          ...[...read.wrong].map(([mask, given]) => ({
            header: inSets(mask, labels).join(" + "),
            cells: [
              fillTemplate(wrongLabel, {
                given: number.format(given),
                used: number.format(read.sizes[mask] as number),
              }),
            ],
          })),
        ],
      }}
      handle={{
        label: props.label,
        rows: masks.map(nameOf),
        values: [masks.map((mask) => (hasNumbers ? (read.parts[mask] as number) : null))],
        visible: masks.map((_, i) => i),
        series: [
          {
            ...seriesStyle(0),
            key: "size",
            label: countHeader,
            index: 0,
            hidden: false,
            dimmed: false,
            muted: false,
            axis: "start",
            swatch: "cell",
          },
        ],
        show: cursor.show,
        hide: cursor.hide,
      }}
    >
      {legend ? (
        <ChartLegend
          swatch="line"
          series={sets.map(({ id, label, color }) => ({ key: id, label, color }))}
        />
      ) : null}
      <div data-slot={`${slot}-room`} className={cn("mx-auto w-full", widths[size].most)}>
        <ChartFigurePlot
          slot={slot}
          label={props.label}
          cursor={cursor}
          plotRef={plotRef}
          aspect={`${round(aspect)}`}
        >
          <span
            ref={emRef}
            data-slot={`${slot}-em`}
            aria-hidden="true"
            className="invisible absolute h-[1em] w-0 text-sm @max-[20rem]:text-xs"
          />
          <VennPlot
            {...{ slot, layout, width, height, parts, active }}
            names={labels}
            colors={sets.map(({ color }, i) => seriesStyle(i, color).color)}
            picked={pickedMask}
          />
          {shown && spot ? (
            <ChartTooltip
              x={(spot.x / width) * 100}
              y={(spot.y / height) * 100}
              title={shown.label}
              rows={[
                ...(hasNumbers ? [{ label: countHeader, value: shown.text }] : []),
                ...shown.items.map((label) => ({ label, value: "" })),
              ]}
              note={hasNumbers ? fillTemplate(ofAllLabel, { share: shown.share }) : undefined}
            />
          ) : null}
        </ChartFigurePlot>
      </div>
      {approximate || givenSets.length > 3 ? (
        <p data-slot={`${slot}-note`} className="wrap-anywhere text-center text-muted-foreground">
          {[
            ...(givenSets.length > 3 ? [moreSetsLabel] : []),
            ...(approximate ? [approximateLabel] : []),
          ].join(" ")}
        </p>
      ) : null}
      {/* Words are what this picture is about: those without room in it stand below. The table has them all. */}
      {masks.map((mask, i) => {
        const { label, items: list } = partOf(mask);
        return list.length > 0 && layout.parts[i]?.text?.choice !== 0 ? (
          <p
            key={mask}
            data-slot={`${slot}-items`}
            aria-hidden="true"
            className="wrap-anywhere text-muted-foreground"
          >
            <span data-slot={`${slot}-items-name`} className="font-medium text-foreground">
              {label}
            </span>{" "}
            {list.join(", ")}
          </p>
        ) : null;
      })}
      {canPick ? (
        <MarkAction
          slot={`${slot}-action`}
          text={last === undefined ? hintLabel : nameOf(last)}
          actionLabel={
            last === undefined ? undefined : actionText(nameOf(last), last === pickedMask)
          }
          onAction={last === undefined ? undefined : () => pick(last)}
        />
      ) : null}
    </ChartFigure>
  );
});
