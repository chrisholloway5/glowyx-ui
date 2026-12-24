import { CharacterCount } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type characterCount from "../content/items/character-count.ts";

const counts = { default: 12, "near the limit": 37, "over the limit": 46 };

export default function CharacterCountVariant({
  variant,
  unit,
  state,
}: CombinationOf<typeof characterCount>) {
  return (
    <div className="w-44">
      <CharacterCount
        max={40}
        variant={variant}
        unit={unit}
        value={(unit === "words" ? "plum " : "a").repeat(counts[state])}
      />
    </div>
  );
}
