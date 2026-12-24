"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useMemo,
  useRef,
} from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { type ChartPointer, useChartCursor } from "../../hooks/use-chart-cursor.js";
import { useChartMotion } from "../../hooks/use-chart-motion.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import {
  type Arc,
  type ArcOrder,
  arcOrder,
  arcsOf,
  dotSizes,
  groupColor,
  groupsOf,
  nameRoom,
  nameSize,
  neighbours,
} from "../../lib/arc-diagram-layout.js";
import { arcHeights, arcLooks, unnamed } from "../../lib/arc-diagram-looks.js";
import {
  type ArcDiagramText,
  arcFacts,
  arcSeries,
  arcWords,
  linkCount,
} from "../../lib/arc-diagram-text.js";
import { centredInside } from "../../lib/chart-axis-math.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { colorOf, exactFormat, round } from "../../lib/chart-utils.js";
import { type GraphLink, type GraphNode, graph } from "../../lib/graph-data.js";
import { ChartFigure, ChartFigurePlot, type ChartFigureProps } from "./chart-figure.js";
import { ChartLegend } from "./chart-legend.js";
import { ChartTooltip } from "./chart-tooltip.js";
import { MarkAction } from "./mark-action.js";

export interface ArcDiagramOwnProps extends ChartFigureProps {
  /** The names, in their order. Without them they come from the links, in order of appearance. */
  nodes?: readonly GraphNode[] | undefined;
  /** Which of them belong together, by their ids. One with a value of zero or less isn't drawn. */
  links: readonly GraphLink[];
  /** The names in a row, below each other, or in a row that turns in a place under 28rem. Default "auto". */
  orientation?: "horizontal" | "vertical" | "auto" | undefined;
  /**
   * As in the data, those with the most links first, group by group, or so that linked names stand near each other.
   * Default "data".
   */
  order?: ArcOrder | undefined;
  /** With "two", links that go back along the row are drawn on the other side of the names. Default "one". */
  sides?: "one" | "two" | undefined;
  /** What makes a dot larger: its links, the `value` of its node, or nothing. Default "links". */
  sizeBy?: "links" | "value" | "same" | undefined;
  /** Whether each group has a colour. A node's own `color` always counts. Default "group". */
  colorBy?: "group" | "none" | undefined;
  /** Names the groups above the diagram. Default true, where more than one has a colour. */
  legend?: boolean | undefined;
  /** The picked node, by its id. With it, `defaultValue` or `onValueChange` nodes can be picked. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** Called with the picked id, and with null when it is pressed again. */
  onValueChange?: ((value: string | null) => void) | undefined;
  text?: Partial<ArcDiagramText> | undefined;
}

export type ArcDiagramProps = ArcDiagramOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "arc-diagram";

const percent = (place: number) => `${round(place)}%`;

/** A row of names with arcs between those that belong together. */
export const ArcDiagram = forwardRef<HTMLElement, ArcDiagramProps>(function ArcDiagram(
  {
    nodes,
    links,
    orientation = "auto",
    order = "data",
    sides = "one",
    sizeBy = "links",
    colorBy = "group",
    legend = true,
    value,
    defaultValue,
    onValueChange,
    text,
    size = "md",
    format,
    locale: givenLocale,
    indexLabel = "Name",
    noValueLabel = "No data",
    animate,
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const words = { ...arcWords, ...text };
  const two = sides === "two";
  // None of it changes while a pointer moves.
  const { net, linked, row, places, names, room, counts } = useMemo(() => {
    const net = graph(nodes, links, { merge: true, directed: two, missingValue: 1 });
    const linked = neighbours(net);
    const row = arcOrder(net, linked, order);
    const places: number[] = [];
    row.forEach((node, at) => {
      places[node] = ((at + 0.5) / row.length) * 100;
    });
    const names = net.nodes.map(({ name }) => nameSize(name));
    const counts = net.nodes.map(linkCount);
    const widths = names.map(({ width }) => width);
    return { net, linked, row, places, names, counts, room: nameRoom(places, widths, counts) };
  }, [nodes, links, order, two]);
  const count = row.length;
  const all = net.nodes;

  const groups = groupsOf(net);
  const colored = colorBy === "group" && groups.length > 0;
  const colorAt = (node: number) => {
    const { color, group } = all[node] ?? {};
    return color ?? seriesStyle(colored && group ? groups.indexOf(group) : 0).color;
  };
  const amounts = sizeBy === "value" ? all.map((node) => node.value) : counts;
  const number = exactFormat(sizeBy === "value" ? amounts : [], locale, format);
  const dotRem = dotSizes(sizeBy === "same" ? [] : amounts);

  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const canPick = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const pick = (id: string) => setPicked(id === picked ? null : id);
  const pickedNode = picked === null ? -1 : all.findIndex(({ id }) => id === picked);

  const factsOf = (node: number) =>
    arcFacts(node, {
      net,
      linked,
      places,
      words,
      grouped: groups.length > 0,
      two,
      amount:
        sizeBy === "value"
          ? (each) => (typeof each === "number" ? number.format(each) : noValueLabel)
          : undefined,
    });
  const known = (node: number) => factsOf(node).filter((fact) => fact.value !== "");

  const plotRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  /** The row's own line says which way it runs: with "auto" that is up to CSS. */
  const line = () => {
    const box = lineRef.current?.getBoundingClientRect();
    return { length: box?.height ?? 0, down: !!box && box.height > box.width };
  };
  const cursor = useChartCursor({
    items: row.map((node) => all[node]?.id ?? ""),
    plotRef,
    start: Math.max(0, row.indexOf(pickedNode)),
    locate: ({ x, y, width }: ChartPointer) => {
      const { down, length } = line();
      const share = down ? y / length : x / width;
      return Math.min(count - 1, Math.max(0, Math.floor(share * count)));
    },
    // A slider goes back with Arrow Down, and in a row that runs down that is forwards.
    step: (from, key) => {
      if (!line().down) return null;
      return key === "ArrowDown" ? from + 1 : key === "ArrowUp" ? from - 1 : null;
    },
    textAt: (at) =>
      [
        all[row[at] as number]?.name,
        ...known(row[at] as number).map((fact) => `${fact.label}: ${fact.value}`),
      ].join(". "),
    onPick: canPick ? (at) => pick(all[row[at] as number]?.id ?? "") : undefined,
  });

  const motion = useChartMotion([places], {
    ref: plotRef,
    series: [slot],
    keys: all.map(({ id }) => id),
    animate,
  });
  const drawn = (motion.values[0] ?? []) as readonly number[];
  const arcs = arcsOf(net, drawn);

  const active = cursor.active === null ? -1 : (row[cursor.active] as number);
  const last = all[cursor.index === null ? pickedNode : (row[cursor.index] as number)];
  /** The node whose arcs are lit. */
  const front = active >= 0 ? active : pickedNode;
  const lit = (node: number) => node === front || !!linked[front]?.includes(node);

  const look = arcLooks[orientation];
  const least = arcHeights[size];
  const lines = Math.max(1, ...names.map((name) => name.lines));
  const most = counts.indexOf(Math.max(...counts));

  const at = (node: number) => ({ "--arc-at": percent(drawn[node] ?? 0) });
  const arcOf = ({ link, source, target, from, span, most: high, back }: Arc) => {
    const own = source === front || target === front;
    const loop = source === target;
    return (
      <span
        key={link}
        data-slot={`${slot}-arc`}
        data-lit={own ? "" : undefined}
        className={cn(
          "pointer-events-none absolute border-muted-foreground/40 [print-color-adjust:exact] forced-colors:border-[GrayText]",
          // Before the arc's own classes, which take the edge along the row away again.
          own ? "z-1 border-2 border-(--chart-color) forced-colors:border-[CanvasText]" : "border",
          loop
            ? cn("size-4 rounded-full", look.loop)
            : cn(look.arc, two && back ? look.back : look.ahead),
          front >= 0 && !own && "opacity-50",
        )}
        style={
          {
            ...(own ? colorOf(colorAt(front)) : {}),
            ...(loop
              ? at(source)
              : {
                  "--arc-from": percent(from),
                  "--arc-span": percent(span),
                  "--arc-half": round(span / 2),
                  "--arc-most": high,
                }),
          } as CSSProperties
        }
      />
    );
  };
  const side = (back: boolean) => (
    <div
      data-slot={`${slot}-arcs`}
      aria-hidden="true"
      className={cn("relative [container-type:size]", look.arcs)}
      style={motion.reveal < 1 ? { opacity: motion.reveal } : undefined}
    >
      {arcs.filter((arc) => (two && arc.back) === back).map(arcOf)}
    </div>
  );
  const dots = (second: boolean) => (
    <div
      ref={second ? undefined : lineRef}
      data-slot={`${slot}-line`}
      aria-hidden="true"
      className={cn("relative shrink-0 border-border", look.line)}
    >
      {all.map(({ id }, node) => (
        <span
          key={id}
          data-slot={`${slot}-dot`}
          data-lit={front >= 0 && lit(node) ? "" : undefined}
          className={cn(
            "absolute z-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--chart-color) [print-color-adjust:exact] forced-colors:bg-[CanvasText]",
            look.dot,
            front >= 0 && !lit(node) && "opacity-40",
          )}
          style={
            {
              ...colorOf(colorAt(node)),
              ...at(node),
              "--arc-dot": `${dotRem[node] ?? 0.5}rem`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
  /** The tooltip for one way round, or none where the diagram never stands so. */
  const tip = (down: boolean): ReactNode =>
    active < 0 || orientation === (down ? "horizontal" : "vertical") ? null : (
      <div
        data-slot={`${slot}-tip`}
        className={cn(
          "contents",
          orientation === "auto" && (down ? "@md:hidden" : "@max-md:hidden"),
        )}
      >
        <ChartTooltip
          // Beside a name in a row, or above or below the one in a column, where it leaves the names in sight.
          placement={down ? "mark" : "beside"}
          x={down ? 100 : places[active]}
          y={places[active]}
          title={all[active]?.name}
          rows={known(active)}
        />
      </div>
    );

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      empty={count === 0}
      summaryText={fillTemplate(net.links.length > 0 ? words.summary : words.unlinked, {
        names: count,
        links: net.links.length,
        name: all[most]?.name ?? "",
        most: counts[most] ?? 0,
      })}
      table={{
        head: [indexLabel, ...factsOf(0).map(({ label }) => label)],
        rows: row.map((node) => ({
          header: all[node]?.name ?? "",
          cells: factsOf(node).map((fact) => fact.value),
        })),
      }}
      handle={{
        label: props.label,
        rows: all.map(({ name }) => name),
        values: [counts],
        visible: row,
        series: arcSeries(words.links),
        show: (node) => cursor.show(row.indexOf(node)),
        hide: cursor.hide,
      }}
    >
      {legend && colored && groups.length > 1 ? (
        // The table for screen readers has each name's group.
        <ChartLegend
          aria-hidden="true"
          swatch="dot"
          series={groups.map((group) => ({
            key: group,
            label: group,
            color: groupColor(net, group),
          }))}
        />
      ) : null}
      <ChartFigurePlot slot={slot} label={props.label} cursor={cursor} plotRef={plotRef}>
        <div
          data-slot={`${slot}-body`}
          className={cn("flex min-w-0 [direction:ltr]", look.body)}
          style={
            {
              "--arc-room": `${least[sides]}rem`,
              "--arc-rows": `${round(count * Math.max(least.row, lines + 0.25))}rem`,
              "--arc-names": `${lines}rem`,
              "--arc-column": `min(${round(Math.min(14, Math.max(...names.map(({ full }) => full))))}rem, 45cqi)`,
              "--arc-band": `${round(90 / count)}cqi`,
            } as CSSProperties
          }
        >
          {side(false)}
          {dots(false)}
          <ul
            // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
            role="list"
            data-slot={`${slot}-names`}
            className={cn("relative shrink-0 list-none text-muted-foreground", look.names)}
          >
            {row.map((node) => {
              const { id, name } = all[node] as (typeof all)[number];
              return (
                <li
                  key={id}
                  data-slot={`${slot}-name`}
                  data-lit={front >= 0 && lit(node) ? "" : undefined}
                  className={cn(
                    "wrap-break-word absolute w-max rounded-xs leading-4 data-lit:text-foreground",
                    look.name,
                    // One without room comes back over the others while it is meant.
                    node === front
                      ? "z-1 bg-card font-medium shadow-[0_0_0_0.25rem_var(--card)]"
                      : unnamed(orientation, room[node] ?? null),
                  )}
                  style={
                    {
                      ...at(node),
                      "--arc-in": centredInside(places[node] as number),
                    } as CSSProperties
                  }
                >
                  <bdi>{name}</bdi>
                </li>
              );
            })}
          </ul>
          {two ? dots(true) : null}
          {two ? side(true) : null}
        </div>
        {tip(false)}
        {tip(true)}
      </ChartFigurePlot>
      {canPick ? (
        <MarkAction
          slot={`${slot}-action`}
          text={last?.name ?? words.choose}
          actionLabel={
            last &&
            fillTemplate(last.id === picked ? words.deselect : words.select, { name: last.name })
          }
          onAction={last && (() => pick(last.id))}
        />
      ) : null}
    </ChartFigure>
  );
});
