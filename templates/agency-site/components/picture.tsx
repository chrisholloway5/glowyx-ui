import { pictureOf } from "@/lib/pictures";

export interface PictureProps {
  /** A file of public/pictures/. */
  file: string;
  /** What it shows, or "" where it is an ornament. */
  alt: string;
  /** How wide it stands, so that a browser takes the right file: "(min-width: 64rem) 50vw, 100vw". */
  sizes: string;
  /** For the one that everybody sees first. */
  isFirst?: boolean;
  className?: string;
}

/** A picture with its smaller files. The page keeps its place until it comes. */
export function Picture({ file, alt, sizes, isFirst = false, className }: PictureProps) {
  const { src, srcSet, width, height } = pictureOf(file);
  return (
    // biome-ignore lint/performance/noImgElement: a site of files has no server that makes others from it
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet && sizes}
      width={width}
      height={height}
      alt={alt}
      loading={isFirst ? "eager" : "lazy"}
      fetchPriority={isFirst ? "high" : undefined}
      decoding="async"
      className={className}
    />
  );
}
