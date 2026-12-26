"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  cloneElement,
  forwardRef,
  isValidElement,
  type ReactElement,
  type ReactNode,
  type Ref,
  useEffect,
  useRef,
  useState,
} from "react";
import { type ImageStatus, useImageStatus } from "../../hooks/use-image-status.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { unwrapElement } from "../../lib/unwrap-element.js";
import { ImagePlaceholder } from "./image-placeholder.js";

type ImgProps = ComponentPropsWithoutRef<"img">;

export interface ImageOwnProps {
  /** The address of the picture. Without one the fallback shows, and nothing is asked for. */
  src?: string | null | undefined;
  /** What the picture shows, in words. `""` for decoration, which a screen reader then passes over. */
  alt: string;
  /**
   * Width divided by height, or a name for it: 1, 16 / 9, 3 / 4 and 21 / 9. Wins over `width` and
   * `height`. Default what those two give, and 1 for a circle.
   */
  ratio?: number | "square" | "video" | "portrait" | "wide" | undefined;
  /** Whether the picture fills its box and is cut to it, or is shown whole. Default `"cover"`. */
  fit?: "cover" | "contain" | undefined;
  /**
   * What must stay in sight when the picture is cut, as fractions of its width and height from the
   * upper left. Default the middle, `{ x: 0.5, y: 0.5 }`.
   */
  focalPoint?: { x: number; y: number } | undefined;
  /** The corners. Default `"rounded"`. */
  shape?: "rounded" | "square" | "circle" | undefined;
  /**
   * What the box shows until the picture is there: a grey surface, one with a light running over it, a
   * colour such as the picture's main one, a tiny version of the picture that is drawn blurred, or
   * nothing. Default `"surface"`.
   */
  placeholder?: "surface" | "shimmer" | "none" | { color: string } | { src: string } | undefined;
  /** What stands in the box when no picture could be loaded. Default an ImagePlaceholder. */
  fallback?: ReactNode | undefined;
  /** The address of another picture, tried once when `src` can't be loaded. */
  fallbackSrc?: string | undefined;
  /** The address of the picture for dark mode. */
  darkSrc?: string | undefined;
  /**
   * `"line"` draws a thin line over the edge, so that a white picture ends somewhere on a white page.
   * `"glow"` lays a soft light under the box. Default `"none"`.
   */
  frame?: "none" | "line" | "glow" | undefined;
  /** Called with every new status, but not with the first one. */
  onStatusChange?: ((status: ImageStatus) => void) | undefined;
  /** Classes for the box, such as its width or its height. */
  className?: string | undefined;
  /** Styles for the box. */
  style?: CSSProperties | undefined;
  /** Classes for the img. */
  imageClassName?: string | undefined;
  /** Draws the img with another component, such as a framework's own. */
  render?:
    | ReactElement
    | ((props: ImgProps & { ref?: Ref<HTMLImageElement> }) => ReactElement)
    | undefined;
}

/** What isn't named above goes to the img, the ref too. */
export type ImageProps = ImageOwnProps & Omit<ImgProps, keyof ImageOwnProps>;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warnAboutJump(src: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(
    `Glowyx UI: the Image "${src.slice(0, 80)}" has no room until it is loaded, so the page jumps then. Give it a ratio, its width and height, or a class with a height.`,
  );
}

const ratios = { square: 1, video: 16 / 9, portrait: 3 / 4, wide: 21 / 9 } as const;

const shapeClasses = {
  rounded: "rounded-(--glowyx-image-radius,var(--glowyx-radius-media,--theme(--radius-xl)))",
  square: "rounded-none",
  circle: "rounded-full",
} as const;

const frameClasses = {
  none: "",
  // Over the picture, which would cover an inset shadow of the box itself.
  line: "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border after:border-foreground/15 forced-colors:after:border-[CanvasText]",
  glow: "shadow-[0_0.75rem_2.5rem_-0.75rem_color-mix(in_oklab,var(--glow-1,--theme(--color-primary))_calc(45%_+_30%_*_var(--glow-dark,0)),transparent)]",
} as const;

/**
 * Which of two pictures shows follows the class that turns the tokens dark, wherever it stands, also on
 * the host of a shadow root. No `dark:`, which in an app may follow something else.
 */
const modeClasses = {
  light: "[.dark_&,:host(.dark)_&]:hidden",
  dark: "[&:not(.dark_*,:host(.dark)_*)]:hidden",
} as const;

const shimmerCss =
  "@keyframes glowyx-image-shimmer{to{translate:100% 0}}[data-glowyx-image-shimmer]{translate:-100% 0}[data-glowyx-image-shimmer]:dir(rtl){animation-direction:reverse}@media (prefers-reduced-motion:no-preference){[data-glowyx-image-shimmer]{animation:glowyx-image-shimmer 1.6s ease-in-out infinite}}";

/** What lies behind the picture until it is there. */
function Waiting({
  placeholder,
  leaving,
  className,
}: {
  placeholder: Exclude<NonNullable<ImageOwnProps["placeholder"]>, "none">;
  /** Whether the picture is fading in over it. */
  leaving: boolean;
  className: string | undefined;
}) {
  const own = typeof placeholder === "object";
  return (
    <span
      aria-hidden="true"
      data-slot="image-waiting"
      className={cn(
        "absolute inset-0 block overflow-hidden rounded-[inherit]",
        !own && "bg-muted forced-colors:border",
        // It goes all at once when the fade is over: it may not shine through a clear picture, nor may
        // the two be half there together.
        leaving &&
          "opacity-0 transition-opacity delay-200 duration-0 motion-reduce:transition-none",
        className,
      )}
      style={own && "color" in placeholder ? { backgroundColor: placeholder.color } : undefined}
    >
      {own && "src" in placeholder && (
        <span
          data-slot="image-preview"
          // Larger than the box, whose edge would otherwise show through the blur.
          className="absolute -inset-8 block bg-center bg-cover bg-no-repeat blur-xl"
          style={{ backgroundImage: `url(${JSON.stringify(placeholder.src)})` }}
        />
      )}
      {placeholder === "shimmer" && !leaving && (
        <>
          <span
            data-slot="image-shimmer"
            data-glowyx-image-shimmer=""
            className="absolute inset-0 block bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,--theme(--color-background)_calc(70%_-_60%_*_var(--glow-dark,0)),--theme(--color-foreground/12%)),transparent)] motion-reduce:hidden forced-colors:hidden"
          />
          {/* Spread, because @types/react 18 lacks href and precedence on style; React 19 hoists it. */}
          <style {...{ href: "glowyx-image-shimmer", precedence: "default" }}>{shimmerCss}</style>
        </>
      )}
    </span>
  );
}

interface PictureProps
  extends Pick<ImageOwnProps, "placeholder" | "fallback" | "fallbackSrc" | "render"> {
  src: string | undefined;
  alt: string;
  mode: keyof typeof modeClasses | undefined;
  /** Whether the box has a size of its own while it is empty. */
  hasRoom: boolean;
  imageClassName: string;
  imgProps: Omit<ImgProps, "src" | "alt" | "className">;
  imageRef: Ref<HTMLImageElement> | undefined;
  onStatusChange: (status: ImageStatus) => void;
}

/** One picture with what stands before it and in its place. An Image for two modes has two. */
function Picture({
  src,
  alt,
  mode,
  placeholder = "surface",
  fallback,
  fallbackSrc,
  hasRoom,
  imageClassName,
  imgProps,
  imageRef,
  render,
  onStatusChange,
}: PictureProps) {
  const [tried, setTried] = useState({ src, failed: !src });
  // While rendering, not in an effect: a new address starts anew before anything of it is drawn.
  if (tried.src !== src) setTried({ src, failed: !src });
  const address = tried.failed ? fallbackSrc || undefined : src;
  const { status, ref, onLoad, onError } = useImageStatus(address, { onStatusChange });
  // Once: from here on it has failed, whatever comes of the other address.
  if (status === "error" && !tried.failed && fallbackSrc) setTried({ src, failed: true });

  const element = useRef<HTMLImageElement>(null);
  const mergedRef = useMergedRefs<HTMLImageElement>(element, ref, imageRef);

  /** The img on which a picture was seen last. The browser keeps that one until the next is there. */
  const shownOn = useRef<HTMLImageElement | null>(null);
  const [way, setWay] = useState<"plain" | "fade" | "keep">("plain");
  // The server sends a picture that can be seen, and nothing hides it before a script has looked.
  useIsomorphicLayoutEffect(() => {
    const image = element.current;
    if (status === "loaded") shownOn.current = image;
    else if (status !== "loading" || !image) shownOn.current = null;
    else if (shownOn.current === image && !tried.failed) setWay("keep");
    // Part of it may be painted already, and taking that away would be worse than no fade.
    else setWay(image.complete || image.naturalWidth > 0 ? "plain" : "fade");
  }, [status, address, tried.failed]);

  const broken = status === "idle" || status === "error";
  const waits = status === "loading" && way !== "keep";
  const fades = way === "fade";
  const place = hasRoom ? "absolute inset-0 size-full" : "relative size-full";
  const modeClass = mode && modeClasses[mode];

  const own = unwrapElement(render);
  const img = useRender({
    // The address is ours alone, or an element's own would come back when it has failed.
    render: isValidElement(own) ? cloneElement(own, { src: address, alt } as object) : own,
    defaultTagName: "img",
    ref: mergedRef,
    enabled: !broken,
    props: mergeProps<"img">(
      {
        // Before src: Safari and Firefox would have asked for the picture by then.
        loading: "lazy",
        "data-slot": "image-picture",
        className: cn(
          "block max-w-none",
          place,
          imageClassName,
          waits && fades && "opacity-0 print:opacity-100",
          status === "loaded" &&
            fades &&
            "transition-opacity duration-200 motion-reduce:transition-none",
          modeClass,
        ),
        onLoad,
        onError,
      } as useRender.ElementProps<"img">,
      imgProps,
      // A srcSet wins over the address, so it goes with the picture that has failed.
      { src: address, alt, ...(tried.failed && { srcSet: undefined, sizes: undefined }) },
    ),
  });

  const leaving = status === "loaded" && fades;
  return (
    <>
      {placeholder !== "none" && (waits || leaving) && (
        <Waiting placeholder={placeholder} leaving={leaving} className={modeClass} />
      )}
      {img}
      {broken && fallback === undefined && (
        <ImagePlaceholder
          render={<span />}
          label={alt || undefined}
          className={cn("rounded-[inherit]", place, !hasRoom && "aspect-video", modeClass)}
        />
      )}
      {broken && fallback !== undefined && (
        <span
          data-slot="image-fallback"
          className={cn(
            "flex items-center justify-center rounded-[inherit] bg-muted text-muted-foreground forced-colors:border",
            place,
            !hasRoom && "aspect-video",
            modeClass,
          )}
        >
          {/* Beside the content and not around it: a screen reader reaches nothing inside an image. */}
          {alt && (
            <span
              role="img"
              aria-label={alt}
              data-slot="image-name"
              className="pointer-events-none absolute inset-0"
            />
          )}
          {fallback}
        </span>
      )}
    </>
  );
}

const positive = (value: number | string | undefined) => {
  const number = Number(value);
  return number > 0 && Number.isFinite(number) ? number : undefined;
};

const percent = (part: number) =>
  `${Math.round(Math.min(1, Math.max(0, part || 0)) * 10000) / 100}%`;

/**
 * A picture in a box that has its place from the start. It shows without a script, fades in only when
 * it comes late, and when it can't be loaded another picture or a quiet drawing takes its place, with
 * the same name.
 */
export const Image = forwardRef<HTMLImageElement, ImageProps>(function Image(
  {
    src,
    alt,
    ratio,
    fit = "cover",
    focalPoint,
    shape = "rounded",
    placeholder,
    fallback,
    fallbackSrc,
    darkSrc,
    frame = "none",
    onStatusChange,
    className,
    style,
    imageClassName,
    render,
    ...props
  },
  ref,
) {
  const width = positive(props.width);
  const height = positive(props.height);
  const shapeRatio =
    (typeof ratio === "string" ? ratios[ratio] : positive(ratio)) ??
    (shape === "circle" ? 1 : width && height && width / height);
  const hasRoom = shapeRatio !== undefined;

  const [status, setStatus] = useState<ImageStatus>(src || fallbackSrc ? "loading" : "idle");
  const told = (next: ImageStatus) => {
    // Of two lazy pictures only the one of the present mode has any news.
    if (next === status) return;
    setStatus(next);
    onStatusChange?.(next);
  };

  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (hasRoom || !src || status !== "loading" || !box.current) return;
    // A class may give it a height, which only the page knows.
    const { width, height } = box.current.getBoundingClientRect();
    if (width > 0 && height < 1) warnAboutJump(src);
  }, [hasRoom, src, status]);

  const shared = {
    alt,
    placeholder,
    fallback,
    fallbackSrc,
    render,
    hasRoom,
    imageClassName: cn(fit === "cover" ? "object-cover" : "object-contain", imageClassName),
    onStatusChange: told,
  };
  // eslint-disable-next-line -- it is only kept out of the rest
  const { id: _, srcSet: __, sizes: ___, ...darkProps } = props;
  const imgProps = focalPoint
    ? { style: { objectPosition: `${percent(focalPoint.x)} ${percent(focalPoint.y)}` } }
    : undefined;

  return (
    <span
      ref={box}
      data-slot="image"
      data-status={status}
      data-shape={shape}
      data-frame={frame}
      className={cn(
        "relative block max-w-full overflow-hidden",
        width ? "w-(--glowyx-image-width)" : "w-full",
        hasRoom && "aspect-(--glowyx-image-ratio)",
        shapeClasses[shape],
        frameClasses[frame],
        className,
      )}
      style={
        {
          ...(width && { "--glowyx-image-width": `${width}px` }),
          ...(hasRoom && { "--glowyx-image-ratio": shapeRatio }),
          ...style,
        } as CSSProperties
      }
    >
      <Picture
        {...shared}
        src={src || undefined}
        mode={darkSrc ? "light" : undefined}
        imgProps={{ ...props, ...imgProps }}
        imageRef={ref}
      />
      {darkSrc && (
        <Picture
          {...shared}
          src={darkSrc}
          mode="dark"
          imgProps={{ ...darkProps, ...imgProps }}
          imageRef={undefined}
        />
      )}
    </span>
  );
});
