"use client";

import { Progress as BaseProgress } from "@base-ui/react/progress";
import { CheckIcon, XIcon } from "lucide-react";
import {
  Children,
  createContext,
  forwardRef,
  isValidElement,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { labelClasses } from "../../lib/label-classes.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { type Tone, toneRing } from "../../lib/tone-styles.js";
import { typeOf } from "../../lib/unwrap-element.js";

type Size = "xs" | "sm" | "md" | "lg" | "xl";
type Thickness = "thin" | "normal" | "thick";
type Shape = "ring" | "arc" | "half";
type ProgressStatus = "running" | "complete" | "error";

export interface CircularProgressOwnProps {
  /** The colour. A complete one is always green and a failed one red. Default `"brand"`. */
  tone?: Tone | undefined;
  /**
   * 16, 24, 40, 64 or 96px wide, which grow with the text. A class such as `w-20` sets another width.
   * `xs` and `sm` have no room for anything in the middle. Default `"md"`.
   */
  size?: Size | undefined;
  /** How heavy the line is, in proportion to the size. Default `"normal"`. */
  thickness?: Thickness | undefined;
  /** A whole ring, one with a quarter open at the bottom, or its upper half. Default `"ring"`. */
  shape?: Shape | undefined;
  /** The pale ring behind, which shows what is left. Default `true`. */
  showTrack?: boolean | undefined;
  /**
   * How it ended, if it has. `complete` fills the ring and turns the figure into a tick. `error` leaves
   * it where it stopped, with a cross. Default `"running"`.
   */
  status?: ProgressStatus | undefined;
  /** What a screen reader says once it is complete. Default `"Complete"`. */
  completeLabel?: string | undefined;
  /** What a screen reader says when it has failed. Default `"Failed"`. */
  errorLabel?: string | undefined;
}

export type CircularProgressProps = CircularProgressOwnProps & BaseProgress.Root.Props;

/*
 * Drawn on a grid of 100 by 100. The length of every path counts as 100, so a dash of 40 is 40%.
 */

/** The width of the line on the grid: finer in a large one, or it would look like a tyre. */
const widths: Record<Size, Record<Thickness, number>> = {
  xs: { thin: 10, normal: 14, thick: 18 },
  sm: { thin: 8, normal: 12.5, thick: 17 },
  md: { thin: 5, normal: 10, thick: 15 },
  lg: { thin: 4, normal: 8, thick: 13 },
  xl: { thin: 3, normal: 7, thick: 12 },
};

const sizeClasses: Record<Size, string> = {
  xs: "w-4",
  sm: "w-(--glowyx-circular-progress-size,--spacing(6))",
  md: "w-(--glowyx-circular-progress-size,--spacing(10)) text-[0.6875rem]",
  lg: "w-(--glowyx-circular-progress-size,--spacing(16)) text-sm",
  xl: "w-(--glowyx-circular-progress-size,--spacing(24)) text-xl",
};

/** The tick and the cross. A half has less room for them. */
const markClasses: Record<Size, { whole: string; half: string }> = {
  xs: { whole: "size-2", half: "size-1" },
  sm: { whole: "size-3", half: "size-2" },
  md: { whole: "size-5", half: "size-3.5" },
  lg: { whole: "size-7", half: "size-5" },
  xl: { whole: "size-10", half: "size-8" },
};

/** Clockwise, also where people read from right to left, as every clock and dial goes. */
function pathOf(shape: Shape, r: number): string {
  if (shape === "half") return `M${50 - r} 50A${r} ${r} 0 0 1 ${50 + r} 50`;
  if (shape === "arc") {
    const side = r * Math.SQRT1_2;
    return `M${50 - side} ${50 + side}A${r} ${r} 0 1 1 ${50 + side} ${50 + side}`;
  }
  return `M50 ${50 - r}a${r} ${r} 0 0 1 0 ${2 * r}a${r} ${r} 0 0 1 0 ${-2 * r}`;
}

/** The dash that shows so many percent. */
function dashOf(shape: Shape, percent: number, r: number, width: number) {
  if (percent >= 100) return { strokeDasharray: "101 200", strokeDashoffset: 0 };
  // The round ends of an open shape reach past it, as the track's do. In a ring they would cover what
  // is left, so there they stand within the dash.
  const ends = shape === "ring" ? (width / (2 * Math.PI * r)) * 100 : 0;
  return {
    strokeDasharray: `${Math.max(0.01, percent - ends)} 200`,
    strokeDashoffset: -ends / 2,
  };
}

const keyframes =
  "@keyframes glowyx-circular-progress-slide{from{stroke-dashoffset:29}to{stroke-dashoffset:-104}}";

const unknown = [
  "origin-center",
  // Held still it is a dashed line, which nobody takes for a value.
  "motion-reduce:animate-none motion-reduce:[&>path]:[stroke-dasharray:6.25] motion-reduce:[&>path]:[stroke-linecap:butt]",
  "print:animate-none print:[&>path]:[stroke-dasharray:6.25] print:[&>path]:[stroke-linecap:butt]",
].join(" ");

interface Look {
  size: Size;
  shape: Shape;
  status: ProgressStatus;
  figure: string | undefined;
}
const LookContext = createContext<Look>({
  size: "md",
  shape: "ring",
  status: "running",
  figure: undefined,
});

function Mark({ size, shape, status }: Omit<Look, "figure">) {
  const Icon = status === "error" ? XIcon : CheckIcon;
  return (
    <Icon
      data-slot="circular-progress-mark"
      aria-hidden="true"
      strokeWidth={2.5}
      className={`${markClasses[size][shape === "half" ? "half" : "whole"]} text-(--glowyx-tone) forced-colors:text-[CanvasText]`}
    />
  );
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const isDeveloping = () => {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    // Without a bundler there is no `process`.
    return false;
  }
};
const warned = new Set<string>();
function warn(message: string) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`Glowyx UI: ${message}`);
}

/**
 * Puts loose text into an element, which a class can place. A text such as {done}/{total} comes in
 * pieces: one element for each, and they would cover each other.
 */
function withText(children: ReactNode): ReactNode[] {
  const parts: ReactNode[] = [];
  let text = "";
  const flush = () => {
    if (text.trim()) parts.push(<span key={`text-${parts.length}`}>{text}</span>);
    text = "";
  };
  for (const child of Children.toArray(children)) {
    if (typeof child === "string" || typeof child === "number") text += child;
    else {
      flush();
      parts.push(child);
    }
  }
  flush();
  return parts;
}

/** All that isn't the ring, the label or the hidden text that Base UI adds. */
const middle =
  ":scope>:not([data-slot=circular-progress-ring],[data-slot=circular-progress-label],[role=presentation])";

/**
 * How far a task has got, as a ring. `value` is a number, or `null` for a task whose length isn't
 * known. What stands in it comes into the middle: a CircularProgressValue, an icon, a picture.
 */
export const CircularProgress = forwardRef<HTMLElement, CircularProgressProps>(
  function CircularProgress(
    {
      value: valueProp,
      min = 0,
      max = 100,
      format,
      locale,
      getAriaValueText,
      tone: toneProp = "brand",
      size = "md",
      thickness = "normal",
      shape = "ring",
      showTrack = true,
      status = "running",
      completeLabel = "Complete",
      errorLabel = "Failed",
      className,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const root = useRef<HTMLElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const formatLocale = useFormatLocale(locale);
    const { announce, region } = useAnnounce();

    const ended = status === "running" ? undefined : status;
    const endedLabel = { running: "", complete: completeLabel, error: errorLabel }[status];
    const value = status === "complete" ? max : valueProp;
    const known = value !== null && Number.isFinite(value);
    const share = known ? ((value - min) / (max - min)) * 100 : 0;
    const percent = Math.min(100, Math.max(0, Number.isNaN(share) ? 0 : share));

    // 99.6% isn't done, and 0.3% has begun, so neither is rounded to the end.
    let rounded = Math.round(percent);
    if (percent > 0 && rounded === 0) rounded = 1;
    if (percent < 100 && rounded === 100) rounded = 99;
    const figure =
      known && !format
        ? new Intl.NumberFormat(formatLocale, { style: "percent" }).format(rounded / 100)
        : undefined;

    const before = useRef(status);
    useEffect(() => {
      if (before.current === status) return;
      before.current = status;
      // An empty one takes back what waits, such as when it is tried again at once.
      announce(endedLabel);
    }, [status, endedLabel, announce]);

    const small = size === "xs" || size === "sm";
    useEffect(() => {
      const element = root.current;
      if (!element || !isDeveloping()) return;
      const label = element.querySelector("[data-slot=circular-progress-label]");
      if (!label && !element.ariaLabel && !element.matches("[aria-label],[aria-labelledby]")) {
        warn(
          "a CircularProgress needs a CircularProgressLabel, an aria-label or an aria-labelledby.",
        );
      }
      if (small && element.querySelector(middle)) {
        warn(
          'a CircularProgress of the size "xs" or "sm" has no room for anything in the middle, so it is hidden.',
        );
      }
    }, [small]);

    const width = widths[size][thickness];
    const r = 50 - width / 2;
    const d = pathOf(shape, r);
    // Without a length and at its end, the ring is whole in the colour of what happened.
    const moving = !known && !ended;
    const tone = { running: toneProp, complete: "success", error: "error" }[status] as Tone;
    const glows = toneProp === "brand" && !ended && (size === "lg" || size === "xl");
    const line = {
      d,
      pathLength: 100,
      fill: "none",
      strokeWidth: width,
      strokeLinecap: "round",
    } as const;

    return (
      <LookContext.Provider value={{ size, shape, status, figure }}>
        <BaseProgress.Root
          // A div could stand neither in a button nor in a sentence.
          render={<span suppressHydrationWarning />}
          {...props}
          ref={ref}
          value={known ? value : null}
          min={min}
          max={max}
          format={format}
          locale={locale}
          getAriaValueText={(formatted) =>
            getAriaValueText
              ? getAriaValueText(figure ?? formatted, valueProp)
              : endedLabel || figure || formatted || "indeterminate progress"
          }
          data-slot="circular-progress"
          data-tone={tone}
          data-size={size}
          data-thickness={thickness}
          data-shape={shape}
          data-status={status}
          className={mergeClassName(
            [
              toneRing[tone],
              // One cell for the ring and the middle, and the label below. The ring inherits the width,
              // also one of the caller's, and a wide label takes more room without widening the ring.
              "inline-grid min-w-fit max-w-full shrink-0 content-center items-center justify-items-center gap-y-2 align-middle [&>*]:[grid-area:1/1]",
              "[&>[data-slot=circular-progress-label]]:[grid-area:2/1]",
              small
                ? "[&>:not([data-slot=circular-progress-ring],[data-slot=circular-progress-label],[role=presentation])]:hidden"
                : "",
              shape === "half"
                ? "[&>:not([data-slot=circular-progress-ring],[data-slot=circular-progress-label])]:self-end"
                : "",
              sizeClasses[size],
            ],
            className,
          )}
        >
          <svg
            data-slot="circular-progress-ring"
            aria-hidden="true"
            viewBox={`0 0 100 ${shape === "half" ? 50 + width / 2 : 100}`}
            className="block h-auto w-[inherit] max-w-full overflow-visible"
          >
            {showTrack && (
              <path
                data-slot="circular-progress-track"
                {...line}
                className="stroke-muted forced-colors:stroke-[CanvasText] forced-colors:[stroke-width:2px]"
              />
            )}
            {/* Its own element for each way, so that a first number doesn't wind on from the turning one. */}
            <g
              key={moving ? "moving" : "still"}
              data-slot="circular-progress-line"
              className={
                moving
                  ? `${unknown} ${shape === "ring" ? "animate-spin [animation-duration:1.4s]" : ""}`
                  : undefined
              }
            >
              <path
                data-slot="circular-progress-indicator"
                {...line}
                {...(moving
                  ? { strokeDasharray: "25 200" }
                  : dashOf(shape, known ? percent : 100, r, width))}
                // A round end alone would paint a dot at 0.
                visibility={known && percent === 0 ? "hidden" : undefined}
                className={[
                  "stroke-(--glowyx-tone) forced-colors:stroke-[Highlight]",
                  moving
                    ? shape !== "ring" &&
                      "animate-[glowyx-circular-progress-slide_1.4s_ease-in-out_infinite] motion-reduce:animate-none print:animate-none"
                    : "transition-[stroke-dasharray,stroke-dashoffset] duration-150 motion-reduce:transition-none",
                  glows &&
                    "[filter:drop-shadow(0_0_5px_color-mix(in_oklab,var(--glowyx-tone)_calc(55%_*_var(--glow-dark,0)),transparent))]",
                ]
                  .filter(Boolean)
                  .join(" ")}
              />
            </g>
          </svg>
          {ended && !small && Children.toArray(children).every(isLabel) && (
            <Mark size={size} shape={shape} status={status} />
          )}
          {withText(children)}
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          {moving && shape !== "ring" ? (
            <style {...{ href: "glowyx-circular-progress", precedence: "default" }}>
              {keyframes}
            </style>
          ) : null}
        </BaseProgress.Root>
        {/* Beside it, since nothing within a progressbar is read. Fixed, so that it takes no room and
            no page scrolls because of it. */}
        <span data-slot="circular-progress-announcer" className="fixed">
          {region}
        </span>
      </LookContext.Provider>
    );
  },
);

const isLabel = (child: unknown) =>
  isValidElement(child) && typeOf(child) === CircularProgressLabel;

export type CircularProgressValueProps = BaseProgress.Value.Props;

/**
 * The formatted figure, in the middle. A tick or a cross takes its place once the task has ended.
 * Screen readers pass over it: the ring says its value itself.
 */
export const CircularProgressValue = forwardRef<HTMLSpanElement, CircularProgressValueProps>(
  function CircularProgressValue({ className, children, ...props }, ref) {
    const { size, shape, status, figure } = useContext(LookContext);
    return (
      <BaseProgress.Value
        ref={ref}
        data-slot="circular-progress-value"
        className={mergeClassName("font-medium leading-none tabular-nums", className)}
        suppressHydrationWarning
        {...props}
      >
        {(formatted, value) => {
          if (status !== "running") return <Mark size={size} shape={shape} status={status} />;
          const text = figure ?? (value === null ? "" : formatted);
          return children ? children(figure ?? formatted, value) : text;
        }}
      </BaseProgress.Value>
    );
  },
);

export type CircularProgressLabelProps = BaseProgress.Label.Props;

/** Names the task. It stands under the ring. */
export const CircularProgressLabel = forwardRef<HTMLSpanElement, CircularProgressLabelProps>(
  function CircularProgressLabel({ className, ...props }, ref) {
    return (
      // biome-ignore lint/a11y/noLabelWithoutControl: Base UI's Progress.Label names the progressbar through the root's context
      <BaseProgress.Label
        ref={ref}
        data-slot="circular-progress-label"
        className={mergeClassName(
          [labelClasses, "min-w-0 text-center text-foreground text-sm wrap-anywhere"],
          className,
        )}
        {...props}
      />
    );
  },
);
