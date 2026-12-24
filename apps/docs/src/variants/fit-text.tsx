import { FitText } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type fitText from "../content/items/fit-text.ts";

export default function FitTextVariant({ by, grow, lines }: CombinationOf<typeof fitText>) {
  return (
    <div className="h-44 w-56 rounded-md border border-border p-3 text-2xl">
      <FitText
        by={by}
        grow={grow === "true"}
        eachLine={lines === "each"}
        max={by === "box" && grow === "true" ? 80 : undefined}
      >
        {grow === "true" ? "Open\nuntil dusk" : "Open each evening\nuntil dusk"}
      </FitText>
    </div>
  );
}
