"use client";

import { cn } from "cn";
import {
  CircleAlertIcon,
  LoaderCircleIcon,
  RotateCcwIcon,
  RotateCwIcon,
  SkipBackIcon,
  SkipForwardIcon,
} from "lucide-react";
import {
  type CSSProperties,
  forwardRef,
  type ReactNode,
  type Ref,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useImageColors } from "../../hooks/use-image-colors.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import {
  createMediaStore,
  type MediaState,
  type MediaStore,
  useMediaState,
  useMediaTime,
} from "../../hooks/use-media-state.js";
import { PlayPauseIcon } from "../icons/play-pause-icon.js";
import { Image } from "./image.js";
import {
  MediaButton,
  MediaControls,
  MediaElement,
  MediaPlayer,
  type MediaPlayerLabels,
  type MediaPlayerProps,
  MediaSeek,
  MediaSeekBy,
  type MediaSource,
  MediaTime,
  MediaVolume,
  useMediaPlayer,
} from "./media-player.js";
import { MediaDownload, MediaSpeed } from "./media-player-options.js";
import { Waveform } from "./waveform.js";

type Layout = "row" | "card" | "bubble" | "bar";
type Size = "sm" | "md" | "lg";

/** Every word it writes. The four names of the play button get the title, so that ten players in a list differ. */
export interface AudioPlayerLabels
  extends Omit<MediaPlayerLabels, "play" | "pause" | "replay" | "retry"> {
  play: (label: string) => string;
  pause: (label: string) => string;
  /** The play button at the end. */
  replay: (label: string) => string;
  /** The play button after an error. */
  retry: (label: string) => string;
  previous: string;
  next: string;
  /** The button of the speed, which is written already as "1.5×". */
  speed: (speed: string) => string;
  download: string;
}

/** The media player's own words are its defaults, so only those that differ stand here. */
const defaultLabels = {
  play: (label: string) => `Play, ${label}`,
  pause: (label: string) => `Pause, ${label}`,
  replay: (label: string) => `Play again, ${label}`,
  retry: (label: string) => `Try again, ${label}`,
  previous: "Previous",
  next: "Next",
  speed: (speed: string) => `Speed ${speed}`,
  download: "Download",
  // They stand where the seek bar was, so they are shorter than a video's.
  error: (kind) =>
    ({
      network: "The connection was lost.",
      decode: "The file is damaged.",
      unsupported: "This can’t be played here.",
      aborted: "Loading was stopped.",
    })[kind],
} satisfies Partial<AudioPlayerLabels>;

export interface AudioPlayerOwnProps {
  /** What is played, such as "Morning Walk". It is the title, and names the player. */
  label: string;
  /** The address of the file. Another one goes on playing if the last one did. */
  src?: string | undefined;
  /** The same recording in several formats: the browser takes the first it can play. */
  sources?: readonly MediaSource[] | undefined;
  /** Who it is by, or which show it is from. */
  subtitle?: string | undefined;
  /** The picture beside the title. A bubble has none. */
  cover?: { src: string; alt: string } | undefined;
  /** Whether the player takes a wash of the cover's colour. Default `false`. */
  tint?: boolean | undefined;
  /**
   * A row for a list, a card with a large cover, a bubble for a chat, or a bar over the whole width at
   * the foot of an app. Default `"row"`.
   */
  layout?: Layout | undefined;
  /**
   * What one seeks with: a thin bar, or a drawing of how loud it is. Default `"bar"`, and `"waveform"`
   * in a bubble.
   */
  seek?: "bar" | "waveform" | undefined;
  /** For the waveform: numbers from 0 to 1, from `audioPeaks` or your server. */
  peaks?: readonly number[] | null | undefined;
  /**
   * The speeds that a button goes round. With fewer than two there is no button. Default `[1, 1.5, 2]`
   * in a card and a bubble, and none elsewhere.
   */
  speeds?: readonly number[] | undefined;
  /** Adds two buttons that go back and forward by so many seconds. 15 is usual for speech. */
  skip?: number | undefined;
  /** Adds a link that saves the file, under this name if you give one. Default `false`. */
  download?: boolean | string | undefined;
  /** Adds a button to the one before. The system's media keys call it too. */
  onPrevious?: (() => void) | undefined;
  /** Adds a button to the next one. The system's media keys call it too. */
  onNext?: (() => void) | undefined;
  /** Called when it has played to its end. */
  onEnded?: (() => void) | undefined;
  /** What is loaded before somebody presses play. Default `"none"` with a `duration`, else `"metadata"`. */
  preload?: "none" | "metadata" | "auto" | undefined;
  /** The audio element itself. */
  mediaRef?: Ref<HTMLMediaElement> | undefined;
  /** Your words in place of the English ones. */
  labels?: Partial<AudioPlayerLabels> | undefined;
  /** More buttons, at the end of the others. The parts of Media Player work in it. */
  children?: ReactNode | undefined;
}

/** `ref` is the player's box. */
export type AudioPlayerProps = AudioPlayerOwnProps &
  Omit<MediaPlayerProps, keyof AudioPlayerOwnProps | "surface" | "render">;

/**
 * A recording made in a browser often says that it has no end, as a live stream does. This looks for
 * the end once, by going there and back, and nobody sees the way: meanwhile the state stands still.
 * With a length that is known nothing needs to be looked for.
 */
function withLength(store: MediaStore, known: number | undefined): MediaStore {
  let element: HTMLMediaElement | null = null;
  let still: MediaState | null = null;
  let looked: string | null = null;
  let place = 0;
  let plays = false;
  let raw: MediaState | null = null;
  let shown: MediaState | null = null;

  function look() {
    if (!element) return;
    const { duration, currentSrc, seekable, readyState } = element;
    // What can't be sought is a real stream.
    if (duration !== Number.POSITIVE_INFINITY || !readyState || !seekable.length) return;
    if (looked === currentSrc) return;
    looked = currentSrc;
    still = { ...store.getState(), live: false, duration: null };
    place = element.currentTime;
    plays = !element.paused;
    // Or it would tell of an end that nobody heard.
    if (plays) element.pause();
    element.currentTime = Number.MAX_SAFE_INTEGER;
  }

  function onEvent({ type }: Event) {
    // Loaded anew, as after an error, the same file doesn't know its length again.
    if (type === "emptied") looked = null;
    if (!still) {
      if (known === undefined) look();
      return;
    }
    if (type !== "seeked" && type !== "emptied" && type !== "error") return;
    still = null;
    if (!element || type !== "seeked") return;
    element.currentTime = place;
    if (plays) store.actions.play();
  }

  const events = ["durationchange", "loadedmetadata", "seeked", "emptied", "error"];
  return {
    ...store,
    attach(next) {
      for (const type of events) element?.removeEventListener(type, onEvent, true);
      if (still && element) {
        // Halfway there: back, and the next time from the start. In development React does it at once.
        element.currentTime = place;
        looked = null;
      }
      element = next;
      still = null;
      // Before the store's own, which would tell of a live stream first.
      for (const type of events) element?.addEventListener(type, onEvent, true);
      // In a page from a server it may be loaded before React comes.
      if (known === undefined) look();
      store.attach(next);
    },
    getState() {
      const state = still ?? store.getState();
      if (state !== raw || !shown) {
        raw = state;
        shown =
          known !== undefined && state.live ? { ...state, live: false, duration: known } : state;
      }
      return shown;
    },
  };
}

/** Plays on when the address changes, as from one song to the next: the browser stops there. */
function useGoOn(store: MediaStore, source: string | undefined) {
  const last = useRef(source);
  const goesOn = useRef(false);
  // Before the browser has told that it stopped.
  useIsomorphicLayoutEffect(() => {
    const { paused, ended } = store.getState();
    goesOn.current = last.current !== source && source !== undefined && (!paused || ended);
    last.current = source;
  }, [store, source]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another address is the reason to run.
  useEffect(() => {
    if (goesOn.current) store.actions.play();
    goesOn.current = false;
  }, [store, source]);
}

interface Panel {
  label: string;
  subtitle: string | undefined;
  cover: string | undefined;
  skip: number | undefined;
  onPrevious: (() => void) | undefined;
  onNext: (() => void) | undefined;
}

/** Tells the system's media panel what plays, and takes it back at the end if it is still ours. */
function useSystemPanel(
  store: MediaStore,
  { label, subtitle, cover, skip, onPrevious, onNext }: Panel,
) {
  const latest = useRef({ onPrevious, onNext });
  useEffect(() => {
    latest.current = { onPrevious, onNext };
  });
  const [before, after] = [Boolean(onPrevious), Boolean(onNext)];

  useEffect(() => {
    const session = navigator.mediaSession;
    if (!session || typeof MediaMetadata === "undefined") return;
    const { seek, seekBy } = store.actions;
    const handlers: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ["previoustrack", before ? () => latest.current.onPrevious?.() : null],
      ["nexttrack", after ? () => latest.current.onNext?.() : null],
      ["seekbackward", ({ seekOffset }) => seekBy(-(seekOffset ?? skip ?? 10))],
      ["seekforward", ({ seekOffset }) => seekBy(seekOffset ?? skip ?? 10)],
      ["seekto", ({ seekTime }) => seek(seekTime ?? 0)],
    ];
    const attempt = (act: () => void) => {
      try {
        act();
      } catch {
        // Each browser knows some of the actions, and some addresses it doesn't take as a picture.
      }
    };
    let ours: MediaMetadata | null = null;
    let playing = false;
    const follow = () => {
      const { paused, time, duration, rate } = store.getState();
      if (!paused && !playing)
        attempt(() => {
          ours = new MediaMetadata({
            title: label,
            artist: subtitle ?? "",
            artwork: cover ? [{ src: cover }] : [],
          });
          session.metadata = ours;
          for (const [action, handler] of handlers)
            attempt(() => session.setActionHandler(action, handler));
        });
      playing = !paused;
      if (ours && session.metadata === ours && duration)
        attempt(() =>
          session.setPositionState?.({
            duration,
            position: Math.min(time, duration),
            playbackRate: rate,
          }),
        );
    };
    follow();
    const stop = store.subscribe(follow);
    return () => {
      stop();
      if (!ours || session.metadata !== ours) return;
      session.metadata = null;
      attempt(() => session.setPositionState?.());
      for (const [action] of handlers) attempt(() => session.setActionHandler(action, null));
    };
  }, [store, label, subtitle, cover, skip, before, after]);
}

/** One button for all: plays, pauses, plays again, tries again. So the focus stays on it. */
function Play({ filled, large }: { filled: boolean; large?: boolean | undefined }) {
  const { store, labels, size } = useMediaPlayer();
  const { paused, ended, waiting, error } = useMediaState(
    store,
    ({ paused, ended, waiting, error }) => ({ paused, ended, waiting, error }),
  );
  const label = error ? labels.retry : ended ? labels.replay : paused ? labels.play : labels.pause;
  return (
    <MediaButton
      data-slot="audio-player-play"
      variant={filled ? "default" : "ghost"}
      label={label}
      shortcut={error ? undefined : "k"}
      aria-busy={waiting || undefined}
      className={cn(
        "rounded-full",
        !filled && "bg-muted forced-colors:border",
        large && largePlay[size],
      )}
      onClick={error ? store.actions.retry : store.actions.toggle}
    >
      {error ? (
        <RotateCwIcon aria-hidden="true" />
      ) : waiting ? (
        <LoaderCircleIcon
          aria-hidden="true"
          className="glowyx animate-spin motion-reduce:animate-none"
        />
      ) : ended ? (
        <RotateCcwIcon aria-hidden="true" />
      ) : (
        <PlayPauseIcon on={!paused} />
      )}
    </MediaButton>
  );
}

const largePlay = { sm: "size-10", md: "size-12", lg: "size-14" } as const;

const coverSizes = { sm: "size-10", md: "size-12", lg: "size-14" } as const;

const titleSizes = {
  small: { sm: "text-sm", md: "text-sm", lg: "text-base" },
  large: { sm: "text-base", md: "text-lg", lg: "text-xl" },
} as const;

/** The title with what stands below it. */
function Words({
  subtitle,
  wraps = false,
  children,
}: {
  subtitle: string | undefined;
  /** Whether a long title takes more lines instead of being cut. */
  wraps?: boolean | undefined;
  /** Stands at the end of the title's line. */
  children?: ReactNode | undefined;
}) {
  const { store, label, chapters, size } = useMediaPlayer();
  const chapter = useMediaState(
    store,
    // A player that was sent to 10 can say 9.999999.
    ({ time }) =>
      chapters.reduce<(typeof chapters)[number] | undefined>(
        (last, next) =>
          next.start <= time + 0.001 && (!last || next.start >= last.start) ? next : last,
        undefined,
      )?.text,
  );
  const line = wraps ? "wrap-break-word" : "truncate";
  const below = cn("text-muted-foreground", size === "lg" ? "text-sm" : "text-xs", line);
  return (
    <div data-slot="audio-player-words" className="min-w-0">
      <div data-slot="audio-player-heading" className="flex min-w-0 items-baseline gap-2">
        <div
          data-slot="audio-player-title"
          title={wraps ? undefined : label}
          className={cn(
            "min-w-0 flex-1",
            wraps ? "font-semibold" : "font-medium",
            titleSizes[wraps ? "large" : "small"][size],
            line,
          )}
        >
          {label}
        </div>
        {children}
      </div>
      {subtitle && (
        <div
          data-slot="audio-player-subtitle"
          title={wraps ? undefined : subtitle}
          className={below}
        >
          {subtitle}
        </div>
      )}
      {chapters.length > 0 && (
        // Its line is there from the start, so that nothing moves when the first one begins.
        <div data-slot="audio-player-chapter" title={chapter} className={cn(below, "truncate")}>
          {chapter ?? "\u00a0"}
        </div>
      )}
    </div>
  );
}

/** Says why it doesn't play, in the room of what it stands for. The play button tries again. */
function Failure({ className }: { className: string }) {
  const { store, labels } = useMediaPlayer();
  const error = useMediaState(store, (state) => state.error);
  return (
    <div
      role="alert"
      data-slot="audio-player-error"
      className={cn("flex min-w-0 flex-1 items-center gap-1.5 text-xs leading-4", className)}
    >
      <CircleAlertIcon aria-hidden="true" className="glowyx size-4 shrink-0" />
      <span className="wrap-break-word min-w-0" data-slot="audio-player-error-text">
        {error && labels.error(error)}
      </span>
    </div>
  );
}

function Wave({ peaks, className }: Pick<AudioPlayerOwnProps, "peaks"> & { className: string }) {
  const { store, labels, locale, knownDuration } = useMediaPlayer();
  const time = useMediaTime(store, { every: 0 });
  const duration = useMediaState(store, (state) => state.duration);
  return (
    <Waveform
      variant="mirror"
      peaks={peaks}
      value={time}
      duration={duration ?? knownDuration}
      onSeek={store.actions.seek}
      label={labels.seek}
      position={(time, duration) => labels.position(time, duration, undefined)}
      locale={locale}
      className={cn("group-data-native/media:invisible", className)}
    />
  );
}

const waveHeights = {
  row: { sm: "h-6", md: "h-8", lg: "h-10" },
  card: { sm: "h-10", md: "h-12", lg: "h-16" },
  bubble: { sm: "h-6", md: "h-8", lg: "h-10" },
} as const;

/** The seek bar or the waveform, or in the same room why there is nothing to seek. */
function Seek({
  layout,
  wave,
  peaks,
}: Pick<AudioPlayerOwnProps, "peaks"> & { layout: keyof typeof waveHeights; wave: boolean }) {
  const { store, size } = useMediaPlayer();
  const failed = useMediaState(store, (state) => state.error !== null);
  const height = waveHeights[layout][size];
  return (
    <div
      data-slot="audio-player-seek"
      className={cn(
        "flex min-w-0 flex-1 items-center",
        wave ? height : "h-6",
        wave && layout === "row" && "mt-1",
      )}
    >
      {failed ? (
        // Two lines of it are a little higher than the bar, but not the player.
        <Failure className="-my-1" />
      ) : wave ? (
        <Wave peaks={peaks} className={height} />
      ) : (
        <MediaSeek className="min-w-0 px-0" />
      )}
    </div>
  );
}

/** How long it is, and once it plays where it is. */
function ShortTime({ className }: { className: string }) {
  const { store } = useMediaPlayer();
  const fresh = useMediaState(store, ({ paused, time }) => paused && time === 0);
  return <MediaTime show={fresh ? "duration" : "current"} className={className} />;
}

/**
 * The parts inside in the colour of the text around them, for a ground that isn't the theme's. On the
 * controls and not on the player, where the tooltips are.
 */
const inTextColor =
  "[--foreground:currentColor] [--input:color-mix(in_oklab,currentColor_40%,transparent)] [--muted-foreground:color-mix(in_oklab,currentColor_80%,transparent)] [--muted:color-mix(in_oklab,currentColor_16%,transparent)] [--ring:currentColor]";

const layoutClasses = {
  row: "",
  card: "",
  // Its own colours may be replaced by a class: what is inside follows its text.
  bubble:
    "rounded-(--glowyx-audio-player-radius,1.75rem) border-0 bg-muted text-foreground forced-colors:border",
  bar: "rounded-none border-x-0 border-b-0",
} as const;

/** Plays a song, an episode or a voice message, in one of four layouts. */
export const AudioPlayer = forwardRef<HTMLDivElement, AudioPlayerProps>(function AudioPlayer(
  {
    label,
    src,
    sources,
    subtitle,
    cover,
    tint = false,
    layout = "row",
    seek = layout === "bubble" ? "waveform" : "bar",
    peaks,
    speeds = layout === "card" || layout === "bubble" ? [1, 1.5, 2] : [],
    skip,
    download = false,
    onPrevious,
    onNext,
    onEnded,
    duration,
    preload = duration === undefined ? "metadata" : "none",
    group = "audio",
    store: givenStore,
    mediaRef,
    labels: givenLabels,
    children,
    className,
    style,
    ...props
  },
  ref,
) {
  const [ownStore] = useState(createMediaStore);
  const plain = givenStore ?? ownStore;
  const store = useMemo(() => withLength(plain, duration), [plain, duration]);
  const size: Size = props.size ?? "md";
  const file = src ?? sources?.[0]?.src;
  useGoOn(store, file);
  useSystemPanel(store, { label, subtitle, cover: cover?.src, skip, onPrevious, onNext });

  const tinted = tint && cover !== undefined && layout !== "bubble";
  const colors = useImageColors(tinted ? cover.src : undefined);
  // Without its site's leave its colours can't be read. Where that isn't given, a picture that is asked
  // for with it doesn't come at all, so then it is asked for once more without.
  const asks = tinted && colors.status !== "blocked";
  const words = { ...defaultLabels, ...givenLabels };

  const picture = (className: string) =>
    cover && (
      <Image
        key={asks ? "asks" : "plain"}
        src={cover.src}
        alt={cover.alt}
        ratio="square"
        shape="square"
        fallbackSrc={undefined}
        crossOrigin={asks ? "anonymous" : undefined}
        className={cn(
          "shrink-0 rounded-(--glowyx-audio-player-picture-radius,--theme(--radius-md))",
          className,
        )}
      />
    );
  const less = layout === "bar" ? "@max-[40rem]/controls:hidden" : undefined;
  const back = (
    <>
      {onPrevious && (
        <MediaButton label={words.previous} onClick={onPrevious} className={less}>
          <SkipBackIcon aria-hidden="true" className="glowyx rtl:-scale-x-100" />
        </MediaButton>
      )}
      {skip ? <MediaSeekBy seconds={-skip} className={less} /> : null}
    </>
  );
  const forth = (
    <>
      {skip ? <MediaSeekBy seconds={skip} className={less} /> : null}
      {onNext && (
        <MediaButton label={words.next} onClick={onNext} className={less}>
          <SkipForwardIcon aria-hidden="true" className="glowyx rtl:-scale-x-100" />
        </MediaButton>
      )}
    </>
  );
  const speed = <MediaSpeed speeds={speeds} label={words.speed} />;
  const save = download && file && (
    <MediaDownload href={file} download={download} label={words.download} />
  );
  const wave = seek === "waveform";

  let parts: ReactNode;
  if (layout === "row") {
    parts = (
      <>
        {picture(coverSizes[size])}
        <Play filled />
        <div
          data-slot="audio-player-body"
          className="flex min-w-40 flex-1 basis-0 flex-col ps-2 pe-1"
        >
          <Words subtitle={subtitle}>
            {/* In a narrow row the title needs the room of the second time. */}
            <MediaTime className="@max-xs/controls:hidden px-0 text-muted-foreground text-xs" />
            <ShortTime className="@xs/controls:hidden px-0 text-muted-foreground text-xs" />
          </Words>
          <div data-slot="audio-player-line" className="flex">
            <Seek layout="row" wave={wave} peaks={peaks} />
          </div>
        </div>
        <div
          data-slot="audio-player-more"
          className="ms-auto flex flex-wrap items-center empty:hidden"
        >
          {back}
          {forth}
          {speed}
          {save}
          {children}
        </div>
      </>
    );
  } else if (layout === "card") {
    parts = (
      <div
        data-slot="audio-player-body"
        className="flex min-w-0 flex-1 flex-col gap-4 p-1 @md/controls:flex-row @md/controls:items-center @md/controls:gap-5"
      >
        {picture(
          "w-full rounded-(--glowyx-audio-player-picture-radius,--theme(--radius-lg)) @md/controls:w-44",
        )}
        <div data-slot="audio-player-main" className="flex min-w-0 flex-1 flex-col gap-3">
          <Words subtitle={subtitle} wraps />
          <div data-slot="audio-player-line" className="flex flex-col">
            <Seek layout="card" wave={wave} peaks={peaks} />
            <div
              data-slot="audio-player-times"
              className="flex justify-between text-muted-foreground"
            >
              <MediaTime show="current" className="px-0 text-xs" />
              <MediaTime show="duration" className="px-0 text-xs" />
            </div>
          </div>
          {/* The middle stays the middle, whatever stands beside it. */}
          <div
            data-slot="audio-player-buttons"
            className="grid grid-cols-[1fr_auto_1fr] items-center gap-y-2"
          >
            <div
              data-slot="audio-player-transport"
              className="col-start-2 row-start-1 flex items-center justify-center gap-1 @max-xs/controls:col-span-3 @max-xs/controls:col-start-1"
            >
              {back}
              <Play filled large />
              {forth}
            </div>
            <div
              data-slot="audio-player-start"
              className="col-start-1 row-start-1 flex justify-start @max-xs/controls:row-start-2 @max-xs/controls:empty:hidden"
            >
              {speed}
            </div>
            <div
              data-slot="audio-player-more"
              className="col-start-3 row-start-1 flex flex-wrap justify-end @max-xs/controls:row-start-2 @max-xs/controls:empty:hidden"
            >
              {save}
              {children}
            </div>
          </div>
        </div>
      </div>
    );
  } else if (layout === "bubble") {
    parts = (
      <>
        <Play filled={false} />
        <div data-slot="audio-player-line" className="flex min-w-16 flex-1 ps-2">
          <Seek layout="bubble" wave={wave} peaks={peaks} />
        </div>
        <ShortTime className="min-w-[4ch] justify-end" />
        {speed}
        {save}
        {children}
      </>
    );
  } else {
    parts = (
      <BarParts
        picture={picture(coverSizes[size])}
        subtitle={subtitle}
        transport={
          <>
            {back}
            <Play filled />
            {forth}
          </>
        }
        more={
          <>
            <MediaTime className="text-muted-foreground" />
            {speed}
            <MediaVolume />
            {save}
            {children}
          </>
        }
      />
    );
  }

  return (
    <MediaPlayer
      ref={ref}
      data-layout={layout}
      // Of a bar a page has one, and people look for it; ten rows would be ten landmarks.
      {...(layout === "bar" && { role: "region" })}
      {...props}
      label={label}
      surface="card"
      group={group}
      store={store}
      duration={duration}
      labels={{
        ...words,
        play: words.play(label),
        pause: words.pause(label),
        replay: words.replay(label),
        retry: words.retry(label),
      }}
      className={cn(
        layoutClasses[layout],
        tinted &&
          "border-(--glowyx-image-ink)/15 bg-(--glowyx-image-surface) text-(--glowyx-image-ink) transition-colors duration-300 motion-reduce:transition-none",
        className,
      )}
      style={tinted ? ({ ...colors.style, ...style } as CSSProperties) : style}
    >
      <MediaElement
        ref={mediaRef}
        kind="audio"
        src={src}
        sources={sources}
        preload={preload}
        onEnded={onEnded}
      />
      <MediaControls
        className={cn(
          layout === "bubble" && "flex-nowrap [--primary:currentColor]",
          layout === "bubble" && (size === "sm" ? "p-1.5" : "p-2"),
          layout === "bar" && "block p-0",
          layout === "row" && "gap-x-2",
          tinted &&
            "[--primary-foreground:var(--glowyx-image-surface)] [--primary:var(--glowyx-image-ink)]",
          (tinted || layout === "bubble") && inTextColor,
        )}
      >
        {parts}
      </MediaControls>
    </MediaPlayer>
  );
});

/** Three parts beside each other, and the seek bar on the upper edge. */
function BarParts({
  picture,
  subtitle,
  transport,
  more,
}: {
  picture: ReactNode;
  subtitle: string | undefined;
  transport: ReactNode;
  more: ReactNode;
}) {
  const { store } = useMediaPlayer();
  const failed = useMediaState(store, (state) => state.error !== null);
  return (
    <>
      {/* Its middle lies on the line above the bar. */}
      <MediaSeek className="absolute inset-x-0 top-0 -translate-y-1/2 px-3" />
      <div
        data-slot="audio-player-body"
        className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] @[40rem]/controls:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
      >
        <div data-slot="audio-player-main" className="flex min-w-0 items-center gap-3">
          {picture}
          <div data-slot="audio-player-line" className="min-w-0 flex-1">
            <Words subtitle={failed ? undefined : subtitle} />
            {failed && <Failure className="mt-0.5" />}
          </div>
        </div>
        <div data-slot="audio-player-transport" className="flex items-center gap-1">
          {transport}
        </div>
        <div
          data-slot="audio-player-more"
          className="flex min-w-0 items-center justify-end @max-[40rem]/controls:hidden"
        >
          {more}
        </div>
      </div>
    </>
  );
}
