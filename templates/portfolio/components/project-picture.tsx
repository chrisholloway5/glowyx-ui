import { Image, type ImageProps } from "glowyx-ui";
import type { Picture } from "@/content/projects";

export interface ProjectPictureProps extends Omit<ImageProps, "src" | "alt"> {
  picture: Picture;
  /** How wide it is shown, for the browser to choose a file: "(min-width: 64rem) 40vw, 100vw". */
  sizes: string;
  /** For a picture that people see first: it is loaded at once. */
  first?: boolean;
}

/** A picture in the place that it needs, so that nothing moves when it arrives. */
export function ProjectPicture({ picture, first = false, ...props }: ProjectPictureProps) {
  const { src, srcSet, width, height, alt, colour } = picture;
  return (
    <Image
      {...{ src, srcSet, width, height, alt }}
      shape="square"
      placeholder={colour ? { color: colour } : "surface"}
      loading={first ? "eager" : "lazy"}
      fetchPriority={first ? "high" : "auto"}
      {...props}
    />
  );
}
