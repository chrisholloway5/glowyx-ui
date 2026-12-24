import { ImagePlaceholder } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type imagePlaceholder from "../content/items/image-placeholder.ts";

export default function ImagePlaceholderVariant({
  kind,
  tone,
  size,
}: CombinationOf<typeof imagePlaceholder>) {
  return (
    <ImagePlaceholder kind={kind} tone={tone} size={size} ratio={4 / 3} className="w-48 max-w-full">
      No picture yet
    </ImagePlaceholder>
  );
}
