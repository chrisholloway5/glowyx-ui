"use client";

import { cn } from "cn";
import { PauseIcon, PlayIcon, SkipBackIcon, SkipForwardIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactNode, useEffect, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useSound } from "../../hooks/use-sound.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useWakeLock } from "../../hooks/use-wake-lock.js";
import { formatDuration } from "../../lib/duration-format.js";
import {
  backFrom,
  type IntervalStep,
  LAST_SECONDS,
  nextMoment,
  planSteps,
  stepAt,
} from "../../lib/interval-plan.js";
import { formatClock } from "../../lib/media-time.js";
import { toneFile } from "../../lib/tone-file.js";
import { type Tone, toneRing, toneSurfaces } from "../../lib/tone-styles.js";
import { Button } from "./button.js";
import { type TimerState, type UseTimerOptions, useTimer } from "./timer.js";

export interface IntervalTimerPhase {
  id: string;
  /** What to do, such as "Work". It is shown large, and spoken. */
  label: string;
  /** How long it takes, in whole seconds. */
  seconds: number;
  /** Colours the card and the plan. Default `"default"`, a grey. */
  tone?: Tone | undefined;
  /** Below the label: which exercise it is, or a picture. */
  description?: ReactNode | undefined;
  /**
   * In which round it comes: only before the first, such as a warm-up, only after the last one, or
   * only between two, such as a rest that nobody needs at the end. Default: in every round.
   */
  only?: "first" | "last" | "between" | undefined;
}

export interface IntervalTimerLabels {
  /** The seconds before the first phase. Default "Get ready". */
  countIn: string;
  /** At the end. Default "Done". */
  done: string;
  /** Default "Start". */
  start: string;
  /** Default "Pause". */
  pause: string;
  /** Default "Continue". */
  resume: string;
  /** Default "Reset". */
  reset: string;
  /** Default "Previous phase". */
  previous: string;
  /** Default "Next phase". */
  skip: string;
  /** Default `(round, rounds) => "Round 3 of 8"`. */
  round: (round: number, rounds: number) => string;
  /** The time of all that is to come. Default `(time) => "6:20 left"`. */
  left: (time: string) => string;
  /** Default `(phase, time) => "Next: Rest, 0:20"`. */
  next: (phase: string, time: string) => string;
  /** Default "The last phase". */
  last: string;
  /** What the plan is, for screen readers. Default `(rounds, time) => "8 rounds, 8 minutes"`. */
  plan: (rounds: number, time: string) => string;
  /**
   * Said when a phase begins. `round` is set when a round begins with it, and `nextRound` when one
   * comes after it. Default "Work, 40 seconds, round 3 of 8", "Rest, 20 seconds, then round 3 of 8".
   */
  begins: (what: {
    phase: string;
    time: string;
    round: number | null;
    nextRound: number | null;
    rounds: number;
  }) => string;
  /** Said when it pauses. Default `(time) => "Paused, 12 seconds left"`. */
  paused: (time: string) => string;
}

const english: IntervalTimerLabels = {
  countIn: "Get ready",
  done: "Done",
  start: "Start",
  pause: "Pause",
  resume: "Continue",
  reset: "Reset",
  previous: "Previous phase",
  skip: "Next phase",
  round: (round, rounds) => `Round ${round} of ${rounds}`,
  left: (time) => `${time} left`,
  next: (phase, time) => `Next: ${phase}, ${time}`,
  last: "The last phase",
  plan: (rounds, time) => `${rounds} ${rounds === 1 ? "round" : "rounds"}, ${time}`,
  begins: ({ phase, time, round, nextRound, rounds }) =>
    `${phase}, ${time}${
      rounds === 1
        ? ""
        : nextRound
          ? `, then round ${nextRound} of ${rounds}`
          : round
            ? `, round ${round} of ${rounds}`
            : ""
    }`,
  paused: (time) => `Paused, ${time} left`,
};

/** The addresses of sounds of your own. What is left out keeps its tone. */
export interface IntervalTimerSounds {
  /** For each of the last three seconds. */
  tick?: string | undefined;
  /** When a phase begins. */
  phase?: string | undefined;
  /** At the end of the last one. */
  end?: string | undefined;
}

export interface IntervalTimerCues {
  /** Tones for the last three seconds, for each new phase and for the end, or sounds of your own. */
  sound?: boolean | IntervalTimerSounds | undefined;
  /** Speaks the name of each phase with the voice of the device. */
  speak?: boolean | undefined;
  /** Shakes the phone, where the browser can. */
  vibrate?: boolean | undefined;
}

interface Planned {
  /** What one round is made of, in its order. */
  phases: readonly IntervalTimerPhase[];
  /** How often it is gone through. Default `1`. */
  rounds?: number | undefined;
  /** The seconds to get ready before the first phase. `0` for none. */
  countIn?: number | undefined;
  /** The language of times. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<IntervalTimerLabels> | undefined;
}

export interface IntervalTimerPlanOwnProps extends Planned {
  /** The seconds that have passed, from the start of the whole. Without it, all phases are filled. */
  elapsed?: number | undefined;
  /** Lets the current phase grow evenly from second to second. Default `false`. */
  running?: boolean | undefined;
}

export type IntervalTimerPlanProps = IntervalTimerPlanOwnProps &
  Omit<PartProps<"div">, keyof IntervalTimerPlanOwnProps | "children">;

const wordsFor = (labels: Partial<IntervalTimerLabels> | undefined): IntervalTimerLabels => {
  const own = Object.entries(labels ?? {}).filter(([, word]) => word !== undefined);
  return { ...english, ...Object.fromEntries(own) };
};
const roundsOf = (rounds: number, steps: readonly IntervalStep<unknown>[]) =>
  steps.reduce((most, { round }) => Math.max(most, round ?? 0), 0) || rounds;
const inWords = (seconds: number, locale: Intl.LocalesArgument) =>
  formatDuration(seconds, { units: ["hour", "minute", "second"], locale });

/** All phases in a row, each as long as it takes. It also works alone, beside the name of a workout. */
export const IntervalTimerPlan = forwardRef<HTMLElement, IntervalTimerPlanProps>(
  function IntervalTimerPlan(
    {
      phases,
      rounds = 1,
      countIn = 0,
      elapsed,
      running = false,
      locale: ownLocale,
      labels,
      ...props
    },
    ref,
  ) {
    const locale = useFormatLocale(ownLocale);
    const steps = planSteps(phases, rounds, countIn);
    const passed = elapsed ?? Number.POSITIVE_INFINITY;
    const index = stepAt(steps, passed);
    const total = steps.at(-1)?.end ?? 0;
    const gap = steps.length > 60 ? 0 : steps.length > 24 ? 1 : 3;
    return usePart(
      "div",
      "interval-timer-plan",
      "flex h-2 w-full min-w-0 items-center",
      {
        role: "img",
        suppressHydrationWarning: true,
        "aria-label": wordsFor(labels).plan(roundsOf(rounds, steps), inWords(total, locale)),
        ...props,
        style: { gap, ...props.style },
        children: steps.map(({ phase, start, end }, at) => {
          const share = Math.min(1, Math.max(0, (passed - start) / (end - start)));
          return (
            <span
              key={start}
              data-slot="interval-timer-step"
              data-state={
                elapsed === undefined
                  ? undefined
                  : elapsed >= end
                    ? "over"
                    : at === index && elapsed > 0
                      ? "current"
                      : "ahead"
              }
              style={{ flexGrow: end - start }}
              className={cn(
                "h-1 min-w-0 basis-0 overflow-hidden rounded-full bg-(--glowyx-tone)/30 [print-color-adjust:exact] data-[state=current]:h-2 forced-colors:bg-[GrayText]",
                toneRing[phase?.tone ?? "default"],
              )}
            >
              <span
                data-slot="interval-timer-fill"
                style={{ width: `${share * 100}%` }}
                className={cn(
                  "block h-full bg-(--glowyx-tone) [print-color-adjust:exact] forced-colors:bg-[Highlight]",
                  running &&
                    share > 0 &&
                    "motion-safe:transition-[width] motion-safe:duration-1000 motion-safe:ease-linear",
                )}
              />
            </span>
          );
        }),
      },
      ref,
    );
  },
);

export interface IntervalTimerPhaseDetails {
  /** 1 for the first. `null` before and after the rounds. */
  round: number | null;
  /** What brought it: the time, one of the two buttons beside Start, or Reset. */
  reason: "time" | "skip" | "reset";
}

export interface IntervalTimerOwnProps
  extends Planned,
    Pick<
      UseTimerOptions,
      "running" | "defaultRunning" | "onRunningChange" | "onEnd" | "onStateChange"
    > {
  /** The seconds to get ready before the first phase. `0` for none. Default `5`. */
  countIn?: number | undefined;
  /** Runs when another phase begins. It is `null` for the seconds to get ready. */
  onPhaseChange?:
    | ((phase: IntervalTimerPhase | null, details: IntervalTimerPhaseDetails) => void)
    | undefined;
  /** What `onStateChange` gave, to go on after a reload. It is only read at the start. */
  defaultState?: Pick<TimerState, "startedAt" | "elapsed"> | undefined;
  /** How a change is told besides the card. Nothing sounds before somebody has pressed something. Default `{ sound: true }`. */
  cues?: IntervalTimerCues | undefined;
  /** Keeps the screen on while it runs, where the browser can. Default `true`. */
  keepAwake?: boolean | undefined;
  /** `"full"` fills the place it stands in, to be read across a room. Default `"md"`. */
  size?: "md" | "lg" | "full" | undefined;
}

export type IntervalTimerProps = IntervalTimerOwnProps &
  Omit<PartProps<"div">, keyof IntervalTimerOwnProps | "children">;

const sizes = {
  md: {
    root: "max-w-sm gap-3 rounded-(--glowyx-interval-timer-radius,--theme(--radius-xl)) p-(--glowyx-interval-timer-pad,--spacing(5))",
    time: "4.5rem",
    label: "text-xl",
  },
  lg: {
    root: "max-w-xl gap-4 rounded-(--glowyx-interval-timer-radius,--theme(--radius-xl)) p-(--glowyx-interval-timer-pad,--spacing(6))",
    time: "7rem",
    label: "text-3xl",
  },
  full: {
    root: "h-full min-h-fit justify-center gap-[min(1.25rem,2dvh)] rounded-[inherit] p-(--glowyx-interval-timer-pad,--spacing(6))",
    time: "min(16rem,34dvh)",
    label: "text-[length:clamp(1.5rem,7vw,3.5rem)]",
  },
};

/** What the browser would refuse before the first press, with a complaint in the console. */
const isPressed = () => navigator.userActivation?.hasBeenActive !== false;

/** Later than this after its beginning, in seconds, a phase isn't rung in: the computer has slept. */
const LATE = 1;

/** Goes through rounds of work and rest, and shows and says what comes next. */
export const IntervalTimer = forwardRef<HTMLElement, IntervalTimerProps>(function IntervalTimer(
  {
    phases,
    rounds = 1,
    countIn = 5,
    running,
    defaultRunning,
    onRunningChange,
    onPhaseChange,
    onEnd,
    onStateChange,
    defaultState,
    cues = { sound: true },
    keepAwake = true,
    size = "md",
    locale: ownLocale,
    labels,
    ...props
  }: IntervalTimerProps,
  forwardedRef: ForwardedRef<HTMLElement>,
) {
  const locale = useFormatLocale(ownLocale);
  const words = wordsFor(labels);
  const steps = planSteps(phases, rounds, countIn);
  const total = steps.at(-1)?.end ?? 0;
  const count = roundsOf(rounds, steps);

  // The timer keeps the time of the whole. To skip is to say that more or less of it has passed.
  const [state, setState] = useState<Pick<TimerState, "startedAt" | "elapsed">>(
    defaultState ?? { startedAt: null, elapsed: 0 },
  );
  const timer = useTimer({
    duration: total,
    startedAt: state.startedAt,
    elapsed: state.elapsed,
    ...{ running, defaultRunning, onRunningChange, onEnd },
    onStateChange: (next) => {
      setState(next);
      onStateChange?.(next);
    },
  });
  // The timer rests in a hidden tab, where somebody may still listen.
  const [woken, wake] = useState({ state, at: 0 });
  const at = Math.max(timer.elapsed ?? 0, woken.state === state ? woken.at : 0);
  const isRunning = timer.running;
  const isDone = timer.finished && total > 0;
  const isPaused = timer.status === "paused";
  const status = isDone ? "done" : isRunning ? "running" : isPaused ? "paused" : "ready";

  const index = stepAt(steps, at);
  const step = steps[index];
  const following = steps[index + 1];
  const left = step && !isDone ? Math.max(0, Math.ceil(step.end - at)) : 0;
  const nameOf = (one: typeof step) => (one?.phase ? one.phase.label : words.countIn);
  const label = isDone ? words.done : step ? nameOf(step) : "";
  const lengthOf = (one: NonNullable<typeof step>) => one.end - one.start;

  const doze = useStableCallback((since: typeof state, from: number) => {
    const now = Math.max(from, timer.getElapsed());
    const moment = step ? nextMoment(step, now) : now;
    return setTimeout(
      () => wake({ state: since, at: Math.max(moment, timer.getElapsed()) }),
      (moment - now) * 1000,
    );
  });
  const isAwaited = isRunning && !!step;
  useEffect(() => {
    if (!isAwaited) return;
    const id = doze(state, at);
    return () => clearTimeout(id);
  }, [isAwaited, doze, state, at]);

  useWakeLock(keepAwake && isRunning);
  // Not on a server, nor where the browser has no way to sound.
  const isLoud = Boolean(cues.sound) && typeof OfflineAudioContext !== "undefined";
  const sounds = typeof cues.sound === "object" ? cues.sound : {};
  const soundOf = (own: string | undefined, pitch: number, length: number) =>
    own ?? (isLoud ? toneFile(pitch, length) : "");
  const tick = useSound(soundOf(sounds.tick, 880, 0.12), { enabled: isLoud });
  const ring = useSound(soundOf(sounds.phase, 1320, 0.5), { enabled: isLoud });
  const finish = useSound(soundOf(sounds.end, 1760, 1), { enabled: isLoud });
  const cue = (sound: typeof tick, text: string, shake: number | number[]) => {
    if (isLoud) void sound.play();
    if (!isPressed()) return;
    if (cues.vibrate) navigator.vibrate?.(shake);
    const voice = window.speechSynthesis;
    if (!cues.speak || !text || !voice) return;
    voice.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    if (typeof ownLocale === "string") speech.lang = ownLocale;
    voice.speak(speech);
  };

  const { announce, region } = useAnnounce({ delay: 100 });
  const asked = useRef<"skip" | "reset" | undefined>(undefined);
  const seen = useRef({ index, status, left });
  const tell = useStableCallback((now: typeof seen.current) => {
    const before = seen.current;
    const reason = asked.current ?? "time";
    asked.current = undefined;
    seen.current = now;
    if (!step) return;
    const isNew = index !== before.index;
    if (isNew) onPhaseChange?.(step.phase, { round: step.round, reason });
    if (status === "done") {
      if (before.status === "done") return;
      announce(words.done);
      if (reason === "time") cue(finish, words.done, [200, 100, 200, 100, 400]);
      return;
    }
    if (status === "ready") {
      announce("");
      return;
    }
    const hasBegun = before.status === "ready" || before.status === "done";
    if (isNew || (isRunning && before.status !== "running")) {
      announce(
        words.begins({
          phase: label,
          time: inWords(left, locale),
          round: step.opensRound ? step.round : null,
          nextRound: following?.opensRound ? following.round : null,
          rounds: count,
        }),
      );
      const isLate = timer.getElapsed() - step.start > LATE;
      if (isRunning && !isLate && (isNew || hasBegun)) cue(ring, label, 300);
    } else if (status !== before.status) announce(words.paused(inWords(left, locale)));
    else if (isRunning && left < before.left && left > 0 && left <= LAST_SECONDS) cue(tick, "", 60);
  });
  useEffect(() => tell({ index, status, left }), [tell, index, status, left]);
  useEffect(
    () => () => {
      if (seen.current.status !== "ready") window.speechSynthesis?.cancel();
    },
    [],
  );

  const goTo = (elapsed: number) => {
    // Back at the very beginning of a phase brings no other one. The next comes by the time then.
    if (elapsed >= total || stepAt(steps, elapsed) !== index) asked.current = "skip";
    const next = { startedAt: isRunning ? new Date().toISOString() : null, elapsed };
    setState(next);
    onStateChange?.({ ...next, running: isRunning, laps: [] });
    // One that stands still has no end of its own.
    if (elapsed >= total && !isRunning) onEnd?.({ overBy: 0 });
  };

  const action = isRunning ? "pause" : status === "paused" ? "resume" : "start";
  const Icon = isRunning ? PauseIcon : PlayIcon;
  const { root, time, label: labelSize } = sizes[size];
  const buttons = size === "md" ? "md" : "lg";
  const icons = size === "md" ? "icon" : "icon-lg";
  const face = formatClock(left);
  const quiet = "m-0 min-h-5 text-muted-foreground text-sm tabular-nums";
  return usePart(
    "div",
    "interval-timer",
    cn(
      "flex w-full min-w-0 flex-col items-stretch text-center",
      "transition-colors duration-300 motion-reduce:transition-none",
      toneSurfaces.soft[isDone ? "success" : (step?.phase?.tone ?? "default")],
      root,
    ),
    {
      ...props,
      children: (
        <>
          <div data-slot="interval-timer-head" className="flex flex-wrap justify-between gap-x-4">
            <p data-slot="interval-timer-round" className={quiet}>
              {step?.round && !isDone ? words.round(step.round, count) : null}
            </p>
            <p data-slot="interval-timer-left" className={quiet}>
              {isDone ? null : words.left(formatClock(Math.ceil(total - at)))}
            </p>
          </div>
          <div data-slot="interval-timer-phase" className="flex flex-col gap-1">
            <p
              data-slot="interval-timer-label"
              className={cn("m-0 font-semibold leading-tight wrap-break-word", labelSize)}
            >
              {label}
            </p>
            {step?.phase?.description != null && !isDone && (
              <div data-slot="interval-timer-description" className="text-muted-foreground text-sm">
                {step.phase.description}
              </div>
            )}
          </div>
          <div role="timer" data-slot="interval-timer-time" className="@container">
            <span
              aria-hidden="true"
              dir="ltr"
              data-slot="interval-timer-clock"
              style={{
                fontSize: `min(${time}, ${Math.round(150 / Math.max(4, face.length))}cqi)`,
              }}
              className="block whitespace-nowrap font-semibold tabular-nums leading-none tracking-tight"
            >
              {face}
            </span>
            <span data-slot="interval-timer-words" className="sr-only" suppressHydrationWarning>
              {inWords(left, locale)}
            </span>
          </div>
          <span
            aria-hidden="true"
            data-slot="interval-timer-last"
            className="flex h-2 justify-center gap-2"
          >
            {[1, 2, 3].map(
              (second) =>
                status !== "ready" &&
                left <= LAST_SECONDS &&
                second <= left && (
                  <span
                    key={second}
                    data-slot="interval-timer-dot"
                    className="size-2 rounded-full bg-current [print-color-adjust:exact] forced-colors:bg-[CanvasText]"
                  />
                ),
            )}
          </span>
          <p data-slot="interval-timer-next" className={quiet}>
            {isDone || !step
              ? null
              : following
                ? words.next(nameOf(following), formatClock(lengthOf(following)))
                : words.last}
          </p>
          <IntervalTimerPlan
            {...{ phases, rounds, countIn, labels }}
            locale={ownLocale}
            elapsed={isDone ? total : at}
            running={isRunning}
          />
          <div data-slot="interval-timer-controls" className="@container pt-1">
            <div
              data-slot="interval-timer-row"
              className="grid grid-cols-2 items-center justify-items-center gap-2 @[14rem]:flex @[14rem]:justify-center"
            >
              <Button
                variant="ghost"
                size={icons}
                aria-label={words.previous}
                disabled={status === "ready"}
                focusableWhenDisabled
                onClick={() => goTo(backFrom(steps, isDone ? total : timer.getElapsed()))}
              >
                <SkipBackIcon
                  aria-hidden="true"
                  data-slot="interval-timer-icon"
                  className="fill-current rtl:-scale-x-100"
                />
              </Button>
              <Button
                size={buttons}
                data-slot="interval-timer-start"
                className="order-first col-span-2 @[14rem]:order-none"
                disabled={total === 0}
                onClick={isRunning ? timer.pause : timer.start}
              >
                {/* All three in one place, so that the button is as wide as the longest. */}
                <span data-slot="interval-timer-action" className="grid">
                  {(["start", "pause", "resume"] as const).map((name) => (
                    <span
                      key={name}
                      aria-hidden={name === action ? undefined : true}
                      data-slot="interval-timer-word"
                      className={cn(
                        "flex items-center justify-center gap-2 [grid-area:1/1]",
                        name !== action && "invisible",
                      )}
                    >
                      <Icon
                        aria-hidden="true"
                        data-slot="interval-timer-icon"
                        className="fill-current"
                      />
                      {words[name]}
                    </span>
                  ))}
                </span>
              </Button>
              <Button
                variant="ghost"
                size={icons}
                aria-label={words.skip}
                disabled={isDone || !step}
                focusableWhenDisabled
                onClick={() => goTo(step?.end ?? 0)}
              >
                <SkipForwardIcon
                  aria-hidden="true"
                  data-slot="interval-timer-icon"
                  className="fill-current rtl:-scale-x-100"
                />
              </Button>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="self-center"
            disabled={status === "ready"}
            focusableWhenDisabled
            onClick={() => {
              asked.current = "reset";
              timer.reset();
            }}
          >
            {words.reset}
          </Button>
          {region}
        </>
      ),
    },
    forwardedRef,
    { role: "group", "data-status": status, "data-size": size, "data-phase": step?.phase?.id },
  );
});
