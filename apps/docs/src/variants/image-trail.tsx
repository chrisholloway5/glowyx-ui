import { ImageTrail } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type imageTrail from "../content/items/image-trail.ts";

const colours = ["#4f7396", "#e59a7c", "#4d7d5b", "#e3b04b", "#2b3d6e"];
const pictures = colours.map((colour) => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><path fill="${colour}" d="M0 0h400v300H0z"/><circle cx="280" cy="100" r="40" fill="#fff" opacity=".7"/></svg>`,
  )}`,
}));

export default function ImageTrailVariant({ rest, size }: CombinationOf<typeof imageTrail>) {
  return (
    <ImageTrail
      images={pictures}
      rest={rest}
      size={size}
      className="grid h-56 w-full min-w-64 place-items-center rounded-xl border border-border"
    >
      <span className="rounded-md bg-background px-3 py-1.5 font-medium text-sm">Our work</span>
    </ImageTrail>
  );
}
