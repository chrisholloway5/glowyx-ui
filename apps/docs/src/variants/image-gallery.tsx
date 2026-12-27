import { ImageGallery } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type imageGallery from "../content/items/image-gallery.ts";

const draw = (leaf: string, pot: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><path fill="#dfe8e2" d="M0 0h600v800H0z"/><path fill="${leaf}" d="M300 520C120 420 120 220 180 120c60 90 110 180 120 280 10-120 60-230 130-300 60 140 40 320-130 420z"/><path fill="${pot}" d="M190 520h220l-30 180H220z"/></svg>`,
  )}`;

const items = [
  { src: draw("#4c7a5c", "#b4532a"), alt: "A plant in a red pot" },
  { src: draw("#6d8f3f", "#2b4a74"), alt: "A plant in a blue pot" },
  { src: draw("#2f5d62", "#c79f6f"), alt: "A plant in a brown pot" },
];

export default function ImageGalleryVariant({
  thumbnails,
  fit,
  zoom,
}: CombinationOf<typeof imageGallery>) {
  return (
    <ImageGallery
      label="Plants"
      items={items}
      thumbnails={thumbnails}
      fit={fit}
      zoom={zoom}
      className="w-72 max-w-full"
    />
  );
}
