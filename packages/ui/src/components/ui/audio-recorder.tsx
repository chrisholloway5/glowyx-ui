"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { CheckIcon, MicIcon, MicOffIcon, PauseIcon, SquareIcon, Trash2Icon } from "lucide-react";
import { forwardRef, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useElapsed } from "../../hooks/use-elapsed.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useLeaveGuard } from "../../hooks/use-leave-guard.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useObjectUrl } from "../../hooks/use-object-url.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  type UseVoiceRecorderReturn,
  useVoiceRecorder,
  type VoiceRecorderError,
} from "../../hooks/use-voice-recorder.js";
import { audioPeaks } from "../../lib/audio-peaks.js";
import { formatClock, spokenTime } from "../../lib/media-time.js";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog.js";
import { AudioPlayer, type AudioPlayerLabels } from "./audio-player.js";
import { Button } from "./button.js";
import { FormValue, type FormValueField } from "./form-value.js";
import { IconButton } from "./icon-button.js";
import { Spinner } from "./spinner.js";
import { LiveWaveform } from "./waveform.js";

/** Every word the recorder writes or says. Lengths come in words, such as "12 seconds". */
export interface AudioRecorderLabels {
  /** The name of the whole, outside of a Field. Default "Audio recorder". */
  recorder: string;
  /** Default "Ready to record". */
  ready: string;
  /** What will happen after the press. `limit` is `null` when there is none. */
  intro: (limit: string | null) => string;
  /** Default "Record". */
  record: string;
  /** While the browser asks. */
  asking: string;
  allow: string;
  /** Takes the question back. Default "Cancel". */
  cancel: string;
  /** Beside the red dot. Default "Recording". */
  recording: string;
  /** Default "Paused". */
  paused: string;
  /** The last ten seconds, from a clock such as "0:07", and in words when it is said. */
  left: (time: string) => string;
  /** Default "Stop", "Pause", "Continue" and "Delete". */
  stop: string;
  pause: string;
  resume: string;
  discard: string;
  /** Said at the end, and shown without `playback`. The length is `null` for a file from elsewhere. */
  recorded: (length: string | null) => string;
  /** What the player calls the recording. Default "Your recording". */
  file: string;
  /** Default "Deleted". */
  discarded: string;
  /** The question before more than ten seconds are thrown away. */
  question: string;
  consequence: (length: string | null) => string;
  /** Its two answers. Default "Delete" and "Keep it". */
  confirm: string;
  keep: string;
  /** Why it doesn't record, and what to do about it. */
  denied: string;
  noDevice: string;
  inUse: string;
  /** A page without HTTPS, where no browser gives the microphone. */
  insecure: string;
  unsupported: string;
  failed: string;
  /** The words of the player. */
  player: Partial<AudioPlayerLabels>;
}

const english: AudioRecorderLabels = {
  recorder: "Audio recorder",
  ready: "Ready to record",
  intro: (limit) => `${limit ? `Up to ${limit}. ` : ""}Your browser may ask for the microphone.`,
  record: "Record",
  asking: "Waiting for the microphone",
  allow: "Allow it in your browser’s question.",
  cancel: "Cancel",
  recording: "Recording",
  paused: "Paused",
  left: (time) => `${time} left`,
  stop: "Stop",
  pause: "Pause",
  resume: "Continue",
  discard: "Delete",
  recorded: (length) => (length ? `Recorded, ${length}` : "Recorded"),
  file: "Your recording",
  discarded: "Deleted",
  question: "Delete this recording?",
  consequence: (length) =>
    `${length ? `It is ${length} long. ` : ""}Once it is deleted, it can’t be brought back.`,
  confirm: "Delete",
  keep: "Keep it",
  denied:
    "This page may not use the microphone. Allow it in your browser’s settings for this site, then try again.",
  noDevice: "No microphone was found. Connect one, then try again.",
  inUse: "Another app is using the microphone. Close it, then try again.",
  insecure: "The microphone works only on a secure page. Open the address that begins with https.",
  unsupported: "This browser can’t record. Update it, or use another one.",
  failed: "The recording didn’t work. Try again.",
  player: {},
};

const errorLabels = {
  denied: "denied",
  "no-device": "noDevice",
  "in-use": "inUse",
  unsupported: "unsupported",
  failed: "failed",
} as const satisfies Record<VoiceRecorderError, keyof AudioRecorderLabels>;

/** The endings that differ from the name of the type. */
const endings: Record<string, string> = { mp4: "m4a", mpeg: "mp3", "x-wav": "wav" };

/** A file under a name that says what it is. Safari makes MP4 where the others make WebM. */
function fileOf(sound: Blob, name: string): File {
  const type = sound.type.split(";")[0]?.trim() ?? "";
  const kind = type.split("/")[1];
  return new File([sound], kind ? `${name}.${endings[kind] ?? kind}` : name, { type });
}

/** More than this, in seconds, isn't thrown away without a question. */
const DEAR = 10;
/** So many seconds before the limit the time runs backwards. */
const COUNTDOWN = 10;
/** Above this the sound isn't decoded for its waveform: an hour of it would take the memory of a phone. */
const LARGE = 10_000_000;

export interface AudioRecorderOwnProps {
  /** The recording. `null` for none. */
  value?: File | null | undefined;
  /** Default `null`. */
  defaultValue?: File | null | undefined;
  /**
   * Called with the recording once it has ended, and with `null` when it is deleted. `duration` is its
   * length in seconds without the pauses: the file itself often doesn't know it.
   */
  onValueChange?:
    | ((recording: File | null, details: { duration: number | null }) => void)
    | undefined;
  /** Called when it can't record, with the reason. The component says it as well. */
  onError?: ((error: VoiceRecorderError) => void) | undefined;
  /** Seconds, pauses not counted, after which it stops and keeps what there is. Default `300`. */
  maxDuration?: number | undefined;
  /** Which microphone, by its id from `enumerateDevices`. Default: the one the browser takes. */
  deviceId?: string | undefined;
  /** The name of the file without its ending, which follows from its type. Default `"recording"`. */
  fileName?: string | undefined;
  /** One line, or a card with a large button. Default `"bar"`. */
  layout?: "bar" | "card" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Whether there is a button that pauses. Default `true`. */
  pausable?: boolean | undefined;
  /** Whether people can listen to what they recorded. Default `true`. */
  playback?: boolean | undefined;
  /**
   * Your own `useVoiceRecorder`, to read the sound while it is recorded or to steer it from outside. Its
   * options are yours then: set `value` in its `onComplete`, and give both the same limit.
   */
  recorder?: UseVoiceRecorderReturn | undefined;
  /** Sends the recording as a file under this name. */
  name?: string | undefined;
  /** Default `false`. */
  required?: boolean | undefined;
  /** Stops a recording that goes on, and keeps it. Default `false`. */
  disabled?: boolean | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** The language of the lengths. Default: the reader's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<AudioRecorderLabels> | undefined;
}

export type AudioRecorderProps = AudioRecorderOwnProps &
  Omit<PartProps<"div">, "children" | keyof AudioRecorderOwnProps>;

/** The input right after the root, from FormValue, and the one behind it that a name adds. */
function inputsOf(root: Element | null) {
  const checked = root?.nextElementSibling as HTMLInputElement | null | undefined;
  const sent = checked?.nextElementSibling;
  return {
    form: checked?.form,
    name: sent?.matches("input[type=hidden]") ? (sent as HTMLInputElement).name : undefined,
  };
}

/** The recording's loudness for its waveform. Without it the player draws a plain line. */
function usePeaks(file: File | null) {
  const [made, setMade] = useState<{ file: File; peaks: number[] } | null>(null);
  useEffect(() => {
    if (!file || file.size > LARGE) return;
    let gone = false;
    audioPeaks(file, 96).then(
      (peaks) => {
        if (!gone) setMade({ file, peaks });
      },
      () => {},
    );
    return () => {
      gone = true;
    };
  }, [file]);
  return made && made.file === file ? made.peaks : undefined;
}

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

type View = "idle" | "live" | "recorded" | "error";

type RecorderRootProps = PartProps<"div"> & {
  view: View;
  layout: "bar" | "card";
  field: FormValueField;
  /** Ends the recording and keeps it. */
  stop: () => void;
};

/** The element around it all. Whether it is disabled is known only inside of its Field. */
const RecorderRoot = forwardRef<HTMLElement, RecorderRootProps>(function RecorderRoot(
  { view, layout, field, stop, ...props },
  ref,
) {
  const { disabled, invalid, onFocus, onBlur } = field;
  useEffect(() => {
    if (disabled) stop();
  }, [disabled, stop]);
  return usePart(
    "div",
    "audio-recorder",
    cn(
      "@container/recorder relative isolate w-full min-w-0 text-foreground data-invalid:ring-1 data-invalid:ring-destructive forced-colors:border forced-colors:data-invalid:border-dashed",
      layout === "bar"
        ? "rounded-(--glowyx-audio-recorder-radius,1.75rem) bg-muted"
        : "rounded-(--glowyx-audio-recorder-radius,--theme(--radius-xl)) border border-border bg-card text-card-foreground data-invalid:border-destructive",
    ),
    props,
    ref,
    {
      role: "group",
      id: field.id,
      "aria-labelledby": props["aria-label"] ? undefined : field["aria-labelledby"],
      "aria-describedby": field["aria-describedby"],
      "data-view": view,
      "data-layout": layout,
      "data-disabled": disabled ? "" : undefined,
      "data-invalid": invalid ? "" : undefined,
      onFocus,
      onBlur,
    },
  );
});

const cardButton = { sm: "size-12", md: "size-14", lg: "size-16" } as const;
const cardPadding = {
  sm: "p-(--glowyx-audio-recorder-pad,--spacing(4))",
  md: "p-(--glowyx-audio-recorder-pad,--spacing(5))",
  lg: "p-(--glowyx-audio-recorder-pad,--spacing(6))",
} as const;
const cardStage = {
  sm: "min-h-(--glowyx-audio-recorder-height,--spacing(24))",
  md: "min-h-(--glowyx-audio-recorder-height,--spacing(28))",
  lg: "min-h-(--glowyx-audio-recorder-height,--spacing(36))",
} as const;
const cardTime = { sm: "text-2xl", md: "text-3xl", lg: "text-4xl" } as const;

/**
 * Records a voice note, plays it back and hands over the file. The microphone is asked for when somebody
 * presses the button, and is off as soon as the recording has ended. In a form it is sent as a file.
 */
export const AudioRecorder = forwardRef<HTMLElement, AudioRecorderProps>(function AudioRecorder(
  {
    value: valueProp,
    defaultValue = null,
    onValueChange,
    onError,
    maxDuration = 300,
    deviceId,
    fileName = "recording",
    layout = "bar",
    size = "md",
    pausable = true,
    playback = true,
    recorder: recorderProp,
    name,
    required,
    disabled: disabledProp,
    form,
    locale: localeProp,
    labels: ownLabels,
    ...props
  },
  forwardedRef,
) {
  const labels = { ...english, ...ownLabels };
  const locale = useFormatLocale(localeProp);
  const inWords = (seconds: number) => spokenTime(seconds, locale);
  const textId = useId();
  const root = useRef<HTMLElement>(null);
  const record = useRef<HTMLElement>(null);
  const bin = useRef<HTMLElement>(null);
  const done = useRef<HTMLParagraphElement>(null);
  /** Where one goes on from here. It is another element in each view. */
  const [main] = useState(() => ({
    get current(): HTMLElement | null {
      const play = root.current?.querySelector<HTMLElement>("[data-slot=audio-player-play]");
      return record.current ?? play ?? done.current;
    },
  }));
  const merged = useMergedRefs<HTMLElement>(forwardedRef, root);
  const { key, ref } = useFormReset<HTMLElement>(merged);
  const [value, setOwnValue] = useResetValue(key, valueProp, defaultValue);
  /** How long the last one was, in seconds: a file from a browser often doesn't know. */
  const [made, setMade] = useState<{ file: File; duration: number } | null>(null);
  const setValue = (next: File | null, duration: number | null) => {
    setOwnValue(next);
    onValueChange?.(next, { duration });
  };

  const { announce, region } = useAnnounce({ delay: 100 });
  const own = useVoiceRecorder({
    deviceId,
    maxDuration: maxDuration * 1000,
    onComplete: (sound, details) => {
      const file = fileOf(sound, fileName);
      const duration = details.duration / 1000;
      setMade({ file, duration });
      setValue(file, duration);
      announce(labels.recorded(inWords(duration)));
    },
  });
  const { state, error, stream, startedAt, pausedAt, start, pause, resume, stop, cancel } =
    recorderProp ?? own;

  const isLive = state === "recording" || state === "paused";
  const isAsking = state === "asking";
  const view: View = isLive ? "live" : value ? "recorded" : error ? "error" : "idle";
  const elapsed = (useElapsed(startedAt, { endedAt: pausedAt }) ?? 0) / 1000;
  const duration = value && made?.file === value ? made.duration : null;
  const limit = Number.isFinite(maxDuration) && maxDuration > 0 ? maxDuration : null;
  const left = limit === null ? null : Math.max(0, Math.round(limit - Math.floor(elapsed)));
  const isLast = isLive && left !== null && left <= COUNTDOWN;

  // Closing the tab now would lose what was said.
  useLeaveGuard(isLive, { links: false });

  // A reset of the form around it, not the first render, and not another recorder.
  const cancelReset = useStableCallback(cancel);
  useEffect(() => {
    if (key > 0) cancelReset();
  }, [key, cancelReset]);

  // A dialog or a tab that keeps what is in it only hides it. Nobody is recorded without seeing it.
  const stopHidden = useStableCallback(() => {
    if ((isLive || isAsking) && root.current?.getClientRects().length === 0) stop();
  });
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(stopHidden);
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [stopHidden]);

  // The focus goes on with the work. By hand after a press, as Safari gives no button the focus then.
  const moves = useRef(false);
  useFocusHandover(root, view, () => main.current);
  useIsomorphicLayoutEffect(() => {
    if (moves.current) main.current?.focus();
    moves.current = false;
  }, [view]);

  const problem = error
    ? // The hook gives both the same name, but one of them the person can mend.
      error === "unsupported" && globalThis.isSecureContext === false
      ? labels.insecure
      : labels[errorLabels[error]]
    : null;
  // The words may be new functions and texts at each render, and only the state is news.
  const say = useStableCallback((what: "state" | "last" | "error") => {
    if (what === "error") announce(problem ?? "");
    else if (what === "last") announce(labels.left(inWords(left ?? 0)));
    else announce(state === "paused" ? labels.paused : labels.recording);
  });
  const tell = useStableCallback(onError);
  useEffect(() => {
    if (state === "recording" || state === "paused") say("state");
  }, [state, say]);
  useEffect(() => {
    // With a limit of a few seconds it would only talk into the recording.
    if (isLast && limit !== null && limit > COUNTDOWN + 2) say("last");
  }, [isLast, limit, say]);
  useEffect(() => {
    if (!error) return;
    say("error");
    tell(error);
  }, [error, say, tell]);

  const [isAsked, setAsked] = useState(false);
  /** Whether it was recording when the question came. */
  const goesOn = useRef(false);
  const confirmed = useRef(false);
  const discard = () => {
    // Also ends an error from halfway, which would come to light now.
    cancel();
    if (value) setValue(null, null);
    announce(labels.discarded);
  };
  const length = view === "recorded" ? duration : elapsed;
  const onDiscard = () => {
    if (length !== null && length <= DEAR) {
      moves.current = true;
      discard();
      return;
    }
    confirmed.current = false;
    goesOn.current = state === "recording";
    pause();
    setAsked(true);
  };
  const onAnswer = (deletes: boolean) => {
    setAsked(false);
    confirmed.current = deletes;
    if (deletes) discard();
    else if (goesOn.current) resume();
    goesOn.current = false;
  };
  const onStop = () => {
    moves.current = true;
    stop();
  };

  const onFormData = useStableCallback((event: Event) => {
    const { form, name } = inputsOf(root.current);
    if (!value || !name || form !== event.target) return;
    // An input that a script fills can't hold a file in every browser. So the file takes the place of
    // its name while the form is read.
    const { formData } = event as FormDataEvent;
    const all = formData.getAll(name);
    const at = all.indexOf(value.name);
    formData.delete(name);
    all.forEach((each, i) => {
      if (i === at) formData.append(name, value);
      else formData.append(name, each as string);
    });
  });
  useEffect(() => {
    const tree = root.current?.getRootNode() ?? document;
    tree.addEventListener("formdata", onFormData, true);
    return () => tree.removeEventListener("formdata", onFormData, true);
  }, [onFormData]);

  const plays = view === "recorded" && playback;
  const url = useObjectUrl(plays ? value : null);
  const peaks = usePeaks(plays ? value : null);
  const isCard = layout === "card";

  const draw = (field: FormValueField) => {
    const { disabled } = field;
    const side = isCard && size === "lg" ? "lg" : size === "sm" ? "sm" : "md";
    const sideClass = isCard ? undefined : "@max-sm/recorder:size-8";
    const binButton = (
      <IconButton
        ref={bin}
        size={side}
        label={labels.discard}
        disabled={disabled}
        onClick={onDiscard}
        data-slot="audio-recorder-discard"
        className={plays ? undefined : sideClass}
      >
        <Trash2Icon />
      </IconButton>
    );
    const pauseButton = pausable ? (
      <IconButton
        size={side}
        label={state === "paused" ? labels.resume : labels.pause}
        disabled={disabled}
        onClick={state === "paused" ? resume : pause}
        data-slot="audio-recorder-pause"
        className={sideClass}
      >
        {state === "paused" ? <MicIcon /> : <PauseIcon className="glowyx fill-current" />}
      </IconButton>
    ) : null;
    // One element from the first press to the last, so the focus stays on it.
    const button = (
      <IconButton
        ref={record}
        size={size}
        variant={isLive ? "destructive" : "default"}
        label={isLive ? labels.stop : isAsking ? labels.cancel : labels.record}
        aria-describedby={isLive ? undefined : textId}
        disabled={disabled}
        onClick={isLive ? onStop : isAsking ? cancel : start}
        data-slot="audio-recorder-button"
        className={cn(
          "shrink-0",
          isCard && [cardButton[size], "[&_svg:not([class*='size-'])]:size-6"],
        )}
      >
        {isLive ? (
          <SquareIcon className="glowyx fill-current" />
        ) : isAsking ? (
          <Spinner aria-hidden="true" />
        ) : (
          <MicIcon />
        )}
      </IconButton>
    );

    const text = cn("wrap-break-word", isCard && "text-balance");
    const message: ReactNode =
      view === "error" ? (
        <p
          id={textId}
          data-slot="audio-recorder-error"
          className={cn(
            "flex gap-2 text-sm leading-snug",
            isCard ? "max-w-sm flex-col items-center text-center" : "items-center py-0.5",
          )}
        >
          <MicOffIcon aria-hidden="true" className="glowyx size-4 shrink-0 text-destructive" />
          <span data-slot="audio-recorder-text" className={cn("min-w-0", text)}>
            {problem}
          </span>
        </p>
      ) : view === "recorded" ? (
        <p
          ref={done}
          tabIndex={-1}
          data-slot="audio-recorder-done"
          className={cn(
            "flex items-center gap-2 rounded-sm font-medium text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
            text,
          )}
        >
          <CheckIcon aria-hidden="true" className="glowyx size-4 shrink-0" />
          {labels.recorded(duration === null ? null : inWords(duration))}
        </p>
      ) : (
        <div
          id={textId}
          data-slot="audio-recorder-message"
          className={cn("leading-snug", isCard && "max-w-xs text-center")}
        >
          <p data-slot="audio-recorder-title" className={cn("font-medium text-sm", text)}>
            {isAsking ? labels.asking : labels.ready}
          </p>
          <p
            data-slot="audio-recorder-hint"
            className={cn("text-muted-foreground", isCard ? "mt-1 text-sm" : "text-xs", text)}
            suppressHydrationWarning
          >
            {isAsking ? labels.allow : labels.intro(limit === null ? null : inWords(limit))}
          </p>
        </div>
      );

    const status = (
      <span
        data-slot="audio-recorder-status"
        className={cn(
          "flex min-w-0 items-center font-medium",
          isCard ? "gap-2 text-sm" : "gap-1.5 text-xs",
        )}
      >
        <span
          aria-hidden="true"
          data-slot="audio-recorder-dot"
          className={cn(
            "size-2 shrink-0 rounded-full border-2 border-destructive forced-color-adjust-none",
            state === "recording" && "bg-destructive motion-safe:animate-pulse",
          )}
        />
        <span data-slot="audio-recorder-word" className="truncate">
          {state === "paused" ? labels.paused : labels.recording}
        </span>
      </span>
    );
    const time = (
      <span
        role="timer"
        aria-label={isLast ? labels.left(inWords(left)) : inWords(elapsed)}
        data-slot="audio-recorder-time"
        data-last={isLast ? "" : undefined}
        className={cn(
          "whitespace-nowrap tabular-nums data-last:font-medium data-last:text-destructive",
          isCard ? cardTime[size] : "text-sm @max-sm/recorder:text-xs",
        )}
        suppressHydrationWarning
      >
        {isLast ? labels.left(formatClock(left)) : formatClock(elapsed)}
      </span>
    );
    const wave = (className: string) => (
      <LiveWaveform
        stream={stream}
        active={state === "recording"}
        className={cn(state === "paused" ? "text-muted-foreground" : "text-destructive", className)}
      />
    );

    let parts: ReactNode;
    if (plays) {
      parts = (
        // A Field of its own: to the one around the recorder the player's slider would be an answer too, and
        // be sent under the same name.
        <BaseField.Root render={contentsOnly}>
          <AudioPlayer
            label={labels.file}
            labels={labels.player}
            layout={isCard ? "card" : "bubble"}
            seek="waveform"
            size={size}
            src={url}
            duration={duration ?? undefined}
            peaks={peaks}
            speeds={isCard ? undefined : []}
            locale={localeProp}
            className="w-full border-0 bg-transparent shadow-none"
          >
            {binButton}
          </AudioPlayer>
        </BaseField.Root>
      );
    } else if (isCard) {
      parts = (
        <div
          data-slot="audio-recorder-card"
          className={cn("flex flex-col gap-4", cardPadding[size])}
        >
          <div
            data-slot="audio-recorder-stage"
            className={cn("flex flex-col items-center justify-center gap-2", cardStage[size])}
          >
            {view === "live" ? (
              <>
                {status}
                {time}
                {wave(size === "sm" ? "h-8" : "h-10")}
              </>
            ) : (
              message
            )}
          </div>
          <div
            data-slot="audio-recorder-buttons"
            className="grid grid-cols-[1fr_auto_1fr] items-center gap-3"
          >
            <span data-slot="audio-recorder-side" className="flex justify-end">
              {view === "live" ? binButton : null}
            </span>
            {view === "recorded" ? binButton : button}
            <span data-slot="audio-recorder-side" className="flex justify-start">
              {view === "live" ? pauseButton : null}
            </span>
          </div>
        </div>
      );
    } else {
      parts = (
        <div
          data-slot="audio-recorder-bar"
          className={cn(
            "flex items-center gap-1 @max-sm/recorder:gap-0.5",
            size === "sm" ? "p-1.5" : "p-2",
          )}
        >
          {view === "recorded" ? null : button}
          <div
            data-slot="audio-recorder-middle"
            className={cn(
              "min-w-0 flex-1 px-2",
              // In little room the waveform goes below, and the word gives way to the time.
              view === "live" &&
                "flex items-center gap-x-3 @max-sm/recorder:grid @max-sm/recorder:grid-cols-[minmax(0,1fr)_auto] @max-sm/recorder:gap-x-1.5 @max-sm/recorder:px-1.5",
            )}
          >
            {view === "live" ? (
              <>
                {status}
                {wave(
                  "h-6 w-auto flex-1 @max-sm/recorder:order-last @max-sm/recorder:col-span-2 @max-sm/recorder:h-4",
                )}
                {time}
              </>
            ) : (
              message
            )}
          </div>
          {view === "live" ? pauseButton : null}
          {view === "live" || view === "recorded" ? binButton : null}
        </div>
      );
    }

    return (
      <RecorderRoot
        aria-label={field["aria-labelledby"] ? undefined : labels.recorder}
        {...props}
        ref={ref}
        view={view}
        layout={layout}
        field={field}
        stop={stop}
      >
        {parts}
        <AlertDialog
          open={isAsked}
          onOpenChange={(open) => {
            if (!open) onAnswer(false);
          }}
        >
          <AlertDialogContent
            size="sm"
            finalFocus={() => (confirmed.current ? main.current : bin.current)}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>{labels.question}</AlertDialogTitle>
              <AlertDialogDescription>
                {labels.consequence(length === null ? null : inWords(length))}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogClose render={<Button variant="outline" />}>
                {labels.keep}
              </AlertDialogClose>
              <Button variant="destructive" onClick={() => onAnswer(true)}>
                {labels.confirm}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {region}
      </RecorderRoot>
    );
  };

  return (
    <FormValue
      value={value?.name ?? null}
      name={name}
      required={required}
      disabled={disabledProp}
      form={form}
      focusRef={main}
    >
      {draw}
    </FormValue>
  );
});
