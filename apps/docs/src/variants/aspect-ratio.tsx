import { AspectRatio } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type aspectRatio from "../content/items/aspect-ratio.ts";

const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#c7d2fe"/><circle cx="60" cy="60" r="56" fill="#a5b4fc"/><circle cx="60" cy="60" r="34" fill="#4338ca"/></svg>',
)}`;

export default function AspectRatioVariant({ ratio, fit }: CombinationOf<typeof aspectRatio>) {
  return (
    <AspectRatio ratio={ratio} fit={fit} className="w-44">
      {/* biome-ignore lint/performance/noImgElement: a framework's image component takes the same props. */}
      <img src={picture} alt="A round window" />
    </AspectRatio>
  );
}
