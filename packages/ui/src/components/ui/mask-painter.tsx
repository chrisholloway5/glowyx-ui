"use client";

import { cn } from "cn";
import {
  BrushIcon,
  EllipsisIcon,
  EraserIcon,
  ImageOffIcon,
  Redo2Icon,
  SquareDashedIcon,
  Undo2Icon,
} from "lucide-react";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type Ref,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useImageStatus } from "../../hooks/use-image-status.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useObjectUrl } from "../../hooks/use-object-url.js";
import { usePanZoom } from "../../hooks/use-pan-zoom.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useRunning } from "../../hooks/use-running.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useTimeout } from "../../hooks/use-timeout.js";
import { letterOf } from "../../lib/key-letter.js";
import {
  createMask,
  type MaskBox,
  type MaskFile,
  type MaskMark,
  type MaskPoint,
  type MaskSize,
  type MaskState,
  type MaskStep,
  type PaintedMask,
  readMask,
  showMask,
} from "../../lib/mask-painter-drawing.js";
import { IconButton, IconToggle } from "./icon-button.js";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "./menu.js";
import { Slider } from "./slider.js";
import { Spinner } from "./spinner.js";
import { ToggleGroup } from "./toggle-group.js";

export type MaskPainterTool = "brush" | "eraser" | "box";

/** Every word the painter writes or says. */
export interface MaskPainterLabels {
  /** The name of the area with the picture. Default "Picture to paint on". */
  canvas: string;
  /** What describes it: how it works with the brush and the eraser, and with the box. */
  brushHint: string;
  boxHint: string;
  /** The name of the row of tools. Default "Tools". */
  tools: string;
  brush: string;
  eraser: string;
  box: string;
  /** Default "Brush size", with "40 pixels" as its value. */
  brushSize: string;
  pixels: (pixels: number) => string;
  undo: string;
  redo: string;
  /** The menu with what is needed less often, and what is in it. */
  more: string;
  selectAll: string;
  invert: string;
  clear: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  /** Said when the mask has changed, with a share from 0 to 1. "About 12% of the picture is marked". */
  coverage: (share: number) => string;
  /** Said while keys move the box, with where it is and its size in whole percent of the picture. */
  boxAt: (left: number, top: number, width: number, height: number) => string;
  /** Default "Loading the picture". */
  loading: string;
  /** Shown in place of a picture that can't be shown. */
  error: string;
}

const english: MaskPainterLabels = {
  canvas: "Picture to paint on",
  brushHint: "Paint with a mouse, a pen or a finger. With the keyboard, use the box tool.",
  boxHint:
    "Arrow keys move the box, and with Shift they change its size. Enter marks what is in it, Delete unmarks it.",
  tools: "Tools",
  brush: "Brush",
  eraser: "Eraser",
  box: "Box",
  brushSize: "Brush size",
  pixels: (pixels) => (pixels === 1 ? "1 pixel" : `${pixels} pixels`),
  undo: "Undo",
  redo: "Redo",
  more: "More",
  selectAll: "Select all",
  invert: "Invert",
  clear: "Clear",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  fit: "Show the whole picture",
  coverage: (share) => {
    if (share === 0) return "Nothing is marked";
    if (share > 0.999) return "The whole picture is marked";
    if (share < 0.01) return "Less than 1% of the picture is marked";
    return `About ${Math.min(99, Math.round(share * 100))}% of the picture is marked`;
  },
  boxAt: (left, top, width, height) =>
    `${left}% from the left, ${top}% from the top, ${width}% wide, ${height}% high`,
  loading: "Loading the picture",
  error: "This picture can’t be shown. Try a JPEG, PNG or WebP file.",
};

export interface MaskPainterChange {
  /** Whether nothing is marked. */
  empty: boolean;
  /** The share of the picture that is marked, from 0 to 1. */
  coverage: number;
}

export interface MaskPainterFileOptions {
  /**
   * What the marked part is: `"white"` on black, `"black"` on white, or `"transparent"` in black. Look
   * up which one your model reads. Default `"white"`.
   */
  marked?: MaskMark | undefined;
}

/** The mask as a file. `reduced` says that the picture has more pixels than the browser can draw at once. */
export type MaskPainterFile = MaskFile;

export interface MaskPainterHandle {
  /**
   * The mask as a PNG in the picture's own size, whatever the zoom, with hard edges. Rejects with an
   * `ImageExportError` as long as there is no picture.
   */
  toBlob: (options?: MaskPainterFileOptions) => Promise<MaskPainterFile>;
  undo: () => void;
  redo: () => void;
  /** Unmarks everything. It can be undone, as everything here can. */
  clear: () => void;
  /** Marks the whole picture. */
  fill: () => void;
  /** Marks what isn't, and unmarks what is. */
  invert: () => void;
}

export interface UseMaskPainterReturn extends MaskPainterHandle, MaskPainterChange {
  status: "loading" | "loaded" | "error";
  tool: MaskPainterTool;
  setTool: (tool: MaskPainterTool) => void;
  /** In pixels of the picture. `0` until it is loaded, unless you set it. */
  brushSize: number;
  setBrushSize: (size: number) => void;
  /** The largest brush for this picture. */
  maxBrushSize: number;
  canUndo: boolean;
  canRedo: boolean;
  zoomIn: () => void;
  zoomOut: () => void;
  /** Shows the whole picture. */
  fit: () => void;
}

export interface MaskPainterOwnProps {
  /** The picture: a file or an address, also of another site. While it is empty, it is on its way. */
  src: string | Blob;
  /** What the picture shows, for people who don't see it. */
  alt: string;
  /**
   * A mask to begin with: a picture that is white where it is marked, or see-through there. Another one
   * takes the place of what was painted.
   */
  mask?: string | Blob | undefined;
  /** Called when `mask` can't be read, with an `ImageExportError`. The painter then begins empty. */
  onMaskError?: ((error: unknown) => void) | undefined;
  tool?: MaskPainterTool | undefined;
  /** Default `"brush"`. */
  defaultTool?: MaskPainterTool | undefined;
  onToolChange?: ((tool: MaskPainterTool) => void) | undefined;
  /** How wide the brush and the eraser are, in pixels of the picture. */
  brushSize?: number | undefined;
  /** Default about a sixteenth of the picture's shorter side. */
  defaultBrushSize?: number | undefined;
  onBrushSizeChange?: ((size: number) => void) | undefined;
  /** Called after each stroke, and after everything else that changes the mask. */
  onMaskChange?: ((change: MaskPainterChange) => void) | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** How high the picture gets at most, and how large the tools are. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The words, for another language. */
  labels?: Partial<MaskPainterLabels> | undefined;
  /** What can be done from outside: make the file, undo, clear. */
  actionsRef?: Ref<MaskPainterHandle> | undefined;
  /** Default a MaskPainterCanvas above MaskPainterTools. */
  children?: ReactNode | undefined;
}

export type MaskPainterProps = MaskPainterOwnProps & Omit<PartProps<"div">, "children">;

type Zoomer = Pick<UseMaskPainterReturn, "zoomIn" | "zoomOut" | "fit">;

interface Painter extends UseMaskPainterReturn {
  mask: PaintedMask;
  /** New with every change of the mask. */
  state: MaskState;
  labels: MaskPainterLabels;
  alt: string;
  size: "sm" | "md" | "lg";
  disabled: boolean;
  url: string | undefined;
  image: ReturnType<typeof useImageStatus>;
  imageRef: RefObject<HTMLImageElement>;
  picture: MaskSize | null;
  /** Shows the brush in the middle of the picture for a moment, while its size is being set. */
  preview: boolean;
  zoomer: { current: Zoomer | null };
  change: (step: MaskStep) => void;
  /** Tells everybody how the mask is now. */
  settle: () => void;
  announce: (message: string) => void;
  region: ReactNode;
}

const PainterContext = createContext<Painter | null>(null);

function usePainter(): Painter {
  const painter = useContext(PainterContext);
  if (!painter) {
    throw new Error("Glowyx UI: useMaskPainter and the parts of MaskPainter belong inside one.");
  }
  return painter;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const nothing: MaskState = { empty: true, coverage: 0, canUndo: false, canRedo: false };

/**
 * Lets people paint over the part of a picture that a model should make anew. `toBlob`, on `actionsRef`
 * or from `useMaskPainter`, gives the mask. The picture itself is never read, so it may be from another
 * site.
 */
export const MaskPainter = forwardRef<HTMLElement, MaskPainterProps>(function MaskPainter(
  {
    src,
    alt,
    mask: given,
    onMaskError,
    tool: toolProp,
    defaultTool = "brush",
    onToolChange,
    brushSize: brushSizeProp,
    defaultBrushSize,
    onBrushSizeChange,
    onMaskChange,
    disabled = false,
    size = "md",
    labels: ownLabels,
    actionsRef,
    children,
    ...props
  },
  ref,
) {
  const labels = { ...english, ...ownLabels };
  const [tool, setTool] = useControllableState<MaskPainterTool>({
    value: toolProp,
    defaultValue: defaultTool,
    onValueChange: onToolChange,
    name: "tool",
  });
  /** `null` until somebody has chosen one: then it goes by the picture. */
  const [chosenSize, setBrushSize] = useControllableState<number | null>({
    value: brushSizeProp,
    defaultValue: defaultBrushSize ?? null,
    onValueChange: (next) => next !== null && onBrushSizeChange?.(next),
    name: "brushSize",
  });

  // The picture, and its size once the browser knows it.
  const url = useObjectUrl(src);
  const image = useImageStatus(url);
  const imageRef = useRef<HTMLImageElement>(null);
  const [known, setKnown] = useState<({ url: string | undefined } & MaskSize) | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (image.status !== "loaded" || !imageRef.current) return;
    const { naturalWidth: width, naturalHeight: height } = imageRef.current;
    setKnown({ url, width, height });
  }, [image.status, url]);
  const found = image.status === "loaded" && known?.url === url ? known : null;
  // A drawing may have no size of its own, and then a mask has none either.
  const picture = found && found.width > 0 && found.height > 0 ? found : null;
  const status = picture ? "loaded" : image.status === "error" || found ? "error" : "loading";

  const [mask] = useState(createMask);
  const [state, setState] = useState<MaskState>(nothing);
  const { announce, region } = useAnnounce();
  const told = useRef(0);
  const tell = (always: boolean) => {
    const next = mask.read();
    setState(next);
    if (!always && told.current === next.coverage) return;
    told.current = next.coverage;
    onMaskChange?.({ empty: next.empty, coverage: next.coverage });
  };
  const settle = () => {
    tell(true);
    announce(labels.coverage(mask.read().coverage));
  };

  const tellIfOther = useStableCallback(() => tell(false));
  useIsomorphicLayoutEffect(() => {
    if (!picture) return;
    mask.setPicture({ width: picture.width, height: picture.height });
    tellIfOther();
    return () => mask.setPicture(null);
  }, [mask, picture?.width, picture?.height, url]);

  // Another picture begins without a mask, unless a new one comes with it.
  const began = useRef<{ src: string | Blob; given: string | Blob | undefined } | null>(null);
  const failed = useStableCallback((error: unknown) => onMaskError?.(error));
  useEffect(() => {
    const last = began.current;
    began.current = { src, given };
    if (last && last.src !== src) {
      mask.start(null);
      tellIfOther();
    }
    if (!given) {
      // Taken away again, by whoever gave it.
      if (last?.given && last.src === src) {
        mask.start(null);
        tellIfOther();
      }
      return;
    }
    if (last && last.src !== src && last.given === given) return;
    let gone = false;
    readMask(given).then(
      (read) => {
        if (gone) return;
        mask.start(read);
        tellIfOther();
      },
      (error) => {
        if (!gone) failed(error);
      },
    );
    return () => {
      gone = true;
    };
  }, [mask, src, given, tellIfOther, failed]);

  const change = (step: MaskStep) => {
    if (!mask.picture()) return;
    mask.add(step);
    settle();
  };
  const handle: MaskPainterHandle = {
    toBlob: ({ marked } = {}) => mask.toFile(marked),
    undo() {
      if (!mask.read().canUndo) return;
      mask.undo();
      settle();
    },
    redo() {
      if (!mask.read().canRedo) return;
      mask.redo();
      settle();
    },
    clear() {
      if (!mask.read().empty) change({ kind: "clear" });
    },
    fill() {
      if (mask.read().coverage < 1) change({ kind: "fill" });
    },
    invert: () => change({ kind: "invert" }),
  };
  useImperativeHandle(actionsRef, () => handle);

  const shorter = picture ? Math.min(picture.width, picture.height) : 0;
  // In a hundred steps, so that a key moves it by as much in a large picture as in a small one.
  const step = Math.max(1, Math.round((shorter * 0.4) / 100));
  const maxBrushSize = picture ? step * 100 : 0;
  const brushSize = Math.max(0, chosenSize ?? Math.round(shorter / 16 / step) * step);
  const [preview, setPreview] = useState(false);
  const previewed = useTimeout(() => setPreview(false), null);
  const zoomer = useRef<Zoomer | null>(null);

  const painter: Painter = {
    ...handle,
    ...state,
    status,
    tool,
    setTool: (next) => {
      if (next !== tool) setTool(next);
    },
    brushSize,
    setBrushSize: (next) => {
      // Before the picture is there, nobody knows what is too much.
      const allowed = clamp(next, 1, maxBrushSize || Number.POSITIVE_INFINITY);
      if (allowed !== brushSize) setBrushSize(allowed);
      setPreview(true);
      previewed.start(700);
    },
    maxBrushSize,
    zoomIn: () => zoomer.current?.zoomIn(),
    zoomOut: () => zoomer.current?.zoomOut(),
    fit: () => zoomer.current?.fit(),
    mask,
    state,
    labels,
    alt,
    size,
    disabled,
    url,
    image,
    imageRef: imageRef as RefObject<HTMLImageElement>,
    picture,
    preview,
    zoomer,
    change,
    settle,
    announce,
    region,
  };

  return usePart(
    "div",
    "mask-painter",
    "flex w-full min-w-0 flex-col items-center gap-3",
    {
      ...props,
      children: (
        <PainterContext.Provider value={painter}>
          {children ?? (
            <>
              <MaskPainterCanvas />
              <MaskPainterTools />
            </>
          )}
          {region}
        </PainterContext.Provider>
      ),
    },
    ref,
    {
      "data-status": status,
      "data-tool": tool,
      "data-size": size,
      "data-empty": state.empty ? "" : undefined,
      "data-disabled": disabled ? "" : undefined,
      onKeyDown: (event: KeyboardEvent) => {
        if (disabled || event.altKey || !(event.ctrlKey || event.metaKey)) return;
        const key = letterOf(event);
        // Not from a field that somebody put beside the picture, which has an undo of its own.
        if (key !== "z" && key !== "y") return;
        if ((event.target as Element).matches("textarea,input:not([type=range]),[contenteditable]"))
          return;
        event.preventDefault();
        if (key === "y" || event.shiftKey) handle.redo();
        else handle.undo();
      },
    },
  );
});

/** What the MaskPainter around it knows and can do: for tools of your own, or a button that sends the mask. */
export function useMaskPainter(): UseMaskPainterReturn {
  const { status, tool, setTool, brushSize, setBrushSize, maxBrushSize, ...painter } = usePainter();
  const { empty, coverage, canUndo, canRedo, toBlob, undo, redo, clear, fill, invert } = painter;
  const { zoomIn, zoomOut, fit } = painter;
  return {
    ...{ status, tool, setTool, brushSize, setBrushSize, maxBrushSize },
    ...{ empty, coverage, canUndo, canRedo, toBlob, undo, redo, clear, fill, invert },
    ...{ zoomIn, zoomOut, fit },
  };
}

export interface MaskPainterCanvasOwnProps {
  /** What to offer in place of a picture that can't be shown, such as a button to choose another. */
  errorAction?: ReactNode | undefined;
}

export type MaskPainterCanvasProps = MaskPainterCanvasOwnProps & Omit<PartProps<"div">, "children">;

const heights = { sm: "16rem", md: "24rem", lg: "36rem" };

/** A second finger that comes this soon after the first, in ms, was meant to zoom from the start. */
const TOGETHER = 250;
/** How long the outline moves after the last change, in ms. Then it rests, and disturbs nobody who reads. */
const MOVES = 5000;
/** An arrow key moves the box by this part of what is seen of the picture's shorter side. */
const KEY_STEP = 0.02;

interface Finger {
  pointerId: number;
  pointerType: string;
  isPrimary: boolean;
  clientX: number;
  clientY: number;
}

/** What the hand is doing: painting, drawing a box from a corner, or moving the picture. */
type Deed =
  | { kind: "stroke"; pointerId: number; pointerType: string; since: number }
  | { kind: "box"; pointerId: number; pointerType: string; since: number; from: MaskPoint }
  | { kind: "view" };

const wholeBox = ({ x, y, width, height }: MaskBox, picture: MaskSize): MaskBox => {
  const left = clamp(Math.round(x), 0, picture.width);
  const top = clamp(Math.round(y), 0, picture.height);
  return {
    x: left,
    y: top,
    width: clamp(Math.round(x + width), 0, picture.width) - left,
    height: clamp(Math.round(y + height), 0, picture.height) - top,
  };
};

/** The picture with the mask over it. A mouse, a pen and one finger paint; two fingers move and zoom. */
export const MaskPainterCanvas = forwardRef<HTMLElement, MaskPainterCanvasProps>(
  function MaskPainterCanvas({ errorAction, ...props }, forwardedRef) {
    const painter = usePainter();
    const { mask, state, labels, image, picture, status, tool, brushSize, disabled } = painter;
    const isOff = disabled || !picture;
    const hint = useId();

    const pan = usePanZoom({
      content: picture ?? { width: 0, height: 0 },
      maxZoom: 16,
      disabled: isOff,
    });
    const { view, zoomBy, panBy, fit } = pan;
    // The buttons for it stand beside this part, not in it.
    useImperativeHandle(painter.zoomer, () => ({
      zoomIn: () => zoomBy(1.5),
      zoomOut: () => zoomBy(1 / 1.5),
      fit,
    }));
    const showWhole = useStableCallback(fit);
    // biome-ignore lint/correctness/useExhaustiveDependencies: another picture is seen whole at first
    useEffect(() => showWhole(), [painter.url, showWhole]);

    const frame = useRef<HTMLElement>(null);
    const screen = useRef<HTMLCanvasElement>(null);
    const ring = useRef<HTMLSpanElement>(null);
    const ref = useMergedRefs<HTMLElement>(forwardedRef, pan.frameRef, frame);
    const imageRef = useMergedRefs<HTMLImageElement>(painter.imageRef, image.ref, pan.contentRef);

    // The mask on the screen: a canvas over the frame, and not in the picture, so that its outline is as
    // fine when the picture is enlarged.
    const moved = useRef(0);
    const place = useRef<MaskBox | null>(null);
    const show = () => {
      const canvas = screen.current;
      const context = canvas?.getContext("2d");
      if (!canvas || !context) return;
      if (place.current) {
        const { color } = getComputedStyle(canvas);
        showMask(context, mask, place.current, color, devicePixelRatio || 1, moved.current);
      } else context.clearRect(0, 0, canvas.width, canvas.height);
    };
    const draw = () => {
      const canvas = screen.current;
      if (!canvas || !mask.canvas()) return;
      const ratio = devicePixelRatio || 1;
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (!width || !height) return;
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      place.current = null;
      if (!mask.read().empty || mask.isPainting()) {
        const outer = canvas.getBoundingClientRect();
        const inner = (painter.imageRef.current as HTMLImageElement).getBoundingClientRect();
        const scale = width / outer.width;
        place.current = {
          x: (inner.left - outer.left) * scale,
          y: (inner.top - outer.top) * scale,
          width: inner.width * scale,
          height: inner.height * scale,
        };
      }
      show();
    };
    // At every render: a new view, a new size and a new mask all come with one.
    useIsomorphicLayoutEffect(draw);
    const asked = useRef(0);
    const drawSoon = () => {
      cancelAnimationFrame(asked.current);
      asked.current = requestAnimationFrame(() => {
        mask.follow();
        latestDraw();
      });
    };
    const latestDraw = useStableCallback(draw);
    const latestShow = useStableCallback(show);
    useEffect(() => () => cancelAnimationFrame(asked.current), []);
    const still = useReducedMotion();
    const running = useRunning(screen, still || state.empty || disabled);
    // biome-ignore lint/correctness/useExhaustiveDependencies: each change of the mask sets it off again
    useEffect(() => {
      if (!running) return;
      let left = MOVES / 80;
      const timer = setInterval(() => {
        moved.current += 1;
        latestShow();
        if (--left <= 0) clearInterval(timer);
      }, 80);
      return () => clearInterval(timer);
    }, [running, state, latestShow]);

    /** The place of the picture under a place in the window. */
    const pointAt = ({ clientX, clientY }: { clientX: number; clientY: number }, width: number) => {
      const box = (painter.imageRef.current as HTMLImageElement).getBoundingClientRect();
      const { width: wide, height: high } = picture as MaskSize;
      return {
        x: ((clientX - box.left) / box.width) * wide,
        y: ((clientY - box.top) / box.height) * high,
        width,
      };
    };
    /** A pen that is pressed lightly draws thinner. One that knows no pressure always says one half. */
    const strokePoint = (event: PointerEvent): MaskPoint =>
      pointAt(
        event,
        brushSize * (event.pointerType === "pen" ? clamp(0.2 + 1.6 * event.pressure, 0.2, 1) : 1),
      );

    /** The box, in pixels of the picture. */
    const [box, setBox] = useState<MaskBox | null>(null);
    /** Where the keys go on from, also after a box has been added. */
    const lastBox = useRef<MaskBox | null>(null);
    // Both belong to one picture and one tool.
    const paints = tool !== "box";
    const [boxOf, setBoxOf] = useState({ url: painter.url, paints });
    if (boxOf.url !== painter.url || boxOf.paints !== paints) {
      setBoxOf({ url: painter.url, paints });
      setBox(null);
    }
    // biome-ignore lint/correctness/useExhaustiveDependencies: another picture or tool begins anew
    useEffect(() => {
      lastBox.current = null;
    }, [painter.url, paints]);

    const deed = useRef<Deed | null>(null);
    const fingers = useRef(new Map<number, Finger>());
    const [holdsSpace, setHoldsSpace] = useState(false);

    /** Hands a pointer to the hook that moves the picture, which knows no other button than the first. */
    const passOn = (finger: Finger) => {
      const { pointerId, pointerType, isPrimary, clientX, clientY } = finger;
      pan.frameProps.onPointerDown({
        ...{ pointerId, pointerType, isPrimary, clientX, clientY },
        button: 0,
        defaultPrevented: false,
        target: frame.current,
        currentTarget: frame.current,
      } as unknown as ReactPointerEvent<HTMLElement>);
    };

    const end = (keep: boolean, event?: PointerEvent) => {
      const now = deed.current;
      deed.current = null;
      if (now?.kind === "stroke") {
        const kept = mask.endStroke(keep);
        if (kept) painter.settle();
        else drawSoon();
      }
      if (now?.kind === "box") {
        setBox(null);
        if (!keep || !event || !picture) return;
        const drawn = wholeBox(boxBetween(now.from, pointAt(event, 0)), picture);
        if (drawn.width < 1 || drawn.height < 1) return;
        lastBox.current = drawn;
        painter.change({ kind: "box", erase: false, box: drawn });
      }
    };

    const showRing = (event: ReactPointerEvent | null) => {
      const element = ring.current;
      if (!element) return;
      element.style.visibility = event && !holdsSpace ? "visible" : "hidden";
      if (!event || !frame.current) return;
      const outer = frame.current.getBoundingClientRect();
      const scale = outer.width / (frame.current.offsetWidth || 1) || 1;
      element.style.left = `${(event.clientX - outer.left) / scale}px`;
      element.style.top = `${(event.clientY - outer.top) / scale}px`;
    };

    const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
      if (isOff || event.defaultPrevented) return;
      const { pointerId, pointerType, isPrimary, clientX, clientY } = event;
      const finger = { pointerId, pointerType, isPrimary, clientX, clientY };
      const now = deed.current;
      if (pointerType === "touch") {
        // Left over from a finger whose end nobody told us about.
        if (isPrimary) fingers.current.clear();
        fingers.current.set(pointerId, finger);
        // The palm beside a pen.
        if (now && now.kind !== "view" && now.pointerType !== "touch") return;
        if (now?.kind === "view" && !isPrimary) {
          passOn(finger);
          return;
        }
        if (fingers.current.size > 1) {
          // What the first finger has done is only kept when it was meant.
          const meant =
            now?.kind === "stroke" && event.timeStamp - now.since > TOGETHER && !!mask.isPainting();
          end(meant);
          showRing(null);
          deed.current = { kind: "view" };
          for (const each of fingers.current.values()) passOn(each);
          return;
        }
      } else {
        if (now && now.kind !== "view") end(false);
        if (event.button === 1 || (event.button === 0 && holdsSpace)) {
          deed.current = { kind: "view" };
          passOn(finger);
          return;
        }
        if (event.button !== 0) return;
      }
      // Somebody else's stroke whose end nobody told us about.
      if (deed.current) end(true, event.nativeEvent);
      // From here on it is told of the pointer wherever that goes, also outside of the picture.
      event.currentTarget.setPointerCapture?.(pointerId);
      const base = { pointerId, pointerType, since: event.timeStamp };
      if (tool === "box") {
        deed.current = { kind: "box", ...base, from: pointAt(event, 0) };
        return;
      }
      deed.current = { kind: "stroke", ...base };
      mask.beginStroke(tool === "eraser", strokePoint(event.nativeEvent));
      showRing(event);
      drawSoon();
    };

    const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
      const finger = fingers.current.get(event.pointerId);
      if (finger) {
        finger.clientX = event.clientX;
        finger.clientY = event.clientY;
      }
      const now = deed.current;
      if (isOff || now?.kind === "view") return;
      if (!now) {
        if (event.pointerType !== "touch") showRing(event);
        return;
      }
      if (now.pointerId !== event.pointerId) return;
      // The button was let go where nobody told us.
      if (event.pointerType === "mouse" && event.buttons === 0) {
        end(true, event.nativeEvent);
        return;
      }
      if (now.kind === "box") {
        setBox(boxBetween(now.from, pointAt(event, 0)));
        return;
      }
      showRing(event);
      // A quick hand is at many places between two frames, and the browser knows all of them.
      const between = event.nativeEvent.getCoalescedEvents?.() ?? [];
      const all = between.length > 0 ? between : [event.nativeEvent];
      mask.extendStroke(all.map(strokePoint));
      drawSoon();
    };

    const onPointerEnd = (event: ReactPointerEvent<HTMLElement>) => {
      fingers.current.delete(event.pointerId);
      const now = deed.current;
      if (now?.kind === "view") {
        if (fingers.current.size === 0) deed.current = null;
        return;
      }
      if (event.pointerType === "touch") showRing(null);
      if (now?.pointerId !== event.pointerId) return;
      // A box that the browser broke off has no corner to end at; a stroke is there as far as it went.
      end(event.type === "pointerup" || now.kind === "stroke", event.nativeEvent);
    };

    const placeBox = (next: MaskBox) => {
      const size = picture as MaskSize;
      const width = clamp(next.width, 1, size.width);
      const height = clamp(next.height, 1, size.height);
      const placed = wholeBox(
        {
          x: clamp(next.x, 0, size.width - width),
          y: clamp(next.y, 0, size.height - height),
          width,
          height,
        },
        size,
      );
      setBox(placed);
      lastBox.current = placed;
      return placed;
    };
    /** The box that the keys move: the last one, or one in the middle of what is seen. */
    const keyBox = (): MaskBox => {
      if (lastBox.current) return lastBox.current;
      const { width, height } = picture as MaskSize;
      const part = 0.3 / view.zoom;
      return {
        x: (view.x - part / 2) * width,
        y: (view.y - part / 2) * height,
        width: part * width,
        height: part * height,
      };
    };
    /** Moves the picture under the frame until the box can be seen. */
    const reveal = ({ x, y, width, height }: MaskBox) => {
      if (!frame.current || !painter.imageRef.current || view.zoom <= 1) return;
      const outer = frame.current.getBoundingClientRect();
      const inner = painter.imageRef.current.getBoundingClientRect();
      const { width: wide, height: high } = picture as MaskSize;
      const over = (start: number, end: number, from: number, to: number) =>
        start < from ? start - from : end > to ? Math.min(end - to, start - from) : 0;
      const left = inner.left + (x / wide) * inner.width;
      const top = inner.top + (y / high) * inner.height;
      const right = left + (width / wide) * inner.width;
      const bottom = top + (height / high) * inner.height;
      const dx = over(left - 8, right + 8, outer.left, outer.right);
      const dy = over(top - 8, bottom + 8, outer.top, outer.bottom);
      if (dx || dy) panBy(dx, dy);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
      if (isOff || event.target !== event.currentTarget) return;
      if (event.key === "Escape" && ((deed.current && deed.current.kind !== "view") || box)) {
        // Only this is broken off, and not the dialog around it closed.
        event.stopPropagation();
        event.preventDefault();
        end(false);
        setBox(null);
        return;
      }
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === " ") {
        event.preventDefault();
        setHoldsSpace(true);
        return;
      }
      if (event.key === "[" || event.key === "]") {
        const step = Math.max(1, Math.round(brushSize / 8)) * (event.key === "[" ? -1 : 1);
        painter.setBrushSize(brushSize + step);
        return;
      }
      if (tool === "box" && picture) {
        const way = arrows[event.key];
        if (way) {
          event.preventDefault();
          const from = keyBox();
          const { width, height } = picture;
          const by = Math.max(1, Math.round((Math.min(width, height) * KEY_STEP) / view.zoom));
          const [dx, dy] = [way[0] * by, way[1] * by];
          const next = placeBox(
            event.shiftKey
              ? {
                  ...from,
                  width: clamp(from.width + dx, 1, width - from.x),
                  height: clamp(from.height + dy, 1, height - from.y),
                }
              : box || lastBox.current
                ? { ...from, x: from.x + dx, y: from.y + dy }
                : from,
          );
          reveal(next);
          const part = (value: number, whole: number) => Math.round((value / whole) * 100);
          painter.announce(
            labels.boxAt(
              part(next.x, width),
              part(next.y, height),
              part(next.width, width),
              part(next.height, height),
            ),
          );
          return;
        }
        const erase = event.key === "Delete" || event.key === "Backspace";
        if (event.key === "Enter" || erase) {
          event.preventDefault();
          // The first press shows where it would be.
          if (!box) {
            reveal(placeBox(keyBox()));
            return;
          }
          setBox(null);
          painter.change({ kind: "box", erase, box });
          return;
        }
      }
      pan.frameProps.onKeyDown(event);
    };

    const ratio = picture ? picture.width / picture.height : 4 / 3;
    // The picture's size in the frame, by CSS alone, so that nothing has to be measured.
    const wide = `min(100cqw, ${Number((100 * ratio).toFixed(4))}cqh)`;
    const high = `min(100cqh, ${Number((100 / ratio).toFixed(4))}cqw)`;
    const times = (length: string, factor: number) =>
      `calc(${length} * ${Number(factor.toFixed(6))})`;
    const ringStyle: CSSProperties = {
      width: `max(5px, ${times(wide, (view.zoom * brushSize) / (picture?.width ?? 1))})`,
      left: "50%",
      top: "50%",
    };
    const canMove = holdsSpace && view.zoom > 1;

    return usePart(
      "div",
      "mask-painter-canvas",
      cn(
        "isolate mx-auto max-w-full shrink-0 select-none rounded-(--glowyx-mask-painter-radius,--theme(--radius-xl)) bg-muted [-webkit-touch-callout:none]",
        "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
        "forced-colors:border forced-colors:border-[CanvasText]",
        disabled && "cursor-(--glowyx-cursor-disabled,not-allowed) opacity-50",
      ),
      {
        ...props,
        children: (
          <>
            <img
              ref={imageRef}
              onLoad={image.onLoad}
              onError={image.onError}
              src={painter.url || undefined}
              alt={painter.alt}
              draggable={false}
              data-slot="mask-painter-image"
              className={cn("pointer-events-none", !picture && "invisible")}
              style={pan.contentProps.style}
            />
            <canvas
              ref={screen}
              data-slot="mask-painter-mask"
              className="pointer-events-none absolute inset-0 size-full text-primary forced-color-adjust-none"
              // So short that nobody sees it, but its end tells when the theme's colour has changed.
              style={{ transition: "color 1ms" }}
              onTransitionEnd={show}
            />
            {picture && box ? (
              <span
                aria-hidden="true"
                data-slot="mask-painter-box"
                className="pointer-events-none absolute border-[1.5px] border-black border-dashed bg-primary/25 forced-color-adjust-none [box-shadow:0_0_0_1.5px_white,inset_0_0_0_1.5px_white]"
                style={{
                  left: `calc(50% + ${times(wide, view.zoom * (box.x / picture.width - view.x))})`,
                  top: `calc(50% + ${times(high, view.zoom * (box.y / picture.height - view.y))})`,
                  width: times(wide, (view.zoom * box.width) / picture.width),
                  height: times(high, (view.zoom * box.height) / picture.height),
                }}
              />
            ) : null}
            {!isOff && paints ? (
              <>
                <Ring ref={ring} style={{ ...ringStyle, visibility: "hidden" }} />
                {painter.preview ? <Ring style={ringStyle} /> : null}
              </>
            ) : null}
            {status === "loading" ? (
              <span
                data-slot="mask-painter-loading"
                className="absolute inset-0 flex items-center justify-center text-muted-foreground"
              >
                <Spinner label={labels.loading} className="size-6" />
              </span>
            ) : null}
            {status === "error" ? (
              <div
                data-slot="mask-painter-error"
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-y-auto p-4 text-center text-foreground text-sm"
              >
                <ImageOffIcon
                  aria-hidden="true"
                  data-slot="mask-painter-error-icon"
                  className="size-6 shrink-0 text-muted-foreground"
                />
                <p data-slot="mask-painter-error-text" className="max-w-xs text-balance">
                  {labels.error}
                </p>
                {errorAction}
              </div>
            ) : null}
            <span id={hint} data-slot="mask-painter-hint" className="sr-only">
              {paints ? labels.brushHint : labels.boxHint}
            </span>
          </>
        ),
      },
      ref,
      {
        ...pan.frameProps,
        // It takes the arrow keys itself, which a screen reader would else keep for reading.
        role: picture ? "application" : "group",
        "aria-label": labels.canvas,
        "aria-describedby": picture ? hint : undefined,
        "aria-busy": status === "loading" || undefined,
        "aria-disabled": disabled || undefined,
        style: {
          ...pan.frameProps.style,
          width: `min(100%, max(12rem, min(${heights[painter.size]}, 70svh) * ${Number(ratio.toFixed(6))}))`,
          minHeight: "8rem",
          maxHeight: `min(${heights[painter.size]}, 70svh)`,
          aspectRatio: Number(ratio.toFixed(6)),
          // One finger paints, so it can't scroll the page as well.
          touchAction: isOff ? undefined : "none",
          cursor: isOff
            ? undefined
            : canMove || pan.dragging
              ? pan.dragging
                ? "grabbing"
                : "grab"
              : paints
                ? "none"
                : "crosshair",
        },
        onPointerDown,
        onPointerMove,
        onPointerUp: onPointerEnd,
        onPointerCancel: onPointerEnd,
        onLostPointerCapture: onPointerEnd,
        onPointerLeave: () => {
          if (!deed.current) showRing(null);
        },
        // Or the middle button would begin to scroll the page.
        onMouseDown: (event: MouseEvent) => {
          if (event.button === 1 && !isOff) event.preventDefault();
        },
        onKeyDown,
        onKeyUp: (event: KeyboardEvent) => {
          if (event.key === " ") setHoldsSpace(false);
        },
        onBlur: () => {
          setHoldsSpace(false);
          if (!deed.current) setBox(null);
        },
      },
    );
  },
);

const arrows: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const boxBetween = (from: MaskPoint, to: MaskPoint): MaskBox => ({
  x: Math.min(from.x, to.x),
  y: Math.min(from.y, to.y),
  width: Math.abs(from.x - to.x),
  height: Math.abs(from.y - to.y),
});

/** The brush: black and white, so that it is seen on every picture. */
const Ring = forwardRef<HTMLSpanElement, { style: CSSProperties }>(function Ring({ style }, ref) {
  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-slot="mask-painter-ring"
      className="-translate-1/2 pointer-events-none absolute aspect-square rounded-full border border-white forced-color-adjust-none [box-shadow:0_0_0_1px_black,inset_0_0_0_1px_black]"
      style={style}
    />
  );
});

export type MaskPainterToolsProps = Omit<PartProps<"div">, "children">;

/** The row of tools. Leave it out for your own, with `useMaskPainter`. */
export const MaskPainterTools = forwardRef<HTMLElement, MaskPainterToolsProps>(
  function MaskPainterTools(props, ref) {
    const painter = usePainter();
    const { labels, tool, brushSize, maxBrushSize, status, size } = painter;
    const isOff = painter.disabled || status !== "loaded";
    const step = maxBrushSize / 100 || 1;
    const input = useRef<HTMLInputElement>(null);
    // Slider writes the bare number there, and has no prop for other words.
    useIsomorphicLayoutEffect(() => {
      input.current?.setAttribute("aria-valuetext", labels.pixels(brushSize));
    });
    return usePart(
      "div",
      "mask-painter-tools",
      cn(
        "mx-auto flex w-fit min-w-0 max-w-full flex-wrap items-center justify-center gap-x-2 rounded-(--glowyx-mask-painter-bar-radius,--theme(--radius-3xl)) border border-border bg-popover p-1 text-popover-foreground shadow-sm",
      ),
      {
        ...props,
        children: (
          <>
            <div data-slot="mask-painter-brushes" className="flex min-w-0 items-center">
              <ToggleGroup<MaskPainterTool>
                aria-label={labels.tools}
                size={size}
                disabled={isOff}
                value={[tool]}
                // One of them is always in the hand, so pressing it again changes nothing.
                onValueChange={([next]) => next && painter.setTool(next)}
                className="flex-nowrap gap-0.5"
              >
                <IconToggle value="brush" label={labels.brush}>
                  <BrushIcon />
                </IconToggle>
                <IconToggle value="eraser" label={labels.eraser}>
                  <EraserIcon />
                </IconToggle>
                <IconToggle value="box" label={labels.box}>
                  <SquareDashedIcon />
                </IconToggle>
              </ToggleGroup>
              <Slider
                inputRef={input}
                aria-label={labels.brushSize}
                // A brush of size 0 paints nothing. The steps are counted from here.
                min={step}
                max={step * 100}
                step={step}
                largeStep={step * 10}
                value={brushSize || step}
                disabled={isOff || tool === "box"}
                onValueChange={(next: number) => painter.setBrushSize(next)}
                className="mx-2.5 w-24 min-w-14 shrink"
              />
            </div>
            <div data-slot="mask-painter-steps" className="flex items-center gap-0.5">
              <IconButton
                size={size}
                label={labels.undo}
                disabled={isOff || !painter.canUndo}
                // The last step undone mustn't take the focus with it.
                focusableWhenDisabled={!isOff}
                onClick={painter.undo}
              >
                <Undo2Icon />
              </IconButton>
              <IconButton
                size={size}
                label={labels.redo}
                disabled={isOff || !painter.canRedo}
                focusableWhenDisabled={!isOff}
                onClick={painter.redo}
              >
                <Redo2Icon />
              </IconButton>
              <Menu>
                <MenuTrigger
                  render={
                    <IconButton size={size} label={labels.more} disabled={isOff}>
                      <EllipsisIcon />
                    </IconButton>
                  }
                />
                <MenuContent align="end">
                  <MenuItem onClick={painter.fill}>{labels.selectAll}</MenuItem>
                  <MenuItem onClick={painter.invert}>{labels.invert}</MenuItem>
                  <MenuItem onClick={painter.clear} disabled={painter.empty}>
                    {labels.clear}
                  </MenuItem>
                  <MenuSeparator />
                  <MenuItem closeOnClick={false} onClick={painter.zoomIn}>
                    {labels.zoomIn}
                  </MenuItem>
                  <MenuItem closeOnClick={false} onClick={painter.zoomOut}>
                    {labels.zoomOut}
                  </MenuItem>
                  <MenuItem onClick={painter.fit}>{labels.fit}</MenuItem>
                </MenuContent>
              </Menu>
            </div>
          </>
        ),
      },
      ref,
    );
  },
);
