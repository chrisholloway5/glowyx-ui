"use client";

import { cn } from "cn";
import {
  CheckIcon,
  MicIcon,
  MicOffIcon,
  PauseIcon,
  PlayIcon,
  SquareIcon,
  XIcon,
} from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type AudioLevel, useAudioLevel } from "../../hooks/use-audio-level.js";
import { useElapsed } from "../../hooks/use-elapsed.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { VoiceRecorderError } from "../../hooks/use-voice-recorder.js";
import { formatClock } from "../../lib/media-time.js";
import { IconButton, type IconButtonProps } from "./icon-button.js";
import { InlineMessage } from "./inline-message.js";
import { LiveWaveform } from "./waveform.js";

export {
  type BrowserDictationState,
  type UseBrowserDictationOptions,
  type UseBrowserDictationReturn,
  useBrowserDictation,
} from "../../hooks/use-browser-dictation.js";

export type VoiceInputState = "idle" | "asking" | "recording" | "paused" | "transcribing" | "error";

export interface VoiceInputLabels {
  /** The button's name before it listens. Default `"Dictate"`. */
  start: string;
  /** The button's name while it asks or listens. Default `"Stop dictating"`. */
  stop: string;
  /** What the button of `mode="hold"` says of itself. Default `"Hold to talk, or press once"`. */
  hold: string;
  /** The name of the group that VoiceInputBar shows. Default `"Voice input"`. */
  bar: string;
  /** The cross. Default `"Cancel"`. */
  cancel: string;
  /** The tick. Default `"Done"`. */
  done: string;
  /** Default `"Pause"`. */
  pause: string;
  /** Default `"Continue"`. */
  resume: string;
  /** The cross beside an error. Default `"Dismiss"`. */
  dismiss: string;
  /** Default `"Allow the microphone to begin."`. */
  asking: string;
  /** Default `"Listening"`. */
  listening: string;
  /** Default `"Paused"`. */
  paused: string;
  /** Default `"Writing it down"`. */
  transcribing: string;
  /** Said when it ended. Default `"Stopped"`. */
  stopped: string;
  /** Said when it was thrown away. Default `"Cancelled"`. */
  cancelled: string;
  /** While a held button is slid off. Default `"Release to cancel"`. */
  release: string;
  /** When nothing at all is heard. Default `"We can't hear you. Is the microphone on?"`. */
  silent: string;
  /** What went wrong and what helps, from its reason. */
  error: (error: VoiceRecorderError) => string;
}

const errors: Record<VoiceRecorderError, string> = {
  denied: "The microphone is blocked. Allow it in your browser's settings for this page.",
  "no-device": "We can't find a microphone. Plug one in, then try again.",
  "in-use": "Another program is using the microphone. Close it, then try again.",
  unsupported: "This browser can't listen here. Type instead, or try another browser.",
  failed: "It stopped listening. Please try again.",
};

const englishLabels: VoiceInputLabels = {
  start: "Dictate",
  stop: "Stop dictating",
  hold: "Hold to talk, or press once",
  bar: "Voice input",
  cancel: "Cancel",
  done: "Done",
  pause: "Pause",
  resume: "Continue",
  dismiss: "Dismiss",
  asking: "Allow the microphone to begin.",
  listening: "Listening",
  paused: "Paused",
  transcribing: "Writing it down",
  stopped: "Stopped",
  cancelled: "Cancelled",
  release: "Release to cancel",
  silent: "We can't hear you. Is the microphone on?",
  error: (error) => errors[error],
};

export interface VoiceInputProps {
  /** What it does now: the `state` of `useBrowserDictation` or `useVoiceRecorder`. */
  state: VoiceInputState;
  /** The microphone's sound, for the picture of the voice. Without it the bar shows the words. */
  stream?: MediaStream | null | undefined;
  /** When it began, in milliseconds since 1970, moved on by each pause. Shows the time. */
  startedAt?: number | null | undefined;
  /** When the pause began that it is in. */
  pausedAt?: number | null | undefined;
  /** Why it is in the state `"error"`. Default `"failed"`. */
  error?: VoiceRecorderError | null | undefined;
  /** The words so far that are final. */
  transcript?: string | undefined;
  /** The words after them that may still change. */
  interim?: string | undefined;
  /** Whether nothing at all is heard. Default: measured from the `stream`, after five seconds. */
  silent?: boolean | undefined;
  /** Called to begin. */
  onStart: () => void;
  /** Called to end it and use what was said. */
  onStop: () => void;
  /** Called to throw it away, and to clear an error. Without it nothing offers to cancel. */
  onCancel?: (() => void) | undefined;
  /** With `onResume` it offers a pause. */
  onPause?: (() => void) | undefined;
  onResume?: (() => void) | undefined;
  /** The words it writes itself, for a page in another language. */
  labels?: Partial<VoiceInputLabels> | undefined;
  children?: ReactNode | undefined;
}

interface Voice {
  state: VoiceInputState;
  hasStream: boolean;
  meter: AudioLevel;
  startedAt: number | null | undefined;
  pausedAt: number | null | undefined;
  /** What went wrong, in words. */
  problem: string | undefined;
  transcript: string;
  interim: string;
  silent: boolean;
  /** Whether a held button is slid off, so that letting go throws it all away. */
  armed: boolean;
  arm: (armed: boolean) => void;
  start: () => void;
  stop: () => void;
  cancel: (() => void) | undefined;
  /** Pauses or goes on. */
  rest: (() => void) | undefined;
  region: ReactNode;
  /** The microphone, for a bar that has no text to give the focus to. */
  button: RefObject<HTMLElement | null>;
  labels: VoiceInputLabels;
}

const VoiceContext = createContext<Voice | null>(null);

function useVoice(part: string): Voice {
  const voice = useContext(VoiceContext);
  if (!voice) throw new Error(`Glowyx UI: ${part} must be used inside a VoiceInput.`);
  return voice;
}

const isLive = (state: VoiceInputState) => state === "recording" || state === "paused";

/** How long nothing may be heard, and how often to listen for it, in ms. */
const SILENCE = 5000;
const LOOK = 250;

/** Whether nothing at all has been heard since it began. Once something was, it is a pause in speech. */
function useSilence(meter: AudioLevel, state: VoiceInputState, hasStream: boolean): boolean {
  const [silent, setSilent] = useState(false);
  const heard = useRef(false);
  const live = isLive(state);
  const listening = hasStream && state === "recording";

  useEffect(() => {
    if (!live) heard.current = false;
  }, [live]);
  useEffect(() => {
    // Without a way to measure, silence is no sign of anything.
    if (!listening || heard.current || typeof AudioContext === "undefined") return;
    let waited = 0;
    const timer = setInterval(() => {
      waited += LOOK;
      heard.current = meter.get() > 0.02;
      setSilent(!heard.current && waited >= SILENCE);
      if (heard.current) clearInterval(timer);
    }, LOOK);
    return () => {
      clearInterval(timer);
      setSilent(false);
    };
  }, [listening, meter]);
  return silent;
}

/**
 * Holds a voice input: what `useBrowserDictation` or `useVoiceRecorder` says goes in, and a
 * VoiceInputButton and a VoiceInputBar in it show it. It draws nothing itself.
 */
export function VoiceInput({
  state,
  stream = null,
  startedAt,
  pausedAt,
  error,
  transcript = "",
  interim = "",
  silent: ownSilent,
  onStart,
  onStop,
  onCancel,
  onPause,
  onResume,
  labels: ownLabels,
  children,
}: VoiceInputProps) {
  const meter = useAudioLevel(stream, { active: state === "recording" });
  const measured = useSilence(meter, state, stream !== null);
  const silent = state === "recording" && (ownSilent ?? measured);
  const { announce, region } = useAnnounce();
  const labels = { ...englishLabels, ...ownLabels };
  const problem = state === "error" ? labels.error(error ?? "failed") : undefined;
  const [armed, setArmed] = useState(false);
  const button = useRef<HTMLElement>(null);

  const cancelled = useRef(false);
  const start = useStableCallback(onStart);
  const stop = useStableCallback(onStop);
  const cancelNow = useStableCallback(() => {
    cancelled.current = true;
    onCancel?.();
  });
  const pauses = onPause !== undefined && onResume !== undefined;
  const rest = useStableCallback(() => (state === "paused" ? onResume : onPause)?.());

  const last = useRef(state);
  const announceState = useStableCallback(() => {
    const before = last.current;
    last.current = state;
    if (before === state) return;
    if (state !== "idle") cancelled.current = false;
    if (problem) announce(problem);
    else if (state === "idle") {
      // An error that is put away needs no word.
      if (before === "error") announce("");
      else announce(cancelled.current ? labels.cancelled : labels.stopped);
    } else {
      const words = {
        asking: labels.asking,
        recording: labels.listening,
        paused: labels.paused,
        transcribing: labels.transcribing,
        error: "",
      };
      announce(words[state]);
    }
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: it speaks when the state changes.
  useEffect(announceState, [state]);
  const { release, silent: cannotHear } = labels;
  useEffect(() => {
    if (armed) announce(release);
  }, [armed, release, announce]);
  useEffect(() => {
    if (silent) announce(cannotHear);
  }, [silent, cannotHear, announce]);

  const voice: Voice = {
    ...{ state, meter, startedAt, pausedAt, problem, transcript, interim, silent },
    ...{ start, stop, armed, region, button, labels },
    hasStream: stream !== null,
    arm: setArmed,
    cancel: onCancel && cancelNow,
    rest: pauses ? rest : undefined,
  };
  return <VoiceContext.Provider value={voice}>{children}</VoiceContext.Provider>;
}

export interface VoiceInputButtonOwnProps {
  /**
   * `"toggle"`: one press begins, the next ends. `"hold"`: it listens for as long as it is held, and
   * a short press still begins and ends it. Default `"toggle"`.
   */
  mode?: "toggle" | "hold" | undefined;
  /** How much it stands out before it listens. Default `"ghost"`. */
  variant?: "ghost" | "default" | undefined;
  /** The side: `sm` 32px, `md` 40px, `lg` 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
}

export type VoiceInputButtonProps = VoiceInputButtonOwnProps &
  Omit<IconButtonProps, keyof VoiceInputButtonOwnProps | "label" | "loading" | "render">;

/** Shorter than this a hold was a press, in ms. */
const HOLD = 300;
/** How far beside the button a finger may slide before letting go means cancel, in pixels. */
const SLIP = 24;

/** The ring round the button that grows with the voice. */
function Loudness() {
  const { meter, hasStream } = useVoice("VoiceInputButton");
  const ref = useRef<HTMLSpanElement>(null);
  const calm = useReducedMotion();
  const moves = hasStream && !calm;
  useEffect(() => {
    const ring = ref.current;
    if (!ring || !moves) return;
    const end = meter.subscribe((level) => {
      ring.style.transform = `scale(${(1 + level * 0.35).toFixed(3)})`;
    });
    return () => {
      end();
      ring.style.transform = "";
    };
  }, [meter, moves]);
  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-slot="voice-input-loudness"
      className="pointer-events-none absolute inset-0 -z-10 scale-[1.2] rounded-full bg-primary/25"
    />
  );
}

/**
 * The microphone: one button that begins and ends, and says which of them it does. It keeps the focus
 * while it changes.
 */
export const VoiceInputButton = forwardRef<HTMLElement, VoiceInputButtonProps>(
  function VoiceInputButton(
    {
      mode = "toggle",
      variant = "ghost",
      size = "md",
      className,
      children,
      tooltip,
      onClick,
      onKeyDown,
      onKeyUp,
      onBlur,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onContextMenu,
      ...props
    },
    forwardedRef,
  ) {
    const voice = useVoice("VoiceInputButton");
    const ref = useMergedRefs<HTMLElement>(voice.button, forwardedRef);
    const { state, labels, problem, armed, arm, start, stop, cancel } = voice;
    const live = isLive(state);
    const busy = live || state === "asking";
    const holds = mode === "hold";

    /** What holds the button down, since it began to listen: a pointer or a key. */
    const held = useRef<{ by: number | string; since: number; box: DOMRect } | null>(null);
    /** The click that a pointer sends after it was let go has been dealt with. */
    const handled = useRef(Number.NEGATIVE_INFINITY);

    const toggle = () => {
      if (live) stop();
      else if (state === "asking") (cancel ?? stop)();
      else if (state !== "transcribing") start();
    };
    const hold = (by: number | string, button: HTMLElement) => {
      // Where it is now: a bar that comes in above it may move it away from under the finger.
      held.current = { by, since: performance.now(), box: button.getBoundingClientRect() };
      start();
    };
    /** Let go. `away`: beside the button. */
    const release = (by: number | string, away = false) => {
      const { current } = held;
      if (current?.by !== by) return;
      held.current = null;
      arm(false);
      if (away && cancel) cancel();
      else if (performance.now() - current.since < HOLD) return;
      else if (state === "asking") (cancel ?? stop)();
      else stop();
    };
    const letBe = () => {
      held.current = null;
      if (armed) arm(false);
    };
    const isAway = ({ clientX, clientY }: PointerEvent) => {
      if (!held.current) return false;
      const { left, right, top, bottom } = held.current.box;
      return (
        clientX < left - SLIP ||
        clientX > right + SLIP ||
        clientY < top - SLIP ||
        clientY > bottom + SLIP
      );
    };
    const isPress = ({ key }: KeyboardEvent) => key === " " || key === "Enter";

    const icon = armed ? (
      <XIcon aria-hidden="true" />
    ) : busy ? (
      <SquareIcon
        aria-hidden="true"
        data-slot="voice-input-stop"
        className="size-3.5 fill-current"
      />
    ) : state === "error" ? (
      <MicOffIcon aria-hidden="true" />
    ) : (
      (children ?? <MicIcon aria-hidden="true" />)
    );

    return (
      <span
        data-slot="voice-input-button-frame"
        className="relative isolate inline-flex shrink-0"
        // Here and on its way down: the button hears no key while it waits, and its tooltip would keep it.
        onKeyDownCapture={(event) => {
          if (event.key !== "Escape" || state === "idle" || state === "error" || !cancel) return;
          // Not also the dialog that the prompt may stand in.
          event.preventDefault();
          event.stopPropagation();
          letBe();
          cancel();
        }}
      >
        {state === "recording" && !armed && <Loudness />}
        <IconButton
          ref={ref}
          data-slot="voice-input-button"
          data-state={state}
          size={size}
          {...props}
          variant={armed ? "destructive" : busy ? "default" : variant}
          label={state === "transcribing" ? labels.transcribing : busy ? labels.stop : labels.start}
          tooltip={tooltip ?? problem ?? (holds && state === "idle" ? labels.hold : true)}
          loading={state === "transcribing"}
          className={(own) =>
            cn(
              // A finger that rests on it would scroll the page or select what is near.
              holds && "touch-none [-webkit-touch-callout:none]",
              state === "asking" && "motion-safe:animate-pulse",
              typeof className === "function" ? className(own) : className,
            )
          }
          onPointerDown={(event) => {
            onPointerDown?.(event);
            if (!holds || busy || event.button !== 0 || event.defaultPrevented) return;
            event.currentTarget.setPointerCapture?.(event.pointerId);
            hold(event.pointerId, event.currentTarget);
          }}
          onPointerMove={(event) => {
            onPointerMove?.(event);
            if (held.current?.by !== event.pointerId || !cancel) return;
            const away = isAway(event);
            if (away !== armed) arm(away);
          }}
          onPointerUp={(event) => {
            onPointerUp?.(event);
            if (held.current?.by !== event.pointerId) return;
            handled.current = performance.now();
            release(event.pointerId, isAway(event));
          }}
          onPointerCancel={(event) => {
            onPointerCancel?.(event);
            // The system took the finger away: nobody let go.
            if (held.current?.by === event.pointerId) letBe();
          }}
          onContextMenu={(event) => {
            onContextMenu?.(event);
            if (holds && held.current) event.preventDefault();
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.defaultPrevented || !isPress(event)) return;
            // A key that is held would begin, and end what it began.
            if (event.repeat) event.preventDefault();
            else if (holds && !busy) {
              event.preventDefault();
              hold(event.key, event.currentTarget);
            }
          }}
          onKeyUp={(event) => {
            onKeyUp?.(event);
            if (held.current?.by !== event.key) return;
            // The click of the space bar comes when it is let go.
            event.preventDefault();
            release(event.key);
          }}
          onBlur={(event) => {
            onBlur?.(event);
            // Whoever lets go elsewhere isn't heard here.
            if (typeof held.current?.by === "string") letBe();
          }}
          onClick={(
            event: MouseEvent<HTMLButtonElement> & Parameters<NonNullable<typeof onClick>>[0],
          ) => {
            onClick?.(event);
            if (event.defaultPrevented) return;
            if (performance.now() - handled.current < 500)
              handled.current = Number.NEGATIVE_INFINITY;
            else toggle();
          }}
        >
          {icon}
        </IconButton>
        {voice.region}
      </span>
    );
  },
);

export interface VoiceInputBarOwnProps {
  /**
   * What takes the focus when the bar goes while it had it. Default: the text in the bar, that of the
   * form it stands in, or else the VoiceInputButton.
   */
  finalFocus?: RefObject<HTMLElement | null> | undefined;
  /**
   * The text of the prompt. The bar lies over it while it listens, at the same height, and the text
   * keeps its words and its caret. Without it the bar is a row that is there only while it listens.
   */
  children?: ReactNode | undefined;
}

export type VoiceInputBarProps = VoiceInputBarOwnProps &
  Omit<PartProps<"div">, keyof VoiceInputBarOwnProps>;

/** The time, in an element of its own: it renders each second. */
function Time() {
  const { startedAt, pausedAt, state, silent } = useVoice("VoiceInputBar");
  const time = useElapsed(startedAt, { endedAt: pausedAt, running: state === "recording" });
  // What to do about the silence needs the room more.
  if (time === null || silent || !isLive(state)) return null;
  return (
    <span
      data-slot="voice-input-time"
      className="shrink-0 px-1 text-muted-foreground text-sm tabular-nums"
    >
      {formatClock(time / 1000)}
    </span>
  );
}

/** What it hears: the words, or else the picture of the voice, or else a sentence. */
function Heard() {
  const { state, transcript, interim, silent, armed, hasStream, meter, labels } =
    useVoice("VoiceInputBar");
  const live = isLive(state);
  const sentence = armed
    ? labels.release
    : silent
      ? labels.silent
      : state === "asking"
        ? labels.asking
        : state === "transcribing" && !transcript && !interim
          ? labels.transcribing
          : live && !hasStream && !transcript && !interim
            ? state === "paused"
              ? labels.paused
              : labels.listening
            : undefined;

  if (sentence)
    return (
      <span
        data-slot="voice-input-sentence"
        className={cn(
          "line-clamp-3 min-w-0 flex-1 text-sm leading-tight",
          armed ? "font-medium text-destructive" : "text-muted-foreground",
          // Where the microphone is allowed already, the question is over before anybody can read it.
          state === "asking" && "transition-opacity delay-500 duration-150 starting:opacity-0",
        )}
      >
        {sentence}
      </span>
    );
  if (transcript || interim)
    return (
      // The end of a long text is what was just said, so the beginning is what is cut off.
      <span
        data-slot="voice-input-words"
        // By the direction of the words, not of the page: their end is what has to stay.
        dir="auto"
        // They fade out where they are cut off. A short text begins after the faded edge.
        className="flex min-w-0 flex-1 justify-end overflow-hidden whitespace-nowrap ps-3 text-sm ltr:mask-[linear-gradient(to_right,transparent,black_0.75rem)] rtl:mask-[linear-gradient(to_left,transparent,black_0.75rem)]"
      >
        <span data-slot="voice-input-line" className="me-auto shrink-0">
          {transcript}
          {transcript && interim && " "}
          {interim && (
            <span data-slot="voice-input-interim" className="text-muted-foreground">
              {interim}
            </span>
          )}
        </span>
      </span>
    );
  return (
    <LiveWaveform
      data-slot="voice-input-wave"
      size="sm"
      level={meter.get}
      active={state === "recording"}
      className={cn("min-w-0 flex-1", state === "paused" && "opacity-60")}
    />
  );
}

/**
 * Shows that somebody is heard, in the place of the prompt's text: the voice or the words, the time, and
 * how to end it. When something goes wrong it says what, and the text can be used.
 */
export const VoiceInputBar = forwardRef<HTMLElement, VoiceInputBarProps>(function VoiceInputBar(
  { finalFocus, children, ...props },
  forwardedRef: ForwardedRef<HTMLElement>,
) {
  const { state, problem, labels, cancel, stop, rest, button } = useVoice("VoiceInputBar");
  const root = useRef<HTMLElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const done = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
  const covered = state !== "idle" && state !== "error";
  const live = isLive(state);
  const overText = children != null && children !== false;

  useFocusHandover(root, state, () =>
    covered
      ? done.current
      : (finalFocus?.current ??
        text.current?.querySelector<HTMLElement>("textarea, input, [contenteditable]") ??
        root.current?.closest("form")?.querySelector("textarea") ??
        button.current),
  );
  // What can't be seen loses the focus, and the keyboard would begin again at the top of the page.
  useIsomorphicLayoutEffect(() => {
    if (!covered || !text.current) return;
    const { activeElement } = text.current.ownerDocument;
    if (activeElement !== null && text.current.contains(activeElement)) done.current?.focus();
  }, [covered]);

  const controls = (
    <>
      {cancel && (
        <IconButton size="sm" label={labels.cancel} onClick={cancel}>
          <XIcon aria-hidden="true" />
        </IconButton>
      )}
      <Heard />
      <Time />
      {rest && live && (
        <IconButton
          size="sm"
          label={state === "paused" ? labels.resume : labels.pause}
          onClick={rest}
        >
          {state === "paused" ? <PlayIcon aria-hidden="true" /> : <PauseIcon aria-hidden="true" />}
        </IconButton>
      )}
      <IconButton
        ref={done}
        size="sm"
        variant="secondary"
        label={labels.done}
        // It is there from the beginning, so that nothing moves and the focus has a place.
        disabled={!live}
        focusableWhenDisabled
        onClick={stop}
      >
        <CheckIcon aria-hidden="true" />
      </IconButton>
    </>
  );

  return usePart("div", "voice-input-bar", "relative min-w-0 empty:hidden", props, ref, {
    // On its way down, or the tooltip of a button would keep the key to itself.
    onKeyDownCapture: (event: KeyboardEvent<HTMLElement>) => {
      if (event.key !== "Escape" || !covered || !cancel) return;
      event.preventDefault();
      event.stopPropagation();
      cancel();
    },
    children: (
      <>
        {(overText || covered) && (
          // Both in one cell: as high as the text, and higher only where a sentence needs more lines.
          <div data-slot="voice-input-place" className="grid grid-cols-[minmax(0,1fr)]">
            {overText && (
              <div
                ref={text}
                data-slot="voice-input-text"
                className={cn("col-start-1 row-start-1 min-w-0", covered && "invisible")}
              >
                {children}
              </div>
            )}
            {covered && (
              // biome-ignore lint/a11y/useSemanticElements: a fieldset brings a line and a least width.
              <div
                role="group"
                aria-label={labels.bar}
                data-slot="voice-input-controls"
                className={cn(
                  "col-start-1 row-start-1 flex min-w-0 items-center gap-1 px-2",
                  !overText && "min-h-12",
                )}
              >
                {controls}
              </div>
            )}
          </div>
        )}
        {problem && (
          <div data-slot="voice-input-problem" className="flex items-center gap-2 ps-3 pe-2">
            <InlineMessage tone="error" className="min-w-0 flex-1">
              {problem}
            </InlineMessage>
            {cancel && (
              <IconButton size="sm" label={labels.dismiss} onClick={cancel}>
                <XIcon aria-hidden="true" />
              </IconButton>
            )}
          </div>
        )}
      </>
    ),
  });
});
