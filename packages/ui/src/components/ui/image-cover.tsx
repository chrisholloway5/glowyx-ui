"use client";

import { cn } from "cn";
import {
  type CSSProperties,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useMemo,
} from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { Image, type ImageOwnProps } from "./image.js";
import { LinkArea } from "./link-overlay.js";

export interface ImageCoverOwnProps {
  /** The address of the picture. */
  src?: string | undefined;
  /** What the picture shows. Default `""`: beside words that say it, a picture is decoration. */
  alt?: string | undefined;
  /** Files of other widths, as an img takes them. */
  srcSet?: string | undefined;
  /** How wide the cover is on which page, so that the browser can choose among them. */
  sizes?: string | undefined;
  /** What stays in sight when the picture is cut, as fractions from the upper left. Default the middle. */
  focalPoint?: ImageOwnProps["focalPoint"] | undefined;
  /** Loads the picture at once: for the one at the head of a page. Default `false`. */
  priority?: boolean | undefined;
  /** A picture of your own in place of `src`: a `<picture>`, a framework's image, a drawing. */
  picture?: ReactNode | undefined;
  /**
   * What makes the words readable: a shade that rises behind them and ends a little after them, one over
   * the whole picture, a card, or a frosted band. Default `"gradient"`.
   */
  scrim?: "gradient" | "even" | "panel" | "blur" | undefined;
  /** Where the words stand. On a phone `"start"` is `"bottom-start"`. Default `"bottom-start"`. */
  placement?: "bottom-start" | "bottom" | "center" | "start" | "top-start" | undefined;
  /**
   * Light words on a dark shade, or dark words on a light one, in both modes of the page. Default
   * `"dark"`, and for a panel the page's own colours.
   */
  tone?: "dark" | "light" | undefined;
  /**
   * Width divided by height, or a name for it. More words make the cover higher. Default 4 / 3, and none
   * with `minHeight` or `height="screen"`.
   */
  ratio?: ImageOwnProps["ratio"] | undefined;
  /** The least height, such as `"28rem"`: for a wide cover, which a ratio would make too high or too low. */
  minHeight?: CSSProperties["minHeight"] | undefined;
  /** As high as its ratio and its words ask for, or at least the window. Default `"content"`. */
  height?: "content" | "screen" | undefined;
  /** The picture comes a little closer under the pointer. Default `false`. */
  zoomOnHover?: boolean | undefined;
}

export type ImageCoverProps = ImageCoverOwnProps & Omit<PartProps<"div">, keyof ImageCoverOwnProps>;
export type ImageCoverContentProps = PartProps<"div">;

interface Cover extends Pick<ImageCoverOwnProps, "tone"> {
  scrim: NonNullable<ImageCoverOwnProps["scrim"]>;
  placement: NonNullable<ImageCoverOwnProps["placement"]>;
}

const CoverContext = createContext<Cover | null>(null);

const ratios = { square: 1, video: 16 / 9, portrait: 3 / 4, wide: 21 / 9 } as const;

const tones = {
  dark: "dark [--glowyx-image-cover-tint:0_0_0]",
  light: "light [--glowyx-image-cover-tint:255_255_255]",
} as const;

/**
 * 60% of it is what words need on the worst of pictures, a white one under light words: 5.7:1. So that
 * much stands behind the first line already, and the rest is a run-out in which there are no words.
 */
const shade =
  "[--glowyx-image-cover-run:4.25rem] [--glowyx-image-cover-shade:rgb(var(--glowyx-image-cover-tint)/0.6)] [--glowyx-image-cover-rise:rgb(var(--glowyx-image-cover-tint)/0.8),var(--glowyx-image-cover-shade)_calc(100%_-_var(--glowyx-image-cover-run)),rgb(var(--glowyx-image-cover-tint)/0.5)_calc(100%_-_var(--glowyx-image-cover-run)*0.75),rgb(var(--glowyx-image-cover-tint)/0.3)_calc(100%_-_var(--glowyx-image-cover-run)*0.5),rgb(var(--glowyx-image-cover-tint)/0.1)_calc(100%_-_var(--glowyx-image-cover-run)*0.25),transparent]";

const rising = "self-end pt-12 bg-[linear-gradient(to_top,var(--glowyx-image-cover-rise))]";
const frosted =
  "before:z-0 before:col-start-1 before:row-start-1 before:bg-(--glowyx-image-cover-shade) before:backdrop-blur-lg before:content-['']";

/** The shade belongs to the words and not to the picture, and so it is as high and as wide as they are. */
const scrims: Record<Cover["scrim"], Record<Cover["placement"], string>> = {
  gradient: {
    "bottom-start": rising,
    bottom: rising,
    center:
      "self-center py-12 bg-[linear-gradient(transparent,rgb(var(--glowyx-image-cover-tint)/0.1)_1.0625rem,rgb(var(--glowyx-image-cover-tint)/0.3)_2.125rem,rgb(var(--glowyx-image-cover-tint)/0.5)_3.1875rem,var(--glowyx-image-cover-shade)_4.25rem_calc(100%_-_4.25rem),rgb(var(--glowyx-image-cover-tint)/0.5)_calc(100%_-_3.1875rem),rgb(var(--glowyx-image-cover-tint)/0.3)_calc(100%_-_2.125rem),rgb(var(--glowyx-image-cover-tint)/0.1)_calc(100%_-_1.0625rem),transparent)]",
    // A gradient knows left and right only, so it is turned round for a page that runs the other way.
    start: `${rising} @lg/image-cover:max-w-3/4 @lg/image-cover:self-stretch @lg/image-cover:justify-self-start @lg/image-cover:bg-[linear-gradient(to_right,var(--glowyx-image-cover-rise))] @lg/image-cover:pt-0 @lg/image-cover:pe-12 @lg/image-cover:rtl:bg-[linear-gradient(to_left,var(--glowyx-image-cover-rise))] @3xl/image-cover:pe-32 @3xl/image-cover:[--glowyx-image-cover-run:9.25rem]`,
    "top-start": "self-start pb-12 bg-[linear-gradient(var(--glowyx-image-cover-rise))]",
  },
  even: {
    "bottom-start": "content-end bg-(--glowyx-image-cover-shade)",
    bottom: "content-end bg-(--glowyx-image-cover-shade)",
    center: "content-center bg-(--glowyx-image-cover-shade)",
    start: "content-end bg-(--glowyx-image-cover-shade) @lg/image-cover:content-center",
    "top-start": "content-start bg-(--glowyx-image-cover-shade)",
  },
  blur: {
    "bottom-start": `self-end ${frosted}`,
    bottom: `self-end ${frosted}`,
    center: `self-center ${frosted}`,
    start: `self-end ${frosted} @lg/image-cover:max-w-3/4 @lg/image-cover:self-stretch @lg/image-cover:justify-self-start`,
    "top-start": `self-start ${frosted}`,
  },
  panel: {
    "bottom-start": "@md/image-cover:content-end",
    bottom: "@md/image-cover:content-end @md/image-cover:justify-items-center",
    center: "@md/image-cover:content-center @md/image-cover:justify-items-center",
    start: "@md/image-cover:content-center",
    "top-start": "@md/image-cover:content-start",
  },
};

/** The words on a cover, with what makes them readable behind them. Links and buttons fit its tone. */
export const ImageCoverContent = forwardRef<HTMLElement, ImageCoverContentProps>(
  function ImageCoverContent(props, ref) {
    const cover = useContext(CoverContext);
    if (!cover) throw new Error("ImageCoverContent belongs inside <ImageCover>.");
    const { scrim, placement, tone } = cover;
    const isPanel = scrim === "panel";
    const isCentred = placement === "center" || placement === "bottom";
    const content = usePart(
      "div",
      "image-cover-content",
      cn(
        // Above the frost, and without a position: that would hold the surface of a link that covers all.
        "z-1 col-start-1 row-start-1 flex min-w-0 flex-col gap-3 wrap-break-word p-5 [:where(&>*)]:max-w-[min(100%,--theme(--container-xl))]",
        isCentred ? "items-center text-center" : "items-start",
        placement === "start" && !isPanel && "@lg/image-cover:self-center",
        isPanel
          ? "rounded-b-(--glowyx-image-cover-radius,var(--glowyx-radius-media,--theme(--radius-xl))) border border-border bg-card text-card-foreground @md/image-cover:max-w-md @md/image-cover:rounded-(--glowyx-radius-card,--theme(--radius-xl)) @md/image-cover:p-6 @md/image-cover:shadow-lg"
          : [
              "@lg/image-cover:p-8 @4xl/image-cover:p-12",
              // A grey that can be read on a card can't on a photo, and nor can a link in the brand's colour.
              "[--muted-foreground:var(--foreground)] [--ring:var(--foreground)] [&_:is([data-slot=link],[data-variant=link])]:text-inherit",
              "forced-colors:bg-[Canvas]",
            ],
      ),
      props,
      ref,
    );
    return (
      <div
        data-slot="image-cover-scrim"
        className={cn(
          "z-1 col-start-1 row-start-1 grid min-w-0 [print-color-adjust:exact]",
          tone && tones[tone],
          isPanel
            ? "row-start-2 @md/image-cover:row-start-1 @md/image-cover:p-4"
            : ["text-foreground", shade],
          scrims[scrim][placement],
        )}
      >
        {content}
      </div>
    );
  },
);

/**
 * A picture with words on it that can be read whatever it shows, while it loads, and when it can't be
 * loaded. With a `LinkOverlay` in the heading, all of it is that link.
 */
export const ImageCover = forwardRef<HTMLElement, ImageCoverProps>(function ImageCover(
  {
    src,
    alt = "",
    srcSet,
    sizes,
    focalPoint,
    priority = false,
    picture,
    scrim = "gradient",
    placement = "bottom-start",
    tone = scrim === "panel" ? undefined : "dark",
    ratio,
    minHeight,
    height = "content",
    zoomOnHover = false,
    className,
    style,
    children,
    ...props
  },
  ref,
) {
  const cover = useMemo<Cover>(() => ({ scrim, placement, tone }), [scrim, placement, tone]);
  const isScreen = height === "screen";
  const shape =
    (typeof ratio === "string" ? ratios[ratio] : ratio) ??
    (isScreen || minHeight !== undefined ? undefined : 4 / 3);
  return (
    <LinkArea
      ref={ref}
      data-slot="image-cover"
      data-scrim={scrim}
      data-placement={placement}
      data-tone={tone}
      {...props}
      className={cn(
        "group/image-cover @container/image-cover grid w-full min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] overflow-clip rounded-(--glowyx-image-cover-radius,var(--glowyx-radius-media,--theme(--radius-xl)))",
        "focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-2",
        // It lies in one cell with the picture and the words, whose row is as high as the highest of the
        // three, or as a height of the app's own. The picture only fills it: Safari forgets the ratio of a
        // box that is stretched.
        shape &&
          "before:col-start-1 before:row-start-1 before:aspect-(--glowyx-image-cover-ratio) before:w-full before:self-start before:content-['']",
        minHeight !== undefined && "min-h-(--glowyx-image-cover-height)",
        isScreen && "min-h-svh",
        className,
      )}
      style={
        {
          ...(shape && { "--glowyx-image-cover-ratio": shape }),
          ...(minHeight !== undefined && {
            "--glowyx-image-cover-height":
              typeof minHeight === "number" ? `${minHeight}px` : minHeight,
          }),
          ...style,
        } as CSSProperties
      }
    >
      <CoverContext.Provider value={cover}>
        <div
          data-slot="image-cover-picture"
          className={cn(
            "relative col-start-1 row-start-1 bg-muted",
            // Above a panel, a picture without a shape would have no height at all.
            !shape && scrim === "panel" && "min-h-[62.5cqi]",
            tone,
            "[&>:is(img,svg,picture,video)]:absolute [&>:is(img,svg,picture,video)]:inset-0 [&>:is(img,svg,picture,video)]:aspect-auto [&>:is(img,svg,picture,video)]:size-full [&_:is(img,video)]:object-cover [&>picture>img]:size-full",
            zoomOnHover &&
              "*:transition-[scale] *:duration-500 *:ease-out motion-reduce:*:transition-none group-hover/image-cover:*:scale-104 motion-reduce:group-hover/image-cover:*:scale-100",
          )}
        >
          {picture ?? (
            <Image
              src={src}
              alt={alt}
              srcSet={srcSet}
              sizes={sizes}
              // The box has the size. This only says that there is one.
              ratio={1}
              shape="square"
              focalPoint={focalPoint}
              loading={priority ? "eager" : "lazy"}
              className="absolute inset-0 aspect-auto size-full"
            />
          )}
        </div>
        {children}
      </CoverContext.Provider>
    </LinkArea>
  );
});
