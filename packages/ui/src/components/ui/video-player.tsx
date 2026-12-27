"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { cn } from "cn";
import { PictureInPicture2Icon, PlayIcon, RotateCcwIcon } from "lucide-react";
import {
  type CSSProperties,
  forwardRef,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import {
  createMediaStore,
  type MediaState,
  type MediaStore,
  useMediaState,
} from "../../hooks/use-media-state.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { observeSize } from "../../lib/observe-size.js";
import { PlayPauseIcon } from "../icons/play-pause-icon.js";
import { Button } from "./button.js";
import { Image } from "./image.js";
import {
  MediaButton,
  MediaControls,
  MediaElement,
  MediaError,
  MediaFullscreen,
  MediaPlay,
  MediaPlayer,
  type MediaPlayerLabels,
  type MediaPlayerProps,
  MediaSeek,
  type MediaSeekOwnProps,
  type MediaSource,
  MediaSpinner,
  MediaTime,
  type MediaTrack,
  MediaVolume,
  useMediaPlayer,
} from "./media-player.js";
import {
  MediaCaptions,
  MediaCaptionsToggle,
  MediaFeedback,
  MediaLive,
  MediaPictureInPicture,
  MediaSettings,
  type MediaSettingsLabels,
  type MediaSettingsOwnProps,
} from "./media-player-options.js";
import { MenuItem } from "./menu.js";

/** Every word it writes: those of the player, and those of its settings. */
export interface VideoPlayerLabels extends MediaPlayerLabels, MediaSettingsLabels {
  pictureInPicture: string;
}

/** A WebVTT file with captions. */
export type VideoPlayerCaptions = Omit<MediaTrack, "kind">;

export interface VideoPlayerOwnProps
  extends Pick<MediaSeekOwnProps, "thumbnails" | "thumbnailsUrl">,
    Pick<MediaSettingsOwnProps, "qualities" | "quality" | "onQualityChange"> {
  /** What is shown, such as "The harbour in winter". It names the player. */
  label: string;
  /** The address of the film. */
  src?: string | undefined;
  /** The same film in several formats: the browser takes the first it can play. */
  sources?: readonly MediaSource[] | undefined;
  /** The address of the picture that shows until it plays. */
  poster?: string | undefined;
  /** Width by height of the box, which has it before anything is loaded. Default `16 / 9`. */
  ratio?: number | undefined;
  /** Files with captions, each in another language. The one with `default` shows from the start. */
  captions?: readonly VideoPlayerCaptions[] | undefined;
  /**
   * The whole bar, one short row, or only the picture with a large button that plays and pauses.
   * Default `"full"`.
   */
  controls?: "full" | "minimal" | "none" | undefined;
  /**
   * Starts by itself, at first without sound, as browsers allow it. Not for somebody who asks the system for
   * reduced motion. Default `false`.
   */
  autoPlay?: boolean | undefined;
  /** Begins again at the end. Default `false`. */
  loop?: boolean | undefined;
  /** What is loaded before somebody presses play. Default `"metadata"`. */
  preload?: "none" | "metadata" | "auto" | undefined;
  /** Where it begins, in seconds. Default `0`. */
  startAt?: number | undefined;
  /** For files from another host: how they are asked for. Captions from there need it. */
  crossOrigin?: "anonymous" | "use-credentials" | undefined;
  /** The video element itself, for a streaming library. */
  mediaRef?: Ref<HTMLMediaElement> | undefined;
  /** Called when it has played to its end. */
  onEnded?: (() => void) | undefined;
  /** Called once each when so many percent of it have gone by while it plays. */
  onProgressPoint?: ((percent: 25 | 50 | 75 | 95) => void) | undefined;
  /** Shown over the picture when it is over, such as what to watch next. */
  endContent?: ReactNode | undefined;
  /** Your words in place of the English ones. */
  labels?: Partial<VideoPlayerLabels> | undefined;
  /** More buttons for the bar. Without a bar they stand in the upper corner of the picture. */
  children?: ReactNode | undefined;
}

/** `ref` is the player's box. */
export type VideoPlayerProps = VideoPlayerOwnProps &
  Omit<MediaPlayerProps, keyof VideoPlayerOwnProps | "surface" | "render">;

/** How long a press waits for a second one, in milliseconds. */
const DOUBLE = 250;
/** How far a double tap goes, in seconds. */
const JUMP = 10;

const points = [25, 50, 75, 95] as const;

function useProgressPoints(
  store: MediaStore,
  source: string | undefined,
  onPoint: VideoPlayerOwnProps["onProgressPoint"],
) {
  const latest = useRef(onPoint);
  useEffect(() => {
    latest.current = onPoint;
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: another film has its own points.
  useEffect(() => {
    const reached = new Set<number>();
    return store.subscribe(() => {
      const { paused, ended, time, duration } = store.getState();
      // Looking for a place while it stands still isn't watching.
      if (!duration || (paused && !ended)) return;
      for (const point of points) {
        if (reached.has(point) || time / duration < point / 100) continue;
        reached.add(point);
        latest.current?.(point);
      }
    });
  }, [store, source]);
}

/** Whether it has begun: from then on the picture is the film's, and no longer the poster. */
function useStarted(store: MediaStore, startAt: number): boolean {
  // At 0 it hasn't been sent to its beginning yet, as in the server's HTML.
  const hasMoved = ({ paused, ended, time }: MediaState) =>
    !paused || ended || (time > 0 && Math.abs(time - startAt) > 0.5);
  const moved = useMediaState(store, hasMoved);
  // It stays so when somebody goes back to the start, until there is another film.
  const [once, setOnce] = useState(false);
  const empty = useMediaState(store, (state) => !hasMoved(state) && state.readyState === 0);
  if (moved && !once) setOnce(true);
  else if (empty && once) setOnce(false);
  return moved || once;
}

type FilmProps = Parameters<typeof MediaElement>[0] & {
  mediaRef: Ref<HTMLMediaElement> | undefined;
  started: boolean;
};

/** The film, and what a press, two presses and a finger do on it. */
function Film({ mediaRef, started, className, ...props }: FilmProps) {
  const { store, fullscreen, container } = useMediaPlayer();
  const rtl = useDirection() === "rtl";
  const press = useRef<{
    touch: boolean;
    timer?: ReturnType<typeof setTimeout> | undefined;
    /** Whether the first of two has already played or paused it. */
    done: boolean;
    tapped: number;
    side: number;
  }>({ touch: false, done: false, tapped: Number.NEGATIVE_INFINITY, side: 0 });
  useEffect(() => () => clearTimeout(press.current.timer), []);

  function tap(event: MouseEvent<HTMLElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const place = width > 0 ? (event.clientX - left) / width : 0.5;
    const right = place > 2 / 3 ? 1 : place < 1 / 3 ? -1 : 0;
    // As the seek bar runs, back is on the right in a page from right to left.
    const side = rtl ? -right : right;
    const { tapped, side: last } = press.current;
    press.current.tapped = event.timeStamp;
    press.current.side = side;
    // The large sign stands in the middle before the start and at the end.
    if (!started || (!side && store.getState().ended)) store.actions.play();
    else if (side && side === last && event.timeStamp - tapped < 2 * DOUBLE)
      store.actions.seekBy(side * JUMP);
    // A finger calls the bar, which MediaControls does. Without one it plays and pauses.
    else if (!container.current?.dataset.controls) store.actions.toggle();
  }

  return (
    <MediaElement
      {...props}
      ref={mediaRef}
      className={cn(
        // No zoom by a double tap, which goes 10 seconds here.
        "aspect-(--glowyx-video-player-ratio) touch-manipulation",
        !started && "cursor-(--glowyx-cursor-action,pointer)",
        className,
      )}
      onPointerDown={(event: PointerEvent<HTMLVideoElement>) => {
        press.current.touch = event.pointerType === "touch";
      }}
      onClick={(event: MouseEvent<HTMLVideoElement>) => {
        // Instead of MediaElement's own press.
        event.preventDefault();
        if (press.current.touch) return tap(event);
        clearTimeout(press.current.timer);
        if (event.detail > 1) return;
        press.current.done = false;
        if (!started || !fullscreen.supported) return store.actions.toggle();
        press.current.timer = setTimeout(() => {
          press.current.done = true;
          store.actions.toggle();
        }, DOUBLE);
      }}
      onDoubleClick={() => {
        if (press.current.touch || !fullscreen.supported) return;
        clearTimeout(press.current.timer);
        // Two slow presses: the first one has paused it.
        if (press.current.done) store.actions.toggle();
        press.current.done = false;
        fullscreen.toggle();
      }}
    />
  );
}

/** Smaller on a small player, where it has to stand above the bar. */
const largeSizes = {
  sm: "size-12 @max-[18rem]:size-9 [&_svg:not([class*='size-'])]:size-5",
  md: "size-16 @max-[18rem]:size-11 [&_svg:not([class*='size-'])]:size-7 @max-[18rem]:[&_svg:not([class*='size-'])]:size-5",
  lg: "size-20 @max-md:size-16 @max-[18rem]:size-11 [&_svg:not([class*='size-'])]:size-9 @max-[18rem]:[&_svg:not([class*='size-'])]:size-5",
} as const;

/** The bar's room below the sign. A large player has enough of it, and there the sign is in the middle. */
const aboveBar = { full: "@max-md:pb-20", minimal: "@max-md:pb-14", none: "" } as const;

const largeClasses =
  "rounded-full bg-(--glowyx-video-player-fill,--theme(--color-primary)) text-primary-foreground shadow-[0_0_2.5rem_color-mix(in_oklab,var(--glow-1,--theme(--color-primary))_55%,transparent)]";

/**
 * The large sign to play. Where there is a bar it is only a sign: the picture under it takes the press,
 * and the bar has the button for the keyboard. Without a bar it is the button.
 */
function LargePlay({
  started,
  controls,
  quiet,
}: {
  started: boolean;
  controls: keyof typeof aboveBar;
  quiet: boolean;
}) {
  const alone = controls === "none";
  const { store, size, labels } = useMediaPlayer();
  const { paused, ended, error } = useMediaState(store, ({ paused, ended, error }) => ({
    paused,
    ended,
    error: error !== null,
  }));
  if (error || quiet) return null;
  if (!alone && started && !ended) return null;
  const label = ended ? labels.replay : paused ? labels.play : labels.pause;
  const Icon = ended ? RotateCcwIcon : PlayIcon;
  return (
    <div
      data-slot="video-player-large-play"
      className="dark @container pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] group-data-native/media:invisible print:hidden"
    >
      <div
        data-slot="video-player-middle"
        className={cn("flex size-full items-center justify-center", aboveBar[controls])}
      >
        {alone ? (
          <MediaButton
            data-slot="video-player-play"
            variant="default"
            label={label}
            shortcut="k"
            tooltip={false}
            onClick={store.actions.toggle}
            className={cn(
              largeClasses,
              largeSizes[size],
              // While it plays it is there for the keyboard only, and a press goes to the picture.
              paused
                ? "pointer-events-auto"
                : "opacity-0 transition-opacity duration-200 focus-visible:opacity-100 motion-reduce:transition-none",
            )}
          >
            {ended ? <RotateCcwIcon aria-hidden="true" /> : <PlayPauseIcon on={!paused} />}
          </MediaButton>
        ) : (
          <span
            aria-hidden="true"
            data-slot="video-player-sign"
            className={cn(
              "flex items-center justify-center transition-[scale] duration-150 group-has-[video:hover]/media:scale-105 motion-reduce:transition-none forced-colors:border",
              largeClasses,
              largeSizes[size],
            )}
          >
            <Icon
              fill={ended ? "none" : "currentColor"}
              // Its middle isn't the middle of its box.
              className={cn("glowyx", !ended && "translate-x-[6%]")}
            />
          </span>
        )}
      </div>
    </div>
  );
}

/** Below this width of the bar, in rem, some buttons are only in the menu. */
const NARROW = 28;

function useNarrow(ref: RefObject<HTMLElement | null>): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    return observeSize(ref.current, ({ width }) => {
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setNarrow(width > 0 && width < NARROW * rem);
    });
  }, [ref]);
  return narrow;
}

type BarProps = Pick<
  VideoPlayerOwnProps,
  | "thumbnails"
  | "thumbnailsUrl"
  | "qualities"
  | "quality"
  | "onQualityChange"
  | "labels"
  | "children"
> & { minimal: boolean; covered: boolean };

function Bar({
  minimal,
  covered,
  thumbnails,
  thumbnailsUrl,
  labels,
  children,
  ...settings
}: BarProps) {
  const { store } = useMediaPlayer();
  const live = useMediaState(store, (state) => state.live);
  const bar = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(bar);
  const [float, setFloat] = useState<HTMLElement | null>(null);

  const seek = (className: string) => (
    <MediaSeek className={className} thumbnails={thumbnails} thumbnailsUrl={thumbnailsUrl} />
  );
  const captions = (className: string) => (
    <MediaCaptionsToggle
      label={labels?.captions}
      offLabel={labels?.captionsOff}
      className={className}
    />
  );
  const classes = cn("print:hidden", covered && "invisible");

  if (minimal)
    return (
      <MediaControls ref={bar} className={cn("flex-nowrap", classes)}>
        <MediaPlay />
        {seek("min-w-16")}
        {live && <MediaLive />}
        <MediaVolume slider={false} className="@max-[18rem]/controls:hidden" />
        {captions("@max-[18rem]/controls:hidden")}
        {children}
        <MediaFullscreen />
      </MediaControls>
    );

  const picture = labels?.pictureInPicture ?? "Picture in picture";
  return (
    <MediaControls ref={bar} className={classes}>
      {seek("basis-full")}
      <MediaPlay />
      <MediaVolume className="@max-[18rem]/controls:hidden" />
      {live ? <MediaLive /> : <MediaTime className="@max-[18rem]/controls:hidden" />}
      <div
        data-slot="video-player-more"
        className="ms-auto flex flex-wrap items-center justify-end gap-x-1 @max-[18rem]/controls:hidden"
      >
        {children}
        {captions("@max-md/controls:hidden")}
        <MediaSettings {...settings} labels={labels}>
          {narrow && float && (
            // The browser wants to see a press on a button of its own, and this one is only hidden.
            <MenuItem onClick={() => float.click()}>
              <PictureInPicture2Icon aria-hidden="true" />
              {picture}
            </MenuItem>
          )}
        </MediaSettings>
        <MediaPictureInPicture ref={setFloat} label={picture} className="@max-md/controls:hidden" />
      </div>
      <MediaFullscreen className="@max-[18rem]/controls:ms-auto" />
    </MediaControls>
  );
}

/** What you show at the end, with a button to see it again. */
function End({ children }: { children: ReactNode }) {
  const { store, labels, container } = useMediaPlayer();
  // The bar goes when this comes, and with it a button that may have the focus.
  useIsomorphicLayoutEffect(() => {
    const root = container.current;
    if (root?.contains(document.activeElement)) root.focus({ preventScroll: true });
  }, [container]);
  return (
    <div
      data-slot="video-player-end"
      className="dark absolute inset-0 flex flex-col items-center justify-center-safe gap-3 overflow-y-auto rounded-[inherit] bg-background/85 p-4 text-foreground forced-colors:bg-[Canvas] print:hidden"
    >
      {children}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          // This button is about to go, and the focus with it.
          container.current?.focus({ preventScroll: true });
          store.actions.play();
        }}
      >
        <RotateCcwIcon aria-hidden="true" />
        {labels.replay}
      </Button>
    </div>
  );
}

/** A finished video player: give it a film, a name, a poster and captions. */
export const VideoPlayer = forwardRef<HTMLDivElement, VideoPlayerProps>(function VideoPlayer(
  {
    label,
    src,
    sources,
    poster,
    ratio = 16 / 9,
    captions,
    controls = "full",
    autoPlay = false,
    loop = false,
    preload = "metadata",
    startAt = 0,
    crossOrigin,
    mediaRef,
    onEnded,
    onProgressPoint,
    endContent,
    thumbnails,
    thumbnailsUrl,
    qualities,
    quality,
    onQualityChange,
    storageKey,
    store: givenStore,
    labels,
    children,
    style,
    ...props
  },
  ref,
) {
  const [ownStore] = useState(createMediaStore);
  const store = givenStore ?? ownStore;
  const source = src ?? sources?.[0]?.src;
  const media = useRef<HTMLMediaElement>(null);
  const started = useStarted(store, startAt);
  const ended = useMediaState(store, (state) => state.ended && !state.error);
  const finished = ended && Boolean(endContent);
  useProgressPoints(store, source, onProgressPoint);

  // biome-ignore lint/correctness/useExhaustiveDependencies: another film begins there too.
  useEffect(() => {
    // Before its length is known the browser keeps the place, and begins there.
    if (startAt > 0 && media.current) media.current.currentTime = startAt;
  }, [source, startAt]);

  const silenced = useRef(false);
  // Not by the attribute: a browser would follow that before anybody has asked for reduced motion.
  // biome-ignore lint/correctness/useExhaustiveDependencies: another film starts too.
  useEffect(() => {
    const element = media.current;
    if (!autoPlay || !element) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    // Once: whoever has turned the sound on wants to hear the next film too.
    if (!silenced.current) element.muted = true;
    silenced.current = true;
    // When the browser refuses, the poster and its large button are still there.
    Promise.resolve(element.play()).catch(() => {});
  }, [source, autoPlay]);

  const alone = controls === "none";
  return (
    <MediaPlayer
      ref={ref}
      {...props}
      label={label}
      surface="over-video"
      store={store}
      storageKey={storageKey}
      labels={labels}
      style={{ "--glowyx-video-player-ratio": ratio, ...style } as CSSProperties}
    >
      <Film
        mediaRef={useMergedRefs(mediaRef, media)}
        started={started}
        src={src}
        sources={sources}
        tracks={captions}
        // Without a script, and for a film that has only sound.
        poster={poster}
        loop={loop}
        preload={preload}
        crossOrigin={crossOrigin}
        onEnded={onEnded}
      />
      {poster && (
        <Image
          src={poster}
          alt=""
          shape="square"
          fit="contain"
          placeholder="none"
          fallback={null}
          className={cn(
            "dark pointer-events-none absolute inset-0 size-full rounded-[inherit] bg-black",
            // On paper there is only the poster, wherever the film stands.
            started && "hidden print:block",
          )}
        />
      )}
      {!alone && (
        <Bar
          minimal={controls === "minimal"}
          covered={finished}
          thumbnails={thumbnails}
          thumbnailsUrl={thumbnailsUrl}
          qualities={qualities}
          quality={quality}
          onQualityChange={onQualityChange}
          labels={labels}
        >
          {children}
        </Bar>
      )}
      {/* Over the shade of the bar, which takes its presses all the same. */}
      <LargePlay started={started} controls={controls} quiet={finished} />
      {alone && children && (
        <div
          data-slot="video-player-more"
          className={cn(
            "dark absolute end-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center justify-end gap-1 rounded-xl bg-background/65 p-1 text-foreground empty:hidden group-has-[>[data-slot=media-error]]/media:invisible group-data-native/media:invisible print:hidden forced-colors:bg-[Canvas]",
            finished && "invisible",
          )}
        >
          {children}
        </div>
      )}
      <MediaSpinner />
      <MediaCaptions storageKey={storageKey} className="print:hidden" />
      <MediaFeedback />
      {finished && <End>{endContent}</End>}
      <MediaError />
    </MediaPlayer>
  );
});
