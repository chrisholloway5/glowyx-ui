import { cn } from "cn";
import type { CSSProperties } from "react";
import { pictures } from "../generated/pictures";
import { pictureSizes, pictureSrc, type Width } from "./picture-src";

const plate = "aspect-(--picture) w-full bg-muted";

/**
 * The picture of a piece in the mode of the page, or an empty plate of the same size where none has
 * been taken. For server files: the list of all pictures stays out of the browser.
 */
export function Picture({
  id,
  width,
  alt = "",
  className,
}: {
  id: string;
  width?: Width;
  /** For a picture that stands alone. Beside the piece's name it says nothing new. */
  alt?: string;
  className?: string;
}) {
  const size = pictureSizes[width ?? "piece"];
  const style = { "--picture": `${size.width} / ${size.height}` } as CSSProperties;
  if (!pictures[id]?.includes(width ?? null)) {
    return <span aria-hidden="true" className={cn("block", plate, className)} style={style} />;
  }
  return (["light", "dark"] as const).map((mode) => (
    // biome-ignore lint/performance/noImgElement: a static export has nothing that makes other sizes
    <img
      key={mode}
      src={pictureSrc(id, mode, width)}
      alt={alt}
      {...size}
      loading="lazy"
      decoding="async"
      className={cn(
        // The site as a wireframe is grey, and so is what stands on it.
        "h-auto object-cover [.wireframe_&]:grayscale",
        plate,
        mode === "light" ? "block dark:hidden" : "hidden dark:block",
        className,
      )}
      style={style}
    />
  ));
}
