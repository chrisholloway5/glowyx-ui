import { Slider, SliderLabel, SliderValue } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/slider.ts";

export default function SliderVariant({
  tone,
  size,
  orientation,
  thumbs,
  state,
}: CombinationOf<typeof item>) {
  return (
    <Slider
      tone={tone}
      size={size}
      orientation={orientation}
      disabled={state === "disabled"}
      defaultValue={thumbs === 2 ? [20, 60] : 40}
      thumbLabels={thumbs === 2 ? ["Lowest", "Highest"] : undefined}
      className={orientation === "vertical" ? "h-40" : "w-56"}
    >
      <SliderLabel>Volume</SliderLabel>
      <SliderValue />
    </Slider>
  );
}
