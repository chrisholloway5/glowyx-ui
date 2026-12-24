"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, useCallback, useMemo, useRef } from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { type AdjacencyMatrixOrder, readAdjacency } from "../../lib/adjacency-matrix-view.js";
import { type ColorScaleOptions, colorSteps } from "../../lib/chart-color-scale.js";
import { seriesStyle, shadeOf } from "../../lib/chart-marks.js";
import { fillTemplate } from "../../lib/chart-summary.js";
import { exactFormat } from "../../lib/chart-utils.js";
import type { GraphLink, GraphNode, LinkedNode } from "../../lib/graph-data.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";
import { ChartLegend } from "./chart-legend.js";
import { ChartScaleLegend } from "./chart-scale-legend.js";
import type { MatrixCell } from "./matrix-cells.js";
import { MatrixPlot, type MatrixPointer } from "./matrix-plot.js";

export interface AdjacencyMatrixOwnProps extends Omit<ChartFigureProps, "animate" | "indexLabel"> {
  /** The rows and the columns. Without them they come from the links, in order of appearance. */
  nodes?: readonly GraphNode[] | undefined;
  /** What connects them, by their ids. Two links between the same nodes are added up. */
  links: readonly GraphLink[];
  /** Whether a link goes one way, from its row to its column. Without a direction it fills both halves. Default true. */
  directed?: boolean | undefined;
  /** How rows and columns are ordered. "links" begins with the best connected. Default "groups" where nodes have them, else "data". */
  order?: AdjacencyMatrixOrder | undefined;
  defaultOrder?: AdjacencyMatrixOrder | undefined;
  onOrderChange?: ((order: AdjacencyMatrixOrder) => void) | undefined;
  /** Whether readers can choose the order above the matrix. Default false. */
  orderSelect?: boolean | undefined;
  /** Shades by the value, or colours by the group. Default "value" where links differ in value, else "group" where nodes have one. */
  colorBy?: "value" | "group" | undefined;
  /** How values turn into steps of colour. Default five equal steps from little to much. */
  scale?: ColorScaleOptions | undefined;
  /** Rings the pairs that point at each other. Default false. */
  showCycles?: boolean | undefined;
  /** Whether the colours are explained below. Default true. */
  legend?: boolean | undefined;
  /** The picked link as "from>to", by the ids. With it or `onValueChange` links can be picked. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** Called with the picked link, and with null when it is pressed again. */
  onValueChange?: ((value: string | null, link: GraphLink | null) => void) | undefined;
  /** Names the menu of orders. Default "Order". */
  orderLabel?: string | undefined;
  /** What the orders are called in it. */
  orderLabels?: Partial<Record<AdjacencyMatrixOrder, string>> | undefined;
  /** What a link is called, with places for {from} and {to}. Default "{from} to {to}", or "{from} and {to}" without a direction. */
  pairLabel?: string | undefined;
  /** What the slider says of a link, with places for {from}, {to} and {value}. Default "{from} to {to}: {value}". */
  linkLabel?: string | undefined;
  /** What it says where there is none. Default "{from} to {to}: no link". */
  noLinkLabel?: string | undefined;
  /** Stands for the value where links have none of their own. Default "Linked". */
  linkedLabel?: string | undefined;
  /** Explains the rings. Default "Linked both ways". */
  cyclesLabel?: string | undefined;
  /** Explains the colour of links from one group to another. Default "Between groups". */
  betweenLabel?: string | undefined;
  /** Says below which way links go. Default "From row to column". */
  directionLabel?: string | undefined;
  /** Headers of the table. Default "From", "To" and "Value". */
  fromLabel?: string | undefined;
  toLabel?: string | undefined;
  valueLabel?: string | undefined;
  /** The summary for screen readers, with places for {nodes}, {links} and {cycles}. Default "Nodes: {nodes}. Links: {links}." and so on. */
  countsLabel?: string | undefined;
  /** The button below. Default "Select {name}" and "Deselect {name}". */
  actionText?: ((name: string, picked: boolean) => string) | undefined;
  /** What stands there before a link was pointed at. Default "Point at a link to select it". */
  hintLabel?: string | undefined;
}

export type AdjacencyMatrixProps = AdjacencyMatrixOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "adjacency-matrix";
const orders = ["data", "name", "links", "groups"] as const;
const englishOrders = { data: "As given", name: "By name", links: "By links", groups: "By group" };

/** The width of a cell that it doesn't grow past, and the height past which rows scroll below the names. */
const sizes = {
  sm: { cell: 1.125, height: "max-h-72" },
  md: { cell: 1.5, height: "max-h-112" },
  lg: { cell: 2, height: "max-h-160" },
} as const;

/** The empty places: fainter outside of a group's block, darker where a node would meet itself. */
const ground = (share: number) =>
  `color-mix(in oklab, var(--muted-foreground, currentColor) ${share}%, var(--card, Canvas))`;
const between = "color-mix(in oklab, var(--foreground, currentColor) 60%, var(--card, Canvas))";
const ringColor = "var(--foreground, currentColor)";
/** A cell in a frame, with the card between the two. */
const ringed = (fill: string) =>
  `linear-gradient(${fill} 0 0) center / calc(100% - 7px) calc(100% - 7px) no-repeat, linear-gradient(var(--card, Canvas) 0 0) center / calc(100% - 3px) calc(100% - 3px) no-repeat, ${ringColor}`;
/** matrix-cells draws more than 3,000 places as shapes, whose fill is a plain colour. */
const isLarge = (count: number) => count * count > 3000;

/** A dense network as a table: a filled cell where row and column are connected. */
export const AdjacencyMatrix = forwardRef<HTMLElement, AdjacencyMatrixProps>(
  function AdjacencyMatrix(
    {
      nodes: given,
      links: givenLinks,
      directed = true,
      order: givenOrder,
      defaultOrder,
      onOrderChange,
      orderSelect = false,
      colorBy: givenColorBy,
      scale: scaleOptions,
      showCycles = false,
      legend = true,
      value,
      defaultValue,
      onValueChange,
      orderLabel = "Order",
      orderLabels,
      pairLabel = directed ? "{from} to {to}" : "{from} and {to}",
      linkLabel = `${pairLabel}: {value}`,
      noLinkLabel = `${pairLabel}: no link`,
      linkedLabel = "Linked",
      cyclesLabel = "Linked both ways",
      betweenLabel = "Between groups",
      directionLabel = "From row to column",
      fromLabel = "From",
      toLabel = "To",
      valueLabel = "Value",
      countsLabel = directed
        ? "Nodes: {nodes}. Links: {links}. Pairs linked both ways: {cycles}."
        : "Nodes: {nodes}. Links: {links}.",
      actionText = (name, picked) => `${picked ? "Deselect" : "Select"} ${name}`,
      hintLabel = "Point at a link to select it",
      size = "md",
      format,
      locale: givenLocale,
      noValueLabel = "No link",
      ...props
    },
    ref: ForwardedRef<HTMLElement>,
  ) {
    const locale = useFormatLocale(givenLocale);
    const pointer = useRef<MatrixPointer | null>(null);
    const [order, setOrder] = useOwnState<AdjacencyMatrixOrder | undefined>(
      givenOrder,
      defaultOrder,
      onOrderChange as (next: AdjacencyMatrixOrder | undefined) => void,
    );
    const view = useMemo(() => {
      const { compare } = new Intl.Collator(locale as string, { numeric: true });
      return readAdjacency(given, givenLinks, directed, order, compare);
    }, [given, givenLinks, directed, order, locale]);
    const { nodes, links, blocks, groups, weighted, cycles, linkAt } = view;
    const count = nodes.length;
    const large = isLarge(count);
    const colorBy =
      givenColorBy ?? (weighted || groups.length === 0 ? ("value" as const) : ("group" as const));

    const values = useMemo(() => links.map((link) => link.value), [links]);
    const scale = useMemo(() => colorSteps(values, scaleOptions), [values, scaleOptions]);
    const number = useMemo(() => exactFormat(values, locale, format), [values, locale, format]);
    const write = useCallback(
      (value: number) => (weighted || value !== 1 ? number.format(value) : linkedLabel),
      [weighted, number, linkedLabel],
    );
    const colorOfGroup = useCallback(
      (group: string | null) => {
        const place = groups.findIndex(({ name }) => name === group);
        return place < 0 ? between : seriesStyle(place, groups[place]?.color).color;
      },
      [groups],
    );
    /** Where the group of each row begins and ends, for the ground of its block. */
    const blockOf = useMemo(
      () => blocks.flatMap(({ group, span }, i) => Array(span).fill(group === null ? -1 : i)),
      [blocks],
    );

    const cellAt = useCallback(
      (row: number, column: number): MatrixCell | null => {
        const link = linkAt(row, column);
        if (!link) {
          const inside = (blockOf[row] ?? -1) >= 0 && blockOf[row] === blockOf[column];
          return { fill: ground(row === column ? 26 : inside ? 14 : 6) };
        }
        const step = scale.stepOf(link.value) ?? 0;
        const [from, to] = [nodes[row] as LinkedNode, nodes[column] as LinkedNode];
        const grouped = shadeOf(from.group === to.group ? colorOfGroup(from.group) : between, 0);
        const fill =
          colorBy === "group"
            ? grouped.fill
            : weighted
              ? (scale.colors[step] as string)
              : seriesStyle(0).color;
        const mutual = showCycles && directed && row !== column && linkAt(column, row);
        return {
          fill: mutual ? (large ? ringColor : ringed(fill)) : fill,
          onFill: colorBy === "group" || !weighted ? grouped.text : scale.onColors[step],
          // Forced colours leave nothing but this.
          text: `${weighted ? number.format(link.value) : "•"}${mutual ? "⇄" : ""}`,
        };
      },
      [
        nodes,
        linkAt,
        blockOf,
        scale,
        colorOfGroup,
        colorBy,
        weighted,
        showCycles,
        directed,
        large,
        number,
      ],
    );

    const names = useMemo(() => nodes.map(({ id, name }) => ({ id, label: name })), [nodes]);
    const items = useMemo(
      () => nodes.flatMap(({ id }) => nodes.map((other) => `${id}>${other.id}`)),
      [nodes],
    );
    const placeOf = (index: number) => [Math.floor(index / count), index % count] as const;
    const wordsOf = (row: number, column: number) => ({
      from: nodes[row]?.name ?? "",
      to: nodes[column]?.name ?? "",
      value: write(linkAt(row, column)?.value ?? 0),
    });
    const say = (row: number, column: number) =>
      fillTemplate(linkAt(row, column) ? linkLabel : noLinkLabel, wordsOf(row, column));

    const [picked, setPicked] = useOwnState(value, defaultValue ?? null, undefined);
    const canPick =
      value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
    /** Without a direction, either half has the link: its name is the one of the data. */
    const linkOf = (index: number): GraphLink | undefined => {
      const link = linkAt(...placeOf(index));
      if (!link) return undefined;
      const { source, target } = givenLinks[link.rows[0] as number] as GraphLink;
      return { source, target, value: link.value, label: link.label };
    };
    const idAt = (index: number) => {
      const link = linkOf(index);
      return link ? `${link.source}>${link.target}` : null;
    };

    const { cell, height } = sizes[size];
    const longest = Math.min(16, Math.max(0, ...nodes.map(({ name }) => name.length)) * 0.47 + 0.5);
    const mayChoose = orders.filter((each) => each !== "groups" || groups.length > 0);
    const orderNames = { ...englishOrders, ...orderLabels };
    const shownOrder = order ?? (groups.length > 0 ? "groups" : "data");
    const rings = showCycles && cycles > 0;
    const numbers = (value: number) => new Intl.NumberFormat(locale).format(value);

    return (
      <ChartFigure
        {...props}
        ref={ref}
        slot={slot}
        empty={count === 0}
        summaryText={fillTemplate(countsLabel, {
          nodes: numbers(count),
          links: numbers(links.length),
          cycles: numbers(cycles),
        })}
        table={{
          head: [fromLabel, toLabel, valueLabel],
          rows: links.map(({ rows, value }) => {
            const { source, target } = givenLinks[rows[0] as number] as GraphLink;
            const nameOf = (id: string) => nodes.find((node) => node.id === id)?.name ?? id;
            return { header: nameOf(source), cells: [nameOf(target), write(value)] };
          }),
        }}
        handle={{
          label: props.label,
          rows: names.map(({ label }) => label),
          values: nodes.map((_, column) =>
            nodes.map((_, row) => linkAt(row, column)?.value ?? null),
          ),
          visible: nodes.map((_, row) => row),
          series: nodes.map(({ id, name }, i) => ({
            ...seriesStyle(i),
            key: id,
            label: name,
            index: i,
            hidden: false,
            dimmed: false,
            muted: false,
            axis: "start",
            swatch: "cell",
          })),
          show: (row) => pointer.current?.show(row * count),
          hide: () => pointer.current?.hide(),
        }}
      >
        {orderSelect ? (
          <div data-slot={`${slot}-order`} className="flex min-w-0 items-center gap-2">
            <span
              data-slot={`${slot}-order-label`}
              aria-hidden="true"
              className="text-muted-foreground text-sm"
            >
              {orderLabel}
            </span>
            <Select
              items={mayChoose.map((each) => ({ value: each, label: orderNames[each] }))}
              value={shownOrder}
              onValueChange={(next) => next && setOrder(next)}
            >
              <SelectTrigger size="sm" aria-label={orderLabel} className="w-auto min-w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {mayChoose.map((each) => (
                  <SelectItem key={each} value={each}>
                    {orderNames[each]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
        <MatrixPlot
          {...{ slot, items, cellAt, actionText, hintLabel }}
          label={props.label}
          rows={names}
          columns={names}
          groups={
            blocks.length > 0
              ? blocks.map(({ group, span }) => ({ label: group ?? "", span }))
              : undefined
          }
          gap={1}
          least={16}
          showValues="never"
          columnNames="upright"
          className={cn(height, "print:max-h-none")}
          maxWidth={`calc(min(33cqi, ${longest}rem) + ${count * (cell + 0.0625) + 0.5}rem)`}
          filled={(index) => linkAt(...placeOf(index)) !== undefined}
          nameAt={(index) => fillTemplate(pairLabel, wordsOf(...placeOf(index)))}
          textAt={(index) => {
            const [row, column] = placeOf(index);
            const here = say(row, column);
            return directed && row !== column ? `${here}. ${say(column, row)}` : here;
          }}
          tooltipAt={(index) => {
            const [row, column] = placeOf(index);
            const ways =
              directed && row !== column
                ? [
                    [row, column],
                    [column, row],
                  ]
                : [[row, column]];
            return {
              rows: ways.map(([from, to]) => {
                const words = wordsOf(from as number, to as number);
                return {
                  key: `${from}`,
                  label: fillTemplate(pairLabel, words),
                  value: linkAt(from as number, to as number) ? words.value : noValueLabel,
                };
              }),
            };
          }}
          isPicked={picked === null ? undefined : (index) => idAt(index) === picked}
          onPick={
            canPick
              ? (index) => {
                  const next = idAt(index) === picked ? null : idAt(index);
                  setPicked(next);
                  onValueChange?.(next, next === null ? null : (linkOf(index) ?? null));
                }
              : undefined
          }
          pointer={pointer}
        />
        {!legend ? null : colorBy === "group" && groups.length > 0 ? (
          <ChartLegend
            swatch="cell"
            series={[
              ...groups.map(({ name }) => ({ key: name, label: name, color: colorOfGroup(name) })),
              { key: "\u0000", label: betweenLabel, color: between },
            ]}
          />
        ) : weighted ? (
          <ChartScaleLegend
            slot={`${slot}-legend`}
            scale={scale}
            format={exactFormat(scale.edges, locale, format).format}
          />
        ) : null}
        {legend && directed ? (
          <div
            data-slot={`${slot}-key`}
            className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground"
          >
            <span data-slot={`${slot}-direction`}>{directionLabel}</span>
            {rings ? (
              <span data-slot={`${slot}-cycles`} className="flex min-w-0 items-center gap-1.5">
                <span
                  aria-hidden="true"
                  data-slot={`${slot}-cycles-swatch`}
                  className="size-3.5 shrink-0 rounded-[calc(var(--radius)/4)] [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText]"
                  style={{ background: large ? ringColor : ringed(ground(40)) }}
                />
                <span data-slot={`${slot}-cycles-label`} className="wrap-anywhere min-w-0">
                  {cyclesLabel}
                </span>
              </span>
            ) : null}
          </div>
        ) : null}
      </ChartFigure>
    );
  },
);
