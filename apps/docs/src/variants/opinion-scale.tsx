import { OpinionScale } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type opinionScale from "../content/items/opinion-scale.ts";

const words = {
  5: ["Never", "Rarely", "Sometimes", "Often", "Always"],
  7: ["Awful", "Bad", "Poor", "Fair", "Good", "Great", "Superb"],
};

export default function OpinionScaleVariant({
  labels,
  shape,
  tone,
  size,
  steps,
  orientation,
  state,
}: CombinationOf<typeof opinionScale>) {
  const isWords = labels === "words";
  const wide = isWords && orientation === "horizontal";
  return (
    <OpinionScale
      aria-label="Your opinion"
      min={steps === "11" ? 0 : 1}
      max={steps === "11" ? 10 : Number(steps)}
      points={
        isWords
          ? words[steps === "7" ? 7 : 5].map((label, i) => ({ value: i + 1, label }))
          : undefined
      }
      startLabel="Bad"
      endLabel="Good"
      orientation={orientation}
      shape={shape}
      tone={tone}
      size={size}
      defaultValue={state === "default" || state === "invalid" ? null : 2}
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      className={wide ? "w-136 max-w-full" : "w-72 max-w-full"}
    />
  );
}
