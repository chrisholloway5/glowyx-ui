"use client";

import { cn } from "cn";
import {
  BentoGrid,
  BentoTile,
  type BentoTileProps,
  BentoTileText,
  buttonVariants,
  Image,
  Lightbox,
  LightboxContent,
  LightboxTrigger,
} from "glowyx-ui";
import { Fragment } from "react";
import {
  type GalleryPicture,
  labels as ourLabels,
  pictures as ourPictures,
  type words,
} from "./bento-gallery-data";

type Size = NonNullable<BentoTileProps["size"]>;

/**
 * The tiles of one to nine pictures. With the tile of words after the third they close to a full
 * rectangle in the order of the page: nothing is packed into holes, so Tab goes as the eye does.
 */
const plans: readonly (readonly Size[])[] = [
  ["lg"],
  ["lg", "tall"],
  ["lg", "sm", "tall"],
  ["lg", "sm", "tall", "full"],
  ["lg", "sm", "tall", "wide", "wide"],
  ["lg", "sm", "tall", "wide", "sm", "sm"],
  ["lg", "sm", "tall", "sm", "sm", "sm", "sm"],
  ["lg", "sm", "tall", "tall", "wide", "sm", "sm", "wide"],
  ["lg", "sm", "tall", "sm", "sm", "wide", "wide", "sm", "sm"],
];

/** How wide a tile is on the screen, for the browser that chooses a file from `srcSet`. */
const widths: Record<Size, string> = {
  sm: "(min-width: 64rem) 18rem, (min-width: 40rem) 33vw, 50vw",
  tall: "(min-width: 64rem) 18rem, (min-width: 40rem) 33vw, 50vw",
  wide: "(min-width: 64rem) 36rem, (min-width: 40rem) 66vw, 100vw",
  lg: "(min-width: 64rem) 36rem, (min-width: 40rem) 66vw, 100vw",
  full: "(min-width: 72rem) 72rem, 100vw",
};

function Tile({ picture, index, size }: { picture: GalleryPicture; index: number; size: Size }) {
  const { src, srcSet, alt, width, height, caption, focus } = picture;
  return (
    <LightboxTrigger
      index={index}
      // The ring lies on the picture: the tile cuts off what is outside of it.
      className="group/picture grid size-full min-h-[inherit] grid-cols-[minmax(0,1fr)] rounded-[inherit] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:after:border-(length:--glowyx-ring-width,3px) focus-visible:after:border-ring focus-visible:after:outline-2 focus-visible:after:-outline-offset-5 focus-visible:after:outline-background"
    >
      <Image
        src={src}
        srcSet={srcSet}
        sizes={srcSet && widths[size]}
        alt={alt}
        width={width}
        height={height}
        focalPoint={focus}
        shape="square"
        className="absolute inset-0 size-full"
        imageClassName="transition-transform duration-500 ease-out group-hover/picture:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover/picture:scale-100"
      />
      {/* The space parts the two in the link's name. */}
      {caption && " "}
      {caption && (
        // Black under all of the words, so that they can be read on any picture. It runs out above them.
        <span className="wrap-anywhere relative self-end bg-[linear-gradient(to_top,rgb(0_0_0/0.75),rgb(0_0_0/0.6)_calc(100%_-_2rem),transparent)] px-4 pt-10 pb-3.5 font-medium text-sm text-white leading-snug [print-color-adjust:exact] forced-colors:bg-[Canvas] forced-colors:pt-3.5">
          <span className="block">{caption}</span>
        </span>
      )}
    </LightboxTrigger>
  );
}

export interface BentoGalleryGridProps {
  /** Your own. The default ones aren't sent by the server, or the page would hold all of them twice. */
  pictures: readonly GalleryPicture[] | undefined;
  words: typeof words | null;
  labels: Partial<typeof ourLabels> | undefined;
}

/** The mosaic and what opens from it: the part of the section that runs in the browser. */
export function BentoGalleryGrid({
  pictures = ourPictures,
  words,
  labels: ownLabels,
}: BentoGalleryGridProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const shown = pictures.slice(0, plans.length);
  const sizes = plans[shown.length - 1] ?? [];
  const wordsAt = Math.min(2, shown.length - 1);

  return (
    <Lightbox items={pictures} label={labels.viewer}>
      <BentoGrid
        render={<ul />}
        aria-label={labels.list}
        columns={{ base: 2, sm: 3, lg: 4 }}
        rowHeight={{ base: 36, sm: 44, lg: 48 }}
        gap={{ base: 3, sm: 4 }}
        respondTo="container"
      >
        {shown.map((picture, index) => {
          const size = sizes[index] ?? "sm";
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: they keep their places, and one may be there twice
            <Fragment key={index}>
              <BentoTile
                size={size}
                // With three columns the high ones would leave a hole beside them.
                rowSpan={size === "tall" ? { base: 2, sm: 1, lg: 2 } : undefined}
                // Half of so little room breaks every word of a caption.
                className="border-0 bg-muted @max-[17rem]:col-span-full!"
              >
                <Tile picture={picture} index={index} size={size} />
              </BentoTile>
              {words && index === wordsAt && (
                <BentoTile variant="primary" columnSpan={{ base: "full", sm: 1 }}>
                  <BentoTileText title={words.title} description={words.text}>
                    {words.action && (
                      <a
                        href={words.action.href}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "wrap-anywhere mt-2 h-auto min-h-9 max-w-full self-start whitespace-normal bg-transparent py-1.5 text-center",
                        )}
                      >
                        {words.action.label}
                      </a>
                    )}
                  </BentoTileText>
                </BentoTile>
              )}
            </Fragment>
          );
        })}
      </BentoGrid>
      <LightboxContent
        actions={["zoom"]}
        thumbnails="below"
        labels={{
          close: labels.close,
          previous: labels.previous,
          next: labels.next,
          zoomIn: labels.zoomIn,
          zoomOut: labels.zoomOut,
          loading: labels.loading,
          error: labels.error,
          thumbnails: labels.thumbnails,
          caption: labels.caption,
          count: labels.count,
          announcement: (position, count, alt) => `${labels.count(position, count)}, ${alt}`,
        }}
      />
    </Lightbox>
  );
}
