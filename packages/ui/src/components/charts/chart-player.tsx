"use client";

import { Slider } from "@base-ui/react/slider";
import { cn } from "cn";
import { RotateCcwIcon } from "lucide-react";
import {
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type RefAttributes,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFrame } from "../../hooks/use-frame.js";
import { useInView } from "../../hooks/use-in-view.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useMotionScope } from "../../hooks/use-motion-scope.js";
import { usePageVisible } from "../../hooks/use-page-visible.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { PlayPauseIcon } from "../icons/play-pause-icon.js";
import { Button } from "../ui/button.js";
import { NativeSelect, NativeSelectOption } from "../ui/native-select.js";

/** `useLayoutEffect`, but on a server, where React 18 warns about it. */
const useBrowserLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

/** With reduced motion, at most this many steps for each second. */
const CALM = 0.5;
/** From this many steps on their marks would run into a line. */
const MARKS = 40;

/** What a step is called: a year, a day, or any other text. */
export type ChartPlayerStep = string | number;

export interface UseChartPlayerOptions<Step extends ChartPlayerStep = ChartPlayerStep> {
  /** The steps in their order. When they change, the current one is kept by its value. */
  steps: readonly Step[];
  /** The place of the current step in `steps`, when you hold it. */
  step?: number | undefined;
  /** The place it begins at. Default 0. */
  defaultStep?: number | undefined;
  onStepChange?: ((step: number) => void) | undefined;
  /** Whether it plays, when you hold it. */
  playing?: boolean | undefined;
  /** Starts by itself, but not for people who ask for reduced motion. Default false. */
  defaultPlaying?: boolean | undefined;
  onPlayingChange?: ((playing: boolean) => void) | undefined;
  /** Steps for each second, when you hold it. */
  speed?: number | undefined;
  /** Default 1. */
  defaultSpeed?: number | undefined;
  onSpeedChange?: ((speed: number) => void) | undefined;
  /** Begins again after the last step. Default false. */
  loop?: boolean | undefined;
  /** Moves `position` between the steps, which draws your component again with every frame. Default false. */
  glide?: boolean | undefined;
}

export interface ChartPlayerState<Step extends ChartPlayerStep = ChartPlayerStep> {
  steps: readonly Step[];
  /** The place of the current step in `steps`. */
  step: number;
  /** The same, or with `glide` a number between two steps on the way. With reduced motion it is always whole. */
  position: number;
  playing: boolean;
  /** Whether it has stopped at the last step. */
  ended: boolean;
  speed: number;
  /** Plays on, or from the start after the last step. */
  play: () => void;
  pause: () => void;
  /** Plays from the first step. */
  restart: () => void;
  /** Pauses, and goes to a step. */
  setStep: (step: number) => void;
  setSpeed: (speed: number) => void;
  /** For the element around the chart and its player: out of view it rests. Without it that is the player's own. */
  ref: { current: HTMLDivElement | null };
}

/** The time of a chart: which step shows, and whether it moves on. Draw the rows of that step in any chart. */
export function useChartPlayer<Step extends ChartPlayerStep>({
  steps,
  step: givenStep,
  defaultStep = 0,
  onStepChange,
  playing: givenPlaying,
  defaultPlaying = false,
  onPlayingChange,
  speed: givenSpeed,
  defaultSpeed = 1,
  onSpeedChange,
  loop = false,
  glide = false,
}: UseChartPlayerOptions<Step>): ChartPlayerState<Step> {
  const [asked, goTo] = useControllableState({
    value: givenStep,
    defaultValue: defaultStep,
    onValueChange: onStepChange,
    name: "step",
  });
  const [playing, setPlaying] = useControllableState({
    value: givenPlaying,
    defaultValue: defaultPlaying,
    onValueChange: onPlayingChange,
    name: "playing",
  });
  const [speed, setSpeed] = useControllableState({
    value: givenSpeed,
    defaultValue: defaultSpeed,
    onValueChange: onSpeedChange,
    name: "speed",
  });
  const last = Math.max(0, steps.length - 1);
  const within = (step: number) => Math.min(last, Math.max(0, Math.round(step) || 0));
  const step = within(asked);

  const ref = useRef<HTMLDivElement | null>(null);
  // Nobody has to use the ref: without an element it counts as seen.
  const seen = useInView(ref as RefObject<HTMLDivElement | null>, { initial: true });
  const visible = usePageVisible();
  const paused = useMotionScope()?.paused === true;
  const calm = useReducedMotion();
  const smooth = glide && !calm;

  /** The step the frames have come to, and how much of the way to the next. It is ahead of React by a frame. */
  const now = useRef({ step, way: 0 });
  /** The same for drawing, which only gliding needs. */
  const [drawn, setDrawn] = useState({ step, way: 0 });
  // Or a step that somebody else goes back to would still have the way it was left with.
  if (smooth && drawn.step !== step) setDrawn({ step, way: 0 });
  const arrive = (next: number, way = 0) => {
    now.current = { step: next, way };
    if (smooth) setDrawn(now.current);
    goTo(next);
  };
  useEffect(() => {
    // Somebody else has moved it, or kept it where it was.
    if (now.current.step !== step) now.current = { step, way: 0 };
  });

  // By its value the current step stays the same when others come before it. If it is gone, the one before it follows.
  const known = useRef({ steps, asked });
  useBrowserLayoutEffect(() => {
    const { steps: before, asked: was } = known.current;
    known.current = { steps, asked };
    // An owner who changes both at once has said where to be.
    if (givenStep !== undefined && asked !== was) return;
    // Steps that were still on their way had no value to keep.
    if (before.length === 0 || steps.length === 0) return;
    if (before.length === steps.length && before.every((each, i) => each === steps[i])) return;
    for (let i = Math.min(asked, before.length - 1); i >= 0; i--) {
      const place = steps.indexOf(before[i] as Step);
      if (place < 0) continue;
      if (place !== asked) goTo(place);
      return;
    }
    if (asked !== 0) goTo(0);
  });

  /** Whether a person has asked it to play. */
  const wanted = useRef(false);
  useEffect(() => {
    if (calm && playing && givenPlaying === undefined && !wanted.current) setPlaying(false);
  }, [calm, playing, givenPlaying, setPlaying]);

  useFrame(
    (delta) => {
      const way = now.current.way + delta * (calm ? Math.min(CALM, speed) : speed);
      const next = now.current.step + Math.floor(way);
      if (next < last || (loop && next === last)) arrive(next, way % 1);
      else if (loop) arrive(next % (last + 1), way % 1);
      else {
        arrive(last);
        setPlaying(false);
      }
    },
    playing && speed > 0 && last > 0 && seen && visible && !paused,
  );

  const start = (from: number) => {
    wanted.current = true;
    if (from !== step) arrive(from);
    setPlaying(true);
  };
  return {
    steps,
    step,
    position: smooth ? Math.min(last, step + drawn.way) : step,
    playing,
    ended: !playing && !loop && last > 0 && step === last,
    speed,
    play: () => start(step === last ? 0 : step),
    pause: () => setPlaying(false),
    restart: () => start(0),
    setStep: (next) => {
      setPlaying(false);
      arrive(within(next));
    },
    setSpeed,
    ref,
  };
}

export interface ChartPlayerOwnProps<Step extends ChartPlayerStep = ChartPlayerStep> {
  /** What `useChartPlayer` returns. */
  player: ChartPlayerState<Step>;
  /** Names the player and its slider, such as "Year". */
  label: string;
  /** Writes a step, for the date and for screen readers. Default as it is. */
  formatStep?: ((step: Step) => string) | undefined;
  /** Speeds to choose from, in steps for each second. None are offered by default. */
  speeds?: readonly number[] | undefined;
  /** Writes a speed. Default "2×". */
  formatSpeed?: ((speed: number) => string) | undefined;
  /** Where it stands: below the chart, with the date at the end of the row, or above it, with the date as a headline. Default "below". */
  placement?: "below" | "above" | undefined;
  /** Default "md". */
  size?: "sm" | "md" | undefined;
  /** Default "Play". */
  playLabel?: string | undefined;
  /** Default "Pause". */
  pauseLabel?: string | undefined;
  /** Default "Restart". */
  restartLabel?: string | undefined;
  /** Default "Speed". */
  speedLabel?: string | undefined;
}

export type ChartPlayerProps<Step extends ChartPlayerStep = ChartPlayerStep> =
  ChartPlayerOwnProps<Step> & Omit<PartProps<"div">, "children">;

const dateSizes = {
  below: { sm: "text-lg", md: "text-2xl" },
  above: { sm: "text-2xl", md: "text-4xl" },
} as const;

const Player = forwardRef<HTMLDivElement, ChartPlayerProps>(function ChartPlayer(
  {
    player,
    label,
    formatStep = String,
    speeds,
    formatSpeed = (speed) => `${speed}×`,
    placement = "below",
    size = "md",
    playLabel = "Play",
    pauseLabel = "Pause",
    restartLabel = "Restart",
    speedLabel = "Speed",
    ...props
  },
  forwardedRef: ForwardedRef<HTMLDivElement>,
) {
  const { steps, step, playing, ended, speed, ref } = player;
  const own = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(own, forwardedRef);
  useEffect(() => {
    if (ref.current) return;
    const root = own.current;
    ref.current = root;
    return () => {
      if (ref.current === root) ref.current = null;
    };
  }, [ref]);

  const text = (place: number) => {
    const value = steps[place];
    return value === undefined ? "" : formatStep(value);
  };
  const date = text(step);

  // While it plays it says nothing. When it stops it says once where, unless the slider has just said it.
  const { announce, region } = useAnnounce();
  const played = useRef(playing);
  const moved = useRef(false);
  useEffect(() => {
    if (played.current && !playing && !moved.current) announce(date);
    if (playing) announce("");
    played.current = playing;
    moved.current = false;
  }, [playing, date, announce]);

  const last = steps.length - 1;
  const below = placement === "below";
  // Letters are a little wider than digits, one with another.
  const letters = Math.max(
    ...steps.map((_, i) => text(i).length * (/\p{L}/u.test(text(i)) ? 1.15 : 1)),
  );
  const children = (
    <>
      <span
        data-slot="chart-player-date"
        className={cn(
          "font-semibold text-foreground tabular-nums leading-tight",
          dateSizes[placement][size],
          // On a phone it stands above.
          last > 0 && "order-first basis-full",
          last > 0 && below && "@md:order-last @md:basis-auto @md:text-end",
        )}
        // As wide as the longest, so that the slider doesn't move with it.
        style={last > 0 && below ? { minWidth: `${Math.ceil(letters)}ch` } : undefined}
        suppressHydrationWarning
      >
        <bdi suppressHydrationWarning>{date}</bdi>
      </span>
      {last > 0 ? (
        <>
          <Button
            variant="ghost"
            size={size === "sm" ? "icon-sm" : "icon"}
            data-slot="chart-player-button"
            className="shrink-0 rounded-full"
            aria-label={playing ? pauseLabel : ended ? restartLabel : playLabel}
            onClick={playing ? player.pause : player.play}
          >
            {ended ? <RotateCcwIcon aria-hidden="true" /> : <PlayPauseIcon on={playing} />}
          </Button>
          <Slider.Root
            data-slot="chart-player-slider"
            className="min-w-0 flex-1 px-2.5"
            value={step}
            min={0}
            max={last}
            thumbAlignment="center"
            onValueChange={(next) => {
              // It has a voice of its own.
              moved.current = playing;
              player.setStep(next);
            }}
          >
            <Slider.Control
              data-slot="chart-player-control"
              // A finger that drags along it moves the thumb, and not a drawer around it.
              data-base-ui-swipe-ignore="x"
              className="flex w-full touch-none select-none items-center py-3"
            >
              <Slider.Track
                data-slot="chart-player-track"
                className="h-(--glowyx-chart-player-track-height,--spacing(1)) w-full select-none rounded-full bg-input [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
              >
                <Slider.Indicator
                  data-slot="chart-player-range"
                  className="select-none rounded-full bg-(--glowyx-chart-player-fill,--theme(--color-primary)) shadow-[0_0_6px_color-mix(in_oklab,var(--glowyx-chart-player-fill,var(--primary))_calc(60%_*_var(--glow-dark,0)),transparent)] forced-colors:bg-[Highlight]"
                />
                {steps.length < MARKS
                  ? steps.map((each, i) => (
                      <span
                        key={each}
                        data-slot="chart-player-tick"
                        aria-hidden="true"
                        className="pointer-events-none absolute top-full mt-1.5 h-1 w-px bg-muted-foreground/60 [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                        style={{ insetInlineStart: `${(i / last) * 100}%` }}
                      />
                    ))
                  : null}
                <Slider.Thumb
                  data-slot="chart-player-thumb"
                  aria-label={label}
                  getAriaValueText={(_, value) => text(value)}
                  className="size-(--glowyx-chart-player-thumb-size,--spacing(4)) select-none rounded-full border-2 border-(color:--glowyx-chart-player-fill,--theme(--color-primary)) bg-background shadow-xs has-[:focus-visible]:outline-hidden has-[:focus-visible]:ring-(length:--glowyx-ring-width,3px) has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-[length:var(--glowyx-ring-offset,2px)] has-[:focus-visible]:ring-offset-background forced-colors:border-[Canvas] forced-colors:bg-[ButtonText]"
                />
              </Slider.Track>
            </Slider.Control>
          </Slider.Root>
          {speeds && speeds.length > 0 ? (
            <NativeSelect
              size="sm"
              data-slot="chart-player-speed"
              className="w-auto shrink-0"
              aria-label={speedLabel}
              value={String(speed)}
              onValueChange={(next) => player.setSpeed(Number(next))}
            >
              {(speeds.includes(speed) ? speeds : [speed, ...speeds]).map((each) => (
                <NativeSelectOption key={each} value={String(each)}>
                  {formatSpeed(each)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          ) : null}
        </>
      ) : null}
      {region}
    </>
  );

  return usePart(
    "div",
    "chart-player",
    "@container w-full min-w-0",
    {
      ...props,
      children: (
        <div
          data-slot="chart-player-row"
          className="relative flex flex-wrap items-center gap-x-2 gap-y-1"
        >
          {children}
        </div>
      ),
    },
    merged as ForwardedRef<HTMLElement>,
    { role: "group", "aria-label": label },
  );
});

/** Plays a chart through time: a button, a slider and the date, large. */
export const ChartPlayer = Player as unknown as <Step extends ChartPlayerStep>(
  props: ChartPlayerProps<Step> & RefAttributes<HTMLDivElement>,
) => ReactElement;
