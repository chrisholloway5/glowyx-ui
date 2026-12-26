"use client";

import { cn } from "cn";
import { PlayIcon } from "lucide-react";
import { type CSSProperties, type ForwardedRef, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { CircularProgress } from "./circular-progress.js";
import { Image } from "./image.js";
import {
  Lightbox,
  LightboxContent,
  type LightboxContentProps,
  type LightboxItem,
  LightboxTrigger,
} from "./lightbox.js";

/** One photo or video. The collage draws its `thumbnail`, or `src` without one. */
export interface PhotoCollageItem extends LightboxItem {
  /** How much is uploaded, from 0 to 100. `null` when that isn't known. Nothing shows without it, or from 100 on. */
  progress?: number | null | undefined;
}

export interface PhotoCollageOwnProps {
  /** The photos, in order. Without any, nothing is drawn. */
  photos: readonly PhotoCollageItem[];
  /** How many are shown at most, from 2 to 5. Default `4`. */
  max?: number | undefined;
  /** How many there are in all, when `photos` holds only the first. Default the length of `photos`. */
  total?: number | undefined;
  /**
   * `"auto"` gives them about the same room, `"feature"` gives the first one more. It makes a
   * difference from four photos on. Default `"auto"`.
   */
  layout?: "auto" | "feature" | undefined;
  /** The shape of the whole. One photo alone keeps its own, within limits. Default `"video"`. */
  ratio?: "video" | "square" | "wide" | undefined;
  /** The space between them, 2 or 8px. Default `"sm"`. */
  gap?: "sm" | "md" | undefined;
  /** Called with the number of the pressed photo, from 0. With it, or with `lightbox`, they can be pressed. */
  onPhotoClick?: ((index: number) => void) | undefined;
  /** Opens them large in a Lightbox. An object chooses what that has. Default `false`. */
  lightbox?: boolean | LightboxContentProps | undefined;
  /** Names the list, and the lightbox. Default `"Photos"`. */
  label?: string | undefined;
  /** Goes on after the last photo's name when there are more. Default `"and 2 more photos"`. */
  countLabel?: ((rest: number) => string) | undefined;
  /** Names the ring over a photo that is being uploaded. Default `"Uploading A red hut"`. */
  progressLabel?: ((alt: string) => string) | undefined;
}

export type PhotoCollageProps = PhotoCollageOwnProps &
  Omit<PartProps<"div">, keyof PhotoCollageOwnProps | "children">;

const ratioClasses = {
  video: "aspect-video",
  square: "aspect-square",
  wide: "aspect-[21/9]",
} as const;

/** The rows and columns by how many are shown. Where it is too narrow for them, a strip of squares. */
const gridClasses = {
  auto: [
    "",
    "",
    "grid-cols-2",
    "grid-cols-2 grid-rows-2 @max-3xs:aspect-[3/1] @max-3xs:grid-cols-3 @max-3xs:grid-rows-1",
    "grid-cols-2 grid-rows-2",
    "grid-cols-6 grid-rows-2 @max-3xs:aspect-[5/1] @max-3xs:grid-cols-5 @max-3xs:grid-rows-1",
  ],
  feature: ["", "", "", "", "grid-cols-3 grid-rows-3", "grid-cols-4 grid-rows-2"],
} as const;

/** How many of these rows and columns a photo takes. */
function cellClass(count: number, index: number, isFeature: boolean): string {
  if (isFeature) {
    if (index > 0) return "";
    return count === 4 ? "col-span-2 row-span-3" : "col-span-2 row-span-2";
  }
  if (count === 3 && index === 0) return "row-span-2 @max-3xs:row-span-1";
  if (count === 5) return cn(index < 2 ? "col-span-3" : "col-span-2", "@max-3xs:col-span-1");
  return "";
}

/** One photo alone: its own shape, but no tower and no strip. */
function ownRatio({ width, height }: PhotoCollageItem): CSSProperties | undefined {
  if (!width || !height) return undefined;
  return { aspectRatio: Math.min(2, Math.max(4 / 5, width / height)) };
}

/** Drawn over the picture, since what lies outside a photo is cut off. Two lines show on any picture. */
const pressClasses =
  "absolute inset-0 block size-full cursor-(--glowyx-cursor-action,pointer) rounded-none border-0 bg-transparent p-0 focus-visible:outline-hidden after:pointer-events-none after:absolute after:inset-0 after:rounded-(--glowyx-photo-collage-radius,--theme(--radius-xl)) focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:after:border-[3px] focus-visible:after:border-ring focus-visible:after:inset-ring-2 focus-visible:after:inset-ring-background";

/** The photos of a post or a message, as one tidy block however many there are. */
export const PhotoCollage = forwardRef<HTMLDivElement, PhotoCollageProps>(function PhotoCollage(
  {
    photos,
    max = 4,
    total,
    layout = "auto",
    ratio = "video",
    gap = "sm",
    onPhotoClick,
    lightbox = false,
    label = "Photos",
    countLabel = (rest) => `and ${rest} more ${rest === 1 ? "photo" : "photos"}`,
    progressLabel = (alt) => `Uploading ${alt}`,
    ...props
  },
  ref,
) {
  const shown = photos.slice(0, Math.min(5, Math.max(2, Math.trunc(max) || 4)));
  const count = shown.length;
  const rest = Math.max(total ?? 0, photos.length) - count;
  const isFeature = layout === "feature" && count > 3;

  const list = (
    <ul
      // Safari forgets that it is a list once the bullets are gone.
      // biome-ignore lint/a11y/noRedundantRoles: see above
      role="list"
      aria-label={label}
      data-slot="photo-collage-list"
      className={cn(
        "m-0 grid w-full list-none overflow-hidden rounded-(--glowyx-photo-collage-radius,--theme(--radius-xl)) p-0",
        ratioClasses[ratio],
        gap === "sm"
          ? "gap-(--glowyx-photo-collage-gap,--spacing(0.5))"
          : "gap-(--glowyx-photo-collage-gap,--spacing(2))",
        gridClasses[isFeature ? "feature" : "auto"][count],
      )}
      style={count === 1 && shown[0] ? ownRatio(shown[0]) : undefined}
    >
      {shown.map((photo, index) => {
        const { src, alt, thumbnail, poster, type, progress } = photo;
        const isVideo = type === "video";
        const isUploading = progress === null || (progress !== undefined && progress < 100);
        const more = index === count - 1 ? rest : 0;
        const drawn = (
          <>
            <Image
              src={thumbnail ?? (isVideo ? poster : src)}
              alt={alt}
              shape="square"
              className="h-full"
              // The drawing of a missing picture would lie right under what stands in the middle.
              fallback={isVideo || isUploading || more > 0 ? null : undefined}
            />
            {more > 0 && (
              <>
                {/* The space keeps the two names apart. */ " "}
                <span data-slot="photo-collage-rest" className="sr-only">
                  {countLabel(more)}
                </span>
                <span
                  aria-hidden="true"
                  dir="ltr"
                  data-slot="photo-collage-more"
                  className="dark absolute inset-0 grid place-items-center bg-background/65 font-semibold text-foreground text-xl tabular-nums @max-3xs:text-sm @md:text-2xl"
                >
                  +{more}
                </span>
              </>
            )}
            {isVideo && !more && !isUploading && (
              <span
                data-slot="photo-collage-video"
                className="dark absolute inset-0 m-auto grid size-10 place-items-center rounded-full bg-background/70 text-foreground @max-3xs:size-7"
              >
                <PlayIcon
                  aria-hidden="true"
                  data-slot="photo-collage-video-icon"
                  className="size-1/2"
                />
              </span>
            )}
          </>
        );
        return (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: the same photo may stand there twice
            key={`${index} ${src}`}
            data-slot="photo-collage-item"
            className={cn(
              "relative min-h-0 min-w-0 overflow-hidden",
              gap === "md" && "rounded-md",
              cellClass(count, index, isFeature),
            )}
          >
            {lightbox ? (
              <LightboxTrigger
                index={index}
                className={pressClasses}
                onClick={onPhotoClick && (() => onPhotoClick(index))}
              >
                {drawn}
              </LightboxTrigger>
            ) : onPhotoClick ? (
              <button
                type="button"
                data-slot="photo-collage-button"
                className={pressClasses}
                onClick={() => onPhotoClick(index)}
              >
                {drawn}
              </button>
            ) : (
              drawn
            )}
            {isUploading && (
              <div
                data-slot="photo-collage-progress"
                className={cn(
                  "dark pointer-events-none absolute grid place-items-center text-foreground",
                  // The number of the others stays readable.
                  more ? "end-1.5 top-1.5" : "inset-0 bg-background/40",
                )}
              >
                <div
                  data-slot="photo-collage-ring"
                  className="grid rounded-full bg-background/70 p-1"
                >
                  <CircularProgress
                    value={progress}
                    size={more ? "sm" : "md"}
                    aria-label={progressLabel(alt)}
                  />
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  const root = usePart(
    "div",
    "photo-collage",
    "@container w-full min-w-0",
    props,
    ref as ForwardedRef<HTMLElement>,
    { children: list },
  );
  if (count === 0) return null;
  if (!lightbox) return root;
  return (
    <Lightbox items={photos} label={label}>
      {root}
      {typeof lightbox === "object" && <LightboxContent {...lightbox} />}
    </Lightbox>
  );
});
