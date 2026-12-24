import { ProgressRing } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/progress-ring.ts";

const goals = [
  { id: "move", label: "Move", value: 28, goal: 40, unit: "min" },
  { id: "focus", label: "Focus", value: 3, goal: 4, unit: "h" },
  { id: "rest", label: "Rest", value: 5, goal: 8, unit: "h" },
  { id: "water", label: "Water", value: 2, goal: 6, unit: "glasses" },
];

export default function ProgressRingVariant({
  rings,
  thickness,
  size,
  state,
}: CombinationOf<typeof item>) {
  return (
    <ProgressRing
      label="Today"
      rings={goals
        .slice(0, rings)
        .map((goal, i) => (state === "over" && i === 0 ? { ...goal, value: 52 } : goal))}
      thickness={thickness}
      size={size}
      locale="en-US"
      className="w-72"
    />
  );
}
