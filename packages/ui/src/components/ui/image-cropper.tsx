"use client";

import { cn } from "cn";
import { ImageOffIcon, RotateCcwIcon, RotateCwIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react";
import {
  type ChangeEvent,
  type CSSProperties,
  createContext,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type Ref,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { useImageStatus } from "../../hooks/use-image-status.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useObjectUrl } from "../../hooks/use-object-url.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { usePointerDrag } from "../../hooks/use-pointer-drag.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { type Box, type BoxHandle, turnedSize } from "../../lib/box-geometry.js";
import {
  type CropLimits,
  carryCrop,
  dragCrop,
  firstCrop,
  fitCrop,
  largestCrop,
  normalTurn,
  type PictureSize,
  type Pose,
  sameBox,
  shapeCrop,
  smallestCrop,
  wholeCrop,
  zoomCrop,
  zoomOf,
} from "../../lib/crop-geometry.js";
import { exportImage, ImageExportError } from "../../lib/image-export.js";
import { Button } from "./button.js";
import { Slider } from "./slider.js";
import { Spinner } from "./spinner.js";
import { Toggle } from "./toggle.js";
import { ToggleGroup } from "./toggle-group.js";

/** A part of a picture, in its pixels. */
export interface ImageCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ImageFlip {
  /** From side to side. */
  x: boolean;
  /** From top to bottom. */
  y: boolean;
}

/** Every word the cropper writes or says. */
export interface ImageCropperLabels {
  /** The name of the area with the picture. Default "Part of the picture". */
  area: string;
  /** Default "Left and right" and "Up and down". */
  horizontal: string;
  vertical: string;
  /** Where the crop is: "120 pixels from the left", "80 pixels from the top". */
  horizontalValue: (pixels: number) => string;
  verticalValue: (pixels: number) => string;
  /** The two sizes of a selection. Default "Width" and "Height", each with "800 pixels". */
  width: string;
  height: string;
  sizeValue: (pixels: number) => string;
  /** Said once the crop has settled: "Result: 800 by 600 pixels". */
  result: (width: number, height: number) => string;
  /** Shown and said when the crop can't get smaller, because the result needs its pixels. */
  limit: (width: number, height: number) => string;
  /** Shown and said when the whole picture has fewer pixels than the result needs. */
  tooSmall: (width: number, height: number) => string;
  /** Default "Loading the picture". */
  loading: string;
  /** Shown in place of a picture that can't be shown. */
  error: string;
  /** Default "Zoom", "Zoom out" and "Zoom in". */
  zoom: string;
  zoomOut: string;
  zoomIn: string;
  /** Default "Straighten", "Turn left" and "Turn right". */
  angle: string;
  turnLeft: string;
  turnRight: string;
  /** Default "Shape", with "Free" for any. */
  ratios: string;
  free: string;
}

const english: ImageCropperLabels = {
  area: "Part of the picture",
  horizontal: "Left and right",
  vertical: "Up and down",
  horizontalValue: (pixels) => `${pixels} pixels from the left`,
  verticalValue: (pixels) => `${pixels} pixels from the top`,
  width: "Width",
  height: "Height",
  sizeValue: (pixels) => `${pixels} pixels`,
  result: (width, height) => `Result: ${width} by ${height} pixels`,
  limit: (width, height) => `Smallest size: ${width} by ${height} pixels`,
  tooSmall: (width, height) => `This picture is too small. It needs ${width} by ${height} pixels.`,
  loading: "Loading the picture",
  error: "This picture can’t be shown. Try a JPEG, PNG or WebP file.",
  zoom: "Zoom",
  zoomOut: "Zoom out",
  zoomIn: "Zoom in",
  angle: "Straighten",
  turnLeft: "Turn left",
  turnRight: "Turn right",
  ratios: "Shape",
  free: "Free",
};

export interface ImageCropperFileOptions {
  /** In pixels. With one of `width` and `height` the other follows. Default the crop's own size. */
  width?: number | undefined;
  height?: number | undefined;
  /** Default `"image/webp"`. A browser that can't write it writes PNG or JPEG. */
  type?: string | undefined;
  /** From 0 to 1, for WebP and JPEG. Default `0.9`. */
  quality?: number | undefined;
  /** Default the file's own name with the ending of its new type, or `image`. */
  fileName?: string | undefined;
}

export interface ImageCropperActions {
  /** The chosen part as a file. Rejects with an ImageExportError, whose `reason` says why. */
  getFile: (options?: ImageCropperFileOptions) => Promise<File>;
  /** Chooses a part, as near to it as the picture and the limits allow. */
  cropTo: (crop: ImageCrop) => void;
  /** 1 is the largest part. The middle stays. */
  zoomTo: (zoom: number) => void;
  /** Turns the picture to so many degrees, clockwise. */
  rotateTo: (degrees: number) => void;
  /** Mirrors what is seen from side to side, or with `"y"` from top to bottom. */
  mirror: (axis?: "x" | "y") => void;
  /** Width divided by height, or `null` for any. */
  shapeTo: (ratio: number | null) => void;
  /** Goes back to how it began. */
  reset: () => void;
}

export interface UseImageCropperReturn extends ImageCropperActions {
  status: "loading" | "loaded" | "error";
  /** The part that is chosen, in whole pixels of the picture as it is turned. `null` until it is loaded. */
  crop: ImageCrop | null;
  /** From 1, the largest part, to `maxZoom`. */
  zoom: number;
  /** How far one can zoom now: less than the prop when the result needs more pixels. */
  maxZoom: number;
  rotation: number;
  flip: ImageFlip;
  ratio: number | null;
  /** Whether the whole picture has fewer pixels than `minWidth` and `minHeight` ask for. */
  tooSmall: boolean;
}

export interface ImageCropperOwnProps {
  /** The picture: a file that somebody chose, or an address. While it is empty, the picture is on its way. */
  src: string | Blob;
  /**
   * `"frame"`: the picture moves under a frame that stays, for a profile picture or a cover.
   * `"selection"`: a box with handles over a picture that stays. Default `"frame"`.
   */
  mode?: "frame" | "selection" | undefined;
  /** Draws the guide round, for a profile picture. The file is a rectangle all the same. Default `"rectangle"`. */
  shape?: "rectangle" | "circle" | undefined;
  /** Width divided by height. `null` leaves it free, which only a selection can be. */
  ratio?: number | null | undefined;
  /** The first ratio. Default `1`, or `null` for a selection that isn't a circle. */
  defaultRatio?: number | null | undefined;
  onRatioChange?: ((ratio: number | null) => void) | undefined;
  /** The chosen part, in pixels of the picture as it is seen once it is flipped and turned. */
  crop?: ImageCrop | undefined;
  /** The first part, for the first picture. Default the largest one, in the middle. */
  defaultCrop?: ImageCrop | undefined;
  /** Called with whole pixels while the part changes. */
  onCropChange?: ((crop: ImageCrop) => void) | undefined;
  /** Called with whole pixels once a drag, a key or a slider has let go. */
  onCropCommitted?: ((crop: ImageCrop) => void) | undefined;
  /** Clockwise, in degrees. */
  rotation?: number | undefined;
  /** Default `0`. */
  defaultRotation?: number | undefined;
  onRotationChange?: ((rotation: number) => void) | undefined;
  /** Mirrored before it is turned. */
  flip?: ImageFlip | undefined;
  defaultFlip?: ImageFlip | undefined;
  onFlipChange?: ((flip: ImageFlip) => void) | undefined;
  /** How many pixels of the picture the part has to have at least. Default `1`. */
  minWidth?: number | undefined;
  minHeight?: number | undefined;
  /** How much smaller than the largest part the smallest is. Default `5` for a frame, `20` for a selection. */
  maxZoom?: number | undefined;
  /** When the lines at each third show. Default `"moving"`. */
  grid?: "moving" | "always" | "none" | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /**
   * How a picture of another site is asked for. That site has to allow it, or no file can be made of
   * it. `null` shows it without asking, for when you only want the numbers. Default `"anonymous"`.
   */
  crossOrigin?: "anonymous" | "use-credentials" | null | undefined;
  /** The words, for another language. */
  labels?: Partial<ImageCropperLabels> | undefined;
  /** The functions of `useImageCropper`, for a button outside of the cropper. */
  actionsRef?: Ref<ImageCropperActions> | undefined;
}

export type ImageCropperProps = ImageCropperOwnProps & PartProps<"div">;

/** What was chosen, and how the picture lay then. Whoever holds a part of it may have moved on since. */
interface Choice {
  /** `null` for the largest one. */
  crop: Box | null;
  pose: Pose;
  ratio: number | null;
}

interface Settled {
  crop: Box;
  pose: Pose;
  ratio: number | null;
}

interface Cropper extends UseImageCropperReturn {
  mode: "frame" | "selection";
  shape: "rectangle" | "circle";
  grid: "moving" | "always" | "none";
  disabled: boolean;
  labels: ImageCropperLabels;
  url: string | undefined;
  crossOrigin: "anonymous" | "use-credentials" | undefined;
  image: ReturnType<typeof useImageStatus>;
  imageRef: Ref<HTMLImageElement>;
  size: PictureSize | null;
  /** Between two pixels, as a drag leaves it. */
  exact: Box | null;
  limits: CropLimits;
  /** At its smallest, because of the pixels that the result needs. */
  limited: boolean;
  least: PictureSize | null;
  moving: boolean;
  /** What is chosen at this moment, also between two renders. */
  read: () => (Settled & { size: PictureSize; limits: CropLimits }) | null;
  change: (next: Partial<Settled>) => void;
  commit: () => void;
  turnTo: (degrees: number) => void;
  region: ReactNode;
}

const CropperContext = createContext<Cropper | null>(null);

function useCropper(): Cropper {
  const cropper = useContext(CropperContext);
  if (!cropper) {
    throw new Error("Glowyx UI: useImageCropper and the parts of ImageCropper belong inside one.");
  }
  return cropper;
}

const samePose = (one: Pose, other: Pose) =>
  one.rotation === other.rotation && one.flip.x === other.flip.x && one.flip.y === other.flip.y;

const unflipped: ImageFlip = { x: false, y: false };

/** `photo.HEIC` and `image/jpeg` give `photo.jpg`. */
function nameFor(src: string | Blob, type: string): string {
  const name = typeof src === "object" && "name" in src ? String(src.name) : "";
  const ending = type === "image/jpeg" ? "jpg" : (type.split("/")[1] ?? "").replace(/\+.*/, "");
  return `${name.replace(/\.[^.]*$/, "") || "image"}.${ending}`;
}

/**
 * Lets people choose the part of a picture to keep: put an ImageCropperArea in it, and the controls
 * you want below. The picture itself is never changed; `getFile` of `useImageCropper` gives a new file.
 */
export const ImageCropper = forwardRef<HTMLElement, ImageCropperProps>(function ImageCropper(
  {
    src,
    mode = "frame",
    shape = "rectangle",
    ratio: ratioProp,
    defaultRatio = mode === "frame" || shape === "circle" ? 1 : null,
    onRatioChange,
    crop: cropProp,
    defaultCrop,
    onCropChange,
    onCropCommitted,
    rotation: rotationProp,
    defaultRotation = 0,
    onRotationChange,
    flip: flipProp,
    defaultFlip = unflipped,
    onFlipChange,
    minWidth = 1,
    minHeight = 1,
    maxZoom = mode === "frame" ? 5 : 20,
    grid = "moving",
    disabled = false,
    crossOrigin = "anonymous",
    labels: ownLabels,
    actionsRef,
    children,
    ...props
  },
  forwardedRef,
) {
  const labels = { ...english, ...ownLabels };
  const { key, ref } = useFormReset(forwardedRef);

  // The picture, and its size once the browser knows it.
  const url = useObjectUrl(src);
  const image = useImageStatus(url);
  const element = useRef<HTMLImageElement>(null);
  const [known, setKnown] = useState<({ url: string | undefined } & PictureSize) | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (image.status !== "loaded" || !element.current) return;
    const { naturalWidth: width, naturalHeight: height } = element.current;
    setKnown({ url, width, height });
  }, [image.status, url]);
  const found = image.status === "loaded" && known?.url === url ? known : null;
  // A drawing may have no size of its own, and then there are no pixels to choose from.
  const size: PictureSize | null = found && found.width > 0 && found.height > 0 ? found : null;
  const status = size ? "loaded" : image.status === "error" || found ? "error" : "loading";

  // What is chosen. Another picture, and a reset of the form around it, begin anew.
  const start = (isFirst: boolean): Choice => ({
    crop: (isFirst && defaultCrop) || null,
    pose: {
      rotation: normalTurn(isFirst ? defaultRotation : 0),
      flip: isFirst ? defaultFlip : unflipped,
    },
    ratio: defaultRatio,
  });
  const [choice, setChoice] = useState(() => start(true));
  const [began, setBegan] = useState({ key, src, isFirst: true });
  if (began.key !== key || began.src !== src) {
    const isFirst = began.isFirst && began.src === src;
    setBegan({ key, src, isFirst });
    setChoice(start(isFirst));
  }

  const pose: Pose = {
    rotation: rotationProp === undefined ? choice.pose.rotation : normalTurn(rotationProp),
    flip: flipProp ?? choice.pose.flip,
  };
  /** A frame has to have some shape, and a field that is still empty gives no number. */
  const ratioFor = (wanted: number | null) =>
    wanted !== null && wanted > 0 && Number.isFinite(wanted) ? wanted : mode === "frame" ? 1 : null;
  const ratio = ratioFor(ratioProp === undefined ? choice.ratio : ratioProp);
  const limits: CropLimits = {
    ratio,
    minWidth: Math.max(1, minWidth || 1),
    minHeight: Math.max(1, minHeight || 1),
    maxZoom: Math.max(1, maxZoom || 1),
  };

  /** The choice as it is now, with the picture turned and the ratio changed by whoever holds them. */
  const settle = (size: PictureSize): Box => {
    let held = choice.crop;
    if (held && !samePose(choice.pose, pose)) {
      held = carryCrop(held, choice.pose, pose, size, { ...limits, ratio: choice.ratio });
    }
    if (held && choice.ratio !== ratio) held = shapeCrop(held, size, pose.rotation, limits);
    if (held) held = fitCrop(held, size, pose.rotation, limits);
    // Our own answer comes back in whole pixels: what lies between them is still known here.
    if (cropProp && !(held && sameBox(wholeCrop(held, size, pose.rotation), cropProp))) {
      held = fitCrop(cropProp, size, pose.rotation, limits);
    }
    return held ?? firstCrop(size, pose.rotation, limits);
  };
  const exact = size && settle(size);

  const now = useRef<ReturnType<Cropper["read"]>>(null);
  useIsomorphicLayoutEffect(() => {
    now.current = size && exact && { crop: exact, pose, ratio, size, limits };
  });

  const { announce, region } = useAnnounce();
  const [moving, setMoving] = useState(false);
  /** The part before the movement that goes on. */
  const before = useRef<ImageCrop | null>(null);
  const wholeOf = ({ crop, pose, size }: Settled & { size: PictureSize }) =>
    wholeCrop(crop, size, pose.rotation);

  const change = (next: Partial<Settled>) => {
    const last = now.current;
    if (!last) return;
    const { crop, pose, ratio } = { ...last, ...next };
    now.current = { ...last, crop, pose, ratio, limits: { ...last.limits, ratio } };
    setChoice({ crop, pose, ratio });
    const whole = wholeOf(now.current);
    before.current ??= wholeOf(last);
    setMoving(true);
    if (ratio !== last.ratio) onRatioChange?.(ratio);
    if (pose.rotation !== last.pose.rotation) onRotationChange?.(pose.rotation);
    if (!samePose({ ...pose, rotation: 0 }, { ...last.pose, rotation: 0 }))
      onFlipChange?.(pose.flip);
    if (!sameBox(whole, wholeOf(last))) onCropChange?.(whole);
  };
  const commit = () => {
    const last = now.current;
    const from = before.current;
    before.current = null;
    setMoving(false);
    if (!last || !from) return;
    const whole = wholeOf(last);
    if (sameBox(whole, from)) return;
    onCropCommitted?.(whole);
    announce(
      isLimited(last.crop, last.size, last.pose.rotation, last.limits)
        ? labels.limit(whole.width, whole.height)
        : labels.result(whole.width, whole.height),
    );
  };

  const least = size && smallestCrop(size, pose.rotation, limits);
  // Of a free selection that is as large as it gets; of any other, its own ratio.
  const largest =
    size && largestCrop(size, pose.rotation, ratio ?? turnedRatio(size, pose.rotation));
  const tooSmall = largest
    ? largest.width < limits.minWidth - 0.5 || largest.height < limits.minHeight - 0.5
    : false;
  const needed = {
    width: Math.ceil(Math.max(limits.minWidth, limits.minHeight * (ratio ?? 0))),
    height: Math.ceil(Math.max(limits.minHeight, ratio ? limits.minWidth / ratio : 0)),
  };
  const sayTooSmall = useStableCallback(() =>
    announce(labels.tooSmall(needed.width, needed.height)),
  );
  useEffect(() => {
    if (tooSmall) sayTooSmall();
  }, [tooSmall, sayTooSmall]);

  const turnTo = (degrees: number) => {
    const last = now.current;
    if (!last) return;
    const next = { ...last.pose, rotation: normalTurn(degrees) };
    change({ pose: next, crop: carryCrop(last.crop, last.pose, next, last.size, last.limits) });
  };

  const actions: ImageCropperActions = {
    async getFile({ fileName, ...options } = {}) {
      const last = now.current;
      // The element, so that a picture from an address isn't loaded a second time.
      const source = typeof src === "string" ? element.current : src;
      if (!last || !source) throw new ImageExportError("empty");
      const { rotation, flip } = last.pose;
      const file = await exportImage(source, { ...options, crop: wholeOf(last), rotation, flip });
      return new File([file], fileName ?? nameFor(src, file.type), { type: file.type });
    },
    cropTo(crop) {
      const last = now.current;
      if (!last) return;
      change({ crop: fitCrop(crop, last.size, last.pose.rotation, last.limits) });
      commit();
    },
    zoomTo(zoom) {
      const last = now.current;
      if (!last) return;
      change({ crop: zoomCrop(last.crop, zoom, last.size, last.pose.rotation, last.limits) });
      commit();
    },
    rotateTo(degrees) {
      turnTo(degrees);
      commit();
    },
    mirror(axis = "x") {
      const last = now.current;
      if (!last) return;
      const { rotation, flip } = last.pose;
      // Mirroring what is seen turns the other way what was turned to the right.
      const next = { rotation: normalTurn(-rotation), flip: { ...flip, [axis]: !flip[axis] } };
      change({ pose: next, crop: carryCrop(last.crop, last.pose, next, last.size, last.limits) });
      commit();
    },
    shapeTo(ratio) {
      const last = now.current;
      if (!last) return;
      const next = ratioFor(ratio);
      const shaped = { ...last.limits, ratio: next };
      change({ ratio: next, crop: shapeCrop(last.crop, last.size, last.pose.rotation, shaped) });
      commit();
    },
    reset() {
      const last = now.current;
      if (!last) return;
      const first = start(began.isFirst);
      const { rotation } = first.pose;
      const ratio = ratioFor(first.ratio);
      const shaped = { ...last.limits, ratio };
      const crop = first.crop
        ? fitCrop(first.crop, last.size, rotation, shaped)
        : firstCrop(last.size, rotation, shaped);
      change({ pose: first.pose, ratio, crop });
      commit();
    },
  };
  useImperativeHandle(actionsRef, () => actions);

  const cropper: Cropper = {
    ...actions,
    status,
    crop: size && exact && wholeCrop(exact, size, pose.rotation),
    zoom: size && exact ? zoomOf(exact, size, pose.rotation) : 1,
    maxZoom: size && exact && least ? mostZoom(exact, size, pose.rotation, least) : 1,
    rotation: pose.rotation,
    flip: pose.flip,
    ratio,
    tooSmall,
    mode,
    shape,
    grid,
    disabled,
    labels,
    url,
    crossOrigin: crossOrigin ?? undefined,
    image,
    imageRef: element,
    size,
    exact,
    limits,
    limited: !!size && !!exact && isLimited(exact, size, pose.rotation, limits),
    least: tooSmall ? needed : least,
    moving,
    read: () => now.current,
    change,
    commit,
    turnTo,
    region,
  };

  return usePart(
    "div",
    "image-cropper",
    "flex w-full min-w-0 flex-col gap-4",
    {
      ...props,
      children: <CropperContext.Provider value={cropper}>{children}</CropperContext.Provider>,
    },
    ref,
    {
      "data-status": status,
      "data-mode": mode,
      "data-shape": shape,
      "data-grid": grid,
      "data-disabled": disabled ? "" : undefined,
    },
  );
});

const turnedRatio = (size: PictureSize, rotation: number) => {
  const seen = turnedSize(size.width, size.height, rotation);
  return seen.width / seen.height;
};

const mostZoom = (crop: Box, size: PictureSize, rotation: number, least: PictureSize) => {
  const ratio = crop.width / crop.height;
  const smallest = Math.max(least.width, least.height * ratio);
  return Math.max(1, largestCrop(size, rotation, ratio).width / smallest);
};

function isLimited(crop: Box, size: PictureSize, rotation: number, limits: CropLimits): boolean {
  const least = smallestCrop(size, rotation, limits);
  return least.byPixels && (crop.width <= least.width + 0.01 || crop.height <= least.height + 0.01);
}

/** What the ImageCropper around it knows and can do: for a button that saves, or controls of your own. */
export function useImageCropper(): UseImageCropperReturn {
  const { status, crop, zoom, maxZoom, rotation, flip, ratio, tooSmall, ...cropper } = useCropper();
  const { getFile, cropTo, zoomTo, rotateTo, mirror, shapeTo, reset } = cropper;
  const state = { status, crop, zoom, maxZoom, rotation, flip, ratio, tooSmall };
  return { ...state, getFile, cropTo, zoomTo, rotateTo, mirror, shapeTo, reset };
}

export interface ImageCropperAreaOwnProps {
  /** What to offer in place of a picture that can't be shown, such as a button to choose another. */
  errorAction?: ReactNode | undefined;
}

export type ImageCropperAreaProps = ImageCropperAreaOwnProps & Omit<PartProps<"div">, "children">;

const percent = (value: number) => `${Number((value * 100).toFixed(4))}%`;

const handles: Readonly<Record<BoxHandle, { x: number; y: number; cursor: string }>> = {
  n: { x: 0.5, y: 0, cursor: "ns-resize" },
  e: { x: 1, y: 0.5, cursor: "ew-resize" },
  s: { x: 0.5, y: 1, cursor: "ns-resize" },
  w: { x: 0, y: 0.5, cursor: "ew-resize" },
  nw: { x: 0, y: 0, cursor: "nwse-resize" },
  ne: { x: 1, y: 0, cursor: "nesw-resize" },
  se: { x: 1, y: 1, cursor: "nwse-resize" },
  sw: { x: 0, y: 1, cursor: "nesw-resize" },
};

/** What Safari sends for a pinch on a trackpad. */
interface SafariGesture extends UIEvent {
  scale: number;
  clientX: number;
  clientY: number;
}

interface Grip {
  x: number;
  y: number;
  crop: Box;
  handle: BoxHandle | null;
  moved: boolean;
}

interface Place {
  x: number;
  y: number;
}

/** A hand is never quite still: a press that moves less than this, in px, is a click. */
const STILL = 4;

/** The picture with the frame or the selection over it. Its height follows from its width; a class changes that. */
export const ImageCropperArea = forwardRef<HTMLElement, ImageCropperAreaProps>(
  function ImageCropperArea({ errorAction, ...props }, forwardedRef) {
    const cropper = useCropper();
    const { mode, shape, disabled, labels, image, size, exact, ratio, status } = cropper;
    const { rotation, flip } = cropper;
    const isFrame = mode === "frame";
    const area = useRef<HTMLDivElement>(null);
    const stage = useRef<HTMLDivElement>(null);
    const position = useRef<HTMLInputElement>(null);
    const ref = useMergedRefs<HTMLElement>(forwardedRef, area);
    const imageRef = useMergedRefs(cropper.imageRef, image.ref);

    const seen = size && turnedSize(size.width, size.height, rotation);
    /** The part of the turned picture that the stage shows: the crop itself, or all of it. */
    const view: Box | null = seen && exact ? (isFrame ? exact : { x: 0, y: 0, ...seen }) : null;

    /** Also by a fieldset around it, which only the browser knows. */
    const isOff = () => disabled || !!position.current?.matches(":disabled");

    /** How a place in the window lies on the stage, in parts of it, and how many px a pixel takes. */
    const onStage = (x: number, y: number) => {
      const box = (stage.current as HTMLElement).getBoundingClientRect();
      return { x: (x - box.left) / box.width, y: (y - box.top) / box.height, width: box.width };
    };
    /** Puts the middle of the crop on a place in the window: the way without a drag. */
    const centreOn = (x: number, y: number) => {
      const last = cropper.read();
      if (!last || !view) return;
      const at = onStage(x, y);
      const crop = isFrame ? last.crop : view;
      cropper.cropTo({
        ...last.crop,
        x: crop.x + at.x * crop.width - last.crop.width / 2,
        y: crop.y + at.y * crop.height - last.crop.height / 2,
      });
    };

    // One finger or the mouse: moves the picture, the selection, or one of its handles.
    const grip = useRef<Grip | null>(null);
    const take = ({ clientX: x, clientY: y, target }: PointerEvent, moved = false) => {
      const last = cropper.read();
      const handle = (target as Element | null)?.closest?.("[data-handle]");
      grip.current = last && {
        x,
        y,
        crop: last.crop,
        handle: (handle?.getAttribute("data-handle") as BoxHandle | undefined) ?? null,
        moved,
      };
    };
    const follow = (event: PointerEvent) => {
      const last = cropper.read();
      if (pinch.current || !last || !view || isOff()) return;
      // The finger that is left of two goes on from where it is.
      if (!grip.current) take(event, true);
      const from = grip.current;
      if (!from) return;
      const [right, down] = [event.clientX - from.x, event.clientY - from.y];
      if (!from.moved && Math.hypot(right, down) < STILL) return;
      from.moved = true;
      const scale = onStage(0, 0).width / (isFrame ? from.crop.width : view.width);
      const [dx, dy] = [right / scale, down / scale];
      const { size, pose, limits } = last;
      // Under a frame it is the picture that follows the hand.
      const way = isFrame ? -1 : 1;
      cropper.change({
        crop: from.handle
          ? dragCrop(from.crop, from.handle, dx, dy, size, pose.rotation, limits)
          : fitCrop(
              { ...from.crop, x: from.crop.x + way * dx, y: from.crop.y + way * dy },
              size,
              pose.rotation,
              limits,
            ),
      });
    };
    const letGo = (event: PointerEvent, canceled: boolean) => {
      const from = grip.current;
      grip.current = null;
      if (!from) return;
      if (canceled && from.moved) cropper.change({ crop: from.crop });
      if (from.moved) cropper.commit();
      else if (!canceled && isFrame) centreOn(event.clientX, event.clientY);
    };
    /** The finger that `drag` follows, and no other. */
    const dragged = useRef(-1);
    const drag = usePointerDrag({
      disabled: disabled || !size,
      touch: "claim",
      onStart({ event }) {
        dragged.current = event.pointerId;
        if (isOff()) return;
        // The other of two fingers may have been down before it.
        take(event, pinch.current !== null);
        position.current?.focus({ preventScroll: true });
      },
      onMove: ({ event }) => follow(event),
      onEnd: ({ canceled, event }) => letGo(event, canceled),
    });

    // Two fingers, and the wheel with Ctrl, which a pinch on a trackpad sends too.
    const fingers = useRef(new Map<number, Place>());
    const pinch = useRef<{ crop: Box; apart: number; at: Place } | null>(null);
    const hand = () => {
      const [a, b] = [...fingers.current.values()] as [Place, Place];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.hypot(a.x - b.x, a.y - b.y) };
    };
    /** Where a press began: a handle that is dragged too far is let go outside of the box. */
    const startedOutside = useRef(false);
    const onFinger = (event: ReactPointerEvent) => {
      startedOutside.current = !(event.target as Element).closest("[data-slot=image-cropper-box]");
      if (event.pointerType !== "touch" || !isFrame || isOff()) return;
      if (event.isPrimary) fingers.current.clear();
      if (fingers.current.size > 1) return;
      fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const last = cropper.read();
      if (fingers.current.size < 2 || !last) return;
      const { x, y, apart } = hand();
      const at = onStage(x, y);
      pinch.current = {
        crop: last.crop,
        apart: Math.max(1, apart),
        at: { x: last.crop.x + at.x * last.crop.width, y: last.crop.y + at.y * last.crop.height },
      };
      if (grip.current) grip.current.moved = true;
    };
    const onFingerMove = (event: ReactPointerEvent) => {
      if (!fingers.current.has(event.pointerId)) return;
      fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const from = pinch.current;
      // Of two fingers the first was lifted.
      if (!from && event.pointerId !== dragged.current) follow(event.nativeEvent);
      const last = cropper.read();
      if (!from || !last || isOff()) return;
      const { size, pose, limits } = last;
      const { x, y, apart } = hand();
      const at = onStage(x, y);
      const zoom = (zoomOf(from.crop, size, pose.rotation) * apart) / from.apart;
      const { width, height } = zoomCrop(from.crop, zoom, size, pose.rotation, limits);
      const crop = { x: from.at.x - at.x * width, y: from.at.y - at.y * height, width, height };
      cropper.change({ crop: fitCrop(crop, size, pose.rotation, limits) });
    };
    const onFingerEnd = (event: ReactPointerEvent) => {
      if (!fingers.current.delete(event.pointerId)) return;
      if (pinch.current) {
        pinch.current = null;
        grip.current = null;
        cropper.commit();
      } else if (event.pointerId !== dragged.current) {
        letGo(event.nativeEvent, event.type === "pointercancel");
      }
    };

    /** By then the page may have passed another handler. */
    const commitZoom = useStableCallback(cropper.commit);
    const zoomed = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const zoomAt = (from: Box, zoom: number, x: number, y: number) => {
      const last = cropper.read();
      if (!last) return;
      const { size, pose, limits } = last;
      cropper.change({ crop: zoomCrop(from, zoom, size, pose.rotation, limits, onStage(x, y)) });
    };
    const onWheel = useStableCallback((event: WheelEvent) => {
      const last = cropper.read();
      if (!isFrame || !last || !(event.ctrlKey || event.metaKey) || isOff()) return;
      // At the limits too, or the browser would zoom the page from there on.
      event.preventDefault();
      const lines = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1;
      const factor = Math.exp(-Math.max(-25, Math.min(25, event.deltaY * lines)) / 100);
      const zoom = zoomOf(last.crop, last.size, last.pose.rotation) * factor;
      zoomAt(last.crop, zoom, event.clientX, event.clientY);
      clearTimeout(zoomed.current);
      zoomed.current = setTimeout(commitZoom, 200);
    });
    const gesture = useRef<Box | null>(null);
    const onGesture = useStableCallback((event: Event) => {
      const last = cropper.read();
      if (!isFrame || !last || isOff()) return;
      event.preventDefault();
      // On a phone the same pinch comes as two fingers.
      if (fingers.current.size > 0) return;
      const { scale, clientX, clientY } = event as SafariGesture;
      if (event.type === "gesturestart") gesture.current = last.crop;
      const from = gesture.current;
      if (event.type === "gesturechange" && from) {
        zoomAt(from, zoomOf(from, last.size, last.pose.rotation) * scale, clientX, clientY);
      }
      if (event.type === "gestureend") cropper.commit();
    });
    useEffect(() => {
      const element = area.current;
      if (!element) return;
      // By hand: React listens to the wheel passively, and could not keep the page from zooming.
      const listeners = [
        ["wheel", onWheel],
        ["gesturestart", onGesture],
        ["gesturechange", onGesture],
        ["gestureend", onGesture],
      ] as [string, EventListener][];
      for (const [type, listener] of listeners) {
        element.addEventListener(type, listener, { passive: false });
      }
      return () => {
        clearTimeout(zoomed.current);
        for (const [type, listener] of listeners) element.removeEventListener(type, listener);
      };
    }, [onWheel, onGesture]);

    const shapeOf = view ? view.width / view.height : 1;
    const window: CSSProperties =
      view && exact && !isFrame
        ? {
            left: percent((exact.x - view.x) / view.width),
            top: percent((exact.y - view.y) / view.height),
            width: percent(exact.width / view.width),
            height: percent(exact.height / view.height),
          }
        : { inset: 0 };
    const round = shape === "circle" ? "rounded-[50%]" : undefined;
    const showLines = cropper.grid === "always" || (cropper.grid === "moving" && cropper.moving);
    const note = cropper.tooSmall ? labels.tooSmall : cropper.limited ? labels.limit : undefined;
    const least = cropper.least;

    return usePart(
      "div",
      "image-cropper-area",
      cn(
        "relative isolate aspect-4/3 max-h-(--glowyx-image-cropper-max-height,70svh) w-full select-none overflow-clip rounded-(--glowyx-image-cropper-radius,var(--glowyx-radius-media,--theme(--radius-xl))) bg-muted",
        "forced-colors:border forced-colors:border-[CanvasText]",
        disabled && "cursor-(--glowyx-cursor-disabled,not-allowed) opacity-50",
        isFrame &&
          size &&
          !disabled &&
          "cursor-(--glowyx-cursor-drag,grab) data-dragging:cursor-grabbing",
      ),
      {
        ...props,
        children: (
          <>
            <div
              ref={stage}
              data-slot="image-cropper-stage"
              className="-translate-1/2 absolute top-1/2"
              // The size follows from the area's by CSS alone. So there is nothing to measure, and nothing
              // is in the wrong place in a dialog that still grows or a tab that was hidden.
              style={{
                left: "50%",
                width: isFrame
                  ? `min(88cqw, ${Number((88 * shapeOf).toFixed(4))}cqh)`
                  : `min(100cqw - 2rem, (100cqh - 2rem) * ${Number(shapeOf.toFixed(6))})`,
                aspectRatio: Number(shapeOf.toFixed(6)),
              }}
            >
              <img
                ref={imageRef}
                onLoad={image.onLoad}
                onError={image.onError}
                crossOrigin={cropper.crossOrigin}
                src={cropper.url || undefined}
                alt=""
                draggable={false}
                data-slot="image-cropper-image"
                className={cn("absolute max-w-none", !view && "invisible inset-0 size-full")}
                style={
                  size && seen && view
                    ? {
                        left: percent((seen.width / 2 - view.x) / view.width),
                        top: percent((seen.height / 2 - view.y) / view.height),
                        width: percent(size.width / view.width),
                        height: percent(size.height / view.height),
                        transform: `translate(-50%, -50%) rotate(${rotation}deg) scale(${flip.x ? -1 : 1}, ${flip.y ? -1 : 1})`,
                      }
                    : undefined
                }
              />
              {view && exact ? (
                <>
                  <div
                    aria-hidden="true"
                    data-slot="image-cropper-veil"
                    className={cn(
                      "pointer-events-none absolute inset-0",
                      // Over the whole area round a frame, and over no more than the picture round a selection.
                      !isFrame && "overflow-hidden",
                    )}
                  >
                    <div
                      data-slot="image-cropper-window"
                      className={cn(
                        "absolute forced-color-adjust-none [box-shadow:0_0_0_100vmax_rgb(0_0_0/0.58)]",
                        round,
                      )}
                      style={window}
                    />
                  </div>
                  <div
                    {...(isFrame ? undefined : drag)}
                    data-slot="image-cropper-box"
                    className={cn(
                      "absolute outline-ring outline-offset-3 has-[input:focus-visible]:outline-(length:--glowyx-ring-width,3px)",
                      round,
                      !isFrame && !disabled && "cursor-move",
                    )}
                    style={{ ...(isFrame ? undefined : drag.style), ...window }}
                  >
                    <Lines isShown={showLines} round={round} />
                    <span
                      aria-hidden="true"
                      data-slot="image-cropper-edge"
                      className={cn(
                        "pointer-events-none absolute inset-0 forced-color-adjust-none",
                        "[box-shadow:0_0_0_1.5px_white,0_0_0_2.5px_rgb(0_0_0/0.6)]",
                        round,
                      )}
                    />
                    {isFrame
                      ? null
                      : (Object.keys(handles) as BoxHandle[])
                          .filter((handle) => ratio === null || handle.length > 1)
                          .map((handle) => <Handle key={handle} handle={handle} />)}
                    <Ranges ref={position} />
                  </div>
                </>
              ) : null}
            </div>
            {status === "loading" ? (
              <div
                data-slot="image-cropper-loading"
                className="absolute inset-0 flex items-center justify-center text-muted-foreground"
              >
                <Spinner label={labels.loading} className="size-6" />
              </div>
            ) : null}
            {status === "error" ? (
              <div
                data-slot="image-cropper-error"
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-y-auto p-4 text-center text-foreground text-sm"
              >
                <ImageOffIcon
                  aria-hidden="true"
                  data-slot="image-cropper-error-icon"
                  className="size-6 shrink-0 text-muted-foreground"
                />
                <p data-slot="image-cropper-error-text" className="max-w-xs text-balance">
                  {labels.error}
                </p>
                {errorAction}
              </div>
            ) : null}
            {note && least ? (
              <p
                data-slot="image-cropper-note"
                className="pointer-events-none absolute inset-x-3 bottom-3 mx-auto w-fit rounded-md bg-black/80 px-2.5 py-1 text-center text-white text-xs forced-colors:border forced-colors:bg-[Canvas]"
              >
                {note(Math.round(least.width), Math.round(least.height))}
              </p>
            ) : null}
            {cropper.region}
          </>
        ),
      },
      ref,
      {
        role: "group",
        "aria-label": labels.area,
        "aria-busy": status === "loading" || undefined,
        ...(isFrame ? { onPointerDown: drag.onPointerDown, onMouseDown: drag.onMouseDown } : {}),
        onPointerDownCapture: onFinger,
        onPointerMove: onFingerMove,
        onPointerUp: onFingerEnd,
        onPointerCancel: onFingerEnd,
        onClick: (event: MouseEvent) => {
          if (isFrame || !startedOutside.current || !position.current || isOff()) return;
          centreOn(event.clientX, event.clientY);
          position.current.focus({ preventScroll: true });
        },
        style: { containerType: "size", ...(isFrame ? drag.style : undefined) },
      },
    );
  },
);

/** The lines at each third. */
function Lines({ isShown, round }: { isShown: boolean; round: string | undefined }) {
  const line = "absolute border-white/70 [box-shadow:0_0_1px_rgb(0_0_0/0.5)]";
  return (
    <span
      aria-hidden="true"
      data-slot="image-cropper-grid"
      data-shown={isShown ? "" : undefined}
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden forced-color-adjust-none",
        "opacity-0 transition-opacity duration-150 data-shown:opacity-100 motion-reduce:transition-none",
        round,
      )}
    >
      <span
        data-slot="image-cropper-line"
        className={cn(line, "inset-x-0 top-1/3 h-1/3 border-y")}
      />
      <span
        data-slot="image-cropper-line"
        className={cn(line, "inset-y-0 start-1/3 w-1/3 border-x")}
      />
    </span>
  );
}

/** A bright corner, or a short bar at the middle of a side, in a target of 24px, or 36px for a finger. */
function Handle({ handle }: { handle: BoxHandle }) {
  const { x, y, cursor } = handles[handle];
  const isCorner = handle.length > 1;
  // By inline styles: a picture's left stays left in every direction of reading.
  const mark: CSSProperties = isCorner
    ? {
        width: 14,
        height: 14,
        [x ? "right" : "left"]: "calc(50% - 3px)",
        [y ? "bottom" : "top"]: "calc(50% - 3px)",
        borderStyle: "solid",
        borderColor: "white",
        borderWidth: `${y ? 0 : 3}px ${x ? 3 : 0}px ${y ? 3 : 0}px ${x ? 0 : 3}px`,
      }
    : {
        width: x === 0.5 ? 16 : 3,
        height: x === 0.5 ? 3 : 16,
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        background: "white",
      };
  return (
    <span
      aria-hidden="true"
      data-slot="image-cropper-handle"
      data-handle={handle}
      className="-translate-1/2 absolute size-6 touch-none pointer-coarse:size-9"
      style={{ left: percent(x), top: percent(y), cursor }}
    >
      <span
        data-slot="image-cropper-mark"
        className="absolute forced-color-adjust-none [filter:drop-shadow(0_0_1px_rgb(0_0_0/0.8))]"
        style={mark}
      />
    </span>
  );
}

type Dimension = "x" | "y" | "width" | "height";

/**
 * The crop for a keyboard and a screen reader: a slider for each way it can go. They can't be seen; the
 * box around them shows the focus. Each takes all four arrow keys, so that somebody who sees the
 * picture needs only the first.
 */
const Ranges = forwardRef<HTMLInputElement, object>(function Ranges(_props, ref) {
  const cropper = useCropper();
  const { mode, size, exact, crop, ratio, rotation, labels, disabled, least } = cropper;
  const held = useRef(false);
  if (!size || !exact || !crop) return null;

  const seen = turnedSize(size.width, size.height, rotation);
  const move = (dx: number, dy: number) => {
    const last = cropper.read();
    if (!last) return;
    const next = { ...last.crop, x: last.crop.x + dx, y: last.crop.y + dy };
    cropper.change({ crop: fitCrop(next, last.size, last.pose.rotation, last.limits) });
  };
  const grow = (dx: number, dy: number) => {
    const last = cropper.read();
    if (!last) return;
    const { crop, size, pose, limits } = last;
    let next = dragCrop(crop, "se", dx, dy, size, pose.rotation, limits);
    // No room on that side: then the other corner gives way.
    if (sameBox(next, crop)) next = dragCrop(crop, "nw", -dx, -dy, size, pose.rotation, limits);
    cropper.change({ crop: next });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>, isSize: boolean) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    held.current = true;
    const way = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];
    if (!way) return;
    event.preventDefault();
    // A hundredth of the picture: a photo has too many pixels to go through them one by one.
    const step = Math.max(1, Math.round(Math.min(seen.width, seen.height) / 100));
    const [dx, dy] = way.map((part) => part * step * (event.shiftKey ? 10 : 1)) as [number, number];
    if (!isSize) move(dx, dy);
    // With a ratio both sides grow together, whichever arrow it was.
    else if (ratio !== null) grow(dx + dy, (dx + dy) / ratio);
    else grow(dx, dy);
  };
  const letGo = () => {
    held.current = false;
    cropper.commit();
  };
  // Home, End, and what a screen reader changes by itself.
  const onChange = (event: ChangeEvent<HTMLInputElement>, dimension: Dimension) => {
    const by = event.currentTarget.valueAsNumber - crop[dimension];
    if (dimension === "x") move(by, 0);
    else if (dimension === "y") move(0, by);
    else if (dimension === "width") grow(by, ratio === null ? 0 : by / ratio);
    else grow(0, by);
    if (!held.current) cropper.commit();
  };

  const range = (dimension: Dimension, name: string, value: string, min: number, max: number) => {
    const isSize = dimension === "width" || dimension === "height";
    return (
      <input
        key={dimension}
        ref={dimension === "x" ? ref : undefined}
        type="range"
        data-slot="image-cropper-range"
        data-dimension={dimension}
        aria-label={name}
        aria-valuetext={value}
        min={Math.round(min)}
        max={Math.max(Math.round(min), Math.round(max))}
        value={crop[dimension]}
        disabled={disabled}
        onChange={(event) => onChange(event, dimension)}
        onKeyDown={(event) => onKeyDown(event, isSize)}
        onKeyUp={letGo}
        onBlur={letGo}
        className="pointer-events-none absolute inset-0 m-0 size-full cursor-[inherit] appearance-none opacity-0"
      />
    );
  };
  const { x, y, width, height } = crop;
  return (
    <>
      {range("x", labels.horizontal, labels.horizontalValue(x), 0, seen.width - width)}
      {range("y", labels.vertical, labels.verticalValue(y), 0, seen.height - height)}
      {mode === "selection"
        ? range("width", labels.width, labels.sizeValue(width), least?.width ?? 1, seen.width)
        : null}
      {mode === "selection" && ratio === null
        ? range("height", labels.height, labels.sizeValue(height), least?.height ?? 1, seen.height)
        : null}
    </>
  );
});

const rowClasses = "flex w-full min-w-0 items-center gap-2";

export type ImageCropperZoomProps = Omit<PartProps<"div">, "children">;

/** How close the crop is: a slider between two buttons. On a selection it makes the box smaller. */
export const ImageCropperZoom = forwardRef<HTMLElement, ImageCropperZoomProps>(
  function ImageCropperZoom(props, ref) {
    const cropper = useCropper();
    const { zoom, maxZoom, labels, disabled, size } = cropper;
    const isOff = disabled || !size || maxZoom < 1.01;
    const show = (next: number) => {
      const last = cropper.read();
      if (!last) return;
      const { crop, size, pose, limits } = last;
      cropper.change({ crop: zoomCrop(crop, next, size, pose.rotation, limits) });
    };
    const step = (factor: number) => cropper.zoomTo(zoom * factor);
    return usePart(
      "div",
      "image-cropper-zoom",
      rowClasses,
      {
        ...props,
        children: (
          <>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={labels.zoomOut}
              disabled={isOff || zoom < 1.005}
              // Keeps the focus at either end of the zoom. Off altogether, a dialog mustn't begin on it.
              focusableWhenDisabled={!isOff}
              onClick={() => step(1 / 1.25)}
            >
              <ZoomOutIcon />
            </Button>
            <Slider
              aria-label={labels.zoom}
              min={1}
              max={isOff ? 2 : maxZoom}
              step={0.01}
              largeStep={0.25}
              format={{ style: "percent" }}
              value={isOff ? 1 : zoom}
              disabled={isOff}
              onValueChange={show}
              onValueCommitted={cropper.commit}
              className="min-w-0 flex-1"
            />
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={labels.zoomIn}
              disabled={isOff || zoom > maxZoom - 0.005}
              focusableWhenDisabled={!isOff}
              onClick={() => step(1.25)}
            >
              <ZoomInIcon />
            </Button>
          </>
        ),
      },
      ref,
    );
  },
);

/** One degree short of where the next quarter turn begins, so that every angle has one place on the slider. */
const FINE = 44;

export type ImageCropperRotationProps = Omit<PartProps<"div">, "children">;

/** Two buttons for a quarter turn, and between them a slider that makes a crooked horizon level. */
export const ImageCropperRotation = forwardRef<HTMLElement, ImageCropperRotationProps>(
  function ImageCropperRotation(props, ref) {
    const cropper = useCropper();
    const { rotation, labels, disabled, size } = cropper;
    const isOff = disabled || !size;
    const quarter = Math.round(rotation / 90) * 90;
    const fine = Math.max(-FINE, Math.min(FINE, rotation - quarter));
    const turn = (label: string, by: number, icon: ReactNode) => (
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={label}
        disabled={isOff}
        onClick={() => cropper.rotateTo(rotation + by)}
      >
        {icon}
      </Button>
    );
    return usePart(
      "div",
      "image-cropper-rotation",
      rowClasses,
      {
        ...props,
        children: (
          <>
            {turn(labels.turnLeft, -90, <RotateCcwIcon />)}
            <div data-slot="image-cropper-angle" className="relative isolate min-w-0 flex-1">
              <span
                aria-hidden="true"
                data-slot="image-cropper-level"
                className="-translate-1/2 -z-10 absolute top-1/2 h-4 w-0.5 rounded-full bg-input forced-colors:bg-[CanvasText]"
                style={{ left: "50%" }}
              />
              <Slider
                aria-label={labels.angle}
                min={-FINE}
                max={FINE}
                step={0.5}
                largeStep={5}
                format={{ style: "unit", unit: "degree", unitDisplay: "long" }}
                value={fine}
                disabled={isOff}
                onValueChange={(next: number) => cropper.turnTo(quarter + next)}
                onValueCommitted={cropper.commit}
                // Level is in the middle, so a bar from one end would say nothing.
                className="[&_[data-slot=slider-range]]:invisible"
              />
            </div>
            {turn(labels.turnRight, 90, <RotateCwIcon />)}
          </>
        ),
      },
      ref,
    );
  },
);

export interface ImageCropperRatio {
  /** What the button says. */
  label: string;
  /** Width divided by height, or `null` for any. */
  ratio: number | null;
}

export interface ImageCropperRatiosOwnProps {
  /** The shapes to choose from. Default Free, for a selection, then 1:1, 4:3 and 16:9. */
  ratios?: readonly ImageCropperRatio[] | undefined;
}

export type ImageCropperRatiosProps = ImageCropperRatiosOwnProps &
  Omit<PartProps<"div">, "children">;

const usual: readonly ImageCropperRatio[] = [
  { label: "1:1", ratio: 1 },
  { label: "4:3", ratio: 4 / 3 },
  { label: "16:9", ratio: 16 / 9 },
];

/** Buttons for the shape of the crop. */
export const ImageCropperRatios = forwardRef<HTMLElement, ImageCropperRatiosProps>(
  function ImageCropperRatios({ ratios, ...props }, ref) {
    const cropper = useCropper();
    const { mode, labels, disabled, size } = cropper;
    const free = mode === "selection" ? [{ label: labels.free, ratio: null }] : [];
    const shown = ratios ?? [...free, ...usual];
    const same = ({ ratio }: ImageCropperRatio) =>
      ratio === cropper.ratio || Math.abs((ratio ?? 0) - (cropper.ratio ?? 0)) < 0.001;
    const pressed = shown.find(same);
    return usePart(
      "div",
      "image-cropper-ratios",
      "min-w-0",
      {
        ...props,
        children: (
          <ToggleGroup
            aria-label={labels.ratios}
            size="sm"
            variant="outline"
            disabled={disabled || !size}
            value={pressed ? [pressed.label] : []}
            // One of them always counts, so pressing it again changes nothing.
            onValueChange={([label]) => {
              const next = shown.find((option) => option.label === label);
              if (next) cropper.shapeTo(next.ratio);
            }}
          >
            {shown.map(({ label }) => (
              <Toggle key={label} value={label}>
                {label}
              </Toggle>
            ))}
          </ToggleGroup>
        ),
      },
      ref,
    );
  },
);
