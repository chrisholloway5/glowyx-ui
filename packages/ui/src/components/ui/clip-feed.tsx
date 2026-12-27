"use client";

import { cn } from "cn";
import {
  CaptionsIcon,
  CaptionsOffIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  PlayIcon,
  Volume2Icon,
  VolumeXIcon,
} from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useInView } from "../../hooks/use-in-view.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { createMediaStore, type MediaStore, useMediaState } from "../../hooks/use-media-state.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { usePageVisible } from "../../hooks/use-page-visible.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { createWheelSteps } from "../../lib/clip-feed-wheel.js";
import { isEditable, matchesHotkey } from "../../lib/hotkey.js";
import { captionsOf } from "../../lib/media-captions.js";
import { observeSize } from "../../lib/observe-size.js";
import { findScroller } from "../../lib/scroll-range.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { PlayPauseIcon } from "../icons/play-pause-icon.js";
import { Button, type ButtonProps } from "./button.js";
import { Image } from "./image.js";
import {
  MediaElement,
  MediaError,
  MediaPlayer,
  type MediaPlayerLabels,
  type MediaPlayerProps,
  type MediaSource,
  MediaSpinner,
  type MediaTrack,
  useMediaPlayer,
} from "./media-player.js";
import { MediaCaptions } from "./media-player-options.js";
import { Spinner } from "./spinner.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";

/** Every word it writes. */
export interface ClipFeedLabels
  extends Pick<
    MediaPlayerLabels,
    "play" | "pause" | "mute" | "unmute" | "loading" | "error" | "retry"
  > {
  /** The button that turns the captions of all clips off and on. */
  captions: string;
  next: string;
  previous: string;
  /** Said while more clips come. */
  loadingMore: string;
  /** Shown when `onLoadMore` failed, beside `retry`. */
  loadError: string;
}

const defaultLabels: Omit<ClipFeedLabels, "loading" | "error"> = {
  play: "Play",
  pause: "Pause",
  mute: "Mute",
  unmute: "Unmute",
  retry: "Try again",
  captions: "Captions",
  next: "Next clip",
  previous: "Previous clip",
  loadingMore: "Loading more clips",
  loadError: "The next clips didn’t load.",
};

const ITEM = "[data-slot=clip-feed-item]";
/** Page Up and Page Down belong to these themselves. */
const PAGED =
  "input,[role=slider],[role=spinbutton],[role=listbox],[role=combobox],[role=menu],[role=tree],[role=grid]";
/** So many clips before the end the next ones are asked for. */
const AHEAD = 2;
/** How long a glide to the next clip may take, in ms. Until then the clips that it passes don't count. */
const GLIDE = 1000;

/** Whether the visitor has asked the browser to save data. Only Chromium tells. */
const savesData = () =>
  (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
const subscribeToNothing = () => () => {};

/** One store for each clip, for as long as the feed is there. */
function createStores(): (id: string) => MediaStore {
  const stores = new Map<string, MediaStore>();
  return (id) => {
    const store = stores.get(id) ?? createMediaStore();
    stores.set(id, store);
    return store;
  };
}

/** What `useClipFeed` gives. */
export interface ClipFeedContextValue {
  /** The id of the clip in view. `""` as long as there is none. */
  value: string;
  hasNext: boolean;
  hasPrevious: boolean;
  /** Goes to the next clip. */
  next: () => void;
  /** Goes back to the clip before. */
  previous: () => void;
  /** Whether the whole feed is without sound. */
  muted: boolean;
  setMuted: (muted: boolean) => void;
  /** The state and the actions of the clip in view, for `useMediaState` and `useMediaTime`. */
  store: MediaStore;
}

interface Inner extends ClipFeedContextValue {
  /** Where the clip in view stands. */
  at: number;
  /** How many there are, or -1 while nobody knows. */
  size: number;
  actions: "over" | "beside";
  labels: Partial<ClipFeedLabels> | undefined;
  /** Whether clips start by themselves. */
  auto: boolean;
  saves: boolean;
  /** Whether the clip in view is to run now. */
  plays: boolean;
  /** Whether a clip runs as soon as it is in view. */
  wants: (id: string) => boolean;
  /** Somebody has paused a clip, or started it. */
  hold: (id: string, paused: boolean) => void;
  /** The last clip that began to run. */
  ran: string;
  setRan: (id: string) => void;
  captions: boolean;
  storeOf: (id: string) => MediaStore;
  /** A clip goes, and the focus is in it. */
  lose: () => void;
}

const FeedContext = createContext<Inner | null>(null);
const PlaceContext = createContext(0);

function useInner(): Inner {
  const context = useContext(FeedContext);
  if (!context) throw new Error("Glowyx UI: this part of a clip feed must be inside ClipFeed.");
  return context;
}

/** The clip in view and the way to the others, for a part of your own in a ClipFeed. */
export function useClipFeed(): ClipFeedContextValue {
  const { value, hasNext, hasPrevious, next, previous, muted, setMuted, store } = useInner();
  return { value, hasNext, hasPrevious, next, previous, muted, setMuted, store };
}

/** Light on a dark circle, so that it can be seen on any picture, in light mode too. */
const circle =
  "rounded-full bg-black/60 text-white hover:bg-black/80 hover:text-white forced-colors:bg-[ButtonFace] forced-colors:text-[ButtonText]";

/** The place of a clip: as high as the feed and upright, but never wider than the feed. */
const frame =
  "aspect-9/16 h-[100cqh] w-auto max-w-full shrink-0 rounded-none [@container_clip-feed_(min-aspect-ratio:5/8)]:my-2 [@container_clip-feed_(min-aspect-ratio:5/8)]:h-[calc(100cqh-1rem)] [@container_clip-feed_(min-aspect-ratio:5/8)]:rounded-(--glowyx-clip-feed-radius,var(--glowyx-radius-media,--theme(--radius-xl)))";

/** A button of the feed itself, with its name in a tooltip. */
function FeedButton({
  label,
  className,
  ...props
}: { label: string; className?: string } & Omit<ButtonProps, "aria-label" | "className">) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            size="icon-lg"
            aria-label={label}
            className={cn("[&_svg:not([class*='size-'])]:size-5", className)}
            {...props}
          />
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

const itemsIn = (feed: Element | null) => [...(feed?.querySelectorAll<HTMLElement>(ITEM) ?? [])];

export interface ClipFeedOwnProps {
  /** What is in it, for screen readers, such as "Clips from the harbour". */
  label: string;
  /** The `value` of the clip in view, when you hold it. */
  value?: string | undefined;
  /** The `value` of the clip to begin with. Default the first one. */
  defaultValue?: string | undefined;
  /** Called with the `value` of the clip that has come into view. */
  onValueChange?: ((value: string) => void) | undefined;
  /** Whether all clips are without sound, when you hold it. */
  muted?: boolean | undefined;
  /** Whether they begin without sound. Browsers let nothing else start by itself. Default `true`. */
  defaultMuted?: boolean | undefined;
  /** Called when somebody turns the sound on or off, and when the browser refused it. */
  onMutedChange?: ((muted: boolean) => void) | undefined;
  /**
   * Whether the clip in view plays by itself. Not for somebody who asks for reduced motion or saves
   * data: then each clip waits for a press. Default `true`.
   */
  autoPlay?: boolean | undefined;
  /** Where ClipFeedActions stand if there is room beside the clip. Default `"over"`. */
  actions?: "over" | "beside" | undefined;
  /** Whether more clips may come. Default `false`. */
  hasMore?: boolean | undefined;
  /**
   * Called once when two clips are left, to put more behind yours. If it returns a promise, a spinner
   * shows until it settles, and a rejection offers to try again.
   */
  onLoadMore?: (() => unknown) | undefined;
  /** More clips are on their way, if `onLoadMore` returns no promise. Default `false`. */
  loading?: boolean | undefined;
  /** Your words in place of the English ones. */
  labels?: Partial<ClipFeedLabels> | undefined;
  /** The clips. Each child is one: a ClipFeedItem, or a component of yours that draws one. */
  children?: ReactNode | undefined;
}

export type ClipFeedProps = ClipFeedOwnProps & Omit<PartProps<"div">, keyof ClipFeedOwnProps>;

/** Short upright videos one under the other. The one in view plays, and one swipe goes to the next. */
export const ClipFeed = forwardRef<HTMLDivElement, ClipFeedProps>(function ClipFeed(
  {
    label,
    value: givenValue,
    defaultValue,
    onValueChange,
    muted: givenMuted,
    defaultMuted = true,
    onMutedChange,
    autoPlay = true,
    actions = "over",
    hasMore = false,
    onLoadMore,
    loading = false,
    labels,
    children,
    ...props
  },
  ref,
) {
  const words = { ...defaultLabels, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(root, ref);
  const scroller = useRef<HTMLDivElement>(null);
  const [storeOf] = useState(createStores);
  const { announce, region } = useAnnounce();

  // ---- The clips, and the one in view.

  const idOf = (clip: ReactNode) => {
    const value = (clip as ReactElement<{ value?: unknown }>).props.value;
    return typeof value === "string" ? value : undefined;
  };
  const known = new Set<string>();
  // A server that sends pages while clips are added sends some of them twice.
  const clips = Children.toArray(children).filter((clip) => {
    if (!isValidElement(clip)) return false;
    const id = idOf(clip);
    return id === undefined || known.size < known.add(id).size;
  });
  /** The ids as the page has them: a component around a clip doesn't tell. */
  const [drawn, setDrawn] = useState<readonly string[]>([]);
  const ids = clips.map((clip, index) => idOf(clip) ?? drawn[index] ?? "");
  useIsomorphicLayoutEffect(() => {
    const now = itemsIn(scroller.current).map((item) => item.dataset.value ?? "");
    if (now.some((id, index) => id !== ids[index])) setDrawn(now);
  });

  const [value, setValue] = useControllableState<string | undefined>({
    value: givenValue,
    defaultValue,
    onValueChange: (next) => next !== undefined && onValueChange?.(next),
  });
  // Right from the start: in a render that follows on a state set in one, React 18 asks a server's page for what
  // only the browser knows, such as reduced motion.
  const [last, setLast] = useState<{ id: string; at: number; found: boolean } | undefined>(() => {
    const found = value === undefined || ids.includes(value);
    const at = value === undefined || !found ? 0 : ids.indexOf(value);
    const id = value ?? ids[at];
    return ids[at] && id ? { id, at, found } : undefined;
  });
  const wanted = value ?? last?.id;
  const found = wanted === undefined ? -1 : ids.indexOf(wanted);
  // A clip that was taken away leaves its place to the next one.
  const place = last && last.id === wanted ? Math.min(last.at, ids.length - 1) : 0;
  const at = Math.max(0, found >= 0 ? found : place);
  const id = ids[at] ?? "";
  const isGone = found < 0 && last?.id === wanted && Boolean(last?.found);
  const mark = value ?? id;
  if (id && (last?.id !== mark || last.at !== at || (found >= 0 && !last.found)))
    setLast({ id: mark, at, found: found >= 0 || isGone || value === undefined });
  useEffect(() => {
    if (isGone && value !== undefined && id) setValue(id);
  }, [isGone, value, id, setValue]);

  // ---- The place of the scroller.

  /** The clip at which the scroller stands, or to which it is on its way. */
  const stands = useRef(0);
  const glides = useRef(false);
  const glide = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const look = useStableCallback(() => {
    const box = scroller.current;
    if (!box?.clientHeight || ids.length === 0) return;
    const seen = Math.min(Math.round(box.scrollTop / box.clientHeight), ids.length - 1);
    if (glide.current !== undefined) {
      if (seen !== stands.current) return;
      clearTimeout(glide.current);
      glide.current = undefined;
    }
    if (seen === stands.current) return;
    stands.current = seen;
    setValue(ids[seen]);
  });
  const reach = useStableCallback((smooth: boolean) => {
    const box = scroller.current;
    stands.current = at;
    clearTimeout(glide.current);
    glide.current = undefined;
    const top = at * (box?.clientHeight ?? 0);
    if (!box || Math.abs(box.scrollTop - top) < 1) return;
    box.scrollTo?.({ top, behavior: smooth ? "smooth" : "instant" });
    if (smooth)
      glide.current = setTimeout(() => {
        glide.current = undefined;
        look();
      }, GLIDE);
  });
  // A clip that goes, as after "Not for me", would leave the focus to the page.
  const isLost = useRef(false);
  const [lose] = useState(() => () => {
    isLost.current = true;
  });
  useIsomorphicLayoutEffect(() => {
    if (!isLost.current) return;
    isLost.current = false;
    const items = itemsIn(scroller.current);
    items[Math.min(at, items.length - 1)]?.focus({ preventScroll: true });
  });
  // Before the page is painted, so that clips which come in above don't move the one in view.
  useIsomorphicLayoutEffect(() => {
    if (stands.current !== at) reach(glides.current);
    glides.current = false;
  }, [at, id, reach]);
  useEffect(() => {
    const stop = scroller.current && observeSize(scroller.current, () => reach(false));
    return () => {
      stop?.();
      clearTimeout(glide.current);
    };
  }, [reach]);

  // ---- What plays.

  const reduced = useReducedMotion();
  const saves = useSyncExternalStore(subscribeToNothing, savesData, () => false);
  const auto = autoPlay && !reduced && !saves;
  /** The clips that somebody has paused. They stay so when one comes back to them. */
  const [held, setHeld] = useState<readonly string[]>([]);
  /** The clip that somebody has started, where none starts by itself. */
  const [started, setStarted] = useState<string>();
  if (started !== undefined && started !== id) setStarted(undefined);
  const wants = (clip: string) => !held.includes(clip) && (auto || started === clip);
  const hold = useStableCallback((clip: string, paused: boolean) => {
    setHeld((clips) => [...clips.filter((other) => other !== clip), ...(paused ? [clip] : [])]);
    setStarted(paused ? undefined : clip);
  });
  const isVisible = usePageVisible();
  const isInView = useInView(root, { amount: 0.5, initial: true });
  const [ran, setRan] = useState("");

  const [muted, setMutedState] = useControllableState<boolean>({
    value: givenMuted,
    defaultValue: defaultMuted,
    onValueChange: onMutedChange,
    name: "muted",
  });
  const setMuted = useStableCallback((next: boolean) => {
    // In the press itself, and for the neighbours too: a phone allows sound film by film.
    for (const near of ids.slice(Math.max(0, at - 1), at + 2)) storeOf(near).actions.setMuted(next);
    setMutedState(next);
  });
  const [captions, setCaptions] = useState(true);

  const store = storeOf(id);
  const isBlocked = useMediaState(store, (state) => state.autoplayBlocked);
  const isRunning = wants(id) && !isBlocked;
  // The element tells what became of it, and `hold` hears of that.
  const toggle = () => (isRunning ? store.actions.pause() : store.actions.play());

  // ---- The way to the others.

  const go = useStableCallback((to: number, withFocus = false): boolean => {
    const next = ids[to];
    if (next === undefined) return false;
    const item = itemsIn(scroller.current)[to];
    glides.current = !reduced && Math.abs(to - at) === 1;
    if (withFocus) item?.focus({ preventScroll: true });
    // The focus stays on the button, so somebody who can't see hears where they are.
    else announce(item?.getAttribute("aria-label") ?? "");
    setValue(next);
    return true;
  });
  const [way] = useState(() => ({
    next: (from: number) => go(from + 1),
    previous: (from: number) => go(from - 1),
  }));

  // A finger swipes one clip further by itself. Not by onWheel, which can't keep the browser from scrolling.
  const step = useStableCallback((by: number) => go(at + by));
  const hasClip = useStableCallback((by: number) => ids[at + by] !== undefined);
  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const stepOf = createWheelSteps();
    /** The way in which the page goes on, as there was no clip: 1 down, -1 up, or 0. */
    let leaves = 0;
    const onWheel = (event: WheelEvent) => {
      const { deltaX, deltaY, deltaMode, ctrlKey, shiftKey, target, timeStamp } = event;
      const isOurs = Math.abs(deltaY) > Math.abs(deltaX) && !ctrlKey && !shiftKey;
      // A list in a clip that scrolls by itself keeps the wheel.
      if (!isOurs || findScroller(target as Element, "y") !== box) return;
      const by = stepOf(deltaY * (deltaMode === 0 ? 1 : 33), timeStamp);
      // At either end the page goes on. Not once there is a clip again, from the first small move on: a
      // browser that is left that one takes the whole roll, and passes several clips.
      if (by !== 0) leaves = step(by) ? 0 : by;
      else if (leaves * deltaY < 0 || hasClip(leaves)) leaves = 0;
      if (leaves === 0) event.preventDefault();
    };
    box.addEventListener("wheel", onWheel, { passive: false });
    return () => box.removeEventListener("wheel", onWheel);
  }, [step, hasClip]);

  /** The last thing before the clips that Tab reaches, or the first one after them. */
  const leave = (back: boolean): boolean => {
    const box = scroller.current as HTMLElement;
    const page = box.closest("[role=dialog],[role=alertdialog]") ?? box.ownerDocument.body;
    const side = back ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
    const stops = tabbableIn(page).filter(
      (stop) => !box.contains(stop) && box.compareDocumentPosition(stop) & side,
    );
    const stop = back ? stops.pop() : stops[0];
    stop?.focus();
    return stop !== undefined;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const from = event.target as Element;
    // A menu of a clip is elsewhere in the page, and its keys still come by here.
    if (event.defaultPrevented || !root.current?.contains(from) || isEditable(from)) return;
    const isInFeed = Boolean(scroller.current?.contains(from));
    const isOnClip = from.matches(ITEM);
    const keeps = from.closest(PAGED) !== null;
    const turn = (by: number) => () => go(at + by, isInFeed);
    const once = (act: () => void) => () => {
      if (!event.repeat) act();
      return true;
    };
    const acts: Record<string, (() => boolean) | false> = {
      pagedown: !keeps && turn(1),
      pageup: !keeps && turn(-1),
      arrowdown: isOnClip && turn(1),
      arrowup: isOnClip && turn(-1),
      "ctrl+end": isInFeed && (() => leave(false)),
      "ctrl+home": isInFeed && (() => leave(true)),
      space: isOnClip && once(toggle),
      k: once(toggle),
      m: once(() => setMuted(!muted)),
      c: once(() => setCaptions(!captions)),
    };
    for (const [key, act] of Object.entries(acts)) {
      // At either end the page scrolls as ever.
      if (act && matchesHotkey(event, key) && act()) event.preventDefault();
    }
  };

  // ---- More clips.

  const {
    run: load,
    pending,
    error,
  } = useAsyncAction<void>(async () => {
    await onLoadMore?.();
  });
  const isBusy = loading || pending;
  const end = ids[ids.length - 1] ?? "";
  const isNearEnd = ids.length - 1 - at <= AHEAD;
  /** The last clip when more were asked for. */
  const asked = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!hasMore || !onLoadMore || loading || !isNearEnd || asked.current === end) return;
    asked.current = end;
    void load();
  }, [hasMore, onLoadMore, loading, isNearEnd, end, load]);

  // ---- Drawn.

  const tracks = captionsOf(store);
  const hasCaptions = useSyncExternalStore(
    tracks.subscribe,
    () => tracks.getState().tracks.length > 0,
    () => false,
  );
  const SoundIcon = muted ? VolumeXIcon : Volume2Icon;
  const context: Inner = {
    value: id,
    at,
    size: hasMore ? -1 : ids.length,
    hasNext: at < ids.length - 1,
    hasPrevious: at > 0,
    next: () => void way.next(at),
    previous: () => void way.previous(at),
    muted,
    setMuted,
    store,
    actions,
    labels,
    auto,
    saves,
    plays: wants(id) && isVisible && isInView,
    wants,
    hold,
    ran,
    setRan,
    captions,
    storeOf,
    lose,
  };

  return (
    <FeedContext.Provider value={context}>
      {usePart(
        "div",
        "clip-feed",
        "group/clip-feed relative isolate h-svh w-full min-w-0 [container:clip-feed/size]",
        {
          ...props,
          children: (
            <>
              {region}
              {ids.length > 0 && (
                // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form.
                <div
                  role="group"
                  aria-label={label}
                  data-slot="clip-feed-controls"
                  className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center print:hidden [@media(scripting:none)]:hidden"
                >
                  <div data-slot="clip-feed-frame" className={cn(frame, "relative")}>
                    <div
                      data-slot="clip-feed-switches"
                      className="dark pointer-events-auto absolute end-3 top-3 flex gap-2"
                    >
                      <FeedButton
                        data-slot="clip-feed-play"
                        label={isRunning ? words.pause : words.play}
                        className={circle}
                        onClick={toggle}
                      >
                        <PlayPauseIcon on={isRunning} />
                      </FeedButton>
                      {hasCaptions && (
                        <FeedButton
                          data-slot="clip-feed-captions"
                          label={words.captions}
                          aria-pressed={captions}
                          className={circle}
                          onClick={() => setCaptions(!captions)}
                        >
                          {captions ? (
                            <CaptionsIcon aria-hidden="true" />
                          ) : (
                            <CaptionsOffIcon aria-hidden="true" />
                          )}
                        </FeedButton>
                      )}
                      <FeedButton
                        data-slot="clip-feed-sound"
                        label={muted ? words.unmute : words.mute}
                        className={circle}
                        onClick={() => setMuted(!muted)}
                      >
                        <SoundIcon aria-hidden="true" />
                      </FeedButton>
                    </div>
                  </div>
                  {/* Where there is no room for them they show as soon as the keyboard reaches them. */}
                  <div
                    data-slot="clip-feed-ways"
                    className="absolute start-3 top-1/2 flex -translate-y-1/2 flex-col gap-3 focus-within:pointer-events-auto [@container_clip-feed_not_(min-aspect-ratio:5/4)]:not-focus-within:opacity-0 [@container_clip-feed_(min-aspect-ratio:5/4)]:pointer-events-auto [@container_clip-feed_(min-aspect-ratio:5/4)]:start-auto [@container_clip-feed_(min-aspect-ratio:5/4)]:end-4"
                  >
                    <FeedButton
                      data-slot="clip-feed-previous"
                      variant="secondary"
                      label={words.previous}
                      disabled={at === 0}
                      focusableWhenDisabled
                      onClick={context.previous}
                    >
                      <ChevronUpIcon aria-hidden="true" />
                    </FeedButton>
                    <FeedButton
                      data-slot="clip-feed-next"
                      variant="secondary"
                      label={words.next}
                      disabled={at >= ids.length - 1}
                      focusableWhenDisabled
                      onClick={context.next}
                    >
                      <ChevronDownIcon aria-hidden="true" />
                    </FeedButton>
                  </div>
                </div>
              )}
              <div
                ref={scroller}
                data-slot="clip-feed-scroller"
                className="h-full snap-y snap-mandatory overflow-y-auto [overflow-anchor:none] [scrollbar-width:none]"
                onScroll={look}
              >
                {/* Not busy while more is on its way: some screen readers leave out all that is busy. */}
                <div
                  role="feed"
                  aria-label={label}
                  data-slot="clip-feed-items"
                  className={cn("flex flex-col items-center", ids.length === 0 && "hidden")}
                >
                  {clips.map((clip, index) => (
                    <PlaceContext.Provider key={(clip as ReactElement).key} value={index}>
                      {clip}
                    </PlaceContext.Provider>
                  ))}
                </div>
                {(isBusy || Boolean(error)) && (
                  <div
                    data-slot="clip-feed-more"
                    className={cn(
                      "flex snap-end flex-col items-center justify-center gap-3 p-4 text-center text-muted-foreground text-sm",
                      ids.length === 0 ? "h-full" : "min-h-24",
                    )}
                  >
                    {isBusy ? (
                      <Spinner size="md" label={words.loadingMore} />
                    ) : (
                      <>
                        <span role="alert">{words.loadError}</span>
                        <Button variant="outline" size="sm" onClick={() => void load()}>
                          {words.retry}
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </>
          ),
        },
        merged as unknown as ForwardedRef<HTMLElement>,
        { onKeyDown, "data-actions": actions, "data-muted": muted ? "" : undefined },
      )}
    </FeedContext.Provider>
  );
});

export interface ClipFeedItemOwnProps {
  /** What tells this clip from the others for good, such as its id. */
  value: string;
  /** What it shows, such as "Fog comes in over the pier". It names the clip. */
  label: string;
  /** The address of the film. As long as there is none, the poster stands there. */
  src?: string | undefined;
  /** The same film in several formats: the browser takes the first it can play. */
  sources?: readonly MediaSource[] | undefined;
  /** The address of the picture that stands until it plays, in the shape of the film. */
  poster?: string | undefined;
  /** Files with captions. They show from the start, as the sound is off. */
  captions?: readonly Omit<MediaTrack, "kind">[] | undefined;
  /**
   * Width by height of the film. An upright one fills the clip, and a little of its sides may be cut.
   * One wider than 2 to 3 is shown whole on black. Default `9 / 16`.
   */
  ratio?: number | undefined;
  /** For films from another host: how they are asked for. Captions from there need it. */
  crossOrigin?: "anonymous" | "use-credentials" | undefined;
  /** The video element, while there is one, for a streaming library. */
  mediaRef?: Ref<HTMLMediaElement> | undefined;
  /** The text at the lower edge, and ClipFeedActions. */
  children?: ReactNode | undefined;
}

/** `onError` is called with the reason when the film can't be played. */
export type ClipFeedItemProps = ClipFeedItemOwnProps &
  Omit<
    MediaPlayerProps,
    | keyof ClipFeedItemOwnProps
    | "size"
    | "surface"
    | "shortcuts"
    | "group"
    | "storageKey"
    | "chapters"
    | "duration"
    | "store"
    | "labels"
    | "render"
  >;

type FilmProps = Pick<
  ClipFeedItemOwnProps,
  "value" | "src" | "sources" | "poster" | "captions" | "crossOrigin" | "mediaRef"
> & { isIn: boolean; fit: string };

/** The film of a clip that is in view or next to it, and what makes it run and stop. */
function Film({
  value,
  src,
  sources,
  poster,
  captions: files,
  crossOrigin,
  mediaRef,
  isIn,
  fit,
}: FilmProps) {
  const { store, element } = useMediaPlayer();
  const { plays, muted, setMuted, hold, setRan, auto, saves, captions } = useInner();
  const isAwake = useHydrated();
  const source = src ?? sources?.[0]?.src;
  const runs = isIn && plays && source !== undefined;

  // Before it plays: a browser lets nothing start by itself that could be heard.
  useIsomorphicLayoutEffect(() => {
    // eslint-disable-next-line -- it is made to be changed, and nothing drawn depends on it
    if (element) element.muted = muted;
  }, [element, muted]);

  /** What this feed last asked of the film. */
  const wanted = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another file starts anew.
  useEffect(() => {
    if (!element) return;
    // The player does so itself, but only after this.
    store.attach(element);
    wanted.current = runs;
    if (runs) return store.actions.play();
    store.actions.pause();
    if (!isIn && element.currentTime > 0) store.actions.seek(0);
  }, [element, store, runs, isIn, source]);

  useEffect(() => {
    let { paused } = store.getState();
    return store.subscribe(() => {
      const now = store.getState();
      if (now.paused === paused) return;
      paused = now.paused;
      // A press, or a headset's button. What the browser does behind a hidden tab isn't somebody's wish,
      // and a store without its film only says that it is paused.
      const isTrue = element?.paused === paused && document.visibilityState !== "hidden";
      if (isTrue && !now.error && paused === wanted.current) {
        wanted.current = !paused;
        hold(value, paused);
      }
    });
  }, [element, store, value, hold]);

  const isBlocked = useMediaState(store, (state) => state.autoplayBlocked);
  useEffect(() => {
    if (!isBlocked || !isIn || !element || element.muted) return;
    // Better without sound than not at all. The switch says so.
    setMuted(true);
    store.actions.play();
  }, [isBlocked, isIn, element, store, setMuted]);

  const hasBegun = useMediaState(store, (state) => !state.paused && state.readyState >= 3);
  useEffect(() => {
    if (isIn && hasBegun) setRan(value);
  }, [isIn, hasBegun, setRan, value]);

  const tracks = captionsOf(store);
  const hasTracks = useSyncExternalStore(
    tracks.subscribe,
    () => tracks.getState().tracks.length > 0,
    () => false,
  );
  useEffect(() => {
    if (hasTracks && (tracks.getState().current !== null) !== captions) tracks.toggle();
  }, [hasTracks, captions, tracks]);

  useEffect(
    () => () => {
      // A film that is only taken out of the page goes on loading. In StrictMode it is still there.
      if (!element || element.isConnected) return;
      element.pause();
      element.removeAttribute("src");
      for (const one of element.querySelectorAll("source")) one.remove();
      element.load();
    },
    [element],
  );

  return (
    <MediaElement
      ref={mediaRef}
      src={src}
      sources={sources}
      tracks={files}
      poster={poster}
      crossOrigin={crossOrigin}
      loop
      // Before React is there nobody knows whether they want it.
      preload={auto && isAwake ? "auto" : poster || saves ? "none" : "metadata"}
      disablePictureInPicture
      className={cn("absolute inset-0 aspect-auto size-full cursor-default", fit)}
    />
  );
}

/** The sign to play on a clip that stands still. The picture under it takes the press. */
function Sign({ value, isIn }: { value: string; isIn: boolean }) {
  const { store } = useMediaPlayer();
  const { wants } = useInner();
  const { isBlocked, hasError } = useMediaState(store, ({ autoplayBlocked, error }) => ({
    isBlocked: autoplayBlocked,
    hasError: error !== null,
  }));
  if (hasError || (wants(value) && !(isIn && isBlocked))) return null;
  return (
    <span
      aria-hidden="true"
      data-slot="clip-feed-sign"
      className="pointer-events-none absolute start-1/2 top-1/2 flex size-18 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white rtl:translate-x-1/2 print:hidden forced-colors:border forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]"
    >
      <PlayIcon fill="currentColor" className="glowyx size-8 translate-x-[6%]" />
    </span>
  );
}

/** How much of the clip is over. For the eye alone. */
function Line() {
  const { store } = useMediaPlayer();
  const share = useMediaState(store, ({ time, duration }) => (duration ? time / duration : 0));
  return (
    <span
      aria-hidden="true"
      data-slot="clip-feed-line"
      className="pointer-events-none absolute inset-x-3 bottom-1.5 block h-0.5 overflow-hidden rounded-full bg-white/35 print:hidden forced-colors:bg-[GrayText]"
    >
      <span
        data-slot="clip-feed-line-played"
        className={cn(
          "block h-full origin-left bg-(--glowyx-clip-feed-line-fill,#fff) rtl:origin-right forced-colors:bg-[Highlight]",
          // The browser tells the time four times a second. Back at the start it doesn't run backwards.
          share > 0 && "transition-[scale] duration-250 ease-linear motion-reduce:transition-none",
        )}
        style={{ scale: `${Math.min(1, share)} 1` }}
      />
    </span>
  );
}

/** One clip: its film, the text at its lower edge and its buttons. */
export const ClipFeedItem = forwardRef<HTMLDivElement, ClipFeedItemProps>(function ClipFeedItem(
  {
    value,
    label,
    src,
    sources,
    poster,
    captions,
    ratio = 9 / 16,
    crossOrigin,
    mediaRef,
    children,
    className,
    ...props
  },
  ref,
) {
  const index = useContext(PlaceContext);
  const { at, value: current, ran, auto, size, actions, labels, storeOf, lose } = useInner();
  const box = useRef<HTMLDivElement>(null);
  const merged = useMergedRefs(box, ref);
  useIsomorphicLayoutEffect(() => {
    const clip = box.current;
    return () => {
      if (clip?.contains(clip.ownerDocument.activeElement)) lose();
    };
  }, [lose]);
  const store = storeOf(value);
  const isIn = index === at;
  const isNear = Math.abs(index - at) === 1;
  const isNext = index - at === 1;
  const [had, setHad] = useState(isIn);
  // The next one is only fetched once the one in view runs. The one before stays if somebody saw it.
  const hasFilm = isIn || (isNear && had) || (isNext && auto && ran === current);
  if (had !== hasFilm) setHad(hasFilm);
  const isShown = useMediaState(
    store,
    ({ time, paused, readyState }) => time > 0 || (!paused && readyState >= 2),
  );
  const fit = ratio < 2 / 3 ? "object-cover" : "object-contain";

  return (
    <MediaPlayer
      ref={merged}
      {...props}
      role="article"
      tabIndex={0}
      label={label}
      store={store}
      shortcuts={false}
      labels={labels}
      aria-posinset={index + 1}
      aria-setsize={size}
      data-slot="clip-feed-item"
      data-value={value}
      data-current={isIn ? "" : undefined}
      className={cn(
        frame,
        "dark group/clip snap-center snap-always bg-black text-foreground focus-visible:z-1",
        className,
      )}
    >
      {hasFilm && (
        <Film
          value={value}
          src={src}
          sources={sources}
          poster={poster}
          captions={captions}
          crossOrigin={crossOrigin}
          mediaRef={mediaRef}
          isIn={isIn}
          fit={fit}
        />
      )}
      {poster && (
        <Image
          src={poster}
          alt=""
          shape="square"
          fit={ratio < 2 / 3 ? "cover" : "contain"}
          placeholder="none"
          fallback={null}
          loading={isIn || isNear ? "eager" : "lazy"}
          className={cn(
            "pointer-events-none absolute inset-0 size-full rounded-[inherit]",
            hasFilm && isShown && "invisible print:visible",
          )}
        />
      )}
      <Sign value={value} isIn={isIn} />
      <MediaSpinner className="print:hidden" />
      <MediaError className="bg-black/65" />
      <div
        data-slot="clip-feed-item-lower"
        className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col rounded-b-[inherit] [@media(scripting:none)]:bottom-14"
      >
        {captions && <MediaCaptions className="relative inset-auto z-1 pb-1" />}
        <div
          data-slot="clip-feed-item-text"
          className={cn(
            "wrap-break-word relative min-h-6 rounded-b-[inherit] bg-black/60 px-4 pt-1 pb-5 text-sm text-white forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]",
            "before:absolute before:inset-x-0 before:bottom-full before:h-24 before:bg-linear-to-t before:from-black/60 before:to-transparent forced-colors:before:hidden",
            "[&_:is(a,button,input,[role=button])]:pointer-events-auto",
            // Room for the buttons, where they stand over the clip.
            "has-[>[data-slot=clip-feed-actions]]:pe-20",
            actions === "beside" &&
              "[@container_clip-feed_(min-aspect-ratio:1/1)]:has-[>[data-slot=clip-feed-actions]]:pe-4",
          )}
        >
          {children}
        </div>
      </div>
      <Line />
      {/* From edge to edge there is no room for a ring round the clip, so it lies on the film. */}
      <span
        aria-hidden="true"
        data-slot="clip-feed-ring"
        className="pointer-events-none absolute inset-0 hidden border-(length:--glowyx-ring-width,3px) border-ring outline-2 outline-black -outline-offset-5 [@container_clip-feed_(max-aspect-ratio:5/8)]:group-focus-visible/clip:block"
      />
    </MediaPlayer>
  );
});

export type ClipFeedActionsProps = PartProps<"div">;

/** The buttons of a clip, one above the other at its end, such as a Like Button and a menu to share it. */
export const ClipFeedActions = forwardRef<HTMLDivElement, ClipFeedActionsProps>(
  function ClipFeedActions(props, ref) {
    const { actions } = useInner();
    return usePart(
      "div",
      "clip-feed-actions",
      cn(
        "dark absolute end-3 bottom-5 flex w-max flex-col items-end gap-3 text-white print:hidden [&_svg:not([class*='size-'])]:size-5",
        "[&>*]:rounded-full [&>*]:bg-black/60 [&>*]:text-white [&>*]:hover:bg-black/80 forced-colors:[&>*]:border forced-colors:[&>*]:border-[ButtonText] forced-colors:[&>*]:bg-[ButtonFace] forced-colors:[&>*]:text-[ButtonText]",
        actions === "beside" &&
          "[@container_clip-feed_(min-aspect-ratio:1/1)]:start-full [@container_clip-feed_(min-aspect-ratio:1/1)]:end-auto [@container_clip-feed_(min-aspect-ratio:1/1)]:bottom-2 [@container_clip-feed_(min-aspect-ratio:1/1)]:ms-3 [@container_clip-feed_(min-aspect-ratio:1/1)]:items-start",
      ),
      props,
      ref as ForwardedRef<HTMLElement>,
    );
  },
);
