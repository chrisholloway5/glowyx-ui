"use client";

import { cn } from "cn";
import {
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";

/*
 * A bar and its legend show the same children, so they are drawn once for each place, and each part
 * knows from the context which place it stands in. Nothing looks into the children: they may stand in a
 * component of the caller's, and a server component may have made them.
 */
type Place = "bar" | "marks" | "legend" | "name" | "beside";

interface SectionsValue {
  place: Place;
  /** What the whole width stands for: `max`, or the sum if that is more. */
  whole: number;
  size: Size;
  parts: ReactNode;
  figure: (value: number) => string;
}
const SectionsContext = createContext<SectionsValue>({
  place: "bar",
  whole: 100,
  size: "md",
  parts: null,
  figure: String,
});

type Size = "xs" | "sm" | "md" | "lg";
/** As Progress has them, so that both look alike in a theme. */
const sizeClasses: Record<Size, string> = {
  xs: "h-(--glowyx-progress-sections-height,--spacing(1))",
  sm: "h-(--glowyx-progress-sections-height,--spacing(1.5))",
  md: "h-(--glowyx-progress-sections-height,var(--glowyx-progress-size,--spacing(2)))",
  lg: "h-(--glowyx-progress-sections-height,--spacing(4))",
};

/** Without a tone, the colours of a chart in turn. By their place, so that both places agree. */
const turns = [
  "nth-[5n+1]:[--glowyx-section:var(--chart-1,oklch(0.5_0.22_265))] nth-[5n+1]:[--glowyx-section-on:var(--chart-on-1,var(--primary-foreground))]",
  "nth-[5n+2]:[--glowyx-section:var(--chart-2,oklch(0.59_0.17_38))] nth-[5n+2]:[--glowyx-section-on:var(--chart-on-2,oklch(0_0_0))]",
  "nth-[5n+3]:[--glowyx-section:var(--chart-3,oklch(0.65_0.13_82))] nth-[5n+3]:[--glowyx-section-on:var(--chart-on-3,oklch(0_0_0))]",
  "nth-[5n+4]:[--glowyx-section:var(--chart-4,oklch(0.6_0.09_195))] nth-[5n+4]:[--glowyx-section-on:var(--chart-on-4,oklch(0_0_0))]",
  "nth-[5n+5]:[--glowyx-section:var(--chart-5,oklch(0.42_0.14_330))] nth-[5n+5]:[--glowyx-section-on:var(--chart-on-5,var(--primary-foreground))]",
].join(" ");

/** The part of the whole that is left. It is no colour but the track itself. */
const EMPTY = "empty";

export type ProgressSectionTone =
  Tone | "chart-1" | "chart-2" | "chart-3" | "chart-4" | "chart-5" | typeof EMPTY;

const own = "[--glowyx-section:var(--glowyx-tone)]";
const toneClasses: Record<ProgressSectionTone, string> = {
  default: `${toneRing.default} ${own} [--glowyx-section-on:var(--background)]`,
  brand: `${toneRing.brand} ${own} [--glowyx-section-on:var(--primary-foreground)]`,
  info: `${toneRing.info} ${own} [--glowyx-section-on:var(--info-foreground)]`,
  success: `${toneRing.success} ${own} [--glowyx-section-on:var(--success-foreground)]`,
  warning: `${toneRing.warning} ${own} [--glowyx-section-on:var(--warning-foreground)]`,
  error: `${toneRing.error} ${own} [--glowyx-section-on:var(--destructive-foreground)]`,
  "chart-1":
    "[--glowyx-section:var(--chart-1,oklch(0.5_0.22_265))] [--glowyx-section-on:var(--chart-on-1,var(--primary-foreground))]",
  "chart-2":
    "[--glowyx-section:var(--chart-2,oklch(0.59_0.17_38))] [--glowyx-section-on:var(--chart-on-2,oklch(0_0_0))]",
  "chart-3":
    "[--glowyx-section:var(--chart-3,oklch(0.65_0.13_82))] [--glowyx-section-on:var(--chart-on-3,oklch(0_0_0))]",
  "chart-4":
    "[--glowyx-section:var(--chart-4,oklch(0.6_0.09_195))] [--glowyx-section-on:var(--chart-on-4,oklch(0_0_0))]",
  "chart-5":
    "[--glowyx-section:var(--chart-5,oklch(0.42_0.14_330))] [--glowyx-section-on:var(--chart-on-5,var(--primary-foreground))]",
  empty: "[--glowyx-section:transparent] [--glowyx-section-on:var(--foreground)]",
};

/** Forced colours take the colours away: full, leaning, upright, and leaning the other way. */
const hatches = [
  "[--glowyx-section-hatch:linear-gradient(CanvasText_0_0)]",
  "nth-[4n+2]:[--glowyx-section-hatch:repeating-linear-gradient(135deg,CanvasText_0_2px,transparent_2px_5px)]",
  "nth-[4n+3]:[--glowyx-section-hatch:repeating-linear-gradient(90deg,CanvasText_0_1px,transparent_1px_4px)]",
  "nth-[4n+4]:[--glowyx-section-hatch:repeating-linear-gradient(45deg,CanvasText_0_1px,transparent_1px_3px)]",
].join(" ");
const noHatch = "[--glowyx-section-hatch:none]";

const colorsOf = (tone: ProgressSectionTone | undefined) =>
  cn(tone ? toneClasses[tone] : turns, tone === EMPTY ? noHatch : hatches);

const fillClasses =
  "bg-(--glowyx-section) forced-colors:forced-color-adjust-none forced-colors:[background:var(--glowyx-section-hatch)] [print-color-adjust:exact]";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warn(message: string) {
  try {
    if (process.env.NODE_ENV !== "production") console.warn(`Glowyx UI: ${message}`);
  } catch {
    // Without a bundler there is no `process`.
  }
}

export interface ProgressSectionsOwnProps {
  /** What the whole is, such as "Storage". It names the bar for screen readers. Required. */
  label: string;
  /** What the full width stands for. Default `100`. */
  max?: number | undefined;
  /**
   * Where the names and the figures stand: under the bar, after it, or nowhere. Without a legend the
   * name of the bar holds them all. Default `"none"`.
   */
  legend?: "none" | "below" | "end" | undefined;
  /** How high the bar is: 4, 6, 8 or 16px, which grow with the page's text. Default `"md"`. */
  size?: Size | undefined;
  /** Parts the sections by 2px. Default `true`. */
  gap?: boolean | undefined;
  /** How the figures are written. Without it, each is its share of `max`, in percent. */
  format?: Intl.NumberFormatOptions | undefined;
  /** The language of the figures. Without it, the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
}

export interface ProgressSectionsProps extends ProgressSectionsOwnProps, PartProps<"div"> {}

/**
 * One whole and what it is made of: storage by kind, votes, a budget. Each part is a ProgressSection. To
 * compare several wholes, take a Stacked Bar Chart.
 *
 * The children are drawn once for the bar and again for the legend. A component of yours may stand among
 * them if it has its numbers from its props, and keeps none in a state of its own.
 */
export const ProgressSections = forwardRef<HTMLElement, ProgressSectionsProps>(
  function ProgressSections(
    {
      label,
      max: maxProp = 100,
      legend = "none",
      size = "md",
      gap = true,
      format,
      locale,
      children,
      ...props
    },
    ref,
  ) {
    const max = maxProp > 0 ? maxProp : 1;
    const formatLocale = useFormatLocale(locale);
    const nameId = useId();
    const track = useRef<HTMLDivElement>(null);

    // The browser shares the width out by itself, on the server's page too. Only a marker has to know
    // how much more than `max` there is, and it is known once the sections are drawn.
    const [sum, setSum] = useState(0);
    // eslint-disable-next-line -- after every render: sections may come, go and change
    useEffect(() => {
      let next = 0;
      for (const section of track.current?.children ?? []) {
        next += Number((section as HTMLElement).dataset.value) || 0;
      }
      // eslint-disable-next-line -- what is drawn has to be there before it can be summed up
      setSum(next);
    });
    // Tenths don't add up exactly.
    const isOver = sum > max * 1.000001;
    useEffect(() => {
      if (isOver) {
        warn(
          `the sections of "${label}" add up to ${sum}, which is more than its max of ${max}. They are drawn smaller, so that they fit.`,
        );
      }
    }, [isOver, label, sum, max]);

    const formatKey = JSON.stringify(format);
    const value = useMemo(() => {
      const given = formatKey && (JSON.parse(formatKey) as Intl.NumberFormatOptions);
      const figure = (value: number) => {
        if (given) return new Intl.NumberFormat(formatLocale, given).format(value);
        const share = value / max;
        return new Intl.NumberFormat(formatLocale, {
          style: "percent",
          // A little isn't nothing.
          ...(share < 0.01 && { maximumSignificantDigits: 1 }),
        }).format(share);
      };
      return { whole: isOver ? sum : max, size, parts: children, figure };
    }, [formatKey, formatLocale, max, isOver, sum, size, children]);

    const at = (place: Place) => (
      <SectionsContext.Provider value={{ ...value, place }}>{children}</SectionsContext.Provider>
    );

    return usePart(
      "div",
      "progress-sections",
      cn(
        "flex w-full min-w-0 gap-x-6 gap-y-3",
        legend === "end" ? "flex-wrap items-center" : "flex-col",
      ),
      {
        ...props,
        children: (
          <>
            <div
              data-slot="progress-sections-bar"
              role="img"
              aria-labelledby={nameId}
              className={cn("relative min-w-0", legend === "end" ? "grow basis-48" : "w-full")}
            >
              <div
                ref={track}
                data-slot="progress-sections-track"
                className={cn(
                  "flex w-full overflow-hidden rounded-(--glowyx-progress-radius,calc(var(--radius)*4)) bg-muted [print-color-adjust:exact]",
                  "print:border print:border-input print:bg-transparent forced-colors:border forced-colors:border-[CanvasText]",
                  gap && "gap-0.5",
                  sizeClasses[size],
                )}
              >
                {at("bar")}
              </div>
              {at("marks")}
              <span id={nameId} hidden suppressHydrationWarning>
                {label}
                {legend === "none" && at("name")}
              </span>
            </div>
            {legend !== "none" && (
              <SectionsContext.Provider value={{ ...value, place: "beside" }}>
                <ProgressLegend className={cn(legend === "end" && "flex-col")} />
              </SectionsContext.Provider>
            )}
            {at("beside")}
          </>
        ),
      },
      ref,
      { "data-size": size, "data-legend": legend },
    );
  },
);

export interface ProgressSectionOwnProps {
  /** How much of the whole it is, in the unit of `max`. 0 takes no room. Required. */
  value: number;
  /** What it is, such as "Photos". Required. */
  label: string;
  /**
   * Its colour: a meaning, or one of the chart colours. `"empty"` is for what is left, which stands in
   * the legend and leaves the track as it is. Default: the chart colours in turn.
   */
  tone?: ProgressSectionTone | undefined;
  /** Text inside the bar, in one of the size `"lg"`. It shows only where it fits as a whole. */
  children?: ReactNode | undefined;
}

export interface ProgressSectionProps
  extends ProgressSectionOwnProps,
    Omit<PartProps<"div">, "children" | "render"> {}

interface EntryProps {
  mark: ReactNode;
  label: string;
  figure: string;
  className?: string | undefined;
}

/** A line of the legend, whose mark is a dot or a stroke. */
function Entry({ mark, label, figure, className }: EntryProps) {
  return (
    <li
      data-slot="progress-legend-item"
      className={cn("flex min-w-0 items-baseline gap-2", className)}
    >
      <span
        aria-hidden="true"
        data-slot="progress-legend-mark"
        className="flex w-2 shrink-0 self-start before:content-['\200b']"
      >
        {mark}
      </span>
      <span
        data-slot="progress-legend-label"
        className="min-w-0 text-muted-foreground wrap-anywhere"
      >
        {label}
      </span>{" "}
      <span
        data-slot="progress-legend-value"
        className="font-medium tabular-nums"
        suppressHydrationWarning
      >
        {figure}
      </span>
    </li>
  );
}

/** One part of the whole. Its other props go to its piece of the bar. */
export const ProgressSection = forwardRef<HTMLDivElement, ProgressSectionProps>(
  function ProgressSection(
    { value: valueProp, label, tone, className, style, children, ...props },
    ref,
  ) {
    const { place, whole, size, figure } = useContext(SectionsContext);
    const value = Number.isFinite(valueProp) ? Math.max(0, valueProp) : 0;
    if (place === "name") return `, ${label} ${figure(value)}`;
    if (place === "legend") {
      return (
        <Entry
          className={colorsOf(tone)}
          label={label}
          figure={figure(value)}
          mark={
            <span
              data-slot="progress-legend-dot"
              className={cn(
                "size-2 self-center rounded-full forced-colors:size-2.5 forced-colors:rounded-none forced-colors:border forced-colors:border-[CanvasText]",
                fillClasses,
                tone === EMPTY && "border border-input bg-muted",
              )}
            />
          }
        />
      );
    }
    if (place !== "bar") return null;
    return (
      <div
        ref={ref}
        data-slot="progress-section"
        data-value={value}
        {...props}
        // Still there, so that the next one keeps its colour.
        hidden={value === 0}
        className={cn(
          "h-full min-w-0.5 overflow-hidden transition-[flex-grow] duration-150 motion-reduce:transition-none",
          colorsOf(tone),
          fillClasses,
          className,
        )}
        // Below 1 in all they leave the rest of the track free, above it they share it.
        style={{ ...style, flexGrow: value / whole, flexShrink: 1, flexBasis: 0 }}
      >
        {size === "lg" && children != null && children !== false && (
          // Two lines, of which only the first is in sight: a text that is too wide goes to the second.
          <div
            data-slot="progress-section-text"
            className="flex h-full flex-wrap content-start justify-center text-(--glowyx-section-on) text-[0.6875rem] leading-4 before:h-full before:w-0 before:content-['']"
          >
            <span
              data-slot="progress-section-words"
              className="whitespace-nowrap px-1.5 font-medium tabular-nums forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]"
            >
              {children}
            </span>
          </div>
        )}
      </div>
    );
  },
);

export interface ProgressMarkerOwnProps {
  /** Where it stands, in the unit of `max`. Required. */
  value: number;
  /** What it marks, such as "Limit". It stands in the legend or in the bar's name. Required. */
  label: string;
}

export interface ProgressMarkerProps
  extends ProgressMarkerOwnProps,
    Omit<PartProps<"div">, "children" | "render"> {}

/** A short line across the bar, for a goal or a limit. */
export const ProgressMarker = forwardRef<HTMLDivElement, ProgressMarkerProps>(
  function ProgressMarker({ value, label, className, style, ...props }, ref) {
    const { place, whole, figure } = useContext(SectionsContext);
    if (place === "name") return `, ${label} ${figure(value)}`;
    if (place === "legend") {
      return (
        <Entry
          label={label}
          figure={figure(value)}
          mark={
            <span
              data-slot="progress-legend-line"
              className="mx-auto h-3 w-0.5 self-center rounded-full bg-foreground [print-color-adjust:exact] forced-colors:bg-[Highlight]"
            />
          }
        />
      );
    }
    // Takes its place in the row, so that a section has the same number in the bar and in the legend.
    if (place === "bar") return <div data-slot="progress-marker-place" hidden />;
    if (place !== "marks") return null;
    return (
      <div
        ref={ref}
        data-slot="progress-marker"
        {...props}
        className={cn(
          "absolute -inset-y-1 -ms-px w-0.5 rounded-full bg-foreground ring-2 ring-background transition-[inset-inline-start] duration-150 [print-color-adjust:exact] motion-reduce:transition-none forced-colors:bg-[Highlight]",
          className,
        )}
        style={{
          ...style,
          insetInlineStart: `${Math.min(1, Math.max(0, value / whole)) * 100}%`,
        }}
      />
    );
  },
);

export type ProgressLegendProps = Omit<PartProps<"ul">, "children">;

/**
 * The names and figures of all sections and markers. `legend` draws it. For classes of your own, or a
 * place after other content, put it into ProgressSections yourself and leave `legend` out.
 */
export const ProgressLegend = forwardRef<HTMLElement, ProgressLegendProps>(
  function ProgressLegend(props, ref) {
    const value = useContext(SectionsContext);
    const list = usePart(
      "ul",
      "progress-legend",
      "flex min-w-0 flex-wrap gap-x-5 gap-y-1.5 text-sm",
      {
        ...props,
        children: (
          <SectionsContext.Provider value={{ ...value, place: "legend" }}>
            {value.parts}
          </SectionsContext.Provider>
        ),
      },
      ref,
      // Safari takes a list without bullets for no list.
      { role: "list" },
    );
    return value.place === "beside" ? list : null;
  },
);
