"use client";

import { cn } from "cn";
import { MaximizeIcon, PlayIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  memo,
  type ReactElement,
  type ReactNode,
  type RefCallback,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useResizeObserver } from "../../hooks/use-resize-observer.js";
import { useRovingFocus } from "../../hooks/use-roving-focus.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { buttonVariants } from "../../lib/button-variants.js";
import {
  Carousel,
  CarouselIndicator,
  CarouselNext,
  CarouselPrevious,
  CarouselSlide,
  CarouselViewport,
} from "./carousel.js";
import { Image } from "./image.js";
import { ImageMagnifier } from "./image-magnifier.js";
import { ImagePlaceholder } from "./image-placeholder.js";
import { Lightbox, LightboxContent, type LightboxTrack, LightboxTrigger } from "./lightbox.js";

export interface ImageGalleryItem {
  /** The address of the picture or the video. A picture that two lists share is known by it. */
  src: string;
  /**
   * A picture of your own that is shown in place of the file, such as an `<svg>` with a name. `src` then only
   * says which one it is.
   */
  picture?: ReactElement | undefined;
  /** What it shows, in words. It names the thumbnail as well. */
  alt: string;
  /** Other sizes of the picture. Its place on the page is as wide as the gallery. */
  srcSet?: string | undefined;
  sizes?: string | undefined;
  /** A small file for the thumbnail. Default: the poster of a video, and the picture itself. */
  thumbnail?: string | undefined;
  /** A larger file, for the lens and the lightbox. */
  largeSrc?: string | undefined;
  /** Default `"image"`. */
  type?: "image" | "video" | undefined;
  /** What a video shows until it plays. */
  poster?: string | undefined;
  /** Captions for a video. */
  tracks?: readonly LightboxTrack[] | undefined;
  /** A shorter name for the thumbnail, such as "Back". Default: `alt`. */
  label?: string | undefined;
}

/** The words it says, for another language. `at` counts from 1. */
export interface ImageGalleryLabels {
  /** The stage, which can be scrolled. Default "Pictures". */
  pictures: string;
  /** The thumbnails together. Default "Choose a picture". */
  choose: string;
  /** A thumbnail without a name of its own. Default: "Picture 3 of 6". */
  picture: (at: number, count: number) => string;
  /** The name of a video's thumbnail. Default: "The lid closing, video". */
  video: (name: string) => string;
  /** The count in place of the thumbnails. Default: "3 of 6". */
  position: (at: number, count: number) => string;
  /** Default "Previous picture". */
  previous: string;
  /** Default "Next picture". */
  next: string;
  /** The button of the lightbox. Default "Enlarge". */
  enlarge: string;
  /** The button of the lens. Default "Magnify". */
  magnify: string;
  /** What stands in its place without any picture. Default "No picture". */
  none: string;
}

const defaultLabels: ImageGalleryLabels = {
  pictures: "Pictures",
  choose: "Choose a picture",
  picture: (at, count) => `Picture ${at} of ${count}`,
  video: (name) => `${name}, video`,
  position: (at, count) => `${at} of ${count}`,
  previous: "Previous picture",
  next: "Next picture",
  enlarge: "Enlarge",
  magnify: "Magnify",
  none: "No picture",
};

export interface ImageGalleryOwnProps {
  /** The pictures and videos, in order. In another list, a picture that was on view stays on view. */
  items: readonly ImageGalleryItem[];
  /** What the pictures are of, such as "Wool blanket". A screen reader says it on the way in. */
  label: string;
  /** The picture on view, counted from 0, when you hold it yourself. */
  index?: number | undefined;
  /** The picture it begins with. Default `0`. */
  defaultIndex?: number | undefined;
  /** Called with the picture on view, after a swipe and in the lightbox too. */
  onIndexChange?: ((index: number) => void) | undefined;
  /** Where the thumbnails are. Default `"below"`. */
  thumbnails?: "below" | "start" | "end" | undefined;
  /** Width by height of the stage, the same for all pictures. Default `1`. */
  ratio?: number | undefined;
  /** `"contain"` shows all of a picture, `"cover"` fills the stage with it. Default `"contain"`. */
  fit?: "contain" | "cover" | undefined;
  /** A lens under the pointer, or a button that opens the picture large. Default `"none"`. */
  zoom?: "none" | "lens" | "lightbox" | undefined;
  /** Keeps the thumbnails on a phone, where a count stands in their place otherwise. Default `false`. */
  mobileThumbnails?: boolean | undefined;
  /** The words it says, for another language. */
  labels?: Partial<ImageGalleryLabels> | undefined;
  /** In place of the stage and the thumbnails: these parts yourself, such as a stage with a badge. */
  children?: ReactNode | undefined;
}
export type ImageGalleryProps = ImageGalleryOwnProps & PartProps<"div">;

interface Gallery {
  items: readonly ImageGalleryItem[];
  /** A key for each item, also when two are the same picture. */
  keys: readonly string[];
  index: number;
  move: (index: number, isTab?: boolean) => void;
  words: ImageGalleryLabels;
  label: string;
  thumbnails: "below" | "start" | "end";
  ratio: number;
  fit: "contain" | "cover";
  zoom: "none" | "lens" | "lightbox";
  mobileThumbnails: boolean;
  /** Another one when the picture on view was changed for another: the stage begins anew. */
  run: number;
  /** Whether somebody has reached for the other pictures, which then are loaded. */
  isReached: boolean;
  reach: () => void;
  /** Whether the last picture came by a thumbnail, whose name has been read out. */
  isByTab: boolean;
  /** Whether the thumbnails are there and not hidden. */
  isTabbed: boolean;
  setTabbed: (isTabbed: boolean) => void;
  id: string;
}
const GalleryContext = createContext<Gallery | null>(null);

function useGallery(part: string): Gallery {
  const gallery = useContext(GalleryContext);
  if (!gallery) throw new Error(`${part} goes inside an <ImageGallery>.`);
  return gallery;
}

function keysOf(items: readonly ImageGalleryItem[]): string[] {
  const seen = new Map<string, number>();
  return items.map(({ src }) => {
    const times = seen.get(src) ?? 0;
    seen.set(src, times + 1);
    return `${times} ${src}`;
  });
}

/**
 * One large picture with thumbnails to switch it, as on a product's page. It also swipes. Without
 * children it draws an `ImageGalleryStage` and `ImageGalleryThumbnails`.
 */
export const ImageGallery = forwardRef<HTMLElement, ImageGalleryProps>(function ImageGallery(
  {
    items,
    label,
    index: ownIndex,
    defaultIndex = 0,
    onIndexChange,
    thumbnails = "below",
    ratio: ownRatio = 1,
    fit = "contain",
    zoom = "none",
    mobileThumbnails = false,
    labels,
    children,
    ...props
  },
  ref,
) {
  const [wanted, setIndex] = useControllableState<number>({
    value: ownIndex,
    defaultValue: defaultIndex,
    onValueChange: onIndexChange,
    name: "index",
  });

  // While rendering and not in an effect: no wrong picture is seen in between.
  const nearest = Math.min(Math.max(0, Math.floor(wanted) || 0), Math.max(0, items.length - 1));
  const list = items.map(({ src }) => src).join("\n");
  const [held, setHeld] = useState({
    list,
    wanted,
    index: nearest,
    src: items[nearest]?.src,
    run: 0,
  });
  let { index, run } = held;
  if (held.list !== list || held.wanted !== wanted) {
    const isStill = items[index]?.src === held.src;
    if (held.list === list || held.wanted !== wanted || held.src === undefined) index = nearest;
    else if (!isStill)
      index = Math.max(
        0,
        items.findIndex(({ src }) => src === held.src),
      );
    const src = items[index]?.src;
    if (held.list !== list && (index !== held.index || src !== held.src)) run += 1;
    setHeld({ list, wanted, index, src, run });
  }
  const isMoved = items.length > 0 && index !== wanted;
  useEffect(() => {
    if (isMoved) setIndex(index);
  }, [isMoved, index, setIndex]);

  const [isReached, setReached] = useState(false);
  const [isByTab, setByTab] = useState(false);
  const [isTabbed, setTabbed] = useState(false);
  const reach = useStableCallback(() => setReached(true));
  const move = useStableCallback((to: number, isTab?: boolean) => {
    reach();
    setByTab(isTab === true);
    if (to !== index) setIndex(to);
  });
  const id = useId();
  const words = useMemo(() => ({ ...defaultLabels, ...labels }), [labels]);
  const keys = useMemo(() => keysOf(items), [items]);
  const ratio = ownRatio > 0 && Number.isFinite(ownRatio) ? ownRatio : 1;

  return usePart(
    "div",
    "image-gallery",
    cn(
      // It fills a box that centres it, and beside longer words its rows stay together.
      "group/image-gallery grid min-w-0 content-start self-stretch justify-self-stretch",
      thumbnails === "below" && "grid-cols-[minmax(0,1fr)]",
      thumbnails === "start" && "grid-cols-[auto_minmax(0,1fr)]",
      thumbnails === "end" && "grid-cols-[minmax(0,1fr)_auto]",
    ),
    {
      ...props,
      children: (
        <GalleryContext.Provider
          value={{
            items,
            keys,
            index,
            move,
            words,
            label,
            thumbnails,
            ratio,
            fit,
            zoom,
            mobileThumbnails,
            run,
            isReached,
            reach,
            isByTab,
            isTabbed,
            setTabbed,
            id,
          }}
        >
          {children ?? (
            <>
              {/* In the order in which they are seen, which is that of the Tab key. */}
              {thumbnails === "start" && <ImageGalleryThumbnails />}
              <ImageGalleryStage />
              {thumbnails !== "start" && <ImageGalleryThumbnails />}
            </>
          )}
        </GalleryContext.Provider>
      ),
    },
    ref,
    { "data-thumbnails": thumbnails },
  );
});

interface VideoProps {
  item: ImageGalleryItem;
  isCurrent: boolean;
  ratio: number;
  fit: "contain" | "cover";
}

/** It never starts by itself, and stops when another picture takes its place. */
function Video({ item, isCurrent, ratio, fit }: VideoProps) {
  const { src, alt, poster, tracks } = item;
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!isCurrent && video.current && !video.current.paused) video.current.pause();
  }, [isCurrent]);
  return (
    // biome-ignore lint/a11y/useMediaCaption: the captions are the item's
    <video
      ref={video}
      data-slot="image-gallery-video"
      src={src || undefined}
      poster={poster}
      aria-label={alt || undefined}
      controls
      playsInline
      // With a poster nothing is needed from the file until it plays.
      preload={poster ? "none" : "metadata"}
      style={{ aspectRatio: ratio }}
      className={cn("block w-full", fit === "cover" ? "object-cover" : "object-contain")}
    >
      {tracks?.map((track) => (
        <track key={track.src} {...track} />
      ))}
    </video>
  );
}

interface OwnPictureProps {
  ratio: number;
  fit: "contain" | "cover";
  children: ReactElement;
}

/** A picture that is drawn and no file, in the same box as the others. */
function OwnPicture({ ratio, fit, children }: OwnPictureProps) {
  return (
    <span
      data-slot="image-gallery-own"
      className={cn(
        "block w-full overflow-hidden *:size-full",
        fit === "cover" ? "*:object-cover" : "*:object-contain",
      )}
      style={{ aspectRatio: ratio }}
    >
      {children}
    </span>
  );
}

export type ImageGalleryStageProps = PartProps<"div">;

/** The large picture. Its children are laid over the upper corner, such as a badge that says "New". */
export const ImageGalleryStage = forwardRef<HTMLElement, ImageGalleryStageProps>(
  function ImageGalleryStage({ children, ...props }, ref) {
    const gallery = useGallery("An ImageGalleryStage");
    const { items, keys, index, move, words, label, thumbnails, ratio, fit, zoom, id } = gallery;
    const { isReached, isTabbed, isByTab, mobileThumbnails, reach, run } = gallery;
    const opener = useRef<HTMLAnchorElement>(null);
    // A video has a button for the whole screen itself.
    const isOpener = zoom === "lightbox" && items[index]?.type !== "video";
    const large = useMemo(
      () =>
        items.map(({ src, alt, srcSet, largeSrc, thumbnail, type, poster, tracks }) => ({
          src: largeSrc ?? src,
          alt,
          srcSet: largeSrc ? undefined : srcSet,
          thumbnail: thumbnail ?? (type === "video" ? poster : src),
          type,
          poster,
          tracks,
        })),
      [items],
    );

    const pictureOf = (item: ImageGalleryItem, at: number) => {
      const isCurrent = at === index;
      if (item.type === "video") return <Video {...{ item, isCurrent, ratio, fit }} />;
      if (item.picture) {
        return (
          <OwnPicture ratio={ratio} fit={fit}>
            {item.picture}
          </OwnPicture>
        );
      }
      const picture = {
        src: item.src,
        srcSet: item.srcSet,
        sizes: item.sizes,
        alt: item.alt,
        ratio,
        fit,
        shape: "square",
        // The browser fetches a lazy one when this changes.
        loading: isCurrent || isReached ? "eager" : "lazy",
        draggable: false,
        fallback: (
          <span
            aria-hidden="true"
            data-slot="image-gallery-missing"
            className="wrap-break-word max-w-full p-6 text-center text-sm"
          >
            {item.alt || words.picture(at + 1, items.length)}
          </span>
        ),
      } as const;
      return zoom === "lens" ? (
        <ImageMagnifier {...picture} largeSrc={item.largeSrc} label={words.magnify} />
      ) : (
        <Image {...picture} />
      );
    };

    const carousel = (
      <Carousel
        key={run}
        label={label}
        index={index}
        onIndexChange={move}
        gap={0}
        labels={{
          slides: words.pictures,
          position: words.position,
          previous: words.previous,
          next: words.next,
        }}
        onPointerDown={reach}
        onFocus={reach}
      >
        <CarouselViewport
          className={cn(
            "rounded-(--glowyx-radius-media,--theme(--radius-xl)) bg-muted forced-colors:border",
            isOpener && "cursor-zoom-in",
          )}
          {...(isTabbed && isByTab && { "aria-live": "off" })}
          // For a pointer only: keys and screen readers have the button. Not on the slide, which takes no
          // press until it has come to rest.
          {...(isOpener && { onClick: () => opener.current?.click() })}
        >
          {items.map((item, at) => (
            <CarouselSlide
              key={keys[at]}
              id={`${id}-picture-${at}`}
              {...(isTabbed && {
                role: "tabpanel",
                "aria-labelledby": `${id}-tab-${at}`,
                "aria-label": undefined,
                "aria-roledescription": undefined,
              })}
            >
              {pictureOf(item, at)}
            </CarouselSlide>
          ))}
        </CarouselViewport>
        <CarouselPrevious />
        <CarouselNext />
        {isOpener && (
          <LightboxTrigger
            ref={opener}
            index={index}
            aria-label={words.enlarge}
            className={cn(
              buttonVariants({ variant: "outline", size: "icon" }),
              "z-1 col-span-full row-(--glowyx-carousel-row) me-3 mb-3 cursor-(--glowyx-cursor-action,pointer) self-end justify-self-end bg-background/85 shadow-md backdrop-blur-sm pointer-coarse:size-11",
            )}
          >
            <MaximizeIcon aria-hidden="true" />
          </LightboxTrigger>
        )}
        <CarouselIndicator
          variant="count"
          className={cn(
            // Wherever there are thumbnails, they say it.
            mobileThumbnails
              ? "group-has-[[data-slot=image-gallery-thumbnails]]/image-gallery:hidden"
              : "sm:group-has-[[data-slot=image-gallery-thumbnails]]/image-gallery:hidden",
          )}
        />
      </Carousel>
    );

    return usePart(
      "div",
      "image-gallery-stage",
      cn(
        "relative min-w-0 self-start",
        thumbnails === "start" ? "col-start-2" : "col-start-1",
        "row-start-1",
      ),
      {
        ...props,
        children: (
          <>
            {items.length === 0 ? (
              <ImagePlaceholder ratio={ratio} label={words.none} />
            ) : zoom === "lightbox" ? (
              <Lightbox items={large} index={index} onIndexChange={move} label={label}>
                {carousel}
                {items.some(({ picture }) => picture) && (
                  <LightboxContent
                    renderItem={(_, { index: at }) => {
                      const own = items[at]?.picture;
                      // As large as the window has room for, in the proportions of the stage.
                      return (
                        own && (
                          <span
                            data-slot="image-gallery-large"
                            className="block"
                            style={{ width: `min(90vw, 60rem, ${70 * ratio}dvh)` }}
                          >
                            <OwnPicture ratio={ratio} fit="contain">
                              {own}
                            </OwnPicture>
                          </span>
                        )
                      );
                    }}
                  />
                )}
              </Lightbox>
            ) : (
              carousel
            )}
            {children && (
              <div
                data-slot="image-gallery-badges"
                className="pointer-events-none absolute inset-x-3 top-3 z-1 flex flex-wrap gap-2 *:pointer-events-auto"
              >
                {children}
              </div>
            )}
          </>
        ),
      },
      ref,
    );
  },
);

interface ThumbnailProps {
  at: number;
  item: ImageGalleryItem;
  name: string;
  isCurrent: boolean;
  /** Whether the Tab key comes to it. */
  tabIndex: 0 | -1;
  id: string;
  controls: string;
  /** Tells the arrow keys of it. It stays the same. */
  tell: RefCallback<HTMLElement> | undefined;
  onPress: (at: number) => void;
}

/** Drawn again only when it is, or was, the current one. */
const Thumbnail = memo(function Thumbnail(props: ThumbnailProps) {
  const { at, item, name, isCurrent, tabIndex, id, controls, tell, onPress } = props;
  const isVideo = item.type === "video";
  const src = item.thumbnail ?? (isVideo ? item.poster : item.src);
  return (
    <button
      ref={tell}
      type="button"
      role="tab"
      id={id}
      tabIndex={tabIndex}
      aria-label={name}
      aria-selected={isCurrent}
      aria-controls={controls}
      data-slot="image-gallery-thumbnail"
      onClick={() => onPress(at)}
      className={cn(
        "relative box-border block size-(--glowyx-image-gallery-thumbnail-size,--spacing(16)) shrink-0 cursor-(--glowyx-cursor-action,pointer) rounded-(--glowyx-image-gallery-thumbnail-radius,--theme(--radius-md)) border-0 bg-muted p-0 text-muted-foreground focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        isCurrent
          ? "outline-2 outline-primary outline-offset-2 forced-colors:outline-[Highlight] forced-colors:focus-visible:outline-4 forced-colors:focus-visible:outline-offset-0"
          : "focus-visible:outline-hidden",
      )}
    >
      {item.picture ? (
        // The button has the name already.
        <span
          aria-hidden="true"
          data-slot="image-gallery-thumbnail-own"
          className="block size-full overflow-hidden rounded-[inherit] *:size-full *:object-cover"
        >
          {item.picture}
        </span>
      ) : (
        src && (
          <Image
            src={src}
            alt=""
            ratio={1}
            fit="cover"
            className="rounded-[inherit]"
            loading="lazy"
            draggable={false}
          />
        )
      )}
      {isVideo && (
        <span
          data-slot="image-gallery-play"
          className="absolute inset-0 m-auto flex size-7 items-center justify-center rounded-full bg-black/65 text-white forced-colors:border [&_svg]:size-3.5"
        >
          <PlayIcon
            aria-hidden="true"
            data-slot="image-gallery-play-icon"
            className="fill-current"
          />
        </span>
      )}
    </button>
  );
});

export type ImageGalleryThumbnailsProps = PartProps<"div">;

/** The row of small pictures. It isn't there for a single one, and scrolls when there are many. */
export const ImageGalleryThumbnails = forwardRef<HTMLElement, ImageGalleryThumbnailsProps>(
  function ImageGalleryThumbnails(props, ref) {
    const gallery = useGallery("ImageGalleryThumbnails");
    const { items, keys, index, move, words, thumbnails, mobileThumbnails, reach, id } = gallery;
    const { isTabbed, setTabbed } = gallery;
    const row = useRef<HTMLElement>(null);
    const isVertical = thumbnails !== "below";
    const isStill = useReducedMotion();
    const wasStill = useRef(true);
    const count = items.length;
    const isNeeded = count > 1;

    const look = useStableCallback(() => {
      const element = row.current;
      setTabbed(!!element && getComputedStyle(element).display !== "none");
    });
    useIsomorphicLayoutEffect(() => {
      look();
      return () => setTabbed(false);
    }, [look, isNeeded, setTabbed]);
    useResizeObserver(row, look);

    // In its own row, and never with scrollIntoView, which moves the page as well.
    useEffect(() => {
      const strip = row.current;
      const current = strip?.children[index] as HTMLElement | undefined;
      if (!strip || !current || !isTabbed) return;
      strip.scrollTo?.({
        left: current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2,
        top: current.offsetTop - (strip.clientHeight - current.offsetHeight) / 2,
        behavior: isStill || wasStill.current ? "instant" : "smooth",
      });
      wasStill.current = false;
    }, [index, isStill, isTabbed]);

    const { rootProps, itemProps } = useRovingFocus({
      orientation: isVertical ? "vertical" : "horizontal",
      onActiveChange: (key) => move(Number(key), true),
    });
    const onPress = useStableCallback((at: number) => move(at, true));

    const part = usePart(
      "div",
      "image-gallery-thumbnails",
      cn(
        // The padding is for the rings, which a box that scrolls would cut off.
        "relative -m-1 flex min-w-0 gap-2 overflow-auto overscroll-contain p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        // As high as the stage and no higher, whatever it holds.
        isVertical
          ? "row-start-1 w-[calc(var(--glowyx-image-gallery-thumbnail-size,--spacing(16))+--spacing(2))] flex-col [contain:size]"
          : "row-start-2 mt-2",
        thumbnails === "start" && "col-start-1 me-2",
        thumbnails === "end" && "col-start-2 ms-2",
        !mobileThumbnails && "max-sm:hidden",
      ),
      {
        ...props,
        children: items.map((item, at) => {
          const name = item.label || item.alt || words.picture(at + 1, count);
          const { ref: tell, tabIndex } = itemProps(String(at), { selected: at === index });
          return (
            <Thumbnail
              key={keys[at]}
              at={at}
              item={item}
              name={item.type === "video" ? words.video(name) : name}
              isCurrent={at === index}
              tabIndex={tabIndex}
              id={`${id}-tab-${at}`}
              controls={`${id}-picture-${at}`}
              tell={tell}
              onPress={onPress}
            />
          );
        }),
      },
      useMergedRefs<HTMLElement>(row as RefObject<HTMLElement>, ref),
      {
        ...rootProps,
        role: "tablist",
        "aria-label": words.choose,
        "aria-orientation": isVertical ? "vertical" : undefined,
        onPointerEnter: reach,
      },
    );
    return isNeeded ? part : null;
  },
);
