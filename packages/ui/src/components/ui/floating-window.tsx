"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import { Maximize2Icon, Minimize2Icon, MinusIcon, MoveIcon, SquareIcon, XIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type Ref,
  type RefAttributes,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useDialogBody } from "../../hooks/use-dialog-body.js";
import { useDragGesture } from "../../hooks/use-drag-gesture.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useKeyboardInset } from "../../hooks/use-keyboard-inset.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useRemembered } from "../../hooks/use-remembered.js";
import { useResizeHandle } from "../../hooks/use-resize-handle.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { useWindowOrder, windowOrder } from "../../hooks/use-window-order.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { overlayFrameClasses as frame } from "../../lib/overlay-frame.js";
import { popupClasses } from "../../lib/popup-styles.js";
import {
  cascadePlace,
  fitWindow,
  keepInside,
  placeInCorner,
  type WindowCorner,
  type WindowPlace,
  type WindowSize,
} from "../../lib/window-place.js";
import { IconButton } from "./icon-button.js";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "./menu.js";

/** In px from the left and the upper edge of its room, also in right-to-left text. */
export type FloatingWindowPosition = WindowPlace;
/** In px. */
export type FloatingWindowSize = WindowSize;
export type FloatingWindowStage = "normal" | "minimized" | "maximized";
export type FloatingWindowPlacement = WindowCorner;

export interface FloatingWindowLabels {
  /** The button with the places. Default `"Move window"`. */
  move: string;
  /** Default `"Move with the arrow keys"`. */
  moveWithKeys: string;
  /** Said when that begins. Default `"Arrow keys move the window, Enter ends, Escape takes it back"`. */
  moving: string;
  /** Said at its end. Default `"Window moved"`. */
  moved: string;
  /** Said after Escape. Default `"Window is back where it was"`. */
  movedBack: string;
  /** Default `"To the centre"`. */
  center: string;
  /** Default `"To the top left"`. */
  topLeft: string;
  /** Default `"To the top right"`. */
  topRight: string;
  /** Default `"To the bottom left"`. */
  bottomLeft: string;
  /** Default `"To the bottom right"`. */
  bottomRight: string;
  /** Default `"Minimize"`. */
  minimize: string;
  /** Default `"Maximize"`. */
  maximize: string;
  /** What undoes either of the two. Default `"Restore"`. */
  restore: string;
  /** Default `"Close"`. */
  close: string;
  /** The edge at the right. Default `"Width"`. */
  width: string;
  /** The lower edge. Default `"Height"`. */
  height: string;
}

const defaultLabels: FloatingWindowLabels = {
  move: "Move window",
  moveWithKeys: "Move with the arrow keys",
  moving: "Arrow keys move the window, Enter ends, Escape takes it back",
  moved: "Window moved",
  movedBack: "Window is back where it was",
  center: "To the centre",
  topLeft: "To the top left",
  topRight: "To the top right",
  bottomLeft: "To the bottom left",
  bottomRight: "To the bottom right",
  minimize: "Minimize",
  maximize: "Maximize",
  restore: "Restore",
  close: "Close",
  width: "Width",
  height: "Height",
};

/** Base UI's props without `modal`: the page behind always stays in use. */
export interface FloatingWindowProps<Payload = unknown>
  extends Omit<BaseDialog.Root.Props<Payload>, "modal" | "disablePointerDismissal"> {
  /** Where it stands. Use with `onPositionChange` to control it. */
  position?: FloatingWindowPosition | undefined;
  /** Where it stands at first. Default: where `initialPlacement` puts it. */
  defaultPosition?: FloatingWindowPosition | undefined;
  /** Called at the end of a move. */
  onPositionChange?: ((position: FloatingWindowPosition) => void) | undefined;
  /** Called for each step of a move, at most once a frame. */
  onMove?: ((position: FloatingWindowPosition) => void) | undefined;
  /** The corner it opens in, or the centre. Default `"center"`. */
  initialPlacement?: FloatingWindowPlacement | undefined;
  /** How large it is. Use with `onSizeChange` to control it. */
  size?: FloatingWindowSize | undefined;
  /** Default 360 by 320. */
  defaultSize?: FloatingWindowSize | undefined;
  /** Called when somebody has made it larger or smaller. */
  onSizeChange?: ((size: FloatingWindowSize) => void) | undefined;
  /** The smallest it gets, unless there is less room. Default 240 by 160. */
  minSize?: Partial<FloatingWindowSize> | undefined;
  /** Default: as large as its room. */
  maxSize?: Partial<FloatingWindowSize> | undefined;
  /** `"minimized"` is its head only, `"maximized"` fills the room. Use with `onStageChange`. */
  stage?: FloatingWindowStage | undefined;
  /** Default `"normal"`. */
  defaultStage?: FloatingWindowStage | undefined;
  onStageChange?: ((stage: FloatingWindowStage) => void) | undefined;
  /** Whether people can move it. Default `true`. */
  draggable?: boolean | undefined;
  /** Which way people can make it larger and smaller. Default `true`, both ways. */
  resizable?: boolean | "both" | "width" | "height" | undefined;
  /**
   * Its room: the browser's window, or an element of yours, which needs `position: relative`. Default
   * `"viewport"`.
   */
  bounds?: "viewport" | RefObject<HTMLElement | null> | undefined;
  /** Remembers place, size and stage in this browser under this key. */
  rememberAs?: string | undefined;
  /**
   * `"auto"` is a sheet at the lower edge while the browser is narrower than 40rem, where a window has no
   * room. Default `"auto"`.
   */
  form?: "auto" | "window" | "sheet" | undefined;
  labels?: Partial<FloatingWindowLabels> | undefined;
}

/** What somebody has changed. */
interface Kept {
  position?: WindowPlace | undefined;
  size?: WindowSize | undefined;
  stage?: FloatingWindowStage | undefined;
}
const untouched: Kept = {};
const isPair = (raw: unknown, a: string, b: string) => {
  const pair = raw as Record<string, unknown> | undefined;
  return Number.isFinite(pair?.[a]) && Number.isFinite(pair?.[b]);
};
/** What is stored may come from an older version, or from somebody else. */
function parseKept(raw: unknown): Kept | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { position, size, stage } = raw as Kept;
  return {
    position: isPair(position, "x", "y") ? position : undefined,
    size: isPair(size, "width", "height") ? size : undefined,
    stage: stage === "normal" || stage === "minimized" || stage === "maximized" ? stage : undefined,
  };
}

/** The room of a window, and how high its head is. */
interface Room extends WindowSize {
  head: number;
  rem: number;
}

interface WindowValue {
  popup: { current: HTMLElement | null };
  isOpen: boolean;
  /** Whether it has been open since the page began. */
  wasOpen: { current: boolean };
  isSheet: boolean;
  position: WindowPlace | undefined;
  placement: WindowCorner;
  size: WindowSize;
  min: WindowSize;
  max: Partial<WindowSize>;
  stage: FloatingWindowStage;
  draggable: boolean;
  resizable: "both" | "width" | "height" | "none";
  bounds: "viewport" | RefObject<HTMLElement | null>;
  words: FloatingWindowLabels;
  setPosition: (position: WindowPlace) => void;
  setSize: (size: WindowSize) => void;
  setStage: (stage: FloatingWindowStage) => void;
  onMove: (position: WindowPlace) => void;
}
const WindowContext = createContext<WindowValue | null>(null);
function useWindow(part: string): WindowValue {
  const value = useContext(WindowContext);
  if (!value) throw new Error(`Glowyx UI: ${part} has to stand in a FloatingWindow.`);
  return value;
}

interface GroupMember {
  popup: { current: HTMLElement | null };
  /** Takes its place among the open ones, counted from the back. */
  stepTo: (index: number) => void;
}
const GroupContext = createContext<Set<GroupMember> | null>(null);

export interface FloatingWindowGroupActions {
  /** Puts the open windows on top of each other in steps, so that each head is seen. */
  cascade: () => void;
}

export interface FloatingWindowGroupProps {
  /** Gets `cascade()`. */
  actionsRef?: Ref<FloatingWindowGroupActions> | undefined;
  children?: ReactNode | undefined;
}

/** Several windows that can be put in order together. It draws nothing itself. */
export function FloatingWindowGroup({ actionsRef, children }: FloatingWindowGroupProps) {
  const [members] = useState(() => new Set<GroupMember>());
  useImperativeHandle(
    actionsRef,
    () => ({
      cascade() {
        const open = windowOrder();
        const at = (member: GroupMember) => open.indexOf(member.popup.current as HTMLElement);
        [...members]
          .filter((member) => at(member) >= 0)
          .sort((a, b) => at(a) - at(b))
          .forEach((member, i) => {
            member.stepTo(i);
          });
      },
    }),
    [members],
  );
  return <GroupContext.Provider value={members}>{children}</GroupContext.Provider>;
}

/**
 * Holds whether it is open, where it stands and how large it is. The page behind stays in use, and a
 * press on it closes nothing.
 */
export function FloatingWindow<Payload = unknown>({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  position: positionProp,
  defaultPosition,
  onPositionChange,
  onMove,
  initialPlacement = "center",
  size: sizeProp,
  defaultSize = { width: 360, height: 320 },
  onSizeChange,
  minSize,
  maxSize,
  stage: stageProp,
  defaultStage = "normal",
  onStageChange,
  draggable = true,
  resizable = true,
  bounds = "viewport",
  rememberAs,
  form = "auto",
  labels,
  ...props
}: FloatingWindowProps<Payload>) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = openProp ?? ownOpen;
  const isNarrow = useMediaQuery("not all and (min-width: 40rem)");
  const { value: kept, setValue: setKept } = useRemembered<Kept>(rememberAs, {
    defaultValue: untouched,
    parse: parseKept,
  });
  const popup = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(isOpen);
  useEffect(() => {
    if (!isOpen) wasOpen.current = false;
  }, [isOpen]);

  const setPosition = useStableCallback((position: WindowPlace) => {
    setKept((last) => ({ ...last, position }));
    onPositionChange?.(position);
  });
  const setSize = useStableCallback((size: WindowSize) => {
    setKept((last) => ({ ...last, size }));
    onSizeChange?.(size);
  });
  const setStage = useStableCallback((stage: FloatingWindowStage) => {
    setKept((last) => ({ ...last, stage }));
    onStageChange?.(stage);
  });

  const value: WindowValue = {
    popup,
    isOpen,
    wasOpen,
    isSheet: form === "sheet" || (form === "auto" && isNarrow),
    position: positionProp ?? kept.position ?? defaultPosition,
    placement: initialPlacement,
    size: sizeProp ?? kept.size ?? defaultSize,
    min: { width: 240, height: 160, ...minSize },
    max: maxSize ?? {},
    stage: stageProp ?? kept.stage ?? defaultStage,
    draggable,
    resizable: resizable === true ? "both" : resizable || "none",
    bounds,
    words: { ...defaultLabels, ...labels },
    setPosition,
    setSize,
    setStage,
    onMove: useStableCallback((position: WindowPlace) => onMove?.(position)),
  };

  return (
    <WindowContext.Provider value={value}>
      <BaseDialog.Root
        {...props}
        open={isOpen}
        modal={false}
        disablePointerDismissal
        onOpenChange={(open, details) => {
          const { event, reason } = details;
          // While the focus is in the page or in another window, Escape is theirs. It may also have
          // ended a move by the keys.
          if (
            !open &&
            reason === "escape-key" &&
            popup.current &&
            (event.defaultPrevented || !event.composedPath().includes(popup.current))
          ) {
            details.cancel();
            details.allowPropagation();
            return;
          }
          onOpenChange?.(open, details);
          if (!details.isCanceled) setOwnOpen(open);
        }}
      />
    </WindowContext.Provider>
  );
}

export type FloatingWindowTriggerProps<Payload = unknown> = BaseDialog.Trigger.Props<Payload>;

/** Opens the window. It has no classes of its own: render a Button through `render`. */
export const FloatingWindowTrigger = forwardRef<HTMLButtonElement, FloatingWindowTriggerProps>(
  function FloatingWindowTrigger(props, ref) {
    return <BaseDialog.Trigger ref={ref} data-slot="floating-window-trigger" {...props} />;
  },
) as {
  <Payload = unknown>(
    props: FloatingWindowTriggerProps<Payload> & RefAttributes<HTMLButtonElement>,
  ): ReactElement;
  displayName?: string | undefined;
};

interface FrameValue {
  place: WindowPlace;
  size: WindowSize;
  room: Room;
  /** Takes a place in the room, with all of the window in it. `from` is where it was before a move. */
  moveTo: (place: WindowPlace, from?: WindowPlace) => void;
  isMovingByKeys: boolean;
  beginKeys: () => void;
  onMoveKey: (event: ReactKeyboardEvent<HTMLElement>) => void;
  endKeys: () => void;
}
const FrameContext = createContext<FrameValue | null>(null);
const useFrame = (part: string): FrameValue => {
  const value = useContext(FrameContext);
  if (!value) throw new Error(`Glowyx UI: ${part} has to stand in a FloatingWindowContent.`);
  return value;
};

/** Between a window that fills its room and the edges, in px. */
const MARGIN = 8;
/** A window that is folded, in rem. */
const FOLDED = 16;
/** While it is dragged, past React: what is in the window may be large. */
const draw = (popup: HTMLElement | null, style: Partial<CSSStyleDeclaration>) => {
  if (popup) Object.assign(popup.style, style);
};
const isSamePlace = (a: WindowPlace | undefined, b: WindowPlace) => a?.x === b.x && a.y === b.y;
const steps: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Measures the room, also when it changes. Null until the window is in the page. */
function useRoom(popup: HTMLElement | null, bounds: WindowValue["bounds"]): Room | null {
  const [room, setRoom] = useState<Room | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (!popup) return;
    const root = popup.ownerDocument.documentElement;
    const element = bounds === "viewport" ? root : (bounds.current ?? root);
    const head = popup.querySelector<HTMLElement>("[data-slot=floating-window-header]");
    const measure = () => {
      const now: Room = {
        width: element.clientWidth,
        height: element.clientHeight,
        // With the borders of the window itself.
        head: (head?.offsetHeight ?? 0) + popup.offsetHeight - popup.clientHeight,
        rem: Number.parseFloat(getComputedStyle(root).fontSize) || 16,
      };
      setRoom((last) =>
        last && (Object.keys(now) as (keyof Room)[]).every((key) => last[key] === now[key])
          ? last
          : now,
      );
    };
    measure();
    // The browser's window can become lower without its page becoming anything.
    window.addEventListener("resize", measure);
    const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    sizes?.observe(element);
    if (head) sizes?.observe(head);
    return () => {
      window.removeEventListener("resize", measure);
      sizes?.disconnect();
    };
  }, [popup, bounds]);
  return room;
}

export interface FloatingWindowContentProps
  extends BaseDialog.Popup.Props,
    Pick<BaseDialog.Portal.Props, "container" | "keepMounted"> {}

// Physical sides: left-0. The place that a window has moved to is counted from the left.
const contentClasses = {
  popup: [
    "flex flex-col border border-border bg-popover text-popover-foreground text-sm focus-visible:outline-hidden [--glowyx-overlay-pad:--spacing(4)] print:hidden",
    popupClasses.shadow,
    "transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none data-ending-style:opacity-0 data-starting-style:opacity-0",
    "focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
  ].join(" "),
  window: [
    "top-0 left-0 rounded-(--glowyx-floating-window-radius,var(--glowyx-radius-dialog,1rem)) data-ending-style:scale-95 data-starting-style:scale-95",
    // Lifted while it is moved.
    "has-[>*>*>[data-slot=floating-window-grip][data-dragging]]:shadow-[shadow:var(--glowyx-shadow-dialog,var(--popup-shadow,0_24px_48px_oklch(0.18_0.02_265_/_0.28)))]",
    "data-moving:ring-(length:--glowyx-ring-width,3px) data-moving:ring-ring",
  ].join(" "),
  sheet: [
    "inset-x-0 bottom-[var(--glowyx-keyboard-inset,0px)] h-3/5 max-h-[calc(100%-1.5rem-var(--glowyx-keyboard-inset,0px))] rounded-t-[1.25rem] border-b-0 pb-[env(safe-area-inset-bottom)]",
    "data-[stage=maximized]:h-[calc(100%-1.5rem)] data-[stage=minimized]:h-auto",
  ].join(" "),
};

/**
 * The window itself. It is moved by its FloatingWindowHeader, which has to stand directly in it. Folded,
 * it shows nothing else, but all of it stays in the page.
 */
export const FloatingWindowContent = forwardRef<HTMLDivElement, FloatingWindowContentProps>(
  function FloatingWindowContent(
    {
      className,
      children,
      container,
      keepMounted,
      style,
      id: idProp,
      onPointerDownCapture,
      onFocusCapture,
      ...props
    },
    ref,
  ) {
    const value = useWindow("FloatingWindowContent");
    const { stage, isSheet, bounds, words, isOpen } = value;
    const ownId = useId();
    const id = idProp ?? ownId;
    const [element, setElement] = useState<HTMLElement | null>(null);
    const keyboard = useKeyboardInset({ enabled: isSheet });
    const popupRef = useMergedRefs<HTMLElement>(
      value.popup,
      setElement,
      keyboard.ref,
      ref as Ref<HTMLElement>,
    );
    const { level, isBehind, raise } = useWindowOrder(element, isOpen);
    const measured = useRoom(element, bounds);
    const { announce, region } = useAnnounce({ delay: 0 });

    // ---- Where it stands, always wholly in its room. What people asked for is kept, for when there is
    // more room again.
    const room = measured ?? { width: 0, height: 0, head: 0, rem: 16 };
    const normal = fitWindow(value.size, room, value.min, value.max);
    const size =
      stage === "maximized"
        ? { width: room.width - 2 * MARGIN, height: room.height - 2 * MARGIN }
        : stage === "minimized"
          ? { width: Math.min(room.width, FOLDED * room.rem), height: room.head }
          : normal;
    /** While the keys move it: where it is, and where that began. */
    const [keyed, setKeyed] = useState<{ now: WindowPlace; from: WindowPlace } | null>(null);
    // In a corner it folds into the corner. Elsewhere its head stays where it is.
    const first = placeInCorner(
      value.placement,
      value.placement === "center" ? normal : size,
      room,
    );
    const place =
      stage === "maximized"
        ? { x: MARGIN, y: MARGIN }
        : keepInside(keyed?.now ?? value.position ?? first, size, room);

    // Its position may have followed each step already, which is no reason not to tell of the end.
    const moveTo = (next: WindowPlace, from = value.position) => {
      const near = keepInside(next, size, room);
      if (!isSamePlace(from, near)) value.setPosition(near);
    };

    const { popup, setStage, setPosition } = value;
    const group = useContext(GroupContext);
    const stepTo = useStableCallback((index: number) => {
      if (stage !== "normal") setStage("normal");
      setPosition(cascadePlace(index, normal, room));
    });
    useEffect(() => {
      const member: GroupMember = { popup, stepTo };
      group?.add(member);
      return () => {
        group?.delete(member);
      };
    }, [group, popup, stepTo]);

    // Folding hides what is in it. The focus would go to the page with that, and Escape too.
    useIsomorphicLayoutEffect(() => {
      if (!element || stage !== "minimized") return;
      const active = element.ownerDocument.activeElement;
      const head = element.querySelector("[data-slot=floating-window-header]");
      if (active !== element && element.contains(active) && !head?.contains(active))
        element.focus();
    }, [element, stage]);

    // ---- Moving it with the keys.
    const beginKeys = () => {
      setKeyed({ now: place, from: place });
      announce(words.moving);
    };
    const endKeys = (isKept: boolean) => {
      if (!keyed) return;
      setKeyed(null);
      if (isKept) moveTo(place, keyed.from);
      else if (!isSamePlace(keyed.from, place)) value.onMove(keyed.from);
      announce(isKept ? words.moved : words.movedBack);
    };
    const inside: FrameValue = {
      place,
      size,
      room,
      moveTo,
      isMovingByKeys: keyed !== null,
      beginKeys,
      endKeys: () => endKeys(true),
      onMoveKey(event) {
        const step = steps[event.key];
        if (step) {
          const far = event.shiftKey ? 64 : 16;
          const next = keepInside(
            { x: place.x + step[0] * far, y: place.y + step[1] * far },
            size,
            room,
          );
          setKeyed({ now: next, from: keyed?.from ?? place });
          value.onMove(next);
        } else if (event.key === "Enter" || event.key === "Escape") {
          endKeys(event.key === "Enter");
        } else return;
        event.preventDefault();
      },
    };

    const canResize = !isSheet && stage === "normal" && measured !== null;
    const hasWidth = canResize && value.resizable !== "none" && value.resizable !== "height";
    const hasHeight = canResize && value.resizable !== "none" && value.resizable !== "width";
    return (
      <BaseDialog.Portal
        container={container ?? (bounds === "viewport" ? undefined : bounds)}
        keepMounted={keepMounted}
        className={useThemeScope()}
      >
        <BaseDialog.Popup
          ref={popupRef}
          id={id}
          data-slot="floating-window-content"
          data-stage={stage}
          data-form={isSheet ? "sheet" : "window"}
          data-behind={isBehind ? "" : undefined}
          data-moving={keyed ? "" : undefined}
          className={mergeClassName(
            cn(
              contentClasses.popup,
              contentClasses[isSheet ? "sheet" : "window"],
              bounds === "viewport" ? "fixed" : "absolute",
              // The one in front stands out.
              !isBehind && "border-input",
            ),
            className,
          )}
          // The window and not its first button. One that is there from the start leaves the focus alone.
          initialFocus={() => (value.wasOpen.current ? false : value.popup.current)}
          {...props}
          style={(state) => ({
            zIndex: 41 + level,
            ...(!isSheet && {
              width: size.width,
              height: size.height,
              // Not transform, which the fade would have to know too.
              translate: `${place.x}px ${place.y}px`,
            }),
            ...(typeof style === "function" ? style(state) : style),
          })}
          onPointerDownCapture={(event) => {
            onPointerDownCapture?.(event);
            raise();
          }}
          onFocusCapture={(event) => {
            onFocusCapture?.(event);
            raise();
          }}
        >
          <FrameContext.Provider value={inside}>
            <div
              data-slot="floating-window-frame"
              className={cn(
                "flex min-h-0 flex-1 flex-col overflow-clip rounded-[inherit]",
                stage === "minimized" && "[&>*:not([data-slot=floating-window-header])]:hidden",
              )}
            >
              {children}
            </div>
            {hasWidth && <Edge side="width" controls={id} />}
            {hasHeight && <Edge side="height" controls={id} />}
            {hasWidth && hasHeight && <Corner />}
          </FrameContext.Provider>
          {region}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    );
  },
);

// Physical sides: -right-1.5 right-1. A window's place is counted from the left, so it grows to the right.
const edgeClasses = {
  width: "inset-y-3 -right-1.5 w-3 after:inset-y-0 after:right-1 after:w-1",
  height: "inset-x-3 -bottom-1.5 h-3 after:inset-x-0 after:bottom-1 after:h-1",
};

/** The right or the lower edge, which the arrow keys move too. */
function Edge({ side, controls }: { side: "width" | "height"; controls: string }) {
  const { min, max, setSize, words } = useWindow("Edge");
  const { place, size, room, moveTo } = useFrame("Edge");
  const rest = side === "width" ? room.width - place.x : room.height - place.y;
  const most = Math.max(min[side], Math.min(rest, max[side] ?? Infinity));
  const { handleProps } = useResizeHandle({
    orientation: side === "width" ? "vertical" : "horizontal",
    size: size[side],
    min: Math.min(min[side], rest),
    max: Math.min(most, rest),
    step: 16,
    controls,
    onResizeEnd(next) {
      // In the centre or in a corner it would go elsewhere with its new size.
      moveTo(place);
      setSize({ ...size, [side]: next });
    },
  });
  const named = { ...handleProps, "aria-label": words[side] };
  return (
    <div
      {...named}
      // The arrow at the right makes it wider in every language.
      dir="ltr"
      data-slot="floating-window-edge"
      data-side={side}
      className={cn(
        "absolute after:absolute after:rounded-full focus-visible:outline-hidden focus-visible:after:bg-ring data-dragging:after:bg-ring forced-colors:focus-visible:after:bg-[Highlight]",
        edgeClasses[side],
      )}
    />
  );
}

/** The corner is for a pointer. With the keys, each edge has its own way. */
function Corner() {
  const { popup, min, max, setSize } = useWindow("Corner");
  const { place, size, room, moveTo } = useFrame("Corner");
  const ref = useRef<HTMLDivElement>(null);
  const sizeAt = (dx: number, dy: number) =>
    fitWindow(
      { width: size.width + dx, height: size.height + dy },
      { width: room.width - place.x, height: room.height - place.y },
      min,
      max,
    );
  const show = ({ width, height }: WindowSize) =>
    draw(popup.current, { width: `${width}px`, height: `${height}px` });
  useDragGesture(ref, {
    axis: "both",
    threshold: 2,
    onMove: ({ dx, dy }) => show(sizeAt(dx, dy)),
    onEnd({ dx, dy, canceled }) {
      // What React has written there last, so that it writes the new size itself.
      show(size);
      if (canceled) return;
      moveTo(place);
      setSize(sizeAt(dx, dy));
    },
  });
  return (
    // Physical sides: -right-1.5. As the edge beside it.
    <div
      ref={ref}
      aria-hidden
      data-slot="floating-window-corner"
      className="-right-1.5 -bottom-1.5 absolute size-6 cursor-nwse-resize"
    >
      <svg
        data-slot="floating-window-corner-lines"
        viewBox="0 0 24 24"
        className="size-full text-muted-foreground"
        aria-hidden="true"
      >
        <path d="M9 15l6-6M13 15l2-2" fill="none" stroke="currentColor" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export type FloatingWindowHeaderProps = PartProps<"div">;

/** The head, by which the window is moved. A double press on it fills the room and goes back. */
export const FloatingWindowHeader = forwardRef<HTMLDivElement, FloatingWindowHeaderProps>(
  function FloatingWindowHeader({ children, ...props }, ref) {
    const { popup, draggable, isSheet, stage, setStage, onMove } =
      useWindow("FloatingWindowHeader");
    const { place, size, room, moveTo } = useFrame("FloatingWindowHeader");
    const grip = useRef<HTMLDivElement>(null);
    const canMove = draggable && !isSheet && stage !== "maximized";
    const show = ({ x, y }: WindowPlace) => draw(popup.current, { translate: `${x}px ${y}px` });
    /** Where the drag began. `place` may follow each step of it. */
    const from = useRef(place);
    useDragGesture(grip, {
      axis: "both",
      threshold: 3,
      disabled: !canMove,
      onStart() {
        from.current = place;
      },
      onMove({ dx, dy }) {
        const { x, y } = from.current;
        const next = keepInside({ x: x + dx, y: y + dy }, size, room);
        show(next);
        onMove(next);
      },
      onEnd({ dx, dy, canceled }) {
        const { x, y } = from.current;
        // What React has written there last, so that it writes the new place itself.
        show(place);
        if (canceled) onMove(from.current);
        else moveTo({ x: x + dx, y: y + dy }, from.current);
      },
    });
    return usePart(
      "div",
      "floating-window-header",
      cn(
        // Large text leaves the name no room beside the buttons: they go below it.
        "relative isolate flex min-h-(--glowyx-floating-window-bar-height,--spacing(11)) shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-border border-b py-1.5 ps-4 pe-2",
        stage === "minimized" && "border-b-transparent",
      ),
      {
        ...props,
        children: (
          <>
            {/* Behind what is in the head, so that a press on a button is never the start of a move. */}
            <div
              ref={grip}
              aria-hidden
              data-slot="floating-window-grip"
              className={cn(
                // A double press would mark a word near by, and the next press on a button not take the focus.
                "-z-1 absolute inset-0 select-none",
                canMove && "cursor-grab data-dragging:cursor-grabbing",
              )}
              onDoubleClick={() => {
                if (!isSheet) setStage(stage === "normal" ? "maximized" : "normal");
              }}
            />
            {children}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

export type FloatingWindowTitleProps = BaseDialog.Title.Props;

/** The name of the window, which it needs. A press on it is one on the head. */
export const FloatingWindowTitle = forwardRef<HTMLHeadingElement, FloatingWindowTitleProps>(
  function FloatingWindowTitle({ className, ...props }, ref) {
    return (
      <BaseDialog.Title
        ref={ref}
        data-slot="floating-window-title"
        className={mergeClassName(
          "pointer-events-none min-w-0 flex-1 basis-16 select-none truncate font-medium text-sm",
          className,
        )}
        {...props}
      />
    );
  },
);

type FloatingWindowAction = "move" | "minimize" | "maximize" | "close";

export interface FloatingWindowControlsOwnProps {
  /** Which buttons there are. Default: all four, in this order. */
  actions?: readonly FloatingWindowAction[] | undefined;
}
export type FloatingWindowControlsProps = FloatingWindowControlsOwnProps & PartProps<"div">;

const every: readonly FloatingWindowAction[] = ["move", "minimize", "maximize", "close"];
const corners = [
  ["center", "center"],
  ["top-left", "topLeft"],
  ["top-right", "topRight"],
  ["bottom-left", "bottomLeft"],
  ["bottom-right", "bottomRight"],
] as const;

/** The buttons at the end of the head: a menu of places, folding, filling the room, and closing. */
export const FloatingWindowControls = forwardRef<HTMLDivElement, FloatingWindowControlsProps>(
  function FloatingWindowControls({ actions = every, children, ...props }, ref) {
    const { stage, setStage, words, draggable, isSheet } = useWindow("FloatingWindowControls");
    const button = { variant: "ghost", size: "sm", className: "size-7" } as const;
    const canMove = draggable && !isSheet && stage !== "maximized";
    const turn = (to: FloatingWindowStage) => setStage(stage === to ? "normal" : to);
    const isFolded = stage === "minimized";
    const isFull = stage === "maximized";
    return usePart(
      "div",
      "floating-window-controls",
      "ms-auto flex shrink-0 items-center gap-0.5",
      {
        ...props,
        children: (
          <>
            {children}
            {actions.includes("move") && canMove && <MoveMenu />}
            {actions.includes("minimize") && (
              <IconButton
                {...button}
                label={isFolded ? words.restore : words.minimize}
                onClick={() => turn("minimized")}
              >
                {isFolded ? <SquareIcon /> : <MinusIcon />}
              </IconButton>
            )}
            {actions.includes("maximize") && (
              <IconButton
                {...button}
                label={isFull ? words.restore : words.maximize}
                onClick={() => turn("maximized")}
              >
                {isFull ? <Minimize2Icon /> : <Maximize2Icon />}
              </IconButton>
            )}
            {actions.includes("close") && (
              <BaseDialog.Close
                data-slot="floating-window-close"
                render={
                  <IconButton {...button} label={words.close}>
                    <XIcon />
                  </IconButton>
                }
              />
            )}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
    );
  },
);

/** Every place without dragging: a menu of corners, and the arrow keys. */
function MoveMenu() {
  const { words } = useWindow("MoveMenu");
  const { size, room, moveTo, isMovingByKeys, beginKeys, onMoveKey, endKeys } =
    useFrame("MoveMenu");
  return (
    <Menu onOpenChange={(open) => open && endKeys()}>
      <MenuTrigger
        data-slot="floating-window-move"
        // Its menu is closed by then, and the focus is back on it.
        onBlur={() => endKeys()}
        onKeyDown={(event) => {
          if (!isMovingByKeys) return;
          event.preventBaseUIHandler();
          onMoveKey(event);
        }}
        render={
          <IconButton
            label={words.move}
            variant="ghost"
            size="sm"
            className="size-7"
            tooltip={!isMovingByKeys}
          >
            <MoveIcon />
          </IconButton>
        }
      />
      <MenuContent align="end">
        <MenuItem onClick={beginKeys}>{words.moveWithKeys}</MenuItem>
        <MenuSeparator />
        {corners.map(([corner, word]) => (
          <MenuItem key={corner} onClick={() => moveTo(placeInCorner(corner, size, room))}>
            {words[word]}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}

export type FloatingWindowBodyProps = PartProps<"div">;

/** What is in the window. It scrolls when there is more than fits. */
export const FloatingWindowBody = forwardRef<HTMLDivElement, FloatingWindowBodyProps>(
  function FloatingWindowBody(props, given) {
    const { ref, bodyProps } = useDialogBody(given as ForwardedRef<HTMLElement>);
    return usePart(
      "div",
      "floating-window-body",
      cn(frame.body, "border-t-0 pt-3"),
      { ...bodyProps, ...props },
      ref as unknown as ForwardedRef<HTMLElement>,
    );
  },
);
