import { Field, Slider, SliderBubble, SliderMarks } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/slider-scale.ts";

export default function SliderScaleVariant({
  marks,
  bubble,
  tone,
  size,
  thumbs,
  orientation,
  state,
}: CombinationOf<typeof item>) {
  return (
    <Field
      invalid={state === "invalid"}
      disabled={state === "disabled"}
      className={orientation === "vertical" ? "w-32" : "w-56"}
    >
      <Slider
        orientation={orientation}
        tone={tone}
        size={size}
        defaultValue={thumbs === "range" ? [20, 60] : 40}
        thumbLabels={thumbs === "range" ? ["Lowest", "Highest"] : ["Level"]}
        step={10}
      >
        {bubble === "always" && <SliderBubble show="always" />}
        {marks !== "none" && (
          <SliderMarks values={[0, 20, 40, 60, 80, 100]} labels={marks === "labels"} />
        )}
      </Slider>
    </Field>
  );
}
