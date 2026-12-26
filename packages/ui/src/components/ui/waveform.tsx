"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Slider } from "@base-ui/react/slider";
import { cn } from "cn";
import {
  type ForwardedRef,
  forwardRef,
  type PointerEvent,
  type Ref,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAttach } from "../../hooks/use-attach.js";
import { type AudioLevelSource, useAudioLevel } from "../../hooks/use-audio-level.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useFrame } from "../../hooks/use-frame.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRunning } from "../../hooks/use-running.js";
import { useSeekSlider } from "../../hooks/use-seek-slider.js";
import { resamplePeaks } from "../../lib/audio-peaks.js";
import { formatClock, spokenTime } from "../../lib/media-time.js";
import { observeSize } from "../../lib/observe-size.js";

type Variant = "bars" | "mirror" | "line";
type Size = "sm" | "md" | "lg";

interface Look {
  /**
   * The drawing: bars that stand on a line, bars that grow up and down from the middle, or an outline.
   * Default `"bars"`.
   */
  variant?: Variant | undefined;
  /** How high it is: 24, 40 or 64px. A class such as `h-24` does as well. Default `"md"`. */
  size?: Size | undefined;
  /** How wide a bar is, in pixels. Default `2`. */
  barWidth?: number | undefined;
  /** The room between two bars, in pixels. As many bars are drawn as fit. Default `2`. */
  gap?: number | undefined;
}

const heights = {
  sm: "h-(--glowyx-waveform-height,--spacing(6))",
  md: "h-(--glowyx-waveform-height,--spacing(10))",
  lg: "h-(--glowyx-waveform-height,--spacing(16))",
} as const;
/** The same, unless the element around it has a height: then the drawing takes what is left of that. */
const bases = {
  sm: "basis-(--glowyx-waveform-height,--spacing(6))",
  md: "basis-(--glowyx-waveform-height,--spacing(10))",
  lg: "basis-(--glowyx-waveform-height,--spacing(16))",
} as const;

/** How many steps a server draws, which doesn't know the width. */
const GUESS = 64;
/** The drawing's own height. It is stretched to the element's. */
const TALL = 100;

const round = (value: number) => Math.round(value * 100) / 100;
/** NaN counts as silence. */
const level = (value: number | undefined) => Math.min(1, Math.max(0, value || 0));

/** One path for all the steps: a thousand bars are one element. */
function draw(steps: readonly number[], variant: Variant): string {
  if (variant === "line") {
    // Through the middle between two points each time, so that no corner shows.
    const edge = (points: readonly (readonly [number, number])[]) =>
      points
        .map(([x, y], i) => {
          const [nextX, nextY] = points[i + 1] ?? [x, y];
          return `Q${x} ${round(y)} ${(x + nextX) / 2} ${round((y + nextY) / 2)}`;
        })
        .join("");
    const place = (way: 1 | -1) =>
      steps.map((step, i) => [i + 0.5, TALL / 2 - (way * level(step) * TALL) / 2] as const);
    return `M0 ${TALL / 2}${edge(place(1))}L${steps.length} ${TALL / 2}${edge(place(-1).reverse())}Z`;
  }
  return steps
    .map((step, i) => {
      // Never quite nothing: the round ends of a line without a length make a dot of silence.
      const height = Math.max(0.01, round(level(step) * TALL));
      const from = variant === "mirror" ? round((TALL - height) / 2) : round(TALL - height);
      return `M${i + 0.5} ${from}v${height}`;
    })
    .join("");
}

/** The element's width, how many bars fit into it, and how much larger than usual the text is. */
function useSteps(ref: RefObject<HTMLElement | null>, barWidth: number, gap: number) {
  const [{ width, text }, setMeasured] = useState<{ width: number | null; text: number }>({
    width: null,
    text: 1,
  });
  useAttach(
    ref,
    useCallback(
      (element) =>
        observeSize(element, ({ width }) => {
          const letters = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
          setMeasured({ width, text: letters / 16 || 1 });
        }),
      [],
    ),
  );
  const each = Math.max(1, barWidth + gap || 0);
  return { width, text, count: width ? Math.max(1, Math.floor((width + gap) / each)) : GUESS };
}

interface DrawingProps {
  slot: string;
  path?: string | undefined;
  pathRef?: Ref<SVGPathElement> | undefined;
  count: number;
  variant: Variant;
  barWidth: number;
  className: string;
  /** How much of it shows, from the start, from 0 to 1. */
  part?: number | undefined;
}

function Drawing({ slot, path, pathRef, count, variant, barWidth, className, part }: DrawingProps) {
  const line = variant === "line";
  return (
    <span
      data-slot={slot}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 block rtl:-scale-x-100", className)}
      style={
        part === undefined ? undefined : { clipPath: `inset(0 ${round((1 - part) * 100)}% 0 0)` }
      }
    >
      <svg
        aria-hidden="true"
        className="glowyx absolute inset-x-0 size-full overflow-visible"
        viewBox={`0 0 ${count} ${TALL}`}
        preserveAspectRatio="none"
        // The round ends stand out by half a bar.
        style={{ top: line ? 1 : barWidth / 2, height: `calc(100% - ${line ? 2 : barWidth}px)` }}
        fill={line ? "currentColor" : "none"}
        fillOpacity={0.2}
        stroke="currentColor"
        strokeWidth={line ? 1.5 : barWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path ref={pathRef} d={path} vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

/** A part of the recording with a tint. */
export interface WaveformRegion {
  /** Where it begins, in seconds. */
  start: number;
  /** Where it ends, in seconds. */
  end: number;
  /** Its name, which stands above it. */
  label?: string | undefined;
  /** Which of the chart colours it has. Default the next one. */
  color?: 1 | 2 | 3 | 4 | 5 | undefined;
}

const tints = [
  "bg-chart-1/20",
  "bg-chart-2/20",
  "bg-chart-3/20",
  "bg-chart-4/20",
  "bg-chart-5/20",
] as const;

export interface WaveformOwnProps extends Look {
  /**
   * How loud it is from start to end, as numbers from 0 to 1, from `audioPeaks` or your server. While
   * there are none it draws silence.
   */
  peaks?: readonly number[] | null | undefined;
  /** Where the recording is, in seconds. What was played has the primary colour. */
  value?: number | undefined;
  /** How long the recording is, in seconds. Without it nothing can be sought. */
  duration?: number | null | undefined;
  /**
   * Called with the place to go to, in seconds. With it the waveform is a slider; without it a picture
   * that takes no focus.
   */
  onSeek?: ((time: number) => void) | undefined;
  /**
   * What it shows, for a screen reader. Without one a picture is decoration, and a slider is called
   * "Seek".
   */
  label?: string | undefined;
  /** Parts of the recording with a tint and a name. They shouldn't overlap. */
  regions?: readonly WaveformRegion[] | undefined;
  /** Whether a line of times stands below. Default `false`. */
  ruler?: boolean | undefined;
  /** What a screen reader says for a place. The times are in words already. */
  position?: ((time: string, duration: string, region: string | undefined) => string) | undefined;
  /** The language of times that are read aloud. Default the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
}

export type WaveformProps = WaveformOwnProps &
  Omit<PartProps<"div">, keyof WaveformOwnProps | "children">;

const share = (part: number) => `${round(Math.min(1, Math.max(0, part || 0)) * 100)}%`;

const inWords = (time: string, duration: string, region: string | undefined) =>
  region ? `${time} of ${duration}, ${region}` : `${time} of ${duration}`;

/** Draws how loud a recording is, how far it has played, and goes to another place in it. */
export const Waveform = forwardRef<HTMLDivElement, WaveformProps>(function Waveform(
  {
    peaks,
    value,
    duration,
    onSeek,
    label,
    variant = "bars",
    size = "md",
    barWidth = 2,
    gap = 2,
    regions = [],
    ruler = false,
    position = inWords,
    locale: givenLocale,
    ...props
  },
  ref,
) {
  const locale = useFormatLocale(givenLocale);
  const box = useRef<HTMLDivElement>(null);
  const { width, text, count } = useSteps(box, barWidth, gap);
  const path = useMemo(() => {
    const steps = resamplePeaks(peaks ?? [], count);
    return draw(steps.length > 0 ? steps : Array(count).fill(0), variant);
  }, [peaks, count, variant]);

  const length = duration && duration > 0 && Number.isFinite(duration) ? duration : 0;
  const { shown, fraction, dragging, rootProps, thumbProps } = useSeekSlider({
    time: value ?? 0,
    end: length || null,
    onSeek: (time) => onSeek?.(time),
    text: (time) =>
      position(
        spokenTime(time, locale),
        spokenTime(length, locale),
        regions.find((region) => region.start <= time && time < region.end)?.label,
      ),
  });

  const rtl = useDirection() === "rtl";
  const [hovered, setHovered] = useState<number | null>(null);
  function onPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch" || length === 0) return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const place = width > 0 ? (event.clientX - left) / width : 0;
    setHovered(Math.min(1, Math.max(0, rtl ? 1 - place : place)));
  }
  const pointed = dragging ? fraction : length > 0 ? hovered : null;

  const shared = { count, variant, barWidth, path };
  const drawing = (
    <>
      {length > 0 &&
        regions.map((region, i) => (
          <span
            key={region.start}
            aria-hidden="true"
            data-slot="waveform-region"
            className={cn(
              "pointer-events-none absolute inset-y-0 rounded-sm [print-color-adjust:exact] forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
              tints[(region.color ?? (i % 5) + 1) - 1],
            )}
            style={{
              insetInlineStart: share(region.start / length),
              width: share((Math.min(region.end, length) - region.start) / length),
            }}
          />
        ))}
      <Drawing
        {...shared}
        slot="waveform-whole"
        className={cn(
          value === undefined ? "text-muted-foreground" : "text-muted-foreground/60",
          "forced-colors:text-[CanvasText]",
        )}
      />
      {value !== undefined && (
        <Drawing
          {...shared}
          slot="waveform-played"
          part={fraction}
          className="text-primary forced-colors:text-[Highlight]"
        />
      )}
    </>
  );

  const names = regions.filter((region) => region.label && length > 0);
  return usePart(
    "div",
    "waveform",
    "flex w-full min-w-0 flex-col gap-1.5",
    {
      ...props,
      children: (
        <>
          {names.length > 0 && (
            <div
              data-slot="waveform-region-labels"
              className="relative h-4 shrink-0 text-xs leading-4"
            >
              {names.map((region) => (
                <span
                  key={region.start}
                  data-slot="waveform-region-label"
                  className="absolute inset-y-0 truncate pe-1.5"
                  style={{
                    insetInlineStart: share(region.start / length),
                    maxWidth: share((Math.min(region.end, length) - region.start) / length),
                  }}
                >
                  {region.label}
                </span>
              ))}
            </div>
          )}
          {onSeek ? (
            <Slider.Root
              data-slot="waveform-slider"
              className={cn("flex min-h-0 w-full grow flex-col", bases[size])}
              {...rootProps}
            >
              <Slider.Control
                data-slot="waveform-control"
                data-base-ui-swipe-ignore="x"
                className={cn(
                  "relative flex min-h-0 w-full flex-1 touch-pan-y select-none rounded-sm not-data-disabled:cursor-(--glowyx-cursor-action,pointer) has-[:focus-visible,[data-keyed]]:ring-(length:--glowyx-ring-width,3px) has-[:focus-visible,[data-keyed]]:ring-ring has-[:focus-visible,[data-keyed]]:ring-offset-[length:var(--glowyx-ring-offset,2px)] has-[:focus-visible,[data-keyed]]:ring-offset-background",
                  "forced-colors:has-[:focus-visible,[data-keyed]]:outline-2 forced-colors:has-[:focus-visible,[data-keyed]]:outline-[Highlight] forced-colors:has-[:focus-visible,[data-keyed]]:outline-offset-2",
                )}
                onPointerMove={onPointerMove}
                onPointerLeave={() => setHovered(null)}
              >
                <Slider.Track
                  ref={box}
                  data-slot="waveform-track"
                  className="min-w-0 flex-1 self-stretch"
                >
                  {drawing}
                  <Slider.Thumb
                    data-slot="waveform-thumb"
                    aria-label={label ?? "Seek"}
                    className="h-full w-0.5 rounded-full bg-(--glowyx-waveform-marker-fill,--theme(--color-primary)) shadow-[0_0_calc(var(--glow-dark,0)*10px)_var(--glow-1)] data-disabled:hidden forced-colors:bg-[Highlight]"
                    {...thumbProps}
                  />
                </Slider.Track>
                {pointed !== null && (
                  <span
                    aria-hidden="true"
                    data-slot="waveform-time"
                    className="pointer-events-none absolute bottom-full mb-1 rounded-md border border-border bg-popover px-1.5 py-0.5 text-popover-foreground text-xs tabular-nums"
                    // Moved back by its own width as it goes along, so it never leaves the drawing.
                    style={{
                      insetInlineStart: share(pointed),
                      translate: `${(rtl ? 1 : -1) * pointed * 100}%`,
                    }}
                  >
                    {formatClock(dragging ? shown : pointed * length, { hours: length >= 3600 })}
                  </span>
                )}
              </Slider.Control>
            </Slider.Root>
          ) : (
            <div
              ref={box}
              data-slot="waveform-picture"
              className={cn("relative min-h-0 w-full grow", bases[size])}
              {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
            >
              {drawing}
            </div>
          )}
          {ruler && <Ruler length={length} width={(width || 320) / text} />}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-variant": variant, "data-size": size },
  );
});

/** Steps between two times that a reader can count in, in seconds. */
const STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 18_000, 36_000];

/** The times below. `width` is in the pixels of usual text. Its room is there before the length is, so nothing moves. */
function Ruler({ length, width }: { length: number; width: number }) {
  const hours = length >= 3600;
  /** The room one time needs, in pixels. */
  const room = hours ? 64 : 48;
  const least = (length * room) / width;
  const step = STEPS.find((each) => each >= least) ?? Math.ceil(least / 36_000) * 36_000;
  const times =
    length > 0
      ? Array.from({ length: Math.floor(length / step) + 1 }, (_, i) => i * step).filter(
          // The last one may have too little room to its end.
          (time) => time === 0 || ((length - time) / length) * width >= room * 0.75,
        )
      : [];
  return (
    <div
      aria-hidden="true"
      data-slot="waveform-ruler"
      className="relative h-5 shrink-0 overflow-hidden border-border border-t text-muted-foreground text-xs tabular-nums"
    >
      {times.map((time) => (
        <span
          key={time}
          data-slot="waveform-mark"
          className="absolute inset-y-0 whitespace-nowrap border-border border-s ps-1 leading-5"
          style={{ insetInlineStart: share(time / length) }}
        >
          {formatClock(time, { hours })}
        </span>
      ))}
    </div>
  );
}

export interface LiveWaveformOwnProps extends Look {
  /** What to listen to: the stream of a microphone or a call, or a player in the page by its ref. */
  stream?: AudioLevelSource | null | undefined;
  /** How loud it is, from 0 to 1, if you measure it yourself. A function is asked on every frame. */
  level?: number | (() => number) | undefined;
  /** Whether it goes on. While it doesn't, the drawing stands still. Default `true`. */
  active?: boolean | undefined;
  /** How many seconds of the past it shows. Default `5`. */
  history?: number | undefined;
}

export type LiveWaveformProps = LiveWaveformOwnProps &
  Omit<PartProps<"div">, keyof LiveWaveformOwnProps | "children">;

/** How often it changes with reduced motion, in ms. */
const CALM = 250;

/**
 * Draws a voice while somebody speaks. It is decoration: say in words that it is recording. It never
 * asks for the microphone and never stops the stream.
 */
export const LiveWaveform = forwardRef<HTMLDivElement, LiveWaveformProps>(function LiveWaveform(
  {
    stream,
    level: given,
    active = true,
    history = 5,
    variant = "bars",
    size = "md",
    barWidth = 2,
    gap = 2,
    ...props
  },
  ref,
) {
  const box = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const { count } = useSteps(box, barWidth, gap);
  const running = useRunning(box, !active);
  const calm = useReducedMotion();
  /** What a server draws. After that the path is changed by hand, so it stays the same for React. */
  const [first] = useState(() => draw(Array(GUESS).fill(0), variant));
  const meter = useAudioLevel(stream, { active: running });
  const read = () => level(typeof given === "function" ? given() : (given ?? meter.get()));

  /** What was heard, the newest last, and how much of the next step has gone by. */
  const heard = useRef<{ steps: number[]; passed: number }>({ steps: [], passed: 0 });
  const show = (steps: readonly number[], shift = 0) => {
    path.current?.setAttribute("d", draw(steps, variant));
    path.current?.setAttribute("transform", `translate(${round(-shift)})`);
  };

  // One more than fit: the newest comes in from the edge while the oldest leaves.
  const drawHeard = () => {
    const { steps, passed } = heard.current;
    show(
      [...Array(Math.max(0, count + 1 - steps.length)).fill(0), ...steps].slice(-count - 1),
      passed,
    );
  };

  useFrame((delta) => {
    const now = heard.current;
    const loudness = read();
    now.passed += (delta * count) / Math.max(0.1, history || 0);
    if (now.steps.length === 0) now.steps.push(0);
    while (now.passed >= 1) {
      now.passed -= 1;
      now.steps.push(0);
    }
    now.steps.splice(0, now.steps.length - count - 1);
    // Each step keeps the loudest moment of its time.
    now.steps[now.steps.length - 1] = Math.max(now.steps.at(-1) ?? 0, loudness);
    drawHeard();
  }, running && !calm);

  // Without a movement: a row of bars that grows and shrinks with the voice, four times a second.
  const tick = useRef(() => {});
  useEffect(() => {
    tick.current = () => {
      const loud = Math.round(read() * count);
      show(Array.from({ length: count }, (_, i) => (i < loud ? 0.5 : 0)));
    };
  });
  useEffect(() => {
    if (!running || !calm) return;
    tick.current();
    const timer = setInterval(() => tick.current(), CALM);
    return () => clearInterval(timer);
  }, [running, calm]);

  // Another width or another drawing while it stands still.
  const still = useRef(drawHeard);
  useEffect(() => {
    still.current = drawHeard;
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: they are what the drawing is made of.
  useEffect(() => still.current(), [count, variant]);

  return usePart(
    "div",
    "live-waveform",
    cn(
      "relative w-full min-w-0 overflow-hidden text-primary",
      heights[size],
      "forced-colors:text-[Highlight]",
    ),
    {
      ...props,
      children: (
        <Drawing
          slot="live-waveform-drawing"
          className=""
          path={first}
          pathRef={path}
          count={count}
          variant={variant}
          barWidth={barWidth}
        />
      ),
    },
    useMergedRefs(box, ref) as unknown as ForwardedRef<HTMLElement>,
    {
      "aria-hidden": true,
      "data-active": active ? "" : undefined,
      "data-variant": variant,
      "data-size": size,
    },
  );
});
