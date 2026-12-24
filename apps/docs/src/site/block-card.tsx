"use client";

import { cn } from "cn";
import type { TemplateRow } from "./block-rows";
import { type Screen, screens } from "./block-screens";
import { BlockThumbnail } from "./block-thumbnail";
import { pictureSizes, pictureSrc, type Width } from "./picture-src";
import { SiteLink } from "./site-link";

function Shot({ id, width, className }: { id: string; width: Width; className?: string }) {
  return (["light", "dark"] as const).map((mode) => (
    // biome-ignore lint/performance/noImgElement: a static export has nothing that makes other sizes
    <img
      key={mode}
      src={pictureSrc(id, mode, width)}
      alt=""
      {...pictureSizes[width]}
      loading="lazy"
      decoding="async"
      className={cn(
        "absolute inset-0 size-full object-cover object-top",
        mode === "light" ? "dark:hidden" : "not-dark:hidden",
        className,
      )}
    />
  ));
}

/** The pictures of a template on one screen, or before we know which, those of both that it may be. */
function Pictures({
  row: { id, pictures },
  screen,
}: {
  row: TemplateRow;
  screen: Screen | "auto";
}) {
  const wanted: readonly (readonly [Screen, string?])[] =
    screen === "auto"
      ? [
          ["desktop", "max-md:hidden"],
          ["phone", "md:hidden"],
        ]
      : [[screen]];
  return wanted.map(([name, className]) => {
    const { width } = screens[name];
    return pictures.includes(width) ? (
      <Shot key={name} id={id} width={width} {...(className && { className })} />
    ) : null;
  });
}

/** A template on the screen that is chosen, with its name and its sentence. All of it is one link. */
export function TemplateCard({
  row,
  screen,
  opensOn,
  still,
}: {
  row: TemplateRow;
  screen: Screen | "auto";
  /** The screen that its page begins with, where that isn't the usual one. */
  opensOn?: Screen;
  /** Always the picture alone. */
  still?: boolean;
}) {
  // On a phone's narrow card the sentence would be longer than the picture.
  const sentence = { desktop: "", tablet: "", phone: "hidden", auto: "max-md:hidden" }[screen];
  return (
    <li data-card={row.id} className="group/card relative flex min-w-0 flex-col">
      <BlockThumbnail
        id={row.id}
        screen={screen}
        still={still ?? false}
        className="group-hover/card:border-input"
      >
        <Pictures row={row} screen={screen} />
      </BlockThumbnail>
      <SiteLink
        href={`/docs/blocks/${row.id}/${opensOn ? `?size=${opensOn}` : ""}`}
        className="mt-3 font-medium leading-snug underline-offset-4 after:absolute after:inset-0 after:rounded-lg focus-visible:outline-hidden focus-visible:after:ring-[3px] focus-visible:after:ring-ring group-hover/card:underline"
      >
        {row.title}
      </SiteLink>
      <p className={cn("mt-1 text-muted-foreground text-sm", sentence)}>{row.description}</p>
    </li>
  );
}

/** How many cards stand beside each other, by the width of the column. */
const columns = {
  desktop: "@2xl:grid-cols-2",
  tablet: "grid-cols-2 @2xl:grid-cols-3",
  phone: "grid-cols-2 @md:grid-cols-3 @2xl:grid-cols-4 @4xl:grid-cols-6",
  auto: "max-md:grid-cols-2 max-md:@md:grid-cols-3 md:@2xl:grid-cols-2",
};

export const cardGrid = (screen: Screen | "auto") =>
  cn("grid gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10", columns[screen]);
