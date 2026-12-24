import { PhotoCollage } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type photoCollage from "../content/items/photo-collage.ts";

const colors = [
  ["#f4c9a4", "#4a5a7c", "A hill in the evening"],
  ["#bcd8ee", "#4c7a5c", "A hill at noon"],
  ["#e9e2d3", "#9a7655", "A hill in autumn"],
  ["#d9e6e4", "#3f6b73", "A hill in the rain"],
  ["#f0d5dc", "#80506a", "A hill in spring"],
  ["#dcdcf0", "#55568a", "A hill in the morning"],
  ["#e8ecd2", "#6d7f3c", "A hill in summer"],
] as const;

const photos = colors.map(([sky, hill, alt]) => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><path fill="${sky}" d="M0 0h900v600H0z"/><circle cx="600" cy="190" r="60" fill="#fffaf0"/><path fill="${hill}" d="M0 480l290-210 210 170 160-110 240 200v70H0z"/></svg>`,
  )}`,
  alt,
  width: 900,
  height: 600,
}));

export default function PhotoCollageVariant({
  photos: count,
  ...look
}: CombinationOf<typeof photoCollage>) {
  return (
    <PhotoCollage photos={photos.slice(0, Number(count))} max={5} className="w-72" {...look} />
  );
}
