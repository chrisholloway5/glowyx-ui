import { Rating, RatingDisplay } from "glowyx-ui";
import { Annoyed, Frown, Heart, Laugh, Meh, Smile } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type rating from "../content/items/rating.ts";

const faces = [
  <Frown key="1" />,
  <Annoyed key="2" />,
  <Meh key="3" />,
  <Smile key="4" />,
  <Laugh key="5" />,
];
const words = ["No answer", "Very bad", "Bad", "All right", "Good", "Very good"];

export default function RatingVariant({
  mode,
  icon,
  step,
  tone,
  size,
  state,
}: CombinationOf<typeof rating>) {
  const heart = icon === "heart" ? <Heart /> : undefined;
  if (mode === "display") {
    return (
      <RatingDisplay
        value={4.3}
        count={128}
        showValue
        tone={tone}
        size={size}
        icon={heart}
        locale="en-US"
      />
    );
  }
  return (
    <Rating
      aria-label="Your rating"
      step={step === "half" ? 0.5 : 1}
      icon={heart}
      icons={icon === "faces" ? faces : undefined}
      labels={icon === "faces" ? (value) => words[value] ?? "" : undefined}
      tone={tone}
      size={size}
      defaultValue={state === "empty" || state === "invalid" ? 0 : step === "half" ? 3.5 : 4}
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
    />
  );
}
