import { addressOf } from "@/content/paper";
import { sizeOfPicture } from "@/lib/files";

/**
 * A picture from public/pictures/, by its name. The drawings are wider than any place they stand in, and what
 * matters is in their middle, so every place shows as much of them as it has room for.
 */
export function Picture({
  name,
  alt = "",
  isFirst = false,
  className = "size-full object-cover",
}: {
  name: string;
  /** What it shows. Empty where the words beside it say so already. */
  alt?: string;
  /** At the top of a page, where it is asked for at once. */
  isFirst?: boolean;
  className?: string;
}) {
  return (
    // biome-ignore lint/performance/noImgElement: its size is known, and a drawing has one file for all widths
    <img
      src={addressOf(`/pictures/${name}`)}
      alt={alt}
      {...sizeOfPicture(name)}
      loading={isFirst ? undefined : "lazy"}
      fetchPriority={isFirst ? "high" : undefined}
      decoding="async"
      className={className}
    />
  );
}
