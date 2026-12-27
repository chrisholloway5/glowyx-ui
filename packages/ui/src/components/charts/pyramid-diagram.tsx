"use client";

import { cn } from "cn";
import { type CSSProperties, type ForwardedRef, forwardRef, useState } from "react";
import { useOwnState } from "../../hooks/chart-context.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import type { PartProps } from "../../hooks/use-part.js";
import { colorSteps } from "../../lib/chart-color-scale.js";
import { seriesStyle } from "../../lib/chart-marks.js";
import { colorOf, exactFormat, round, shares } from "../../lib/chart-utils.js";
import { type PyramidLayer, pyramidLayout } from "../../lib/pyramid-layers.js";
import { ChartFigure, type ChartFigureProps } from "./chart-figure.js";

export interface PyramidDiagramLayer {
  /** What picks it, and its key. */
  id: string;
  label: string;
  /** A sentence below the name. */
  detail?: string | undefined;
  /** How much the layer holds. */
  value?: number | undefined;
}

export interface PyramidDiagramOwnProps
  extends Omit<ChartFigureProps, "summary" | "indexLabel" | "animate"> {
  /** Three to seven layers, from the top. */
  layers: readonly PyramidDiagramLayer[];
  /** Layers of one height, or with their true shares as areas. Default "area" with values, and "equal" without. */
  heights?: "equal" | "area" | undefined;
  /** Whether the tip is at the top or at the bottom. Default "up". */
  direction?: "up" | "down" | undefined;
  /** On the layers that are wide enough and beside the others, or all beside the pyramid. Default "inside". */
  labels?: "inside" | "side" | undefined;
  /** What follows a name. Default "value". */
  showValues?: "value" | "share" | "none" | undefined;
  /** Between two layers, in pixels. Default 4. */
  gap?: number | undefined;
  /** The id of the picked layer. With it, `defaultValue` or `onValueChange` the names are buttons. */
  value?: string | null | undefined;
  defaultValue?: string | null | undefined;
  /** Called with the picked layer's id, and with null when it is pressed again. */
  onValueChange?: ((value: string | null) => void) | undefined;
}

export type PyramidDiagramProps = PyramidDiagramOwnProps &
  Omit<PartProps<"figure">, "children" | "defaultValue">;

const slot = "pyramid-diagram";

const rem = (px: number) => `${round(px / 16)}rem`;

/** The classes from the width on at which names stand on and beside the pyramid, as in `pyramidLayout`. */
const narrow = {
  body: "@md:mx-auto @md:block @md:w-full",
  plot: "@md:mx-0 @md:max-w-none",
  only: "@md:hidden",
  leaders: "@md:block",
  list: "@md:contents",
  item: "@md:absolute @md:-translate-y-1/2 @md:gap-0",
  onLayer:
    "@md:w-(--pyramid-width) @md:justify-center @md:text-center @md:text-(--pyramid-text) @md:[&_[data-slot=pyramid-diagram-detail]]:text-inherit @md:[&_[data-slot=pyramid-diagram-value]]:text-inherit",
} as const;
const wide = {
  body: "@xl:mx-auto @xl:block @xl:w-full",
  plot: "@xl:mx-0 @xl:max-w-none",
  only: "@xl:hidden",
  leaders: "@xl:block",
  list: "@xl:contents",
  item: "@xl:absolute @xl:-translate-y-1/2 @xl:gap-0",
  onLayer:
    "@xl:w-(--pyramid-width) @xl:justify-center @xl:text-center @xl:text-(--pyramid-text) @xl:[&_[data-slot=pyramid-diagram-detail]]:text-inherit @xl:[&_[data-slot=pyramid-diagram-value]]:text-inherit",
} as const;

/** The scale has seven colours. More layers share them. */
const MOST_COLORS = 7;

/**
 * A colour for each layer with the text colour on it, by its place from the tip: the strongest at the base. Of the
 * scale's sets only those of four and of seven begin with the palest colour, in which a tip hardly shows on the card.
 */
function layerColors(count: number) {
  const steps = count === 4 ? 5 : Math.min(MOST_COLORS, Math.max(2, count));
  const { colors, onColors } = colorSteps([0], {
    thresholds: Array.from({ length: steps - 1 }, (_, i) => i + 1),
  });
  return (fromTip: number) => {
    const fromBase = Math.floor(((count - 1 - fromTip) * steps) / Math.max(steps, count));
    const at = steps - 1 - fromBase;
    return { color: colors[at] as string, text: onColors[at] as string };
  };
}

/** Whole percentages that add up to 100. One that is lost in the rounding is still not nothing. */
function sharesOf(values: readonly number[], locale: Intl.LocalesArgument) {
  const { format } = new Intl.NumberFormat(locale, { style: "percent" });
  return shares(values).map((share, i) =>
    share > 0 || !values[i] ? format(share / 100) : `<${format(0.01)}`,
  );
}

/** Layers that build on each other, from a broad base to a narrow top. */
export const PyramidDiagram = forwardRef<HTMLElement, PyramidDiagramProps>(function PyramidDiagram(
  {
    layers,
    heights,
    direction = "up",
    labels = "inside",
    showValues = "value",
    gap = 4,
    value,
    defaultValue,
    onValueChange,
    size = "md",
    format,
    locale: givenLocale,
    noValueLabel = "No data",
    ...props
  },
  ref: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(givenLocale);
  const down = direction === "down";

  const values = layers.map((layer) =>
    layer.value !== undefined && Number.isFinite(layer.value) ? layer.value : null,
  );
  const counted = values.some((each) => each !== null);
  const amounts = values.map((each) => Math.max(0, each ?? 0));
  const number = exactFormat(values, locale, format);
  const parts = sharesOf(amounts, locale);
  const written = values.map((each, i) => {
    if (!counted || showValues === "none") return "";
    if (each === null) return noValueLabel;
    return showValues === "share" ? (parts[i] as string) : number.format(each);
  });

  const [picked, setPicked] = useOwnState(value, defaultValue ?? null, onValueChange);
  const canPick = value !== undefined || defaultValue !== undefined || onValueChange !== undefined;
  const pick = (id: string) => setPicked(id === picked ? null : id);
  /** The layer that a Chart Panel around the diagram points at. */
  const [shown, setShown] = useState<number | null>(null);
  const front = shown ?? (picked === null ? -1 : layers.findIndex(({ id }) => id === picked));
  const dimmed = (i: number) => front >= 0 && front !== i;

  const pyramid = pyramidLayout(
    layers.map(({ label, detail }, i) => ({
      title: written[i] ? `${label} ${written[i]}` : label,
      detail,
    })),
    {
      size,
      down,
      gap: Math.max(0, gap),
      inside: labels === "inside",
      pressed: canPick,
      sizes: (heights ?? "area") === "area" && counted ? amounts : undefined,
    },
  );
  const { width, height, side } = pyramid;
  const classes = pyramid.fits ? (size === "lg" ? wide : narrow) : undefined;
  const colorAt = layerColors(layers.length);
  const lookOf = (i: number) => colorAt(down ? layers.length - 1 - i : i);
  /** A layer that fades is hardly darker or lighter than the card. */
  const textOn = (i: number) => (dimmed(i) ? "var(--card-foreground)" : lookOf(i).text);

  return (
    <ChartFigure
      {...props}
      ref={ref}
      slot={slot}
      empty={layers.length === 0}
      handle={{
        label: props.label,
        rows: layers.map(({ label }) => label),
        values: [values],
        visible: layers.map((_, i) => i),
        series: [
          {
            ...seriesStyle(0),
            key: "value",
            label: props.label,
            index: 0,
            hidden: false,
            dimmed: false,
            muted: false,
            axis: "start",
            swatch: "cell",
          },
        ],
        show: setShown,
        hide: () => setShown(null),
      }}
    >
      <div
        data-slot={`${slot}-body`}
        className={cn("relative flex min-w-0 flex-col gap-4", classes?.body)}
        style={{ maxWidth: rem(side + 288) }}
      >
        <div
          data-slot={`${slot}-plot`}
          aria-hidden="true"
          // The space beside it is for the numbers of layers that are too small for them.
          className={cn("relative mx-auto max-w-[calc(100%-3rem)]", classes?.plot)}
          style={{ width: rem(width) }}
        >
          <svg
            data-slot={`${slot}-svg`}
            aria-hidden="true"
            viewBox={`0 0 ${width} ${height}`}
            className="block h-auto w-full overflow-visible rtl:-scale-x-100"
          >
            {pyramid.layers.map(({ path }, i) => {
              const { id } = layers[i] as PyramidDiagramLayer;
              return (
                // biome-ignore lint/a11y/noStaticElementInteractions: a shortcut for a pointer; the names are the buttons
                <path
                  key={id}
                  data-slot={`${slot}-layer`}
                  data-dimmed={dimmed(i) ? "" : undefined}
                  d={path}
                  className={cn(
                    "fill-(--chart-color) transition-opacity duration-150 data-dimmed:opacity-35 motion-reduce:transition-none forced-colors:fill-[Canvas] forced-colors:stroke-[CanvasText]",
                    canPick && "cursor-(--glowyx-cursor-action,pointer)",
                  )}
                  style={colorOf(lookOf(i).color)}
                  onClick={canPick ? () => pick(id) : undefined}
                />
              );
            })}
            {classes ? (
              <g data-slot={`${slot}-leaders`} className={cn("hidden", classes.leaders)}>
                {pyramid.layers.map(({ leader }, i) =>
                  leader ? (
                    <path
                      key={layers[i]?.id}
                      data-slot={`${slot}-leader`}
                      d={leader}
                      className="fill-none stroke-muted-foreground/60 forced-colors:stroke-[CanvasText]"
                    />
                  ) : null,
                )}
              </g>
            ) : null}
          </svg>
          {pyramid.layers.map((layer, i) => (
            <span
              key={layers[i]?.id}
              data-slot={`${slot}-mark`}
              className={cn(
                "pointer-events-none absolute -translate-y-1/2 font-medium tabular-nums",
                layer.roomy
                  ? "inset-x-0 text-center text-(--pyramid-text) forced-colors:text-[CanvasText]"
                  : "ps-1.5 text-foreground",
                classes?.only,
              )}
              style={
                {
                  top: `${round((layer.numberY / height) * 100)}%`,
                  ...(layer.roomy
                    ? { "--pyramid-text": textOn(i) }
                    : { insetInlineStart: `${round(50 + (layer.numberX / width) * 100)}%` }),
                } as CSSProperties
              }
            >
              {i + 1}
            </span>
          ))}
        </div>
        <ol
          // biome-ignore lint/a11y/noRedundantRoles: Safari drops the role of a list without markers
          role="list"
          data-slot={`${slot}-list`}
          className={cn("flex min-w-0 list-none flex-col gap-2", classes?.list)}
        >
          {layers.map(({ id, label, detail }, i) => {
            const { inside, textY } = pyramid.layers[i] as PyramidLayer;
            const Tag = canPick ? "button" : "div";
            return (
              <li
                key={id}
                data-slot={`${slot}-item`}
                className={cn(
                  "flex min-w-0 gap-2",
                  classes?.item,
                  classes && inside !== null && classes.onLayer,
                  classes && canPick && "pointer-events-none",
                )}
                style={
                  {
                    top: rem(textY),
                    ...(inside === null
                      ? { insetInlineStart: rem(side), insetInlineEnd: 0 }
                      : {
                          insetInlineStart: rem((width - inside) / 2),
                          "--pyramid-width": rem(inside),
                          "--pyramid-text": textOn(i),
                        }),
                  } as CSSProperties
                }
              >
                <span
                  aria-hidden="true"
                  data-slot={`${slot}-number`}
                  className={cn(
                    "min-w-4 shrink-0 text-end text-muted-foreground tabular-nums",
                    size !== "sm" && "text-sm",
                    classes?.only,
                  )}
                >
                  {i + 1}
                </span>
                <Tag
                  data-slot={`${slot}-label`}
                  {...(canPick
                    ? {
                        type: "button" as const,
                        "aria-pressed": id === picked,
                        onClick: () => pick(id),
                      }
                    : {})}
                  className={cn(
                    "wrap-break-word min-w-0",
                    canPick &&
                      "group/label pointer-events-auto min-h-6 min-w-6 cursor-(--glowyx-cursor-action,pointer) rounded-sm [text-align:inherit] focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-current",
                  )}
                >
                  <span
                    data-slot={`${slot}-title`}
                    className={cn("block", size !== "sm" && "text-sm")}
                  >
                    <bdi
                      data-slot={`${slot}-name`}
                      className="font-medium underline-offset-2 group-hover/label:underline group-aria-pressed/label:underline"
                    >
                      {label}
                    </bdi>
                    {written[i] ? (
                      <>
                        {" "}
                        <bdi
                          data-slot={`${slot}-value`}
                          className="text-muted-foreground tabular-nums"
                          suppressHydrationWarning
                        >
                          {written[i]}
                        </bdi>
                      </>
                    ) : null}
                  </span>
                  {detail ? (
                    <>
                      {/* Between the name and the sentence of a button. */ " "}
                      <span
                        data-slot={`${slot}-detail`}
                        className="block text-muted-foreground text-xs"
                      >
                        {detail}
                      </span>
                    </>
                  ) : null}
                </Tag>
              </li>
            );
          })}
        </ol>
      </div>
    </ChartFigure>
  );
});
