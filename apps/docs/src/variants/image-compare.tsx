import { Image, ImageCompare, ImageCompareAfter, ImageCompareBefore } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type imageCompare from "../content/items/image-compare.ts";

const hills = (sky: string, sun: string, far: string, near: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><path fill="${sky}" d="M0 0h600v400H0z"/><circle cx="410" cy="120" r="44" fill="${sun}"/><path fill="${far}" d="M0 280l150-130 130 120 110-80 210 130v80H0z"/><path fill="${near}" d="M0 340l200-60 180 50 220-70v140H0z"/></svg>`,
  )}`;
const day = hills("#c7d2fe", "#fff3d6", "#8b9be0", "#4c5fb8");
const night = hills("#1e1b4b", "#fde68a", "#3b3a86", "#15133a");

export default function ImageCompareVariant({
  mode,
  orientation,
  state,
}: CombinationOf<typeof imageCompare>) {
  return (
    <ImageCompare
      mode={mode}
      orientation={orientation}
      disabled={state === "disabled"}
      beforeLabel="Day"
      afterLabel="Night"
      label="Compare day and night"
      className={mode === "side-by-side" ? "w-100 max-w-full" : "w-72 max-w-full"}
    >
      <ImageCompareBefore>
        <Image src={day} alt="Hills by day" width={600} height={400} />
      </ImageCompareBefore>
      <ImageCompareAfter>
        <Image src={night} alt="The same hills at night" width={600} height={400} />
      </ImageCompareAfter>
    </ImageCompare>
  );
}
