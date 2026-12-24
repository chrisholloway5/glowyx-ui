import { Tag } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type tag from "../content/items/tag.ts";

const words = {
  default: "Design",
  brand: "New",
  info: "Beta",
  success: "Organic",
  warning: "Fragile",
  error: "Recalled",
  "hue-1": "Music",
  "hue-2": "Travel",
  "hue-3": "Food",
  "hue-4": "Science",
  "hue-5": "History",
  "hue-6": "Theatre",
  "hue-7": "Garden",
  "hue-8": "Film",
};

export default function TagVariant({ variant, tone, size, state }: CombinationOf<typeof tag>) {
  return (
    <Tag
      variant={variant}
      tone={tone}
      size={size}
      disabled={state === "disabled"}
      onRemove={state === "removable" ? () => {} : undefined}
    >
      {words[tone]}
    </Tag>
  );
}
