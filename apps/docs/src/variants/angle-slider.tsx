import { AngleSlider, AngleSliderMark, AngleSliderValue } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type angleSlider from "../content/items/angle-slider.ts";

export default function AngleSliderVariant({
  variant,
  size,
  range,
  marks,
  value,
  state,
}: CombinationOf<typeof angleSlider>) {
  const part = range === "part of a circle";
  const max = part ? 100 : 360;
  const places = [0, max / 4, max / 2, (max * 3) / 4, ...(part ? [max] : [])];
  return (
    <AngleSlider
      aria-label="Direction"
      variant={variant}
      size={size}
      startAngle={part ? 225 : 0}
      endAngle={part ? 135 : 360}
      max={max}
      defaultValue={part ? 60 : 135}
      marks={marks === "ticks" ? places : []}
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      locale="en-US"
    >
      {marks === "labels" &&
        places.map((place) => (
          <AngleSliderMark key={place} value={place}>
            {place}
          </AngleSliderMark>
        ))}
      {value !== "hidden" && <AngleSliderValue input={value === "input"} />}
    </AngleSlider>
  );
}
