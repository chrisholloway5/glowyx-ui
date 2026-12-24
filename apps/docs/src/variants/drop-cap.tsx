import { DropCap } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type dropCap from "../content/items/drop-cap.ts";

export default function DropCapVariant({ variant, lines, tone }: CombinationOf<typeof dropCap>) {
  return (
    <div className={variant === "margin" ? "w-72 md:ps-24" : "w-48"}>
      <DropCap variant={variant} lines={lines} tone={tone} className="text-sm">
        Snow fell all night, and by the morning the square was white and quiet. Then came the first
        sledge, and after it every child in the town.
      </DropCap>
    </div>
  );
}
