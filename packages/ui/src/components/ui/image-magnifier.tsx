"use client";

import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { cn } from "cn";
import { ZoomInIcon } from "lucide-react";
import {
  type CSSProperties,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import type { ImageStatus } from "../../hooks/use-image-status.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { Image, type ImageProps } from "./image.js";

export interface ImageMagnifierOwnProps {
  /** The address of a larger file of the same picture. It is loaded when somebody first looks closer. */
  largeSrc?: string | undefined;
  /** How many times larger. Default `2.5`. */
  zoom?: number | undefined;
  /**
   * Whether the button is on, which magnifies for a finger and for keys. A mouse needs no button, and
   * doesn't change this.
   */
  active?: boolean | undefined;
  /** Default `false`. */
  defaultActive?: boolean | undefined;
  onActiveChange?: ((active: boolean) => void) | undefined;
  /**
   * `"lens"`: a round glass over the picture. `"inside"`: the detail fills the picture's own box.
   * `"beside"`: a panel next to it, or the same as `"inside"` where there is no room. Default `"lens"`.
   */
  view?: "lens" | "inside" | "beside" | undefined;
  /** 96, 144 or 208px wide, which grow with the text. Default `"md"`. */
  lensSize?: "sm" | "md" | "lg" | undefined;
  /** Where the panel of `"beside"` stands. Default `"end"`. */
  side?: "start" | "end" | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** The name of the button. Default `"Magnify"`. */
  label?: string | undefined;
  /** Said with the button while it is on. Default `"Move with the arrow keys. Escape ends it."` */
  hintLabel?: string | undefined;
  /**
   * What to magnify in place of a picture. It is drawn twice, so it must not move, take presses or
   * have an `id`.
   */
  children?: ReactNode | undefined;
  /** Classes for the box around it all, such as its width. */
  className?: string | undefined;
  /** Styles for the box around it all. */
  style?: CSSProperties | undefined;
}

type PictureProps = Omit<ImageProps, keyof ImageMagnifierOwnProps | "alt">;

/** What isn't named above goes to the Image. The ref is the box around it all. */
export type ImageMagnifierProps = ImageMagnifierOwnProps &
  PictureProps &
  (
    | {
        /** What the picture shows, in words. */
        alt: string;
      }
    | { alt?: undefined; children: ReactNode }
  );

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnAboutSoftness(src: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(
    `Glowyx UI: the ImageMagnifier's picture "${src.slice(0, 80)}" has no more pixels than its box, so it looks soft when it is magnified. Give it a larger file as largeSrc.`,
  );
}

/** Where the middle of what is looked at is: written past React, as it changes with every move. */
const X = "var(--glowyx-image-magnifier-x, 50%)";
const Y = "var(--glowyx-image-magnifier-y, 50%)";

const radii = { sm: "3rem", md: "4.5rem", lg: "6.5rem" } as const;

const corners = {
  rounded: "rounded-(--glowyx-image-radius,var(--glowyx-radius-media,--theme(--radius-xl)))",
  square: "rounded-none",
  circle: "rounded-full",
} as const;

/** How long, in ms, and how still a mouse has to be, in px, before it is more than passing by. */
const REST = 80;
const STILL = 24;

/** The least room for the panel, its distance from the picture and from the window's edge, in px. */
const LEAST = 256;
const GAP = 16;
const EDGE = 8;

const hold = (value: number, least: number, most: number) => Math.min(most, Math.max(least, value));

/** The panel's width, with the picture's own size. `null` where there is no room for it. */
interface Room {
  width: number;
  height: number;
  panel: number | null;
}

/**
 * Shows the detail under the pointer larger. A mouse only has to rest on the picture; a button in its
 * corner does the same for a finger and for the arrow keys.
 */
export const ImageMagnifier = forwardRef<HTMLElement, ImageMagnifierProps>(function ImageMagnifier(
  {
    largeSrc,
    zoom: zoomProp = 2.5,
    active: activeProp,
    defaultActive = false,
    onActiveChange,
    view: viewProp = "lens",
    lensSize = "md",
    side = "end",
    disabled = false,
    label = "Magnify",
    hintLabel = "Move with the arrow keys. Escape ends it.",
    children,
    className,
    style,
    alt = "",
    ...picture
  },
  forwardedRef,
) {
  const { src, shape = "rounded", width, onStatusChange } = picture;
  const zoom = zoomProp >= 1 && Number.isFinite(zoomProp) ? zoomProp : 1;
  const root = useRef<HTMLElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  const ref = useMergedRefs<HTMLElement>(forwardedRef, root);
  const hintId = useId();

  const [active, setActive] = useControllableState({
    value: activeProp,
    defaultValue: defaultActive,
    onValueChange: onActiveChange,
    name: "active",
  });
  const [isOver, setIsOver] = useState(false);
  const [status, setStatus] = useState<ImageStatus>("loading");
  const isBroken = children === undefined && (!src || status === "error");
  const isShown = (active || isOver) && !disabled && !isBroken;
  // Once drawn it stays, or the large file might be asked for again. That of another picture, as in a
  // shop's row of them, waits until somebody looks closer at that one.
  const [used, setUsed] = useState(isShown ? { largeSrc } : null);
  if (isShown && (!used || used.largeSrc !== largeSrc)) setUsed({ largeSrc });
  const isUsed = !!used;
  const isLargeUsed = isUsed && used.largeSrc === largeSrc;

  const at = useRef({ x: 0.5, y: 0.5 });
  const place = (x: number, y: number) => {
    at.current = { x: hold(x, 0, 1), y: hold(y, 0, 1) };
    const { style } = root.current ?? {};
    style?.setProperty("--glowyx-image-magnifier-x", `${(at.current.x * 100).toFixed(2)}%`);
    style?.setProperty("--glowyx-image-magnifier-y", `${(at.current.y * 100).toFixed(2)}%`);
  };
  const placeAt = ({ clientX, clientY }: { clientX: number; clientY: number }) => {
    const box = root.current?.getBoundingClientRect();
    if (box && box.width > 0 && box.height > 0) {
      place((clientX - box.left) / box.width, (clientY - box.top) / box.height);
    }
    return box;
  };

  // A mouse or a pen.
  const last = useRef({ clientX: 0, clientY: 0 });
  const resting = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const waitForRest = () => {
    const from = last.current;
    resting.current = setTimeout(() => {
      const { clientX, clientY } = last.current;
      if (Math.hypot(clientX - from.clientX, clientY - from.clientY) < STILL) {
        resting.current = undefined;
        setIsOver(true);
      } else waitForRest();
    }, REST);
  };
  const leave = useStableCallback(() => {
    clearTimeout(resting.current);
    resting.current = undefined;
    setIsOver(false);
  });
  useEffect(() => () => clearTimeout(resting.current), []);
  const isOnButton = (event: PointerEvent) =>
    !!(event.target as Element).closest("[data-slot=image-magnifier-button]");

  const dismiss = useStableCallback(() => {
    leave();
    if (active) setActive(false);
  });
  useEffect(() => {
    const page = root.current?.ownerDocument;
    const view = page?.defaultView;
    if (!isOver || !page || !view) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing) return;
      event.preventDefault();
      // It takes the lens away, not the dialog around it.
      event.stopPropagation();
      dismiss();
    };
    page.addEventListener("keydown", onKey, true);
    page.addEventListener("scroll", leave, true);
    view.addEventListener("blur", leave);
    return () => {
      page.removeEventListener("keydown", onKey, true);
      page.removeEventListener("scroll", leave, true);
      view.removeEventListener("blur", leave);
    };
  }, [isOver, dismiss, leave]);

  // A finger, once the button is on.
  const finger = useRef<number | null>(null);
  const follow = (event: PointerEvent) => {
    const box = placeAt(event);
    const glass = lens.current;
    if (!box || !glass) return;
    // Above the hand, but not out of the window.
    const radius = glass.offsetWidth / 2;
    const middle = hold(at.current.y * box.height, radius, Math.max(radius, box.height - radius));
    const lift = hold(radius + 40, 0, Math.max(0, box.top + middle - radius - 4));
    glass.parentElement?.style.setProperty("translate", `0 ${-Math.round(lift)}px`);
  };
  const letGo = (event: PointerEvent) => {
    if (finger.current !== event.pointerId) return;
    finger.current = null;
    lens.current?.parentElement?.style.removeProperty("translate");
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!active || disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
      return;
    }
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      event.key
    ];
    if (!way) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.02 : 0.1;
    place(at.current.x + (way[0] ?? 0) * step, at.current.y + (way[1] ?? 0) * step);
  };

  const [room, setRoom] = useState<Room | null>(null);
  const wantsRoom = isShown && viewProp === "beside";
  useIsomorphicLayoutEffect(() => {
    const element = root.current;
    const view = element?.ownerDocument.defaultView;
    if (!wantsRoom || !element || !view) return;
    const measure = () => {
      const box = element.getBoundingClientRect();
      const isRtl = view.getComputedStyle(element).direction === "rtl";
      const beside =
        (side === "end") === isRtl
          ? box.left
          : element.ownerDocument.documentElement.clientWidth - box.right;
      const free = beside - GAP - EDGE;
      const { width, height } = box;
      setRoom({ width, height, panel: free >= LEAST ? Math.min(width, free) : null });
    };
    measure();
    view.addEventListener("resize", measure);
    return () => view.removeEventListener("resize", measure);
  }, [wantsRoom, side]);
  const view = viewProp === "beside" && room?.panel === null ? "inside" : viewProp;

  const [failed, setFailed] = useState<string>();
  const large = isLargeUsed && failed !== largeSrc ? largeSrc : undefined;
  const [isLargeThere, setIsLargeThere] = useState(false);
  const isReady = isLargeUsed && (large ? isLargeThere : status === "loaded");
  useEffect(() => {
    const element = root.current;
    const images = element?.querySelectorAll<HTMLImageElement>(
      "[data-slot=image-magnifier-copy] img",
    );
    const image = images?.[images.length - 1];
    if (!isReady || !element || !image || /[./+]svg\b/i.test(image.src)) return;
    if (image.naturalWidth > 0 && image.naturalWidth <= element.clientWidth) {
      warnAboutSoftness(image.src);
    }
  }, [isReady]);

  const copyClasses = "absolute inset-0 size-full max-w-none rounded-none";
  const { srcSet, sizes, fit, focalPoint, fallbackSrc, darkSrc, crossOrigin, height, render } =
    picture;
  const same = { alt: "", fit, focalPoint, darkSrc, crossOrigin, width, height, render };
  const copy = (
    <span
      data-slot="image-magnifier-copy"
      className="absolute inset-0 block"
      // It grows from the place under the pointer, which so stays where it is.
      style={{ transform: `scale(${zoom})`, transformOrigin: `${X} ${Y}` }}
    >
      {children ?? (
        <>
          <Image
            {...same}
            src={src}
            srcSet={srcSet}
            sizes={sizes}
            fallbackSrc={fallbackSrc}
            loading="eager"
            placeholder="none"
            className={copyClasses}
          />
          {large ? (
            // Over the small one, which so stays until this one is there.
            <Image
              key={large}
              {...same}
              src={large}
              loading="eager"
              placeholder="none"
              className={copyClasses}
              onStatusChange={(next) => {
                setIsLargeThere(next === "loaded");
                if (next === "error") setFailed(large);
              }}
            />
          ) : null}
        </>
      )}
    </span>
  );

  const radius = radii[lensSize];
  /** The lens stays within the picture, so that its edges can be looked at and no page gets wider. */
  const within = (place: string) => `clamp(${radius}, ${place}, max(${radius}, 100% - ${radius}))`;
  const shown = {
    "aria-hidden": true,
    "data-shown": isShown && !(viewProp === "beside" && !room) ? "" : undefined,
  } as const;

  return usePart(
    "div",
    "image-magnifier",
    cn(
      "relative isolate block w-full min-w-0",
      !disabled && !isBroken && "cursor-crosshair",
      // The finger moves the lens now, and not the page.
      active && !disabled && "touch-none select-none [-webkit-touch-callout:none]",
    ),
    {
      className,
      style,
      children: (
        <>
          {children ?? (
            <Image
              {...picture}
              alt={alt}
              className="h-full w-full max-w-none"
              onStatusChange={(next) => {
                setStatus(next);
                onStatusChange?.(next);
              }}
            />
          )}
          {isUsed && view === "lens" ? (
            <span
              {...shown}
              data-slot="image-magnifier-lens"
              className={cn(layerClasses, "inset-0")}
              style={{ transformOrigin: `${X} ${Y}` }}
            >
              <span
                data-slot="image-magnifier-glass"
                className="absolute inset-0 block overflow-hidden bg-background"
                style={{ clipPath: `circle(${radius} at ${within(X)} ${within(Y)})` }}
              >
                {copy}
              </span>
              <span
                ref={lens}
                data-slot="image-magnifier-rim"
                className={cn(
                  popupClasses.shadow,
                  "-translate-1/2 absolute block rounded-full border border-black/30 inset-ring-2 inset-ring-white/70 forced-colors:border-2 forced-colors:border-[CanvasText]",
                )}
                style={{
                  left: within(X),
                  top: within(Y),
                  width: `calc(${radius} * 2)`,
                  height: `calc(${radius} * 2)`,
                }}
              />
            </span>
          ) : null}
          {isUsed && view === "inside" ? (
            <span
              {...shown}
              data-slot="image-magnifier-inside"
              className={cn(layerClasses, "inset-0 overflow-hidden bg-background", corners[shape])}
            >
              {copy}
            </span>
          ) : null}
          {isUsed && view === "beside" ? (
            <>
              <span
                {...shown}
                data-slot="image-magnifier-area"
                className={cn(
                  layerClasses,
                  "border border-white bg-white/25 [box-shadow:0_0_0_1px_rgb(0_0_0/0.45)] forced-colors:border-2 forced-colors:border-[Highlight] forced-colors:bg-transparent",
                )}
                style={{
                  left: `calc(${X} * ${1 - 1 / zoom})`,
                  top: `calc(${Y} * ${1 - 1 / zoom})`,
                  width: `${100 / zoom}%`,
                  height: `${100 / zoom}%`,
                }}
              />
              <span
                {...shown}
                data-slot="image-magnifier-panel"
                className={cn(
                  layerClasses,
                  popupClasses.shadow,
                  "top-0 z-10 overflow-hidden rounded-(--glowyx-image-magnifier-radius,--theme(--radius-xl)) border border-border bg-popover",
                  side === "end" ? "start-full ms-4" : "end-full me-4",
                )}
                style={
                  room?.panel
                    ? { width: room.panel, height: (room.height * room.panel) / room.width }
                    : { width: 0, height: 0 }
                }
              >
                {room?.panel ? (
                  // As large as the picture itself, so that children wrap as they do there.
                  <span
                    data-slot="image-magnifier-sheet"
                    className="absolute block origin-top-left"
                    style={{
                      left: 0,
                      top: 0,
                      width: room.width,
                      height: room.height,
                      transform: `scale(${room.panel / room.width})`,
                    }}
                  >
                    {copy}
                  </span>
                ) : null}
              </span>
            </>
          ) : null}
          {isBroken ? null : (
            <BaseToggle
              data-slot="image-magnifier-button"
              aria-label={label}
              aria-describedby={active ? hintId : undefined}
              disabled={disabled}
              pressed={active && !disabled}
              onPressedChange={(next) => {
                if (next) place(0.5, 0.5);
                setActive(next);
              }}
              className={buttonClasses}
            >
              <ZoomInIcon aria-hidden="true" />
            </BaseToggle>
          )}
          {active ? (
            <span id={hintId} data-slot="image-magnifier-hint" className="sr-only">
              {hintLabel}
            </span>
          ) : null}
        </>
      ),
    },
    ref,
    {
      "data-view": view,
      "data-active": active && !disabled ? "" : undefined,
      "data-disabled": disabled ? "" : undefined,
      style: width ? { maxWidth: `${Number(width)}px` } : undefined,
      onKeyDown,
      onPointerMove: (event: PointerEvent) => {
        if (disabled || isBroken) return;
        if (event.pointerType === "touch") {
          if (finger.current === event.pointerId) follow(event);
          return;
        }
        if (isOnButton(event)) {
          leave();
          return;
        }
        last.current = { clientX: event.clientX, clientY: event.clientY };
        placeAt(event);
        if (!isOver && resting.current === undefined) waitForRest();
      },
      onPointerLeave: (event: PointerEvent) => {
        if (event.pointerType !== "touch") leave();
      },
      onPointerDown: (event: PointerEvent) => {
        if (event.pointerType !== "touch" || !active || disabled || isOnButton(event)) return;
        finger.current = event.pointerId;
        follow(event);
      },
      onPointerUp: letGo,
      onPointerCancel: letGo,
      onContextMenu: (event: MouseEvent) => {
        // The menu of a long press on a picture, which would end the drag.
        if (finger.current !== null) event.preventDefault();
      },
    },
  );
});

const layerClasses =
  "pointer-events-none invisible absolute block scale-95 opacity-0 transition-[opacity,scale,visibility] duration-150 data-shown:visible data-shown:scale-100 data-shown:opacity-100 motion-reduce:scale-100 motion-reduce:transition-none print:hidden";

const buttonClasses = cn(
  "absolute end-2 bottom-2 z-10 inline-flex size-8 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-full bg-black/65 text-white inset-ring inset-ring-white/20 print:hidden",
  "transition-colors duration-150 hover:bg-black/80 motion-reduce:transition-none",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
  "data-pressed:bg-white data-pressed:text-black data-pressed:inset-ring-black/20 data-pressed:hover:bg-white/90",
  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-60 disabled:hover:bg-black/65",
  "forced-colors:border forced-colors:border-[ButtonText] forced-colors:data-pressed:bg-[Highlight]! forced-colors:data-pressed:text-[HighlightText] forced-colors:data-pressed:forced-color-adjust-none forced-colors:disabled:border-[GrayText] forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100",
  "[&_svg]:size-4",
);
