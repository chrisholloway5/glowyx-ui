"use client";

import { useDirection } from "@base-ui/react/direction-provider";
import { Slider } from "@base-ui/react/slider";
import { cn } from "cn";
import {
  MaximizeIcon,
  MinimizeIcon,
  RotateCcwIcon,
  Volume1Icon,
  Volume2Icon,
  VolumeXIcon,
} from "lucide-react";
import {
  type CSSProperties,
  createContext,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type UseFullscreenReturn, useFullscreen } from "../../hooks/use-fullscreen.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import {
  createMediaStore,
  type MediaState,
  type MediaStore,
  useMediaState,
  useMediaTime,
} from "../../hooks/use-media-state.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { type UseSeekSliderReturn, useSeekSlider } from "../../hooks/use-seek-slider.js";
import { hotkeyAria, hotkeyParts, isEditable, matchesHotkey } from "../../lib/hotkey.js";
import { formatClock, spokenTime } from "../../lib/media-time.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { type MediaCue, thumbnailAt } from "../../lib/webvtt.js";
import { PlayPauseIcon } from "../icons/play-pause-icon.js";
import { Button, type ButtonProps } from "./button.js";
import { Spinner } from "./spinner.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";
import { TooltipShortcut } from "./tooltip-extras.js";

export type MediaErrorKind = NonNullable<MediaState["error"]>;

/** A named part of a recording. What `parseVtt` reads from a file of chapters fits too. */
export interface MediaChapter {
  /** Where it begins, in seconds. */
  start: number;
  /** Its name. */
  text: string;
}

/** Every word the parts write. */
export interface MediaPlayerLabels {
  play: string;
  pause: string;
  /** The play button at the end. */
  replay: string;
  /** The seek bar. */
  seek: string;
  /** Where the seek bar is. The times are in words already. */
  position: (time: string, duration: string, chapter: string | undefined) => string;
  back: (seconds: number) => string;
  forward: (seconds: number) => string;
  /** What is left, for screen readers. The time is in words already. */
  remaining: (time: string) => string;
  mute: string;
  unmute: string;
  /** The volume slider. */
  volume: string;
  enterFullscreen: string;
  exitFullscreen: string;
  live: string;
  loading: string;
  error: (kind: MediaErrorKind) => string;
  retry: string;
}

const inSeconds = (count: number) => (count === 1 ? "1 second" : `${count} seconds`);

const defaultLabels: MediaPlayerLabels = {
  play: "Play",
  pause: "Pause",
  replay: "Play again",
  seek: "Seek",
  position: (time, duration, chapter) =>
    chapter ? `${time} of ${duration}, ${chapter}` : `${time} of ${duration}`,
  back: (seconds) => `Back ${inSeconds(seconds)}`,
  forward: (seconds) => `Forward ${inSeconds(seconds)}`,
  remaining: (time) => `${time} left`,
  mute: "Mute",
  unmute: "Unmute",
  volume: "Volume",
  enterFullscreen: "Full screen",
  exitFullscreen: "Leave full screen",
  live: "Live",
  loading: "Loading",
  error: (kind) =>
    ({
      network: "The connection was lost. Try again in a moment.",
      decode: "The file is damaged and can’t be played to the end.",
      unsupported: "This file can’t be played here.",
      aborted: "Loading was stopped.",
    })[kind],
  retry: "Try again",
};

type Size = "sm" | "md" | "lg";
type Kind = "video" | "audio";

/** What every part knows of its player. */
export interface MediaPlayerContextValue {
  /** Its state and its actions, for `useMediaState` and `useMediaTime`. */
  store: MediaStore;
  label: string;
  size: Size;
  surface: "over-video" | "card";
  /** Whether the single-key shortcuts are on. */
  shortcuts: boolean;
  labels: MediaPlayerLabels;
  /** For times and numbers in words. */
  locale: Intl.LocalesArgument;
  chapters: readonly MediaChapter[];
  /** The length that is known before the file is, in seconds. */
  knownDuration: number | undefined;
  /** The player's own element: the `container` for menus, or they would be hidden in full screen. */
  container: RefObject<HTMLDivElement | null>;
  /** The video or audio element, once it is in the page. */
  element: HTMLMediaElement | null;
  fullscreen: UseFullscreenReturn;
}

/** Holds the place under the thumb during a drag, outside React's state: only few parts follow it. */
interface Preview {
  get: () => number | null;
  set: (time: number | null) => void;
  subscribe: (listener: () => void) => () => void;
}

function createPreview(): Preview {
  let time: number | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => time,
    set(next) {
      time = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

interface Inner extends MediaPlayerContextValue {
  attach: (element: HTMLMediaElement | null, kind: Kind) => void;
  preview: Preview;
  kind: Kind;
  /** Whether the browser's own controls stand in, because React isn't there yet. */
  native: boolean;
}

const MediaPlayerContext = createContext<Inner | null>(null);

function useInner(): Inner {
  const context = useContext(MediaPlayerContext);
  if (!context)
    throw new Error("Glowyx UI: this part of a media player must be inside MediaPlayer.");
  return context;
}

/** What a part of your own needs to know of the MediaPlayer it is in. It throws outside of one. */
export function useMediaPlayer(): MediaPlayerContextValue {
  // eslint-disable-next-line -- it is only kept out of the rest
  const { attach: _, preview: __, kind: ___, native: ____, ...context } = useInner();
  return context;
}

/** The length in seconds, or `null`. */
function useDuration({ store, knownDuration }: Inner): number | null {
  return useMediaState(store, ({ duration, live }) =>
    live ? null : (duration ?? knownDuration ?? null),
  );
}

const chapterAt = (chapters: readonly MediaChapter[], time: number) =>
  chapters.reduce<MediaChapter | undefined>(
    (last, chapter) =>
      chapter.start <= time && (!last || chapter.start >= last.start) ? chapter : last,
    undefined,
  );

/** The players of a group, by its name. */
const groups = new Map<string, Set<MediaStore>>();

/** Pauses the others of the group when this one starts, whoever started it. */
function useGroup(store: MediaStore, group: string | undefined): void {
  useEffect(() => {
    if (!group) return;
    const members = groups.get(group) ?? new Set();
    groups.set(group, members);
    members.add(store);
    let { paused } = store.getState();
    const stop = store.subscribe(() => {
      const before = paused;
      paused = store.getState().paused;
      if (!before || paused) return;
      for (const other of members) if (other !== store) other.actions.pause();
    });
    return () => {
      stop();
      members.delete(store);
      if (members.size === 0) groups.delete(group);
    };
  }, [store, group]);
}

interface Habits {
  volume: number;
  rate: number;
}

/** What is stored may be anything: another version of the app or another app wrote it. */
function readHabits(value: unknown): Habits | undefined {
  const { volume, rate } = (value ?? {}) as Partial<Habits>;
  const fine = (number: unknown, most: number): number is number =>
    typeof number === "number" && number >= 0 && number <= most;
  return fine(volume, 1) && fine(rate, 16) && rate > 0 ? { volume, rate } : undefined;
}

/** Keeps the volume and the speed for the next visit. */
function useHabits(
  store: MediaStore,
  element: HTMLMediaElement | null,
  key: string | undefined,
): void {
  const { value, setValue, known } = useRemembered<Habits | null>(key, {
    defaultValue: null,
    parse: readHabits,
  });
  const { volume, rate } = useMediaState(store, ({ volume, rate }) => ({ volume, rate }));
  /** The element that has what is stored under the key. Before that, its volume isn't anybody's choice. */
  const [given, setGiven] = useState<{ element: HTMLMediaElement; key: string } | null>(null);
  const has = given !== null && given.element === element && given.key === key;
  const stored = useRef(value);
  useEffect(() => {
    stored.current = value;
  });

  // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
  useEffect(() => {
    if (!key || !known || !element || has) return;
    if (stored.current) {
      // Not by the store's action, which also lifts the mute that lets a video start by itself.
      // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
      element.volume = stored.current.volume;
      store.actions.setRate(stored.current.rate);
    }
    // eslint-disable-next-line -- only an effect knows it
    setGiven({ element, key });
  }, [key, known, element, has, store]);

  useEffect(() => {
    if (!element || !has) return;
    // Read now, and not from the render: what was just given to it may not have come round yet.
    const now = { volume: element.volume, rate: element.playbackRate };
    if (now.volume !== volume || now.rate !== rate) return;
    const last = stored.current ?? { volume: 1, rate: 1 };
    if (last.volume !== volume || last.rate !== rate) setValue(now);
  }, [element, has, volume, rate, setValue]);
}

/** Turns the sound off, or on so that it is heard: turned down to nothing it needs more than its mute lifted. */
function toggleSound({ getState, actions }: MediaStore): void {
  const { muted, volume } = getState();
  actions.setMuted(!muted && volume > 0);
  if (volume === 0) actions.setVolume(0.5);
}

export interface MediaPlayerOwnProps {
  /** What is played, such as "The harbour in winter". It names the player. */
  label: string;
  /** The size of the buttons: 32, 40 or 44px. Default `"md"`. */
  size?: Size | undefined;
  /**
   * Where the parts stand: on the picture, light on a dark ground in both modes, or on a card in the
   * page's own colours. Default `"over-video"`.
   */
  surface?: "over-video" | "card" | undefined;
  /**
   * Whether K, J, L, M and F work while the focus is in the player, and Space on the picture. Default
   * `true`.
   */
  shortcuts?: boolean | undefined;
  /** A name that several players share: when one starts, the others pause. */
  group?: string | undefined;
  /** Keeps the volume and the speed under this name in the browser. */
  storageKey?: string | undefined;
  /** The named parts of the recording, for the seek bar and the title. */
  chapters?: readonly MediaChapter[] | undefined;
  /** The length in seconds, if you know it, so that it shows before the file is loaded. */
  duration?: number | undefined;
  /** A store of your own from `createMediaStore`, for buttons elsewhere on the page. */
  store?: MediaStore | undefined;
  /** Your words in place of the English ones. */
  labels?: Partial<MediaPlayerLabels> | undefined;
  /** The language of times that are read aloud. Default the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** Called when the recording can't be played, with the reason. */
  onError?: ((kind: MediaErrorKind) => void) | undefined;
}

export type MediaPlayerProps = MediaPlayerOwnProps &
  Omit<PartProps<"div">, keyof MediaPlayerOwnProps>;

const surfaceClasses = {
  "over-video":
    "rounded-(--glowyx-media-player-radius,var(--glowyx-radius-media,--theme(--radius-xl)))",
  card: "rounded-(--glowyx-media-player-radius,var(--glowyx-radius-card,--theme(--radius-xl))) border-(length:--glowyx-line,1px) border-border bg-card text-card-foreground",
} as const;

/** Whether Space presses, ticks or opens what has the focus. A slider does nothing with it. */
const takesSpace = (target: Element) =>
  !(
    target.localName === "video" ||
    target.hasAttribute("data-media-root") ||
    (target.localName === "input" && (target as HTMLInputElement).type === "range")
  );

/** Holds what the parts share. Put a MediaElement in it and the parts you want, in your own order. */
export const MediaPlayer = forwardRef<HTMLDivElement, MediaPlayerProps>(function MediaPlayer(
  {
    label,
    size = "md",
    surface = "over-video",
    shortcuts = true,
    group,
    storageKey,
    chapters = [],
    duration: knownDuration,
    store: givenStore,
    labels,
    locale: givenLocale,
    onError,
    ...props
  },
  ref,
) {
  const [ownStore] = useState(createMediaStore);
  const store = givenStore ?? ownStore;
  const [preview] = useState(createPreview);
  const locale = useFormatLocale(givenLocale);
  const native = !useHydrated();

  const container = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const [media, setMedia] = useState<{ element: HTMLMediaElement; kind: Kind } | null>(null);
  const [attach] = useState(() => (element: HTMLMediaElement | null, kind: Kind) => {
    video.current = kind === "video" ? (element as HTMLVideoElement | null) : null;
    setMedia(element && { element, kind });
  });
  const element = media?.element ?? null;
  useEffect(() => {
    store.attach(element);
    return () => store.attach(null);
  }, [store, element]);
  // Until the element is there, the place of the parts says which kind is likely.
  const kind = media?.kind ?? (surface === "card" ? "audio" : "video");

  const fullscreen = useFullscreen(container, { video });
  const { playing, waiting, live, error } = useMediaState(
    store,
    ({ paused, waiting, live, error }) => ({ playing: !paused, waiting, live, error }),
  );
  useGroup(store, group);
  useHabits(store, element, storageKey);

  const tellError = useRef(onError);
  useEffect(() => {
    tellError.current = onError;
  });
  useEffect(() => {
    if (error) tellError.current?.(error);
  }, [error]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const root = container.current;
    const target = event.target as Element;
    if (!shortcuts || event.defaultPrevented || !root?.contains(target)) return;
    // Letters write in a field, and find an entry in a menu.
    const popup = target.closest("[role^=menu],[role=listbox],[role=dialog]");
    if (isEditable(target) || (popup && root !== popup && root.contains(popup))) return;

    const { toggle, seekBy } = store.actions;
    const actions: Record<string, (() => void) | false> = {
      k: toggle,
      space: !takesSpace(target) && toggle,
      j: () => seekBy(-10),
      l: () => seekBy(10),
      m: () => toggleSound(store),
      f: kind === "video" && fullscreen.supported && fullscreen.toggle,
    };
    for (const [key, act] of Object.entries(actions)) {
      if (!act || !matchesHotkey(event, key)) continue;
      event.preventDefault();
      // A key that is held down would switch to and fro.
      if (!event.repeat || key === "j" || key === "l") act();
    }
  }

  const context: Inner = {
    store,
    label,
    size,
    surface,
    shortcuts,
    labels: { ...defaultLabels, ...labels },
    locale,
    chapters,
    knownDuration,
    container,
    element,
    fullscreen,
    attach,
    preview,
    kind,
    native,
  };
  return (
    <MediaPlayerContext.Provider value={context}>
      {usePart(
        "div",
        "media-player",
        cn(
          "group/media relative w-full min-w-0 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
          surfaceClasses[surface],
          // Black as the picture's own ground: in full screen it is all there is round it.
          "data-fullscreen:flex data-fullscreen:size-full data-fullscreen:flex-col data-fullscreen:justify-center data-fullscreen:rounded-none data-fullscreen:border-0 data-[surface=over-video]:data-fullscreen:bg-black",
        ),
        // eslint-disable-next-line -- it wants what an earlier render or an event left there
        { ...props, onKeyDown: mergeKeys(onKeyDown, props.onKeyDown) },
        useMergedRefs(container, ref) as unknown as ForwardedRef<HTMLElement>,
        {
          // Ten sounds in a list would be ten landmarks.
          role: kind === "video" ? "region" : "group",
          "aria-label": label,
          // A press on the picture brings the focus here, and with it the keys.
          tabIndex: -1,
          "data-media-root": "",
          "data-size": size,
          "data-surface": surface,
          "data-native": native ? "" : undefined,
          "data-playing": playing ? "" : undefined,
          "data-waiting": waiting ? "" : undefined,
          "data-live": live ? "" : undefined,
          "data-error": error ?? undefined,
          "data-fullscreen": fullscreen.active ? "" : undefined,
        },
      )}
    </MediaPlayerContext.Provider>
  );
});

/** The caller's handler first: it can keep a key for itself with `preventDefault()`. */
function mergeKeys(
  ours: (event: KeyboardEvent<HTMLDivElement>) => void,
  theirs: ((event: KeyboardEvent<HTMLDivElement>) => void) | undefined,
) {
  return (event: KeyboardEvent<HTMLDivElement>) => {
    theirs?.(event);
    ours(event);
  };
}

export interface MediaSource {
  src: string;
  /** Such as `video/webm`, so that a browser skips what it can't play. */
  type?: string | undefined;
  /** A media query, for a smaller file on a phone. */
  media?: string | undefined;
}

export interface MediaTrack {
  /** The address of a WebVTT file. */
  src: string;
  /** Default `"captions"`. */
  kind?: "captions" | "subtitles" | "chapters" | "descriptions" | "metadata" | undefined;
  /** Its language, such as `en`. */
  srcLang?: string | undefined;
  /** Its name in a menu. */
  label?: string | undefined;
  default?: boolean | undefined;
}

export interface MediaElementOwnProps {
  /** Default `"video"`. */
  kind?: Kind | undefined;
  /** The address of the file. */
  src?: string | undefined;
  /** The same recording in several formats: the browser takes the first it can play. */
  sources?: readonly MediaSource[] | undefined;
  /** Captions and other texts that go with it. */
  tracks?: readonly MediaTrack[] | undefined;
}

/** Any attribute of a video too. `ref` is the element itself, for a streaming library. */
export type MediaElementProps = MediaElementOwnProps &
  Omit<PartProps<"video">, keyof MediaElementOwnProps>;

/**
 * The video or audio element. In the server's HTML it has the browser's own controls, so it plays
 * without a script; the parts take over once React is there.
 */
export const MediaElement = forwardRef<HTMLMediaElement, MediaElementProps>(function MediaElement(
  { kind = "video", sources, tracks, children, onClick, onPointerDown, ...props },
  ref,
) {
  const { attach, native, label, store, container } = useInner();
  const element = useRef<HTMLMediaElement>(null);
  const [join] = useState(() => ({
    // One function for each kind, as a ref that changes lets go of its element.
    video: (next: HTMLMediaElement | null) => attach(next, "video"),
    audio: (next: HTMLMediaElement | null) => attach(next, "audio"),
  }));

  // The browser looks at new <source> elements only when it is told to.
  const list = JSON.stringify(sources?.map(({ src }) => src));
  const loaded = useRef(list);
  useEffect(() => {
    if (loaded.current === list) return;
    loaded.current = list;
    element.current?.load();
  }, [list]);

  const touched = useRef(false);
  const video = kind === "video";
  return usePart(
    kind as "video",
    "media-element",
    video
      ? cn(
          "block aspect-video w-full rounded-[inherit] bg-black object-contain group-data-fullscreen/media:aspect-auto group-data-fullscreen/media:h-full group-data-fullscreen/media:min-h-0 group-data-fullscreen/media:flex-1 group-data-[surface=card]/media:rounded-b-none",
          "group-data-[controls=hidden]/media:cursor-none",
          // Lifts the browser's own captions over the bar, in Chrome and Safari. Firefox has no name for
          // them, and one that a file puts at the top is out of sight until the bar goes.
          "group-data-[surface=over-video]/media:group-has-[[data-slot=media-controls]:not([data-hidden])]/media:[&::-webkit-media-text-track-container]:[transform:translateY(-5rem)]",
        )
      : // Over the parts, which keep their room, so that nothing moves when they take over.
        "group-data-native/media:absolute group-data-native/media:inset-x-0 group-data-native/media:bottom-0 group-data-native/media:h-full group-data-native/media:max-h-14 group-data-native/media:w-full",
    {
      ...props,
      onPointerDown: (event) => {
        touched.current = event.pointerType === "touch";
        onPointerDown?.(event);
      },
      onClick: (event) => {
        onClick?.(event);
        // A finger on the picture calls the bar, if that hides.
        const calls = touched.current && container.current?.dataset.controls;
        if (video && !native && !calls && !event.defaultPrevented) store.actions.toggle();
      },
      children: (
        <>
          {sources?.map(({ src, type, media }) => (
            <source key={src} src={src} type={type} media={media} />
          ))}
          {tracks?.map(({ kind = "captions", ...track }) => (
            <track key={track.src} kind={kind} {...track} />
          ))}
          {children}
        </>
      ),
    },
    useMergedRefs<HTMLMediaElement>(
      ref,
      element,
      join[kind],
    ) as unknown as ForwardedRef<HTMLElement>,
    {
      preload: "metadata",
      controls: native,
      "aria-label": native ? label : undefined,
      // Else Firefox stops at the bare picture with Tab, where nothing says what it is.
      tabIndex: native ? undefined : -1,
      // Without it an iPhone plays every video over the whole screen.
      ...(video && { playsInline: true }),
    },
  );
});

export interface MediaControlsOwnProps {
  /**
   * After how many seconds without a movement the bar hides over a video that plays. It stays while it
   * is in use, and `false` keeps it for good. Default `3`.
   */
  autoHide?: number | false | undefined;
}

export type MediaControlsProps = MediaControlsOwnProps & PartProps<"div">;

/** Hides the bar over a video that plays, and says so on the player: `data-controls="hidden"`. */
function useAutoHide(bar: RefObject<HTMLElement | null>, seconds: number | false): boolean {
  const { store, container, surface, kind } = useInner();
  const [hidden, setHidden] = useState(false);
  const runs = useMediaState(store, ({ paused, error }) => !paused && !error);
  const wait = surface === "over-video" && kind === "video" && seconds !== false && seconds * 1000;

  useEffect(() => {
    const root = container.current;
    if (!root || wait === false) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let touch = false;
    const set = (hide: boolean) => {
      root.dataset.controls = hide ? "hidden" : "shown";
      setHidden(hide);
    };
    const show = () => {
      set(false);
      clearTimeout(timer);
      if (runs) timer = setTimeout(rest, wait);
    };
    const rest = () => {
      const inUse =
        (!touch && bar.current?.matches(":hover")) ||
        bar.current?.querySelector(":focus-visible,[data-keyed]") ||
        root.querySelector("[data-dragging],[data-popup-open],[aria-expanded=true]");
      if (inUse) show();
      else set(true);
    };
    const onPointer = (event: globalThis.PointerEvent) => {
      touch = event.pointerType === "touch";
      const onPicture = event.target instanceof Element && event.target.closest("video");
      // A finger that moves is scrolling the page.
      if (touch && event.type === "pointermove") return;
      if (touch && onPicture && runs && root.dataset.controls === "shown") set(true);
      else show();
    };
    root.addEventListener("pointermove", onPointer);
    root.addEventListener("pointerdown", onPointer);
    root.addEventListener("keydown", show);
    root.addEventListener("focusin", show);
    show();
    return () => {
      clearTimeout(timer);
      root.removeEventListener("pointermove", onPointer);
      root.removeEventListener("pointerdown", onPointer);
      root.removeEventListener("keydown", show);
      root.removeEventListener("focusin", show);
      delete root.dataset.controls;
      setHidden(false);
    };
  }, [bar, container, runs, wait]);

  return hidden;
}

/** The bar with the parts: on the lower edge of a video, or a row on a card. */
export const MediaControls = forwardRef<HTMLDivElement, MediaControlsProps>(function MediaControls(
  { autoHide = 3, ...props },
  ref,
) {
  const { surface, size } = useInner();
  const bar = useRef<HTMLDivElement>(null);
  const hidden = useAutoHide(bar, autoHide);
  return usePart(
    "div",
    "media-controls",
    cn(
      "@container/controls flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 group-data-native/media:invisible",
      size === "sm" ? "p-2" : "p-3",
      surface === "over-video" && [
        // The dark tokens in light mode too: a film has no light mode.
        "dark absolute inset-x-0 bottom-0 max-h-full content-end rounded-[inherit] rounded-t-none pt-12 text-foreground",
        // There is nothing to control, and a small picture has no room for both.
        "group-has-[>[data-slot=media-error]]/media:invisible",
        "bg-linear-to-t from-background/90 via-60% via-background/65 to-transparent forced-colors:bg-[Canvas] forced-colors:pt-3",
        "transition-opacity duration-200 motion-reduce:transition-none",
        hidden && "pointer-events-none opacity-0",
      ],
    ),
    props,
    useMergedRefs(bar, ref) as unknown as ForwardedRef<HTMLElement>,
    { "data-hidden": hidden ? "" : undefined },
  );
});

const buttonSizes = { sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;
const iconClasses = {
  sm: "[&_svg:not([class*='size-'])]:size-4",
  md: "[&_svg:not([class*='size-'])]:size-5",
  lg: "[&_svg:not([class*='size-'])]:size-6",
} as const;

export interface MediaButtonOwnProps {
  /** What a press does: its name, and the words of its tooltip. */
  label: string;
  /** The key that does the same, such as `"m"`, for the tooltip and for screen readers. */
  shortcut?: string | undefined;
  /** Whether the label shows in a tooltip. Default `true`. */
  tooltip?: boolean | undefined;
}

export type MediaButtonProps = MediaButtonOwnProps &
  Omit<ButtonProps, keyof MediaButtonOwnProps | "aria-label">;

/** A button of your own in the player's size, with its icon as children and a tooltip that also shows in full screen. */
export const MediaButton = forwardRef<HTMLElement, MediaButtonProps>(function MediaButton(
  { label, shortcut, tooltip = true, variant = "ghost", size, className, ...props },
  ref,
) {
  const player = useInner();
  const key = player.shortcuts ? shortcut : undefined;
  return (
    <Tooltip disabled={!tooltip}>
      <TooltipTrigger
        ref={ref as ForwardedRef<HTMLButtonElement>}
        render={
          <Button
            data-slot="media-button"
            variant={variant}
            size={size ?? buttonSizes[player.size]}
            aria-label={label}
            aria-keyshortcuts={key && hotkeyAria(key)}
            className={mergeClassName(
              ["group-data-native/media:invisible", iconClasses[player.size]],
              className,
            )}
            suppressHydrationWarning
            {...props}
          />
        }
      />
      <TooltipContent container={player.container}>
        {label}
        {key && <TooltipShortcut>{hotkeyParts(key).join(" ")}</TooltipShortcut>}
      </TooltipContent>
    </Tooltip>
  );
});

/** What the finished button parts take: their words come from the player's `labels`. */
type FinishedButtonProps = Omit<MediaButtonProps, "label" | "shortcut">;

export type MediaPlayProps = FinishedButtonProps;

/** Plays and pauses, and plays again at the end. */
export const MediaPlay = forwardRef<HTMLElement, MediaPlayProps>(function MediaPlay(
  { children, ...props },
  ref,
) {
  const { store, labels } = useInner();
  const { paused, ended } = useMediaState(store, ({ paused, ended }) => ({ paused, ended }));
  return (
    <MediaButton
      ref={ref}
      data-slot="media-play"
      label={ended ? labels.replay : paused ? labels.play : labels.pause}
      shortcut="k"
      {...props}
      onClick={pressFirst(props.onClick, store.actions.toggle)}
    >
      {children ?? (ended ? <RotateCcwIcon aria-hidden="true" /> : <PlayPauseIcon on={!paused} />)}
    </MediaButton>
  );
});

/** The caller's handler, and then ours unless it was prevented. */
function pressFirst(theirs: ButtonProps["onClick"], ours: () => void): ButtonProps["onClick"] {
  return (event) => {
    theirs?.(event);
    if (!event.defaultPrevented) ours();
  };
}

export interface MediaSeekByOwnProps {
  /** How far to go, in seconds. Below 0 it goes back. Default `-10`. */
  seconds?: number | undefined;
}

export type MediaSeekByProps = MediaSeekByOwnProps & FinishedButtonProps;

/** Goes back or forward by some seconds. */
export const MediaSeekBy = forwardRef<HTMLElement, MediaSeekByProps>(function MediaSeekBy(
  { seconds = -10, children, ...props },
  ref,
) {
  const { store, labels } = useInner();
  const back = seconds < 0;
  const count = Math.abs(seconds);
  return (
    <MediaButton
      ref={ref}
      data-slot="media-seek-by"
      label={back ? labels.back(count) : labels.forward(count)}
      shortcut={count === 10 ? (back ? "j" : "l") : undefined}
      {...props}
      onClick={pressFirst(props.onClick, () => store.actions.seekBy(seconds))}
    >
      {children ?? (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          {/* An arrow round the number. It shows the way of the recording, not of the text. */}
          <path
            d="M12 4.5a8.5 8.5 0 1 1-8.2 6.2M12.5 1 9 4.5 12.5 8"
            transform={back ? undefined : "matrix(-1 0 0 1 24 0)"}
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="12"
            y="16"
            textAnchor="middle"
            fill="currentColor"
            fontSize={count > 99 ? 6 : 8}
            fontWeight="700"
          >
            {count}
          </text>
        </svg>
      )}
    </MediaButton>
  );
});

/** The two thin sliders. The room a finger needs is around the line, and in the thumb. */
const sliderClasses = {
  control:
    "group/slider relative flex h-6 w-full touch-none select-none items-center data-disabled:cursor-default not-data-disabled:cursor-(--glowyx-cursor-action,pointer)",
  track: "relative w-full",
  rail: "relative h-1 overflow-hidden rounded-full bg-input/60 transition-[height] duration-150 [print-color-adjust:exact] group-hover/slider:h-1.5 group-has-[:focus-visible]/slider:h-1.5 group-data-dragging/slider:h-1.5 motion-reduce:transition-none forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas]",
  fill: "absolute inset-y-0 start-0 bg-(--glowyx-media-player-fill,--theme(--color-primary)) forced-colors:bg-[Highlight]",
  thumb: [
    "size-6 rounded-full before:absolute before:inset-1.5 before:rounded-full before:bg-primary before:shadow-xs before:transition-[scale] before:duration-150 motion-reduce:before:transition-none forced-colors:before:bg-[ButtonText]",
    // Only where it can be shown: a finger has no hover.
    "[@media(hover:hover)]:not-has-[:focus]:not-group-hover/slider:not-group-data-dragging/slider:before:scale-0",
    "has-[:focus-visible]:before:ring-(length:--glowyx-ring-width,3px) has-[:focus-visible]:before:ring-ring has-[:focus-visible]:before:ring-offset-[length:var(--glowyx-ring-offset,2px)] has-[:focus-visible]:before:ring-offset-background",
    "data-keyed:before:ring-(length:--glowyx-ring-width,3px) data-keyed:before:ring-ring data-keyed:before:ring-offset-[length:var(--glowyx-ring-offset,2px)] data-keyed:before:ring-offset-background",
    "forced-colors:has-[:focus-visible]:outline-2 forced-colors:has-[:focus-visible]:outline-[Highlight] forced-colors:has-[:focus-visible]:outline-solid",
    "data-disabled:hidden",
  ].join(" "),
};

const share = (part: number) => `${Math.round(Math.min(1, Math.max(0, part)) * 100000) / 1000}%`;

export interface MediaSeekOwnProps {
  /** Small pictures for the places on the bar, from `parseVtt`. */
  thumbnails?: readonly MediaCue[] | undefined;
  /** The address of the file they came from, where the pictures' own addresses start. */
  thumbnailsUrl?: string | undefined;
}

/** The player keeps the place, so what a slider is told of it, and what it tells, isn't taken here. */
export type MediaSeekProps = MediaSeekOwnProps & { disabled?: boolean | undefined } & Omit<
    Slider.Root.Props<number>,
    | keyof MediaSeekOwnProps
    | keyof UseSeekSliderReturn["rootProps"]
    | "defaultValue"
    | "orientation"
    | "children"
  >;

/** The bar that shows how far it is, and goes to another place. */
export const MediaSeek = forwardRef<HTMLDivElement, MediaSeekProps>(function MediaSeek(
  { thumbnails, thumbnailsUrl, className, disabled, ...props },
  ref,
) {
  const player = useInner();
  const { store, labels, locale, chapters, preview } = player;
  const time = useMediaTime(store, { every: 0 });
  const duration = useDuration(player);
  const { seekable, buffered, live } = useMediaState(store, ({ seekable, buffered, live }) => ({
    seekable,
    buffered,
    live,
  }));
  // Of a live stream one may go back as far as it is kept, if that is worth a bar.
  const kept = live && seekable && seekable.end - seekable.start >= 30 ? seekable : null;
  const start = kept?.start ?? 0;
  const end = kept?.end ?? duration;
  const length = end === null ? 0 : end - start;

  const { shown, fraction, dragging, rootProps, thumbProps } = useSeekSlider({
    time,
    start,
    end,
    onSeek: store.actions.seek,
    onPreview: preview.set,
    settle: 250,
    text: (place) =>
      labels.position(
        spokenTime(place - start, locale),
        spokenTime(length, locale),
        chapterAt(chapters, place)?.text,
      ),
  });

  const rtl = useDirection() === "rtl";
  const [hovered, setHovered] = useState<number | null>(null);
  function onPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch" || length <= 0) return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const place = width > 0 ? (event.clientX - left) / width : 0;
    setHovered(Math.min(1, Math.max(0, rtl ? 1 - place : place)));
  }
  const pointed = length <= 0 ? null : dragging ? fraction : hovered;

  // Small gaps in the line where a chapter begins.
  const gaps = chapters
    .map((chapter) => (length > 0 ? (chapter.start - start) / length : 0))
    .filter((at) => at > 0.002 && at < 0.998)
    .sort((a, b) => a - b)
    .map((at) => `#000 calc(${share(at)} - 1px),#0000 0 calc(${share(at)} + 1px),#000 0`);
  const mask =
    gaps.length > 0 ? `linear-gradient(to ${rtl ? "left" : "right"},${gaps.join(",")})` : undefined;

  return (
    <Slider.Root
      ref={ref}
      data-slot="media-seek"
      className={mergeClassName(
        "min-w-24 flex-1 px-1.5 group-data-native/media:invisible",
        className,
      )}
      {...props}
      {...rootProps}
      disabled={disabled || rootProps.disabled}
    >
      <Slider.Control
        data-slot="media-seek-control"
        data-base-ui-swipe-ignore="x"
        className={sliderClasses.control}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHovered(null)}
      >
        <Slider.Track data-slot="media-seek-track" className={sliderClasses.track}>
          <span
            data-slot="media-seek-rail"
            className={cn(sliderClasses.rail, "block")}
            style={mask ? { maskImage: mask } : undefined}
          >
            {length > 0 &&
              buffered.map((range) => (
                <span
                  key={range.start}
                  data-slot="media-seek-buffered"
                  className="absolute inset-y-0 bg-input forced-colors:hidden"
                  style={{
                    insetInlineStart: share((range.start - start) / length),
                    width: share((range.end - range.start) / length),
                  }}
                />
              ))}
            <span
              data-slot="media-seek-played"
              className={sliderClasses.fill}
              style={{ width: share(fraction) }}
            />
          </span>
          <Slider.Thumb
            data-slot="media-seek-thumb"
            aria-label={labels.seek}
            className={sliderClasses.thumb}
            {...thumbProps}
          />
        </Slider.Track>
        {pointed !== null && (
          <SeekPreview
            at={pointed}
            time={dragging ? shown : start + pointed * length}
            shownTime={(dragging ? shown : start + pointed * length) - start}
            rtl={rtl}
            hours={length >= 3600}
            chapter={chapterAt(chapters, start + pointed * length)?.text}
            thumbnails={thumbnails}
            thumbnailsUrl={thumbnailsUrl}
          />
        )}
      </Slider.Control>
    </Slider.Root>
  );
});

/** What is at the place under the pointer. Decoration: the slider's own value says it in words. */
function SeekPreview({
  at,
  time,
  shownTime,
  rtl,
  hours,
  chapter,
  thumbnails,
  thumbnailsUrl,
}: Pick<MediaSeekOwnProps, "thumbnails" | "thumbnailsUrl"> & {
  at: number;
  time: number;
  shownTime: number;
  rtl: boolean;
  hours: boolean;
  chapter: string | undefined;
}) {
  const picture = thumbnails && thumbnailAt(thumbnails, time, thumbnailsUrl);
  return (
    <span
      aria-hidden="true"
      data-slot="media-seek-preview"
      className="pointer-events-none absolute bottom-full mb-1 flex w-max max-w-full flex-col items-center gap-1 rounded-md border border-border bg-popover px-2 py-1 text-popover-foreground text-xs tabular-nums has-[[data-slot=media-seek-thumbnail]]:px-1"
      // Moved back by its own width as it goes along, so it never leaves the bar.
      style={{ insetInlineStart: share(at), translate: `${(rtl ? 1 : -1) * at * 100}%` }}
    >
      {picture && (
        <span
          data-slot="media-seek-thumbnail"
          className="block aspect-video w-40 max-w-full rounded-sm bg-center bg-contain bg-no-repeat"
          style={
            {
              backgroundImage: `url(${JSON.stringify(picture.src)})`,
              ...(picture.width && {
                aspectRatio: "auto",
                width: picture.width,
                height: picture.height,
                backgroundSize: "auto",
                backgroundPosition: `${-picture.x}px ${-picture.y}px`,
              }),
            } as CSSProperties
          }
        />
      )}
      {chapter && (
        <span data-slot="media-seek-preview-chapter" className="line-clamp-2 max-w-48 text-center">
          {chapter}
        </span>
      )}
      <span>{formatClock(shownTime, { hours })}</span>
    </span>
  );
}

export interface MediaTimeOwnProps {
  /** Which time: where it is, the whole length, what is left, or the first two. Default `"both"`. */
  show?: "both" | "current" | "duration" | "remaining" | undefined;
}

export type MediaTimeProps = MediaTimeOwnProps & Omit<PartProps<"span">, "children">;

const nothing = () => () => {};

/** Where the recording is, as a clock. While the seek bar is dragged it follows the thumb. */
export const MediaTime = forwardRef<HTMLSpanElement, MediaTimeProps>(function MediaTime(
  { show = "both", ...props },
  ref,
) {
  const player = useInner();
  const { store, labels, locale, preview, size } = player;
  const played = useMediaTime(store);
  const dragged = useSyncExternalStore(
    show === "duration" ? nothing : preview.subscribe,
    preview.get,
    () => null,
  );
  const time = dragged ?? played;
  const duration = useDuration(player);
  const live = useMediaState(store, (state) => state.live);

  const hours = (duration ?? 0) >= 3600;
  const total = duration ?? Number.NaN;
  const left = Math.max(0, total - time);
  const clock = (seconds: number) => formatClock(seconds, { hours });
  const texts = {
    both: [
      `${clock(time)} / ${clock(total)}`,
      labels.position(spokenTime(time, locale), spokenTime(total, locale), undefined),
    ],
    current: [clock(time), spokenTime(time, locale)],
    duration: [clock(total), spokenTime(total, locale)],
    remaining: [`-${clock(left)}`, labels.remaining(spokenTime(left, locale))],
  } as const;
  const isLive = live && show !== "current";
  const [written, spoken] = isLive ? [labels.live, ""] : texts[show];
  return usePart(
    "span",
    "media-time",
    cn(
      "relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-1 tabular-nums group-data-native/media:invisible",
      size === "sm" ? "text-xs" : "text-sm",
    ),
    {
      ...props,
      children: isLive ? (
        <>
          <span
            aria-hidden="true"
            data-slot="media-time-dot"
            className="size-2 rounded-full bg-destructive forced-colors:bg-[Highlight]"
          />
          <span>{written}</span>
        </>
      ) : (
        <>
          {/* A clock is read as "one colon oh five", or as a time of day. */}
          <span aria-hidden="true" dir="ltr">
            {duration === null && show === "remaining" ? clock(total) : written}
          </span>
          {(duration !== null || show === "current") && (
            <span data-slot="media-time-spoken" className="sr-only" suppressHydrationWarning>
              {spoken}
            </span>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

export type MediaTitleProps = PartProps<"div">;

/** What is played, and below it the chapter. Without children it writes the player's `label`. */
export const MediaTitle = forwardRef<HTMLDivElement, MediaTitleProps>(function MediaTitle(
  { children, ...props },
  ref,
) {
  const { store, label, chapters, size } = useInner();
  const chapter = useMediaState(store, ({ time }) => chapterAt(chapters, time)?.text);
  return usePart(
    "div",
    "media-title",
    cn("wrap-break-word min-w-0 flex-1 px-1", size === "sm" ? "text-xs" : "text-sm"),
    {
      ...props,
      children: (
        <>
          <div data-slot="media-title-text" className="line-clamp-2 font-medium">
            {children ?? label}
          </div>
          {chapters.length > 0 && (
            // Its line is there from the start, so that nothing moves when the first one begins.
            <div data-slot="media-title-chapter" className="truncate text-muted-foreground">
              {chapter ?? "\u00a0"}
            </div>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

export interface MediaVolumeOwnProps {
  /**
   * Whether a slider stands beside the button. It is left out in a narrow bar, and on an iPhone, where
   * only the phone's own buttons change the volume. Default `true`.
   */
  slider?: boolean | undefined;
}

export type MediaVolumeProps = MediaVolumeOwnProps & Omit<PartProps<"div">, "children">;

/** Mutes, and sets the volume. */
export const MediaVolume = forwardRef<HTMLDivElement, MediaVolumeProps>(function MediaVolume(
  { slider = true, ...props },
  ref,
) {
  const { store, labels, locale } = useInner();
  const { volume, muted, canSetVolume } = useMediaState(
    store,
    ({ volume, muted, canSetVolume }) => ({ volume, muted, canSetVolume }),
  );
  const silent = muted || volume === 0;
  const heard = silent ? 0 : volume;
  const Icon = silent ? VolumeXIcon : volume < 0.5 ? Volume1Icon : Volume2Icon;
  return usePart(
    "div",
    "media-volume",
    "flex shrink-0 items-center",
    {
      ...props,
      children: (
        <>
          <MediaButton
            data-slot="media-mute"
            label={silent ? labels.unmute : labels.mute}
            shortcut="m"
            onClick={() => toggleSound(store)}
          >
            <Icon aria-hidden="true" />
          </MediaButton>
          {slider && canSetVolume && (
            <Slider.Root
              data-slot="media-volume-slider"
              className="@max-sm/controls:hidden w-20 px-2 group-data-native/media:invisible"
              value={heard}
              max={1}
              step={0.05}
              largeStep={0.2}
              format={{ style: "percent" }}
              locale={locale}
              onValueChange={(next: number) => store.actions.setVolume(next)}
            >
              <Slider.Control
                data-slot="media-volume-control"
                data-base-ui-swipe-ignore="x"
                className={sliderClasses.control}
              >
                <Slider.Track data-slot="media-volume-track" className={sliderClasses.track}>
                  <span data-slot="media-volume-rail" className={cn(sliderClasses.rail, "block")}>
                    <span
                      data-slot="media-volume-level"
                      className={sliderClasses.fill}
                      style={{ width: share(heard) }}
                    />
                  </span>
                  <Slider.Thumb
                    data-slot="media-volume-thumb"
                    aria-label={labels.volume}
                    className={sliderClasses.thumb}
                  />
                </Slider.Track>
              </Slider.Control>
            </Slider.Root>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

export type MediaFullscreenProps = FinishedButtonProps;

/** Fills the screen with the player. It draws nothing where that can't be done. */
export const MediaFullscreen = forwardRef<HTMLElement, MediaFullscreenProps>(
  function MediaFullscreen({ children, ...props }, ref) {
    const { fullscreen, labels } = useInner();
    if (!fullscreen.supported) return null;
    const Icon = fullscreen.active ? MinimizeIcon : MaximizeIcon;
    return (
      <MediaButton
        ref={ref}
        data-slot="media-fullscreen"
        label={fullscreen.active ? labels.exitFullscreen : labels.enterFullscreen}
        shortcut="f"
        {...props}
        onClick={pressFirst(props.onClick, fullscreen.toggle)}
      >
        {children ?? <Icon aria-hidden="true" />}
      </MediaButton>
    );
  },
);

export type MediaSpinnerProps = Omit<PartProps<"div">, "children">;

/** Turns while the recording should play and has nothing to play. */
export const MediaSpinner = forwardRef<HTMLDivElement, MediaSpinnerProps>(
  function MediaSpinner(props, ref) {
    const { store, labels, surface } = useInner();
    const waiting = useMediaState(store, (state) => state.waiting && !state.error);
    const over = surface === "over-video";
    return usePart(
      "div",
      "media-spinner",
      over
        ? "dark pointer-events-none absolute inset-0 flex items-center justify-center text-foreground"
        : "flex size-6 shrink-0 items-center justify-center",
      {
        ...props,
        children: waiting && (
          <Spinner
            label={labels.loading}
            className={
              over
                ? "size-10 rounded-full bg-background/60 p-1 forced-colors:bg-[Canvas]"
                : "size-5 text-muted-foreground"
            }
          />
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type MediaErrorProps = PartProps<"div">;

/** Says why nothing plays, with a button to try again. Children stand in place of the sentence. */
export const MediaError = forwardRef<HTMLDivElement, MediaErrorProps>(function MediaError(
  { children, ...props },
  ref,
) {
  const { store, labels, surface, container } = useInner();
  const error = useMediaState(store, (state) => state.error);
  const over = surface === "over-video";
  // The bar goes when this comes, and with it a button that may have the focus.
  useIsomorphicLayoutEffect(() => {
    const root = container.current;
    if (error && over && root?.contains(document.activeElement))
      root.focus({ preventScroll: true });
  }, [error, over, container]);
  const part = usePart(
    "div",
    "media-error",
    cn(
      "flex items-center gap-3 text-sm",
      over
        ? "dark absolute inset-0 flex-col justify-center-safe overflow-y-auto rounded-[inherit] bg-background/85 px-6 py-3 text-center text-foreground forced-colors:bg-[Canvas]"
        : "flex-wrap justify-between px-4 py-3",
    ),
    {
      ...props,
      children: (
        <>
          <div data-slot="media-error-text" className="wrap-break-word min-w-0">
            {children ?? (error && labels.error(error))}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              // This button is about to go, and the focus with it.
              container.current?.focus({ preventScroll: true });
              store.actions.retry();
            }}
          >
            {labels.retry}
          </Button>
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { role: "alert" },
  );
  return error ? part : null;
});
