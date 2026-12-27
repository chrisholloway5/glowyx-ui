"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { useDirection } from "@base-ui/react/direction-provider";
import { cn } from "cn";
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  ImageOffIcon,
  MaximizeIcon,
  MinimizeIcon,
  PauseIcon,
  PlayIcon,
  RotateCwIcon,
  Share2Icon,
  XIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import {
  type CSSProperties,
  cloneElement,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useContext,
  useEffect,
  useRef,
  useState,
  version,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useCopy } from "../../hooks/use-copy.js";
import { useFullscreen } from "../../hooks/use-fullscreen.js";
import { type ImageStatus, useImageStatus } from "../../hooks/use-image-status.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { usePageVisible } from "../../hooks/use-page-visible.js";
import { usePanZoom } from "../../hooks/use-pan-zoom.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { hasFocusGoneOn } from "../../lib/focus-after-menu.js";
import { isEditable } from "../../lib/hotkey.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { safeUrl } from "../../lib/safe-url.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { Button, type ButtonProps } from "./button.js";
import { Dialog } from "./dialog.js";
import { ScrollBox } from "./scroll-box.js";
import { Spinner } from "./spinner.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";

/** Captions or another text that goes with a video, as a WebVTT file. */
export interface LightboxTrack {
  src: string;
  kind?: "captions" | "subtitles" | "descriptions" | "chapters" | undefined;
  srcLang?: string | undefined;
  label?: string | undefined;
  default?: boolean | undefined;
}

/** One picture or video. */
export interface LightboxItem {
  /** The address of the large file. */
  src: string;
  /** What it shows, in words. */
  alt: string;
  /** The file's own size in px. With it the place is right before the file is there. */
  width?: number | undefined;
  height?: number | undefined;
  /** The same picture in several sizes, as an img takes them. */
  srcSet?: string | undefined;
  /** Text that belongs to it. */
  caption?: ReactNode | undefined;
  /**
   * The address of a small version. It lies under the large file while that loads, and stands in the
   * row of thumbnails. Default the picture in its LightboxTrigger, and the large file in the row.
   */
  thumbnail?: string | undefined;
  /** Default `"image"`. */
  type?: "image" | "video" | undefined;
  /** The still picture of a video before it plays. */
  poster?: string | undefined;
  /** Captions and other texts of a video. */
  tracks?: readonly LightboxTrack[] | undefined;
  /** Another address to download, such as the original's, or `false` for none. Default `src`. */
  download?: string | false | undefined;
  /** The address that is shared, such as a page about it. Default `src`. */
  share?: string | undefined;
}

/** What `onOpenChange` tells besides: `reason`, `event` and `cancel()`. */
export type LightboxChangeDetails = BaseDialog.Root.ChangeEventDetails;

/** The words of the lightbox. Those that depend on something are functions. */
export interface LightboxLabels {
  close: string;
  previous: string;
  next: string;
  zoomIn: string;
  zoomOut: string;
  rotate: string;
  download: string;
  share: string;
  /** Shown for two seconds after the link was copied, where the system has nothing to share with. */
  copied: string;
  enterFullscreen: string;
  exitFullscreen: string;
  play: string;
  pause: string;
  loading: string;
  /** Stands in place of what can't be loaded. */
  error: string;
  /** Names the row of thumbnails. */
  thumbnails: string;
  /** Names the caption while it is so long that it scrolls. */
  caption: string;
  /** The count at the top. */
  count: (position: number, count: number) => string;
  /** What a screen reader says after a move. It names the thumbnails too. */
  announcement: (position: number, count: number, alt: string) => string;
}

const defaultLabels: LightboxLabels = {
  close: "Close",
  previous: "Previous",
  next: "Next",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  rotate: "Rotate",
  download: "Download",
  share: "Share",
  copied: "Link copied",
  enterFullscreen: "Full screen",
  exitFullscreen: "Leave full screen",
  play: "Play slideshow",
  pause: "Pause slideshow",
  loading: "Loading",
  error: "This can’t be shown.",
  thumbnails: "Thumbnails",
  caption: "Caption",
  count: (position, count) => `${position} of ${count}`,
  announcement: (position, count, alt) =>
    [count > 1 && `${position} of ${count}`, alt].filter(Boolean).join(", "),
};

/** What the slide on view can do for the keys and buttons around it. */
interface SlideControls {
  enlarged: () => boolean;
  zoomTo: (zoom: number) => void;
  zoomBy: (factor: number) => void;
  panBy: (x: number, y: number) => void;
  rotate: () => void;
}

interface Opener {
  trigger: HTMLElement | null;
  opens: boolean;
}

interface LightboxContextValue {
  items: readonly LightboxItem[];
  index: number;
  setIndex: (next: number | ((last: number) => number)) => void;
  label: string;
  loop: boolean;
  open: boolean;
  /** Asks to be closed, for a press beside the picture or a swipe. The owner may refuse. */
  close: (event: Event) => void;
  openFrom: (index: number, trigger: HTMLElement, event: MouseEvent) => void;
  /** The triggers in the page, with the number of the item each opens. */
  triggers: Map<HTMLElement, number>;
  /** The trigger of an item, first of all the one that was pressed. */
  triggerOf: (index: number) => HTMLElement | undefined;
  /** The trigger that was pressed, and whether that is what opens it now. */
  opener: { current: Opener };
  controls: { current: SlideControls | null };
  setControls: (controls: SlideControls | null) => void;
  /** Called by a LightboxContent of the caller's, whose place the default one then leaves. */
  addContent: () => () => void;
}

const LightboxContext = createContext<LightboxContextValue | null>(null);

function useLightbox(): LightboxContextValue {
  const context = useContext(LightboxContext);
  if (!context) throw new Error("Glowyx UI: this part of a lightbox must be inside Lightbox.");
  return context;
}

/** The details of a change that Base UI doesn't know of, in its own form. */
function detailsOf(
  reason: "trigger-press" | "outside-press" | "none",
  event: Event,
  trigger?: Element,
): LightboxChangeDetails {
  let canceled = false;
  let propagates = false;
  return {
    reason,
    event,
    trigger,
    cancel() {
      canceled = true;
    },
    allowPropagation() {
      propagates = true;
    },
    preventUnmountOnClose() {},
    get isCanceled() {
      return canceled;
    },
    get isPropagationAllowed() {
      return propagates;
    },
  } as LightboxChangeDetails;
}

export interface LightboxProps {
  /** The pictures and videos, in order. */
  items: readonly LightboxItem[];
  /** Names the dialog. Default `"Photos"`. */
  label?: string | undefined;
  /** Whether it is open, when you keep that yourself. Without items it stays closed. */
  open?: boolean | undefined;
  /** Whether it is open at first. Default `false`. */
  defaultOpen?: boolean | undefined;
  /**
   * Called when it opens or closes, with the reason: a press beside the picture and a swipe down are
   * both `"outside-press"`. `details.cancel()` leaves it as it is.
   */
  onOpenChange?: ((open: boolean, details: LightboxChangeDetails) => void) | undefined;
  /** The number of the item on view, from 0, when you keep it yourself. */
  index?: number | undefined;
  /** The first item on view. Default `0`. */
  defaultIndex?: number | undefined;
  /** Called with the number of the next item, also before a trigger opens it. */
  onIndexChange?: ((index: number) => void) | undefined;
  /** Whether the first comes after the last. Default `true`. */
  loop?: boolean | undefined;
  /** The triggers, wherever they stand, and a LightboxContent if the default one doesn't do. */
  children?: ReactNode | undefined;
}

/**
 * Holds the pictures and which of them is on view. With triggers in it, it is complete: what opens is
 * drawn by a LightboxContent of its own unless you put one in.
 */
export function Lightbox({
  items,
  label = "Photos",
  open: givenOpen,
  defaultOpen = false,
  onOpenChange,
  index: givenIndex,
  defaultIndex = 0,
  onIndexChange,
  loop = true,
  children,
}: LightboxProps) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = (givenOpen ?? ownOpen) && items.length > 0;
  const [wanted, setIndex] = useControllableState<number>({
    value: givenIndex,
    defaultValue: defaultIndex,
    onValueChange: onIndexChange,
    name: "index",
  });

  // What is on view stays there when others come or go before it, and while it closes, whatever the
  // owner says by then. While rendering, not in an effect: no other picture is seen in between.
  const nearest = Math.min(Math.max(0, Math.trunc(wanted) || 0), Math.max(0, items.length - 1));
  const [held, setHeld] = useState({
    items,
    wanted,
    open,
    index: nearest,
    src: items[nearest]?.src,
  });
  let { index } = held;
  if (!open) {
    if (held.open) setHeld({ ...held, open });
  } else if (!held.open || held.items !== items || held.wanted !== wanted) {
    index = nearest;
    if (held.open && held.wanted === wanted && items[nearest]?.src !== held.src) {
      const now = items.findIndex(({ src }) => src === held.src);
      if (now >= 0) index = now;
    }
    setHeld({ items, wanted, open, index, src: items[index]?.src });
  }
  const moved = open && index !== wanted;
  useEffect(() => {
    if (moved) setIndex(index);
  }, [moved, index, setIndex]);

  const controls = useRef<SlideControls | null>(null);
  const setControls = useStableCallback((next: SlideControls | null) => {
    controls.current = next;
  });
  const opener = useRef<Opener>({ trigger: null, opens: false });
  const [triggers] = useState(() => new Map<HTMLElement, number>());

  const change = useStableCallback((next: boolean, details: LightboxChangeDetails) => {
    if (!next && details.reason === "escape-key" && controls.current?.enlarged()) {
      details.cancel();
      controls.current.zoomTo(1);
      return;
    }
    onOpenChange?.(next, details);
    if (!details.isCanceled) setOwnOpen(next);
  });
  const triggerOf = useStableCallback((at: number) => {
    const pressed = opener.current.trigger;
    if (pressed && triggers.get(pressed) === at) return pressed;
    const those = [...triggers.keys()].filter((trigger) => triggers.get(trigger) === at);
    // One picture may stand in a row of all and in a review of its own: people go back to where they were.
    for (let box = pressed?.parentElement; box && those.length > 1; box = box.parentElement) {
      const near = those.find((trigger) => box?.contains(trigger));
      if (near) return near;
    }
    return those[0];
  });
  const openFrom = useStableCallback((at: number, trigger: HTMLElement, event: MouseEvent) => {
    if (items.length === 0) return;
    opener.current = { trigger, opens: true };
    setIndex(at);
    change(true, detailsOf("trigger-press", event, trigger));
  });
  const close = useStableCallback((event: Event) =>
    change(false, detailsOf("outside-press", event)),
  );

  // The last one was taken away while it was open: more that come later mustn't open it again.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && items.length === 0) change(false, detailsOf("none", new Event("none")));
    wasOpen.current = open;
  }, [open, items.length, change]);

  /** How many LightboxContent the caller has put in. `null` until that is known. */
  const [contents, setContents] = useState<number | null>(null);
  const [addContent] = useState(() => () => {
    setContents((count) => (count ?? 0) + 1);
    return () => setContents((count) => (count ?? 1) - 1);
  });
  // After those of the children, which have told by now.
  useIsomorphicLayoutEffect(() => setContents((count) => count ?? 0), []);

  return (
    <LightboxContext.Provider
      value={{
        items,
        index,
        setIndex,
        label,
        loop,
        open,
        close,
        openFrom,
        triggers,
        triggerOf,
        opener,
        controls,
        setControls,
        addContent,
      }}
    >
      <Dialog open={open} onOpenChange={change}>
        {children}
        {contents === 0 && <Content />}
      </Dialog>
    </LightboxContext.Provider>
  );
}

/** Pictures of an app's own, of a server and those made in the page. Not `javascript:`. */
const fileAddress = (src: string | undefined) =>
  safeUrl(src, { schemes: ["http", "https", "blob", "data"] }) ? src : undefined;

export interface LightboxTriggerOwnProps {
  /** The number of the item it opens, from 0. */
  index: number;
}

export type LightboxTriggerProps = LightboxTriggerOwnProps & PartProps<"a">;

/**
 * A link to the large file, round the small one. A press opens the lightbox instead. Without a script,
 * and with Ctrl or Command held, the browser shows the file. The picture in it names it.
 */
export const LightboxTrigger = forwardRef<HTMLAnchorElement, LightboxTriggerProps>(
  function LightboxTrigger({ index, ...props }, ref) {
    const { items, triggers, openFrom } = useLightbox();
    const trigger = useRef<HTMLAnchorElement>(null);
    useEffect(() => {
      const element = trigger.current;
      if (!element) return;
      triggers.set(element, index);
      return () => {
        triggers.delete(element);
      };
    }, [triggers, index]);

    return usePart(
      "a",
      "lightbox-trigger",
      "block cursor-zoom-in rounded-xl text-inherit no-underline focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
      props,
      useMergedRefs(trigger, ref) as unknown as ForwardedRef<HTMLElement>,
      {
        href: fileAddress(items[index]?.src),
        "aria-haspopup": "dialog",
        onClick: (event: ReactMouseEvent<HTMLAnchorElement>) => {
          const { button, ctrlKey, metaKey, shiftKey, altKey } = event;
          // The browser's own ways to open a link beside the page, or to save it.
          if (event.defaultPrevented || button !== 0) return;
          if (ctrlKey || metaKey || shiftKey || altKey) return;
          event.preventDefault();
          openFrom(index, event.currentTarget, event.nativeEvent);
        },
      },
    );
  },
);

export type LightboxAction = "zoom" | "rotate" | "download" | "share" | "fullscreen" | "slideshow";

export interface LightboxContentOwnProps extends Pick<BaseDialog.Portal.Props, "container"> {
  /** Whether pictures can be enlarged. Default `true`. */
  zoom?: boolean | undefined;
  /** The buttons beside the close button, in order. Default `["zoom", "download", "fullscreen"]`. */
  actions?: readonly LightboxAction[] | undefined;
  /** Whether a row with all of them stands below. Default `"none"`. */
  thumbnails?: "none" | "below" | undefined;
  /** Where the text stands: under the picture, or in a column beside it that suits long texts. Default `"below"`. */
  caption?: "below" | "panel" | undefined;
  /** Nearly black in both modes, or the page's own surface. Default `"dark"`. */
  backdrop?: "dark" | "theme" | undefined;
  /**
   * Draws a slide of another kind, such as a map. Give back `undefined` for those that are pictures
   * and videos. `current` is `false` for the one before and the one after.
   */
  renderItem?:
    | ((item: LightboxItem, state: { index: number; current: boolean }) => ReactNode)
    | undefined;
  /** Your words in place of the English ones. */
  labels?: Partial<LightboxLabels> | undefined;
  /**
   * What stands in the caption's place, `null` for nothing. A function gets the item on view. Default a
   * LightboxCaption.
   */
  children?: ReactNode | ((item: LightboxItem, index: number) => ReactNode) | undefined;
}

export type LightboxContentProps = LightboxContentOwnProps &
  Omit<BaseDialog.Popup.Props, keyof LightboxContentOwnProps | "render">;

/** What opens over the page. Lightbox draws one by itself: put it in to choose what it has. */
export const LightboxContent = forwardRef<HTMLDivElement, LightboxContentProps>(
  function LightboxContent(props, ref) {
    const { addContent } = useLightbox();
    useIsomorphicLayoutEffect(() => addContent(), [addContent]);
    return <Content ref={ref} {...props} />;
  },
);

const defaultActions: readonly LightboxAction[] = ["zoom", "download", "fullscreen"];

const Content = forwardRef<HTMLDivElement, LightboxContentProps>(function Content(
  {
    zoom = true,
    actions = defaultActions,
    thumbnails = "none",
    caption = "below",
    backdrop = "dark",
    renderItem,
    labels,
    children,
    container,
    className,
    onKeyDown,
    ...props
  },
  ref,
) {
  const { label, index, triggerOf, opener } = useLightbox();
  const popup = useRef<HTMLDivElement>(null);
  /** The keys, wherever in it the focus is. */
  const keys = useRef<((event: KeyboardEvent<HTMLDivElement>) => void) | null>(null);

  return (
    <BaseDialog.Portal container={container} className={useThemeScope()}>
      <BaseDialog.Popup
        ref={useMergedRefs(popup, ref)}
        data-slot="lightbox-content"
        data-backdrop={backdrop}
        data-caption={caption}
        aria-label={label}
        // Not a button: Space would press it, and its ring would be the first thing people see.
        initialFocus={popup}
        finalFocus={() =>
          !hasFocusGoneOn("[data-slot=lightbox-content]") &&
          (triggerOf(index) ?? opener.current.trigger ?? true)
        }
        className={mergeClassName(
          [
            // The dark tokens in light mode too, for everything in it.
            backdrop === "dark" ? "dark" : "",
            "fixed inset-0 isolate z-50 overflow-clip text-foreground outline-none [&:fullscreen]:bg-background",
            // It stays with reduced motion: nothing moves.
            "transition-opacity duration-200 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0",
          ],
          className,
        )}
        {...props}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (!event.defaultPrevented) keys.current?.(event);
        }}
      >
        <Viewer
          {...{ zoom, actions, thumbnails, caption, backdrop, renderItem, children, popup, keys }}
          labels={{ ...defaultLabels, ...labels }}
        />
      </BaseDialog.Popup>
    </BaseDialog.Portal>
  );
});

interface ViewerContextValue {
  item: LightboxItem;
  labels: LightboxLabels;
  place: "below" | "panel";
  popup: RefObject<HTMLDivElement | null>;
  goTo: (index: number) => void;
}

const ViewerContext = createContext<ViewerContextValue | null>(null);

function useViewer(): ViewerContextValue {
  const context = useContext(ViewerContext);
  if (!context)
    throw new Error("Glowyx UI: this part of a lightbox must be inside LightboxContent.");
  return context;
}

/** How long a picture stays in a slideshow, and how often it then looks whether the next is there, in ms. */
const STAYS = 5000;
const LOOKS = 250;
/** A press that moves less than this, in px, is still a press. */
const STILL = 6;
/** A swipe goes on from this part of the width, or from this speed in px per ms. */
const FAR = 0.25;
const FAST = 0.4;
/** A hand that hasn't moved for so long stands still, in ms. */
const STOOD = 80;
/** How far a finger goes down before it closes, in px. */
const DOWN = 110;
/** How far an enlarged picture is pushed beyond its edge before the next one comes, in px. */
const PUSH = 100;
/** The video's own controls stand here, in px from its lower edge. */
const FILM_CONTROLS = 80;
const ZOOMED = 2.5;
const KEY_ZOOM = 1.5;

/** Has keys of its own, such as a slider's arrows. */
const hasOwnKeys =
  "input,select,textarea,video,audio,[role=slider],[role=listbox],[role=menu],[role=radiogroup],[role=tablist]";
/** Keys that scroll a long caption while it has the focus. */
const scrolling = /^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/;

/** React 18 writes the attribute only for a text, React 19 only for a boolean. */
const inert = { inert: Number.parseInt(version, 10) < 19 ? "" : true } as object;

interface Hand {
  id: number;
  x: number;
  y: number;
  /** An earlier place, for the speed. */
  before: { x: number; y: number; time: number };
  last: { x: number; y: number; time: number };
  /** When it last moved. */
  moved: number;
  axis: "x" | "y" | "none" | null;
  /** Where the enlarged picture's edge was, or `null` when it isn't enlarged. */
  edge: number | null;
}

const pictureOn = (root: Element | null) =>
  root?.querySelector<HTMLElement>("[data-slot=lightbox-slide][data-current] [data-lightbox-fly]");

/** The small picture in a trigger: words beside it don't count. */
const pictureIn = (trigger: HTMLElement | undefined) =>
  trigger && (trigger.querySelector<HTMLElement>("[data-slot=image],img,video,svg") ?? trigger);

/** Lets a picture grow out of its thumbnail, or shrink back into it. The thumbnail may be cut. */
function fly(box: HTMLElement, thumbnail: HTMLElement, back: boolean): Animation | undefined {
  const large = box.getBoundingClientRect();
  const small = thumbnail.getBoundingClientRect();
  const { innerWidth, innerHeight } = box.ownerDocument.defaultView ?? window;
  const isSeen =
    small.width > 0 &&
    small.height > 0 &&
    small.bottom > 0 &&
    small.right > 0 &&
    small.top < innerHeight &&
    small.left < innerWidth;
  if (!isSeen || !large.width || !large.height || typeof box.animate !== "function") return;

  // An enlarged picture is measured in its own px.
  const own = large.width / box.offsetWidth;
  const scale = Math.max(small.width / large.width, small.height / large.height);
  const middle = (rect: DOMRect) => [rect.left + rect.width / 2, rect.top + rect.height / 2];
  const [fromX = 0, fromY = 0] = middle(small);
  const [toX = 0, toY = 0] = middle(large);
  const cut = (whole: number, part: number) => Math.max(0, whole - part / scale) / 2 / own;
  const corner = Number.parseFloat(getComputedStyle(thumbnail).borderTopLeftRadius) || 0;
  const away: Keyframe = {
    translate: `${(fromX - toX) / own}px ${(fromY - toY) / own}px`,
    scale: `${scale}`,
    clipPath: `inset(${cut(large.height, small.height)}px ${cut(large.width, small.width)}px round ${corner / scale / own}px)`,
  };
  const here: Keyframe = {
    translate: "0px 0px",
    scale: "1",
    clipPath: "inset(0px 0px round 0px)",
  };
  return box.animate(back ? [here, away] : [away, here], {
    duration: 200,
    easing: "cubic-bezier(0.2, 0, 0, 1)",
    fill: back ? "forwards" : "none",
  });
}

interface ViewerProps extends Pick<LightboxContentOwnProps, "renderItem" | "children"> {
  zoom: boolean;
  actions: readonly LightboxAction[];
  thumbnails: "none" | "below";
  caption: "below" | "panel";
  backdrop: "dark" | "theme";
  labels: LightboxLabels;
  popup: RefObject<HTMLDivElement | null>;
  keys: { current: ((event: KeyboardEvent<HTMLDivElement>) => void) | null };
}

/** All that is in it. It begins anew with each opening. */
function Viewer({
  zoom,
  actions,
  thumbnails,
  caption,
  backdrop,
  renderItem,
  labels,
  children,
  popup,
  keys,
}: ViewerProps) {
  const lightbox = useLightbox();
  const { items, index, setIndex, loop, open, close, controls, setControls, triggerOf, opener } =
    lightbox;
  const count = items.length;
  const item = items[index];
  const src = item?.src;
  /** Which way the next one is: 1 for the right. */
  const side = useDirection() === "rtl" ? -1 : 1;
  const still = useReducedMotion();
  const wrap = (at: number) => ((at % count) + count) % count;
  const has = (at: number) => count > 1 && (loop || (at >= 0 && at < count));

  // Each slide keeps its element while it moves, also from the last to the first. So it goes by a place
  // that counts on for ever, and not by the item's number.
  const [way, setWay] = useState(0);
  const [place, setPlace] = useState({ at: 0, index, src, items });
  let { at } = place;
  if (place.index !== index || place.src !== src) {
    const stays = place.src === src && place.items !== items;
    const far = index - place.index;
    if (way !== 0 && wrap(place.index + way) === index) at += way;
    else if (!stays) at += loop && count > 2 && Math.abs(far) === count - 1 ? -Math.sign(far) : far;
    setPlace({ at, index, src, items });
    if (way !== 0) setWay(0);
  }

  const goTo = (next: number) => {
    setWay(0);
    setIndex(next);
  };
  const move = (by: 1 | -1) => {
    if (!has(index + by)) return;
    setWay(by);
    setIndex(wrap(index + by));
  };

  const slideKey = `${at} ${src}`;
  const [enlargedKey, setEnlargedKey] = useState<string | null>(null);
  const enlarged = enlargedKey === slideKey;
  /** Quarter turns, by address, for as long as it is open. */
  const [turns, setTurns] = useState<Readonly<Record<string, number>>>({});
  /** Whether what is on view can be enlarged and turned. */
  const [canZoom, setCanZoom] = useState(false);

  const viewer = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  /** The flight that goes on, or that has ended in the thumbnail and holds the picture there. */
  const flown = useRef<Animation | null>(null);
  // Out of the thumbnail, when one was pressed, and back into that of the picture shown last.
  const flight = useStableCallback((back: boolean) => {
    const trigger = triggerOf(index);
    // Not as slowly as the page may like it: the thumbnail's place is measured right after.
    if (back) {
      trigger?.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: "instant" });
    }
    const thumbnail = pictureIn(trigger);
    const picture = pictureOn(viewer.current);
    const root = viewer.current;
    if (still || !root || !thumbnail || !picture) return;
    const animation = fly(picture, thumbnail, back);
    if (!animation) return;
    // The stage may be smaller than the window, and would cut the picture off on its way.
    root.dataset.flying = "";
    flown.current = animation;
    const land = () => {
      if (flown.current === animation) delete root.dataset.flying;
    };
    if (!back) animation.finished.then(land, land);
  });
  const wasOpen = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    flown.current?.cancel();
    flown.current = null;
    const root = viewer.current;
    delete root?.dataset.flying;
    // Opened again before it had gone: a swipe down has left it where the finger was.
    if (open) root?.removeAttribute("style");
    if (!open) flight(true);
    else if (opener.current.opens) flight(false);
    // Opened by the app: the one that was pressed last time has nothing to do with it.
    else opener.current.trigger = null;
    opener.current.opens = false;
  }, [open, flight, opener]);

  const { announce, region } = useAnnounce();
  const [playing, setPlaying] = useState(false);
  const say = useStableCallback(() => {
    // A slideshow would talk without an end.
    if (item && !playing) announce(labels.announcement(index + 1, count, item.alt));
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: it speaks when another one is on view
  useEffect(say, [say, index, src]);

  /** How far the pictures are that are being loaded, by address. */
  const statuses = useRef(new Map<string, ImageStatus>());
  const visible = usePageVisible();
  const runs = playing && visible && open;
  const isBusy = useStableCallback(() => {
    const film = pictureOn(viewer.current)?.closest("video");
    return (
      statuses.current.get(items[wrap(index + 1)]?.src ?? "") === "loading" ||
      Boolean(film && !film.paused)
    );
  });
  const advance = useStableCallback(() => {
    if (!has(index + 2)) setPlaying(false);
    move(1);
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: each picture has its full time
  useEffect(() => {
    if (!runs) return;
    let timer = setTimeout(function next() {
      if (isBusy()) timer = setTimeout(next, LOOKS);
      else advance();
    }, STAYS);
    return () => clearTimeout(timer);
  }, [runs, index, isBusy, advance]);
  const stopFor = (target: EventTarget, key?: string) => {
    if (!playing) return;
    const isPause = (target as Element).closest("[data-lightbox-play]");
    if (!isPause || (key && key !== "Enter" && key !== " ")) setPlaying(false);
  };

  useIsomorphicLayoutEffect(() => {
    keys.current = (event) => {
      const target = event.target as Element;
      // React's events also come up from a popup that stands elsewhere in the page.
      if (!popup.current?.contains(target)) return;
      stopFor(target, event.key);
      const { key } = event;
      if (event.altKey || event.ctrlKey || event.metaKey || isEditable(target)) return;
      const act = () => {
        if (scrolling.test(key) && target.closest("[data-slot=scroll-box]")) return;
        if (key === "PageUp") return () => move(-1);
        if (key === "PageDown") return () => move(1);
        if (target.closest(hasOwnKeys)) return;
        const slide = controls.current;
        if (enlarged && slide && stage.current) {
          const { clientWidth, clientHeight } = stage.current;
          if (key === "ArrowLeft") return () => slide.panBy(-clientWidth / 8, 0);
          if (key === "ArrowRight") return () => slide.panBy(clientWidth / 8, 0);
          if (key === "ArrowUp") return () => slide.panBy(0, -clientHeight / 8);
          if (key === "ArrowDown") return () => slide.panBy(0, clientHeight / 8);
        }
        if (key === "ArrowLeft") return () => move(-side as 1 | -1);
        if (key === "ArrowRight") return () => move(side);
        if (key === "Home") return () => goTo(0);
        if (key === "End") return () => goTo(count - 1);
        if (!zoom || !slide) return;
        if (key === "+" || key === "=") return () => slide.zoomBy(KEY_ZOOM);
        if (key === "-" || key === "_") return () => slide.zoomBy(1 / KEY_ZOOM);
        if (key === "0") return () => slide.zoomTo(1);
      };
      const run = act();
      if (!run) return;
      event.preventDefault();
      run();
    };
  });

  /* Swiping. The hand's way is written to the page past React, which only hears where it ends. */
  const hand = useRef<Hand | null>(null);
  const pointers = useRef(new Set<number>());
  /** Where the last press began: one that ends elsewhere is a drag. */
  const pressed = useRef({ x: 0, y: 0 });

  const pull = (x: number, y: number) => {
    const style = viewer.current?.style;
    style?.setProperty("--glowyx-lightbox-x", `${x}px`);
    style?.setProperty("--glowyx-lightbox-y", `${y}px`);
    style?.setProperty("--glowyx-lightbox-pull", `${Math.min(1, y / 400)}`);
  };
  const letGo = () => {
    hand.current = null;
    delete viewer.current?.dataset.dragging;
  };

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.currentTarget.contains(event.target as Element)) return;
    // Left over from a finger whose end nobody told us about.
    if (event.isPrimary) pointers.current.clear();
    pointers.current.add(event.pointerId);
    if (pointers.current.size > 1) {
      // Two fingers enlarge.
      if (hand.current?.axis) pull(0, 0);
      letGo();
      return;
    }
    const target = event.target as Element;
    const film = target.closest("video");
    const byMouse = event.pointerType === "mouse";
    if (target.closest("a,button,input,select,textarea,label,[contenteditable]")) return;
    // Its own controls lie at its lower edge, and a mouse has more to do with it.
    if (film && (byMouse || event.clientY > film.getBoundingClientRect().bottom - FILM_CONTROLS)) {
      return;
    }
    if (byMouse && target.closest("[data-slot=lightbox-own]")) return;
    const now = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    hand.current = {
      id: event.pointerId,
      x: now.x,
      y: now.y,
      before: now,
      last: now,
      moved: now.time,
      axis: null,
      edge: enlarged ? (pictureOn(stage.current)?.getBoundingClientRect().left ?? null) : null,
    };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const held = hand.current;
    if (held?.id !== event.pointerId) return;
    // The button was let go where nobody told us, such as over a frame of another page.
    if (event.pointerType === "mouse" && event.buttons === 0) {
      onPointerEnd(event, true);
      return;
    }
    const now = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    if (now.time - held.last.time > 40) {
      held.before = held.last;
      held.last = now;
    }
    held.moved = now.time;
    // The picture itself is being moved.
    if (held.edge !== null) return;
    const x = now.x - held.x;
    const y = now.y - held.y;
    if (held.axis === null) {
      if (Math.hypot(x, y) < STILL) return;
      const own = (event.target as Element).closest("[data-slot=lightbox-own]");
      held.axis = Math.abs(x) > Math.abs(y) ? (count > 1 ? "x" : "none") : y > 0 ? "y" : "none";
      if (own && held.axis === "y") held.axis = "none";
      if (held.axis === "none") return;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      if (viewer.current) viewer.current.dataset.dragging = "";
    }
    // At the end of a row it gives way a little.
    if (held.axis === "x") pull(has(index - Math.sign(x) * side) ? x : x / 4, 0);
    if (held.axis === "y") pull(0, Math.max(0, y));
  }

  function onPointerEnd(event: ReactPointerEvent<HTMLDivElement>, canceled = false) {
    pointers.current.delete(event.pointerId);
    const held = hand.current;
    if (held?.id !== event.pointerId) return;
    letGo();
    const x = event.clientX - held.x;
    const y = event.clientY - held.y;
    const width = stage.current?.clientWidth ?? 0;
    const next = (-Math.sign(x) * side) as 1 | -1;

    if (held.edge !== null) {
      const now = pictureOn(stage.current)?.getBoundingClientRect().left ?? held.edge;
      // What the hand went further than the picture could.
      if (!canceled && Math.abs(x - (now - held.edge)) > Math.max(PUSH, width * FAR)) move(next);
      return;
    }
    if (held.axis === null || held.axis === "none") return;
    const time = Math.max(1, event.timeStamp - held.before.time);
    // One that stood still before it was lifted has none.
    const goes = event.timeStamp - held.moved < STOOD ? 1 : 0;
    const speed = {
      x: (goes * (event.clientX - held.before.x)) / time,
      y: (goes * (event.clientY - held.before.y)) / time,
    };
    if (held.axis === "y" && !canceled && (y > DOWN || speed.y > FAST)) {
      // It goes on from where the finger left it.
      close(event.nativeEvent);
      setTimeout(() => {
        if (wasOpen.current) pull(0, 0);
      });
      return;
    }
    pull(0, 0);
    if (held.axis === "y" || canceled) return;
    const isFast = Math.abs(speed.x) > FAST && Math.sign(speed.x) === Math.sign(x);
    if (Math.abs(x) > width * FAR || isFast) move(next);
  }

  if (!item) return null;

  const content = typeof children === "function" ? children(item, index) : children;
  const hasCaption =
    content === undefined
      ? items.some(({ caption }) => caption !== undefined && caption !== null && caption !== "")
      : content !== null && typeof content !== "boolean" && content !== "";
  const text = hasCaption && (content ?? <LightboxCaption />);
  const offsets = [-1, 0, 1].filter((by) => by === 0 || has(index + by));

  return (
    <ViewerContext.Provider value={{ item, labels, place: caption, popup, goTo }}>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: a press beside the picture closes, as Escape and the close button do */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the same */}
      <div
        ref={viewer}
        data-slot="lightbox-viewer"
        data-empty=""
        className={cn(
          "group/viewer relative grid size-full grid-cols-1 grid-rows-[minmax(0,1fr)]",
          caption === "panel" && hasCaption && "md:grid-cols-[minmax(0,1fr)_22rem]",
        )}
        onPointerDownCapture={(event) => {
          pressed.current = { x: event.clientX, y: event.clientY };
          stopFor(event.target);
        }}
        onClick={({ target, currentTarget, clientX, clientY, nativeEvent }) => {
          const { x, y } = pressed.current;
          const element = target as HTMLElement;
          if (!element.hasAttribute("data-empty") || !currentTarget.contains(element)) return;
          if (Math.hypot(clientX - x, clientY - y) < STILL) close(nativeEvent);
        }}
      >
        <div
          data-slot="lightbox-backdrop"
          data-empty=""
          className={cn(
            "absolute inset-0 -z-10 opacity-[calc(1-var(--glowyx-lightbox-pull,0)*0.8)] transition-opacity duration-200 group-data-dragging/viewer:transition-none",
            backdrop === "dark" ? "bg-background" : "bg-background/85 backdrop-blur-xl",
          )}
        />
        <div
          ref={stage}
          data-slot="lightbox-stage"
          data-empty=""
          className="relative min-h-0 min-w-0 touch-none select-none overflow-clip group-data-flying/viewer:overflow-visible"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(event) => onPointerEnd(event)}
          onPointerCancel={(event) => onPointerEnd(event, true)}
        >
          {offsets.map((by) => {
            const number = by === 0 ? index : wrap(index + by);
            const own = items[number];
            if (!own) return null;
            const current = by === 0;
            const drawn = renderItem?.(own, { index: number, current });
            const shared = { item: own, current, labels, statuses: statuses.current };
            return (
              <div
                key={`${at + by} ${own.src}`}
                data-slot="lightbox-slide"
                data-empty=""
                data-current={current ? "" : undefined}
                {...(!current && { ...inert, "aria-hidden": true })}
                className={cn(
                  "absolute inset-0 grid grid-cols-1 grid-rows-1 place-items-center px-0 pt-[calc(3.75rem+env(safe-area-inset-top))] pb-3 sm:px-16",
                  "transition-[translate] duration-300 ease-out group-data-dragging/viewer:transition-none",
                  // Instead of sliding, the next one comes up in its place.
                  "motion-reduce:transition-opacity motion-reduce:duration-200",
                  !current && "motion-reduce:opacity-0",
                )}
                style={{
                  translate: `calc(${by * side} * (100% + 1.5rem) + var(--glowyx-lightbox-x, 0px)) ${current ? "var(--glowyx-lightbox-y, 0px)" : "0px"}`,
                }}
              >
                {drawn !== undefined ? (
                  <OwnSlide current={current} onZoomable={setCanZoom}>
                    {drawn}
                  </OwnSlide>
                ) : own.type === "video" ? (
                  <VideoSlide {...shared} onZoomable={setCanZoom} />
                ) : (
                  <PictureSlide
                    {...shared}
                    zoom={zoom}
                    turns={turns[own.src] ?? 0}
                    thumbnail={own.thumbnail ?? thumbnailOn(triggerOf(number))}
                    onControls={setControls}
                    onZoomable={setCanZoom}
                    onEnlarge={(is) => setEnlargedKey(is ? slideKey : null)}
                    onTurn={() =>
                      setTurns((all) => ({ ...all, [own.src]: (all[own.src] ?? 0) + 1 }))
                    }
                  />
                )}
              </div>
            );
          })}

          <div
            data-slot="lightbox-bar"
            className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] *:pointer-events-auto sm:px-3"
          >
            {count > 1 ? (
              <p
                data-slot="lightbox-count"
                // "2 of 3" stays in order on a right-to-left page.
                dir="auto"
                className="flex h-11 shrink-0 items-center rounded-full bg-background/60 px-3.5 text-sm tabular-nums forced-colors:border"
              >
                {labels.count(index + 1, count)}
              </p>
            ) : (
              <span />
            )}
            <div
              data-slot="lightbox-actions"
              className="flex min-w-0 flex-wrap justify-end gap-1 sm:gap-1.5"
            >
              <Actions
                {...{ actions, zoom, canZoom, enlarged, playing }}
                canPlay={count > 1 && has(index + 1)}
                onPlay={() => setPlaying(!playing)}
              />
              <Control
                label={labels.close}
                data-slot="lightbox-close"
                render={<BaseDialog.Close render={<Button variant="ghost" size="icon-lg" />} />}
              >
                <XIcon aria-hidden="true" />
              </Control>
            </div>
          </div>
          {count > 1 &&
            ([-1, 1] as const).map((by) => (
              <Control
                key={by}
                data-slot={by < 0 ? "lightbox-previous" : "lightbox-next"}
                label={by < 0 ? labels.previous : labels.next}
                side={by * side < 0 ? "right" : "left"}
                disabled={!has(index + by)}
                // At the end of the row it keeps the focus.
                focusableWhenDisabled
                onClick={() => move(by)}
                className={cn(
                  "absolute top-[calc(50%+1.5rem)] -translate-y-1/2",
                  by < 0 ? "start-2 sm:start-3" : "end-2 sm:end-3",
                )}
              >
                {by < 0 ? (
                  <ChevronLeftIcon
                    aria-hidden="true"
                    data-slot="lightbox-arrow"
                    className="rtl:rotate-180"
                  />
                ) : (
                  <ChevronRightIcon
                    aria-hidden="true"
                    data-slot="lightbox-arrow"
                    className="rtl:rotate-180"
                  />
                )}
              </Control>
            ))}
        </div>

        {thumbnails === "below" && count > 1 && (
          <LightboxThumbnails className="[@media(max-height:420px)]:hidden" />
        )}
        {text && (
          <div
            data-slot="lightbox-text"
            data-empty={caption === "below" ? "" : undefined}
            className={cn(
              "min-w-0",
              caption === "panel"
                ? // Over the pictures, which slide away under it.
                  "relative max-h-[40dvh] overflow-hidden bg-popover text-popover-foreground max-md:border-border max-md:border-t md:col-start-2 md:row-span-2 md:row-start-1 md:max-h-none md:border-border md:border-s"
                : "row-start-2 px-4 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))]",
            )}
          >
            {text}
          </div>
        )}
        {region}
      </div>
    </ViewerContext.Provider>
  );
}

const thumbnailOn = (trigger: HTMLElement | undefined) => {
  const image = trigger?.querySelector("img");
  return image?.currentSrc || image?.src || undefined;
};

interface ControlProps extends Omit<ButtonProps, "render" | "className"> {
  label: string;
  className?: string | undefined;
  "data-slot": string;
  "data-lightbox-play"?: "" | undefined;
  side?: "left" | "right" | "bottom" | undefined;
  render?: ReactElement<{ className?: string | undefined }> | undefined;
}

const controlClasses =
  // The colour lies over any picture, bright or dark.
  "rounded-full bg-background/60 text-foreground forced-colors:border [&_svg:not([class*='size-'])]:size-5";

/** A round button with an icon, and its name in a tooltip that also shows in full screen. */
function Control({ label, side = "bottom", className, render, children, ...props }: ControlProps) {
  const { popup } = useViewer();
  const button = unwrapElement(render) ?? <Button variant="ghost" size="icon-lg" />;
  return (
    <Tooltip>
      {/* All on the button: a trigger would take `disabled` for its own. */}
      <TooltipTrigger
        render={cloneElement(button, {
          ...props,
          "aria-label": label,
          className: cn(button.props.className, controlClasses, className),
        })}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side={side} container={popup}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

interface ActionsProps {
  actions: readonly LightboxAction[];
  zoom: boolean;
  canZoom: boolean;
  enlarged: boolean;
  playing: boolean;
  canPlay: boolean;
  onPlay: () => void;
}

/** The buttons that somebody asked for, as far as they make sense here. */
function Actions({ actions, zoom, canZoom, enlarged, playing, canPlay, onPlay }: ActionsProps) {
  const { controls } = useLightbox();
  const { item, labels, popup } = useViewer();
  const fullscreen = useFullscreen(popup);
  const { copy, copied, reset } = useCopy();
  const { announce, region } = useAnnounce({ delay: 100 });
  // biome-ignore lint/correctness/useExhaustiveDependencies: the tick belongs to the picture that was shared
  useEffect(reset, [reset, item.src]);

  const share = async (near: Element) => {
    const url = new URL(item.share ?? item.src, near.ownerDocument.baseURI).href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: item.alt, url });
        return;
      } catch (error) {
        // Somebody changed their mind. Any other reason means that it can't be done here.
        if ((error as Error | undefined)?.name === "AbortError") return;
      }
    }
    if (await copy(url, { near })) announce(labels.copied);
  };
  const file = item.download === false ? undefined : fileAddress(item.download ?? item.src);

  const buttons: Record<LightboxAction, ReactNode> = {
    zoom: zoom && (
      <Control
        data-slot="lightbox-zoom"
        label={enlarged ? labels.zoomOut : labels.zoomIn}
        disabled={!canZoom}
        focusableWhenDisabled
        onClick={() => controls.current?.zoomTo(enlarged ? 1 : ZOOMED)}
      >
        {enlarged ? <ZoomOutIcon aria-hidden="true" /> : <ZoomInIcon aria-hidden="true" />}
      </Control>
    ),
    rotate: (
      <Control
        data-slot="lightbox-rotate"
        label={labels.rotate}
        disabled={!canZoom}
        focusableWhenDisabled
        onClick={() => controls.current?.rotate()}
      >
        <RotateCwIcon aria-hidden="true" />
      </Control>
    ),
    download: file && (
      <Control
        data-slot="lightbox-download"
        label={labels.download}
        render={
          // A file from another host opens instead, and mustn't take the app's place.
          <a
            href={file}
            download=""
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "ghost", size: "icon-lg" })}
          />
        }
      >
        <DownloadIcon aria-hidden="true" />
      </Control>
    ),
    share: (
      <Control
        data-slot="lightbox-share"
        label={copied ? labels.copied : labels.share}
        onClick={(event) => share(event.currentTarget)}
      >
        {copied ? <CheckIcon aria-hidden="true" /> : <Share2Icon aria-hidden="true" />}
      </Control>
    ),
    fullscreen: fullscreen.supported && (
      <Control
        data-slot="lightbox-fullscreen"
        label={fullscreen.active ? labels.exitFullscreen : labels.enterFullscreen}
        onClick={fullscreen.toggle}
      >
        {fullscreen.active ? (
          <MinimizeIcon aria-hidden="true" />
        ) : (
          <MaximizeIcon aria-hidden="true" />
        )}
      </Control>
    ),
    slideshow: (
      <Control
        data-slot="lightbox-slideshow"
        data-lightbox-play=""
        label={playing ? labels.pause : labels.play}
        disabled={!canPlay && !playing}
        focusableWhenDisabled
        onClick={onPlay}
      >
        {playing ? <PauseIcon aria-hidden="true" /> : <PlayIcon aria-hidden="true" />}
      </Control>
    ),
  };
  return (
    <>
      {actions.map((action) => (
        <Fragment key={action}>{buttons[action]}</Fragment>
      ))}
      {region}
    </>
  );
}

interface SlideProps {
  item: LightboxItem;
  current: boolean;
  labels: LightboxLabels;
  statuses: Map<string, ImageStatus>;
  /** Tells whether what is on view can be enlarged. */
  onZoomable: (can: boolean) => void;
}

function useZoomable(current: boolean, can: boolean, onZoomable: SlideProps["onZoomable"]) {
  useIsomorphicLayoutEffect(() => {
    if (current) onZoomable(can);
  }, [current, can, onZoomable]);
}

/** In place of what can't be loaded. The others go on working. */
function Broken({ item, labels }: Pick<SlideProps, "item" | "labels">) {
  return (
    <div
      data-slot="lightbox-error"
      className="flex max-w-sm flex-col items-center gap-2 px-14 text-center text-sm sm:px-4"
    >
      <ImageOffIcon
        aria-hidden="true"
        data-slot="lightbox-error-icon"
        className="mb-1 size-8 text-muted-foreground"
      />
      <p data-slot="lightbox-error-text" className="font-medium">
        {labels.error}
      </p>
      {item.alt && (
        <p data-slot="lightbox-error-name" className="wrap-anywhere text-muted-foreground">
          {item.alt}
        </p>
      )}
    </div>
  );
}

interface PictureSlideProps extends SlideProps {
  zoom: boolean;
  turns: number;
  thumbnail: string | undefined;
  onControls: (controls: SlideControls | null) => void;
  onEnlarge: (enlarged: boolean) => void;
  onTurn: () => void;
}

const unknown = { width: 0, height: 0 };

function PictureSlide({
  item,
  current,
  labels,
  statuses,
  zoom,
  turns,
  thumbnail,
  onControls,
  onZoomable,
  onEnlarge,
  onTurn,
}: PictureSlideProps) {
  const { src, alt, srcSet } = item;
  const image = useRef<HTMLImageElement>(null);
  const { status, ref, onLoad, onError } = useImageStatus(src);
  const [natural, setNatural] = useState(unknown);
  useIsomorphicLayoutEffect(() => {
    if (status !== "loaded" || !image.current) return;
    const { naturalWidth: width, naturalHeight: height } = image.current;
    setNatural({ width, height });
  }, [status]);
  useEffect(() => {
    statuses.set(src, status);
    return () => {
      statuses.delete(src);
    };
  }, [statuses, src, status]);
  const spins = useSteadyPending(status === "loading" && current, { delay: 400 });
  // Only the first look counts: by the time it moves, the trigger may be gone.
  const [preview] = useState(thumbnail);

  const { width, height } =
    item.width && item.height ? { width: item.width, height: item.height } : natural;
  const known = width > 0 && height > 0;
  const sideways = turns % 2 === 1;
  const content = sideways ? { width: height, height: width } : { width, height };
  const loaded = status === "loaded";
  const { view, frameRef, frameProps, contentRef, contentProps, fit, zoomTo, zoomBy, panBy } =
    usePanZoom({
      content,
      disabled: !zoom || !loaded,
      // Nothing else in here scrolls.
      wheel: "always",
      // A large scan can be read at its own size, on a phone too.
      maxZoom: Math.max(8, Math.max(width, height) / 300),
    });
  const enlarged = loaded && view.zoom > 1.01;

  useZoomable(current, loaded, onZoomable);
  const enlarge = useStableCallback(onEnlarge);
  useIsomorphicLayoutEffect(() => {
    if (current) enlarge(enlarged);
  }, [current, enlarged, enlarge]);
  useEffect(() => {
    if (!current) fit();
  }, [current, fit]);

  /* A quarter turn is shown as one, from the size it had to the size that fits. */
  const rotor = useRef<HTMLDivElement>(null);
  const before = useRef(0);
  const still = useReducedMotion();
  useIsomorphicLayoutEffect(() => {
    const element = rotor.current;
    if (!element || !before.current) return;
    const scale = before.current / element.offsetWidth;
    before.current = 0;
    if (still) return;
    element.animate?.(
      [
        { rotate: `${(turns - 1) * 90}deg`, scale: `${scale}` },
        { rotate: `${turns * 90}deg`, scale: "1" },
      ],
      { duration: 200, easing: "ease-out" },
    );
  }, [turns, still]);

  const latest = useRef(enlarged);
  useIsomorphicLayoutEffect(() => {
    latest.current = enlarged;
  });
  const turn = useStableCallback(() => {
    before.current = rotor.current?.offsetWidth ?? 0;
    fit();
    onTurn();
  });
  useIsomorphicLayoutEffect(() => {
    if (!current || !loaded) return;
    onControls({
      enlarged: () => latest.current,
      zoomTo: (zoom) => zoomTo(zoom),
      zoomBy: (factor) => zoomBy(factor),
      panBy,
      rotate: turn,
    });
    return () => onControls(null);
  }, [current, loaded, onControls, zoomTo, zoomBy, panBy, turn]);

  const imageRef = useMergedRefs<HTMLImageElement>(image, ref);
  if (status === "error" || status === "idle") return <Broken item={item} labels={labels} />;

  const turned: CSSProperties = !sideways
    ? { width: "100%", height: "100%" }
    : known
      ? { width: `${(100 * width) / height}%`, height: `${(100 * height) / width}%` }
      : { width: "100cqh", height: "100cqw" };

  return (
    <>
      <div
        ref={frameRef}
        {...frameProps}
        tabIndex={undefined}
        data-slot="lightbox-frame"
        data-empty=""
        className="size-full"
        style={{
          ...frameProps.style,
          // No picture is drawn larger than it is, until somebody enlarges it.
          ...(known && { maxWidth: content.width, maxHeight: content.height }),
          // Enlarged it fills the window, and its edges can still be drawn out from under the buttons.
          overflow: "visible",
          // The swipes are ours, in every direction.
          touchAction: "none",
        }}
      >
        <div ref={contentRef} {...contentProps} data-slot="lightbox-picture">
          <div
            data-slot="lightbox-flyer"
            data-lightbox-fly={known ? "" : undefined}
            className="absolute inset-0"
          >
            <div
              ref={rotor}
              data-slot="lightbox-rotor"
              className="absolute"
              style={{
                left: "50%",
                top: "50%",
                translate: "-50% -50%",
                rotate: turns ? `${turns * 90}deg` : undefined,
                ...turned,
              }}
            >
              {preview && !loaded && (
                <img
                  src={preview}
                  alt=""
                  draggable={false}
                  data-slot="lightbox-preview"
                  className={cn(
                    "absolute inset-0 size-full",
                    known ? "object-cover" : "object-contain",
                  )}
                />
              )}
              <img
                ref={imageRef}
                // Before src: some browsers begin to load at once.
                srcSet={srcSet}
                sizes={srcSet && "100vw"}
                src={src}
                alt={alt}
                draggable={false}
                onLoad={onLoad}
                onError={onError}
                data-slot="lightbox-image"
                // The alt is not drawn over the thumbnail while the file is on its way.
                className="relative block size-full max-w-none object-contain text-transparent"
              />
            </div>
          </div>
        </div>
      </div>
      {spins && (
        <Spinner
          label={labels.loading}
          className="pointer-events-none absolute inset-0 m-auto size-11 rounded-full bg-background/60 p-2.5"
        />
      )}
    </>
  );
}

function VideoSlide({ item, current, labels, onZoomable }: SlideProps) {
  const { src, alt, width, height, poster, tracks } = item;
  const film = useRef<HTMLVideoElement>(null);
  const [broken, setBroken] = useState(false);
  useZoomable(current, false, onZoomable);
  useEffect(() => {
    if (!current) film.current?.pause();
  }, [current]);

  if (broken) return <Broken item={item} labels={labels} />;
  return (
    <video
      ref={film}
      controls
      playsInline
      preload={current ? "metadata" : "none"}
      aria-label={alt}
      {...{ src, poster, width, height }}
      onError={() => setBroken(true)}
      data-slot="lightbox-video"
      data-lightbox-fly=""
      className="block h-auto max-h-full w-auto min-w-0 max-w-full object-contain"
      style={width && height ? { aspectRatio: `${width} / ${height}` } : undefined}
    >
      {tracks?.map(({ kind = "captions", ...track }) => (
        <track key={track.src} kind={kind} {...track} />
      ))}
    </video>
  );
}

function OwnSlide({
  current,
  onZoomable,
  children,
}: Pick<SlideProps, "current" | "onZoomable"> & { children: ReactNode }) {
  useZoomable(current, false, onZoomable);
  return (
    <div
      data-slot="lightbox-own"
      className="max-h-full min-w-0 max-w-full touch-pan-y overflow-auto"
    >
      {children}
    </div>
  );
}

export type LightboxCaptionProps = Omit<PartProps<"div">, "render">;

/**
 * The caption of what is on view, and the description of the dialog. It draws the item's own caption, or
 * your children, and scrolls when there is no room. Without either there is none.
 */
export const LightboxCaption = forwardRef<HTMLDivElement, LightboxCaptionProps>(
  function LightboxCaption({ children, className, ...props }, ref) {
    const { item, labels, place } = useViewer();
    const text = children ?? item.caption;
    if (text === undefined || text === null || text === "") return null;
    return (
      <ScrollBox
        ref={ref}
        axis="y"
        label={labels.caption}
        restoreKey={item.src}
        data-slot="lightbox-caption"
        className={cn(
          "wrap-break-word text-sm leading-relaxed",
          place === "panel"
            ? "max-h-[inherit] p-5 md:h-full md:p-6"
            : "mx-auto max-h-[25dvh] max-w-2xl px-2 text-center text-pretty",
          className,
        )}
        {...props}
      >
        <BaseDialog.Description render={<div />} data-slot="lightbox-description">
          {text}
        </BaseDialog.Description>
      </ScrollBox>
    );
  },
);

export type LightboxThumbnailsProps = Omit<PartProps<"div">, "render" | "children">;

/** A row with all of them, small. It is one stop of the Tab key, and the arrow keys move in it too. */
export const LightboxThumbnails = forwardRef<HTMLDivElement, LightboxThumbnailsProps>(
  function LightboxThumbnails({ className, ...props }, ref) {
    const { items, index } = useLightbox();
    const { labels, goTo } = useViewer();
    const row = useRef<HTMLDivElement>(null);
    const still = useReducedMotion();
    const first = useRef(true);
    useIsomorphicLayoutEffect(() => {
      const box = row.current;
      const current = box?.querySelector<HTMLElement>("[aria-current]");
      if (!box || !current) return;
      const middle = (element: HTMLElement) => {
        const { left, width } = element.getBoundingClientRect();
        return left + width / 2;
      };
      box.scrollBy?.({
        left: middle(current) - middle(box),
        behavior: first.current || still ? "instant" : "smooth",
      });
      first.current = false;
      // The arrow keys began in here, and go on from the one they came to.
      if (box.contains(box.ownerDocument.activeElement)) current.focus({ preventScroll: true });
    }, [index]);

    return (
      // biome-ignore lint/a11y/useSemanticElements: a row of pictures is no fieldset
      <div
        role="group"
        aria-label={labels.thumbnails}
        data-slot="lightbox-thumbnails"
        className={cn("relative min-w-0 overflow-x-auto [scrollbar-width:none]", className)}
        {...props}
        ref={useMergedRefs(row, ref)}
      >
        <div data-slot="lightbox-thumbnails-row" className="mx-auto flex w-max gap-2 px-4 py-2.5">
          {items.map((item, i) => {
            const small = item.thumbnail ?? (item.type === "video" ? item.poster : item.src);
            const current = i === index;
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: the same picture may stand there twice
                key={`${i} ${item.src}`}
                type="button"
                tabIndex={current ? 0 : -1}
                aria-current={current || undefined}
                aria-label={labels.announcement(i + 1, items.length, item.alt)}
                onClick={() => goTo(i)}
                data-slot="lightbox-thumbnail"
                className={cn(
                  "relative grid size-(--glowyx-lightbox-thumb-size,--spacing(14)) shrink-0 cursor-(--glowyx-cursor-action,pointer) place-items-center overflow-hidden rounded-(--glowyx-lightbox-thumb-radius,--theme(--radius-md)) bg-muted p-0 text-foreground",
                  "outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-2",
                  "opacity-65 transition-opacity duration-150 hover:opacity-100 focus-visible:opacity-100 motion-reduce:transition-none forced-colors:border",
                  // A line inside it is dark, so that the bright one shows on a bright picture too.
                  "aria-[current]:opacity-100 aria-[current]:after:absolute aria-[current]:after:inset-0 aria-[current]:after:rounded-[inherit] aria-[current]:after:border-2 aria-[current]:after:border-foreground aria-[current]:after:inset-ring-1 aria-[current]:after:inset-ring-background forced-colors:aria-[current]:after:border-[Highlight]",
                )}
              >
                {small && (
                  <img
                    loading="lazy"
                    src={small}
                    alt=""
                    draggable={false}
                    data-slot="lightbox-thumbnail-image"
                    className="absolute inset-0 size-full object-cover"
                  />
                )}
                {item.type === "video" && (
                  <span
                    data-slot="lightbox-thumbnail-video"
                    className="relative grid size-6 place-items-center rounded-full bg-background/70"
                  >
                    <PlayIcon
                      aria-hidden="true"
                      data-slot="lightbox-thumbnail-icon"
                      className="size-3.5"
                    />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  },
);
