"use client";

import { cn } from "cn";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  type LucideIcon,
  Maximize2Icon,
  Minimize2Icon,
  MinusIcon,
  PlusIcon,
  ScanIcon,
} from "lucide-react";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  memo,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type Ref,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  version,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { type ElementSize, useElementSize } from "../../hooks/use-element-size.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useFullscreen } from "../../hooks/use-fullscreen.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import {
  type PanZoomView,
  type UsePanZoomOptions,
  type UsePanZoomReturn,
  usePanZoom,
} from "../../hooks/use-pan-zoom.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { isApple } from "../../lib/hotkey.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { Button } from "./button.js";
import { Tooltip, TooltipContent, type TooltipContentProps, TooltipTrigger } from "./tooltip.js";

type Corner = "top-start" | "top-end" | "bottom-start" | "bottom-end";

export interface PanZoomLabels {
  /** Describes the frame. Default "Arrow keys move it, plus and minus zoom, 0 shows all of it." */
  keys: string;
  /** The name of the group of buttons, from the frame's own. Default "Plan, zoom". */
  controls: (label: string) => string;
  /** Default "Zoom in", "Zoom out" and "Show everything". */
  zoomIn: string;
  zoomOut: string;
  fit: string;
  /** Default "Full screen" and "Leave full screen". */
  enterFullscreen: string;
  exitFullscreen: string;
  /** They show more of what lies that way. Default "Move left", and so on. */
  left: string;
  right: string;
  up: string;
  down: string;
  /** For somebody who turns the wheel without the key: "Ctrl" or "⌘". Default "Hold Ctrl and scroll to zoom". */
  hint: (key: string) => string;
  /** Said to screen readers when the zoom has settled. Default the level alone, "150%". */
  announcement: (level: string) => string;
}

const english: PanZoomLabels = {
  keys: "Arrow keys move it, plus and minus zoom, 0 shows all of it.",
  controls: (label) => `${label}, zoom`,
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  fit: "Show everything",
  enterFullscreen: "Full screen",
  exitFullscreen: "Leave full screen",
  left: "Move left",
  right: "Move right",
  up: "Move up",
  down: "Move down",
  hint: (key) => `Hold ${key} and scroll to zoom`,
  announcement: (level) => level,
};

/** What moves it from outside. They work while it is `disabled`, too. */
export type PanZoomActions = Pick<
  UsePanZoomReturn,
  "zoomBy" | "zoomTo" | "panBy" | "fit" | "fill" | "showArea"
>;

export interface PanZoomOwnProps extends Omit<UsePanZoomOptions, "content"> {
  /** What is in it, such as "Plan of the ground floor": the name of the frame. */
  label: string;
  /** The words, for another language. */
  labels?: Partial<PanZoomLabels> | undefined;
  /** For the zoom level. Default the visitor's, once the page is awake, and en-US until then. */
  locale?: Intl.LocalesArgument | undefined;
  /** Gets functions that move it, such as `showArea` for a part of it. */
  actionsRef?: Ref<PanZoomActions> | undefined;
}

export type PanZoomProps = PanZoomOwnProps & Omit<PartProps<"div">, keyof PanZoomOwnProps>;

/** How much shows, as parts of the content's width and height. From 1 on it is all of it. */
interface Share {
  x: number;
  y: number;
}

interface Shared extends UsePanZoomReturn {
  label: string;
  words: PanZoomLabels;
  /** The id of the sentence on the keys. */
  keysId: string;
  /** "150%". */
  level: string;
  share: Share;
  /** Whether `share` is measured, and not yet a guess. */
  isMeasured: boolean;
  /** Whether `fit` would change nothing, and whether it can't grow or shrink any more. */
  isWhole: boolean;
  atMin: boolean;
  atMax: boolean;
  bounds: UsePanZoomOptions["bounds"];
  isOff: boolean;
  content: ElementSize;
  setContent: (size: ElementSize) => void;
  actualSize: boolean;
  root: RefObject<HTMLElement | null>;
  frame: RefObject<HTMLDivElement | null>;
  moving: RefObject<HTMLElement | null>;
}

const PanZoomContext = createContext<Shared | null>(null);

function useShared(part: string): Shared {
  const shared = useContext(PanZoomContext);
  if (!shared) throw new Error(`Glowyx UI: ${part} must be inside a PanZoom.`);
  return shared;
}

const UNKNOWN: ElementSize = { width: 0, height: 0 };
const isKnown = ({ width, height }: ElementSize) => width > 0 && height > 0;
/** Views that differ by less are the same: a glide ends with some float noise. */
const NEAR = 1e-3;
/** How much a press on a button zooms, and how far one on an arrow goes, as a part of the frame. */
const STEP = 1.5;
const MOVE = 1 / 3;

/** What `data-fixed-size` divides by. It has to change in the same frame as the content's own transform. */
const LEVEL = "--glowyx-pan-zoom-level";
const levelOf = (zoom: number) => String(Number(zoom.toFixed(6)));

/** How long the wheel has to rest before the hint shows, and how long that stays, in ms. */
const PAUSE = 300;
const STAY = 2000;

/** Whether to say which key zooms: once, to somebody who came to it and turns the wheel without the key. */
function useWheelHint(root: RefObject<HTMLElement | null>, isOn: boolean): boolean {
  const [isShown, setShown] = useState(false);
  useEffect(() => {
    const element = root.current;
    if (!isOn || !element) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    /** One that the page brought here while it scrolls wants no zoom. */
    let came = false;
    let told = false;
    let last = "";
    const hide = () => {
      clearTimeout(timer);
      setShown(false);
    };
    const onMove = ({ screenX, screenY }: PointerEvent) => {
      // Browsers also send one when the page moves under a pointer that rests.
      const at = `${screenX} ${screenY}`;
      came ||= last !== "" && at !== last;
      last = at;
    };
    const onLeave = () => {
      hide();
      came = false;
      last = "";
    };
    const onWheel = ({ ctrlKey, metaKey }: WheelEvent) => {
      hide();
      if (ctrlKey || metaKey || !came || told) return;
      timer = setTimeout(() => {
        told = true;
        setShown(true);
        timer = setTimeout(hide, STAY);
      }, PAUSE);
    };
    const passive = { passive: true };
    element.addEventListener("pointermove", onMove, passive);
    element.addEventListener("pointerleave", onLeave);
    element.addEventListener("wheel", onWheel, passive);
    return () => {
      hide();
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerleave", onLeave);
      element.removeEventListener("wheel", onWheel);
    };
  }, [root, isOn]);
  return isShown;
}

/**
 * A frame in which a plan, a diagram or a large picture can be moved and enlarged: by mouse, finger, wheel and
 * keys. Put a PanZoomContent in it, and PanZoomControls for everybody who can't drag or pinch.
 */
export const PanZoom = forwardRef<HTMLElement, PanZoomProps>(function PanZoom(
  {
    label,
    view: givenView,
    defaultView,
    onViewChange,
    onViewCommitted,
    minZoom = 1,
    maxZoom = 8,
    actualSize = false,
    bounds = "cover",
    wheel = "with-ctrl",
    disabled = false,
    labels,
    locale,
    actionsRef,
    children,
    ...props
  },
  ref,
) {
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const moving = useRef<HTMLElement>(null);
  const keysId = useId();
  const [content, setContent] = useState(UNKNOWN);
  const { announce, region } = useAnnounce();
  const words = useMemo(() => ({ ...english, ...labels }) as PanZoomLabels, [labels]);
  const written = useFormatLocale(locale);
  const percent = useMemo(() => new Intl.NumberFormat(written, { style: "percent" }), [written]);

  const told = useRef(givenView?.zoom ?? defaultView?.zoom ?? 1);
  const pan = usePanZoom({
    content,
    view: givenView,
    defaultView,
    onViewChange(next: PanZoomView) {
      if (!givenView) moving.current?.style.setProperty(LEVEL, levelOf(next.zoom));
      onViewChange?.(next);
    },
    onViewCommitted(next: PanZoomView) {
      // Moved to a side, the level is what it was.
      if (Math.abs(next.zoom - told.current) > NEAR) {
        told.current = next.zoom;
        announce(words.announcement(percent.format(next.zoom)));
      }
      onViewCommitted?.(next);
    },
    minZoom,
    maxZoom,
    actualSize,
    bounds,
    wheel,
    disabled,
  });
  const { view, zoomBy, zoomTo, panBy, fit, fill, showArea } = pan;
  useImperativeHandle(actionsRef, () => ({ zoomBy, zoomTo, panBy, fit, fill, showArea }), [
    zoomBy,
    zoomTo,
    panBy,
    fit,
    fill,
    showArea,
  ]);

  const room = useElementSize(frame, { box: "content-box", round: false }) ?? UNKNOWN;
  const isMeasured = isKnown(room) && isKnown(content);
  /** The frame's size, counted in the content's own. */
  const fits = isMeasured
    ? { x: room.width / content.width, y: room.height / content.height }
    : { x: 1, y: 1 };
  const atOne = actualSize ? 1 : Math.min(fits.x, fits.y);
  const whole = Math.min(maxZoom, Math.max(minZoom, Math.min(fits.x, fits.y) / atOne));
  const isWhole = [view.x - 0.5, view.y - 0.5, view.zoom - whole].every(
    (off) => Math.abs(off) < NEAR,
  );
  // What shows all of it goes on doing so in a frame of another size, such as the whole screen, and when it grows itself.
  const wasWhole = useRef(false);
  useIsomorphicLayoutEffect(() => {
    // Not while it is on its way to another view, of which nothing may be drawn yet.
    const isMoving = moving.current?.style.willChange === "transform";
    if (wasWhole.current && !isMoving) fit();
  }, [room.width, room.height, content.width, content.height]);
  useIsomorphicLayoutEffect(() => {
    wasWhole.current = isMeasured && isWhole;
  });
  const isHinted = useWheelHint(root, wheel === "with-ctrl" && !disabled);

  const shared: Shared = {
    ...pan,
    label,
    words,
    keysId,
    level: percent.format(view.zoom),
    share: { x: fits.x / (atOne * view.zoom), y: fits.y / (atOne * view.zoom) },
    isMeasured,
    isWhole,
    atMin: view.zoom <= minZoom + NEAR,
    atMax: view.zoom >= maxZoom - NEAR,
    bounds,
    isOff: disabled,
    content,
    setContent,
    actualSize,
    root,
    frame,
    moving,
  };

  return usePart(
    "div",
    "pan-zoom",
    cn(
      "@container/pan-zoom relative isolate min-h-0 w-full min-w-0 overflow-clip rounded-(--glowyx-pan-zoom-radius,var(--glowyx-radius-media,--theme(--radius-xl))) bg-muted text-foreground [&:fullscreen]:rounded-none",
      // On paper it has the content's shape as far as the paper goes, and all of it shows.
      "print:aspect-auto! print:h-auto! print:break-inside-avoid print:bg-transparent",
    ),
    {
      ...props,
      children: (
        <PanZoomContext.Provider value={shared}>
          {children}
          {isHinted ? (
            <span
              data-slot="pan-zoom-hint"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-3 flex items-center justify-center p-2 text-center text-xs print:hidden"
            >
              <span
                data-slot="pan-zoom-hint-text"
                dir="auto"
                className={cn(
                  "wrap-anywhere rounded-md border-(length:--glowyx-line,1px) border-border bg-popover px-2.5 py-1.5 font-medium text-popover-foreground",
                  popupClasses.shadow,
                )}
              >
                {words.hint(isApple() ? "⌘" : "Ctrl")}
              </span>
            </span>
          ) : null}
          <span hidden id={keysId}>
            {words.keys}
          </span>
          {region}
        </PanZoomContext.Provider>
      ),
    },
    useMergedRefs<HTMLElement>(ref, root),
    { "data-disabled": disabled ? "" : undefined },
  );
});

export interface PanZoomContentOwnProps {
  /** The content's own size in px, such as a picture's. It gives the content its shape. */
  width: number;
  height: number;
}

export type PanZoomContentProps = PanZoomContentOwnProps &
  Omit<PartProps<"div">, keyof PanZoomContentOwnProps>;

/** The same as the hook writes once it knows the size: so the page a server sends is right from the start. */
function sizeOf({ width, height }: ElementSize, actualSize: boolean): CSSProperties {
  if (!isKnown({ width, height })) return {};
  if (actualSize) return { width, height };
  const side = (own: number, other: number, along: string, across: string) =>
    `min(100${along}, ${Number(((100 * own) / other).toFixed(4))}${across})`;
  return { width: side(width, height, "cqw", "cqh"), height: side(height, width, "cqh", "cqw") };
}

/**
 * What can be moved: a picture, an SVG, or any elements. What is marked `data-fixed-size` in it, such as a pin or a
 * name, stays as large as it is while the rest grows.
 */
export const PanZoomContent = forwardRef<HTMLElement, PanZoomContentProps>(function PanZoomContent(
  { width, height, style, ...props },
  ref,
) {
  const {
    label,
    keysId,
    isOff,
    view,
    actualSize,
    setContent,
    frame,
    moving,
    frameRef,
    frameProps,
    contentRef,
    contentProps,
  } = useShared("PanZoomContent");
  useIsomorphicLayoutEffect(() => setContent({ width, height }), [setContent, width, height]);
  const takeFrame = useMergedRefs(frame, frameRef);

  const content = usePart(
    "div",
    "pan-zoom-content",
    cn(
      "[:where(&)>:where(img,svg,picture,video,canvas):where(:not([data-fixed-size]))]:block [:where(&)>:where(img,svg,picture,video,canvas):where(:not([data-fixed-size]))]:size-full",
      "[&_[data-fixed-size]]:[scale:calc(1/var(--glowyx-pan-zoom-level,1))]",
      // In a drawing it would shrink towards the corner of the whole.
      "[:where(&)_:where(svg_[data-fixed-size])]:origin-center [:where(&)_:where(svg_[data-fixed-size])]:[transform-box:fill-box]",
      "print:[--glowyx-pan-zoom-level:var(--glowyx-pan-zoom-paper)]! print:[transform:translate(-50%,-50%)_scale(var(--glowyx-pan-zoom-paper))]!",
    ),
    {
      ...props,
      style: {
        ...style,
        ...contentProps.style,
        ...sizeOf({ width, height }, actualSize),
        [LEVEL]: levelOf(view.zoom),
        // A length by a length, which only the angle between them gives as a number.
        "--glowyx-pan-zoom-paper": actualSize
          ? `min(tan(atan2(100cqw, ${width}px)), tan(atan2(100cqh, ${height}px)))`
          : 1,
      } as CSSProperties,
    },
    useMergedRefs<HTMLElement>(ref, contentRef, moving as RefObject<HTMLElement>),
  );

  return (
    <>
      {/* Gives the frame the content's shape where its class says no height. */}
      <span
        data-slot="pan-zoom-shape"
        aria-hidden="true"
        className="block max-h-(--glowyx-pan-zoom-max-height,75svh) min-h-64 w-full print:min-h-0"
        style={{ aspectRatio: `${width} / ${height}` }}
      />
      {/* biome-ignore lint/a11y/useSemanticElements: it holds no fields of a form */}
      <div
        ref={takeFrame}
        {...frameProps}
        role="group"
        aria-label={label}
        aria-describedby={isOff ? undefined : keysId}
        data-slot="pan-zoom-frame"
        className={cn(
          "isolate inset-0 rounded-[inherit] focus-visible:outline-hidden",
          // Over the content, which would hide a line of the frame's own.
          "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:inset-ring after:inset-ring-foreground/10 forced-colors:after:border",
          "focus-visible:after:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:after:inset-ring-ring",
          "forced-colors:focus-visible:after:outline-[3px] forced-colors:focus-visible:after:outline-[Highlight] forced-colors:focus-visible:after:-outline-offset-3",
        )}
        style={{ ...frameProps.style, position: "absolute" }}
      >
        {content}
      </div>
    </>
  );
});

export type PanZoomControl = "in" | "level" | "out" | "fit" | "fullscreen" | "move";

export interface PanZoomControlsOwnProps {
  /**
   * Which buttons, and in which order: closer, the level as text, further away, all of it, the whole screen, and `"move"`
   * for four arrows, which stand beside the others while there is something to move. Default all.
   */
  parts?: readonly PanZoomControl[] | undefined;
  /** The corner. Default `"bottom-end"`. */
  placement?: Corner | undefined;
  /** Buttons of your own, after the others. */
  children?: ReactNode | undefined;
}

export type PanZoomControlsProps = PanZoomControlsOwnProps &
  Omit<PartProps<"div">, keyof PanZoomControlsOwnProps>;

const allParts: readonly PanZoomControl[] = ["in", "level", "out", "fit", "fullscreen", "move"];
const arrows = [
  { way: "left", Icon: ChevronLeftIcon, x: -1, y: 0 },
  { way: "up", Icon: ChevronUpIcon, x: 0, y: -1 },
  { way: "down", Icon: ChevronDownIcon, x: 0, y: 1 },
  { way: "right", Icon: ChevronRightIcon, x: 1, y: 0 },
] as const;

const corners: Record<Corner, string> = {
  "top-start": "content-start items-start justify-start",
  "top-end": "content-start items-start justify-end",
  "bottom-start": "content-end items-end justify-start",
  "bottom-end": "content-end items-end justify-end",
};

const pill =
  "pointer-events-auto flex flex-wrap justify-center rounded-lg border-(length:--glowyx-line,1px) border-border bg-card p-0.5 text-card-foreground shadow-xs";

interface PillsProps
  extends Pick<Shared, "words" | "level" | "atMin" | "atMax" | "isWhole" | "isOff">,
    Pick<Shared, "root" | "frame" | "zoomBy" | "panBy" | "fit"> {
  parts: readonly PanZoomControl[];
  placement: Corner;
  /** The arrows that lead somewhere, "left up". Empty when nothing can be moved. */
  ways: string;
  children: ReactNode;
}

/** Apart, so that a drag draws none of them again: what they show seldom changes. */
const Pills = memo(function Pills({
  parts,
  placement,
  words,
  level,
  atMin,
  atMax,
  isWhole,
  isOff,
  ways,
  root,
  frame,
  zoomBy,
  panBy,
  fit,
  children,
}: PillsProps) {
  const fullscreen = useFullscreen(root);
  // It is there until a browser has said that it can't, or it would come late to where the others are.
  const [isAsked, setAsked] = useState(false);
  // eslint-disable-next-line -- together with the answer that the hook above gets in the same effects
  useEffect(() => setAsked(true), []);

  const atEnd = placement.endsWith("end");
  const button = (
    slot: string,
    label: string,
    Icon: LucideIcon,
    isDisabled: boolean,
    onPress: () => void,
    side: TooltipContentProps["side"] = atEnd ? "inline-start" : "inline-end",
  ) => (
    <Tooltip key={slot}>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            data-slot={`pan-zoom-${slot}`}
            aria-label={label}
            // The one that has just done its last step keeps the focus.
            focusableWhenDisabled
            disabled={isDisabled || isOff}
            onClick={onPress}
            className="rounded-md"
          />
        }
      >
        <Icon aria-hidden="true" />
      </TooltipTrigger>
      {/* Over the whole screen, only what is inside shows. */}
      <TooltipContent side={side} container={fullscreen.active ? root : undefined}>
        {label}
      </TooltipContent>
    </Tooltip>
  );

  const drawn: Record<Exclude<PanZoomControl, "move">, ReactNode> = {
    in: button("in", words.zoomIn, PlusIcon, atMax, () => zoomBy(STEP)),
    level: (
      <span
        key="level"
        data-slot="pan-zoom-level"
        className="flex min-h-5 min-w-8 items-center justify-center px-0.5 font-medium text-muted-foreground text-xs tabular-nums [@container_pan-zoom-controls_((height<10rem)_or_(width<28rem))]:min-w-11"
        suppressHydrationWarning
      >
        {level}
      </span>
    ),
    out: button("out", words.zoomOut, MinusIcon, atMin, () => zoomBy(1 / STEP)),
    fit: button("fit", words.fit, ScanIcon, isWhole, fit),
    fullscreen:
      isAsked && !fullscreen.supported
        ? null
        : button(
            "fullscreen",
            fullscreen.active ? words.exitFullscreen : words.enterFullscreen,
            // Not the corners alone, as for other pieces: "all of it" above has those.
            fullscreen.active ? Minimize2Icon : Maximize2Icon,
            false,
            fullscreen.toggle,
          ),
  };

  const zoom = (
    <span
      key="zoom"
      data-slot="pan-zoom-buttons"
      className={cn(
        pill,
        "flex-col flex-nowrap [@container_pan-zoom-controls_((height<10rem)_or_(width<28rem))]:flex-row [@container_pan-zoom-controls_((height<10rem)_or_(width<28rem))]:flex-wrap [@container_pan-zoom-controls_((height<10rem)_or_(width<28rem))]:items-center",
      )}
    >
      {parts.map((part) => (part === "move" ? null : drawn[part]))}
      {children}
    </span>
  );
  const moves =
    parts.includes("move") && ways ? (
      // Left is left on every page, as in what is moved.
      <span key="moves" data-slot="pan-zoom-moves" dir="ltr" className={pill}>
        {arrows.map(({ way, Icon, x, y }) =>
          button(
            way,
            words[way],
            Icon,
            !ways.includes(way),
            () => {
              const { clientWidth = 0, clientHeight = 0 } = frame.current ?? {};
              panBy(x * clientWidth * MOVE, y * clientHeight * MOVE);
            },
            placement.startsWith("top") ? "bottom" : "top",
          ),
        )}
      </span>
    ) : null;
  return <>{atEnd ? [moves, zoom] : [zoom, moves]}</>;
});

/** The buttons, in a corner over the content. They do all that dragging, pinching and the wheel do. */
export const PanZoomControls = forwardRef<HTMLElement, PanZoomControlsProps>(
  function PanZoomControls(
    { parts = allParts, placement = "bottom-end", children, ...props },
    ref,
  ) {
    const shared = useShared("PanZoomControls");
    const { label, words, view, share, bounds } = shared;
    const isFree = (at: number, half: number) => {
      if (bounds === "none") return true;
      return at > (bounds === "contain" ? 0 : Math.min(0.5, half)) + NEAR;
    };
    const ways = [
      isFree(view.x, share.x / 2) && "left",
      isFree(1 - view.x, share.x / 2) && "right",
      isFree(view.y, share.y / 2) && "up",
      isFree(1 - view.y, share.y / 2) && "down",
    ];
    const { level, atMin, atMax, isWhole, isOff, root, frame, zoomBy, panBy, fit } = shared;
    return usePart(
      "div",
      "pan-zoom-controls",
      cn(
        "pointer-events-none absolute inset-0 z-2 flex flex-wrap gap-1 p-2 [container:pan-zoom-controls/size] print:hidden",
        corners[placement],
      ),
      {
        ...props,
        children: (
          <Pills
            {...{ parts, placement, words, level, atMin, atMax, isWhole, isOff }}
            {...{ root, frame, zoomBy, panBy, fit }}
            ways={ways.filter(Boolean).join(" ")}
          >
            {children}
          </Pills>
        ),
      },
      ref,
      { role: "group", "aria-label": words.controls(label), "data-placement": placement },
    );
  },
);

export interface PanZoomMinimapOwnProps {
  /** The corner. Default `"top-start"`. */
  placement?: Corner | undefined;
  /** Its longer side: `sm` 96px, `md` 128px, `lg` 176px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The content once more, as a small picture: the same `img` or SVG. Without it, only its shape. */
  children?: ReactNode | undefined;
}

export type PanZoomMinimapProps = PanZoomMinimapOwnProps &
  Omit<PartProps<"div">, keyof PanZoomMinimapOwnProps>;

const minimapCorners: Record<Corner, string> = {
  "top-start": "start-2 top-2",
  "top-end": "end-2 top-2",
  "bottom-start": "start-2 bottom-2",
  "bottom-end": "end-2 bottom-2",
};
const minimapSizes = {
  sm: ["w-24", "h-24"],
  md: ["w-32", "h-32"],
  lg: ["w-44", "h-44"],
} as const;

/** React 18 knows no `inert` and would leave `true` out. React 19 leaves an empty text out. */
const inert = { inert: Number.parseInt(version, 10) < 19 ? "" : true } as object;

/**
 * The whole content once more in a corner, small, with a rectangle for what shows. It is there while something doesn't,
 * and the rectangle can be dragged. For screen readers it isn't there: they have the content itself.
 */
export const PanZoomMinimap = forwardRef<HTMLElement, PanZoomMinimapProps>(function PanZoomMinimap(
  { placement = "top-start", size = "md", children, style, ...props },
  ref,
) {
  const { content, view, share, isMeasured, isOff, showArea } = useShared("PanZoomMinimap");
  /** Where what shows begins and ends, as parts of the content. */
  const along = (at: number, half: number) => ({
    start: Math.max(0, Math.min(1, at - half)),
    end: Math.max(0, Math.min(1, at + half)),
  });
  const x = along(view.x, share.x / 2);
  const y = along(view.y, share.y / 2);
  const isAll = Math.max(x.start, y.start, 1 - x.end, 1 - y.end) < NEAR;

  /** How far from the view's middle it was taken. Beside the rectangle, that middle comes to the pointer. */
  const grip = useRef<Share | null>(null);
  const placeOf = ({ currentTarget, clientX, clientY }: ReactPointerEvent<HTMLElement>) => {
    const box = currentTarget.getBoundingClientRect();
    return { x: (clientX - box.left) / box.width, y: (clientY - box.top) / box.height };
  };
  const follow = (event: ReactPointerEvent<HTMLElement>) => {
    if (!grip.current) return;
    const at = placeOf(event);
    // A mere point has no size to fit, so the zoom stays.
    showArea({ x: at.x - grip.current.x, y: at.y - grip.current.y, width: 0, height: 0 });
  };
  const letGo = () => {
    grip.current = null;
  };

  return usePart(
    "div",
    "pan-zoom-minimap",
    cn(
      "absolute z-2 cursor-(--glowyx-cursor-action,pointer) touch-none select-none overflow-clip rounded-md border-(length:--glowyx-line,1px) border-border bg-card shadow-xs @max-3xs/pan-zoom:hidden print:hidden",
      minimapCorners[placement],
      minimapSizes[size][content.width < content.height ? 1 : 0],
      isOff && "pointer-events-none",
    ),
    {
      ...props,
      style: { aspectRatio: `${content.width || 1} / ${content.height || 1}`, ...style },
      children: (
        <>
          {children !== undefined && (
            <span
              data-slot="pan-zoom-minimap-picture"
              className="block size-full [:where(&)>*]:block [:where(&)>*]:size-full"
              {...inert}
            >
              {children}
            </span>
          )}
          <span
            data-slot="pan-zoom-minimap-view"
            className="absolute min-h-1.5 min-w-1.5 rounded-[2px] border-2 border-primary bg-primary/12"
            // Left is left on every page: what is moved isn't turned round.
            style={{
              left: `${x.start * 100}%`,
              top: `${y.start * 100}%`,
              width: `${(x.end - x.start) * 100}%`,
              height: `${(y.end - y.start) * 100}%`,
            }}
          />
        </>
      ),
    },
    ref,
    {
      "aria-hidden": true,
      hidden: isAll || !isMeasured,
      "data-placement": placement,
      "data-size": size,
      onPointerDown(event: ReactPointerEvent<HTMLElement>) {
        if (event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        const at = placeOf(event);
        const off = { x: at.x - view.x, y: at.y - view.y };
        const isInside = Math.abs(off.x) < share.x / 2 && Math.abs(off.y) < share.y / 2;
        grip.current = isInside ? off : { x: 0, y: 0 };
        follow(event);
      },
      onPointerMove: follow,
      onPointerUp: letGo,
      onPointerCancel: letGo,
    },
  );
});
