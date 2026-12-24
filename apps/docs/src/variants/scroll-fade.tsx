import { ScrollFade } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type scrollFade from "../content/items/scroll-fade.ts";

const rows = ["Anchovies", "Barley", "Capers", "Dates", "Endives", "Figs", "Garlic"];

const boxes = {
  x: "h-12 w-36 whitespace-nowrap",
  y: "h-28 w-28",
  both: "h-28 w-36 whitespace-nowrap",
};

export default function ScrollFadeVariant({
  axis,
  variant,
  edges,
}: CombinationOf<typeof scrollFade>) {
  return (
    <ScrollFade
      axis={axis}
      variant={variant}
      edges={edges}
      size={6}
      aria-label={`${axis}, ${variant}, ${edges}`}
      className={`${boxes[axis]} rounded-md border border-border p-2 text-sm`}
    >
      {axis === "x" ? (
        rows.join(", ")
      ) : (
        <ul>
          {rows.map((row) => (
            <li key={row}>{axis === "both" ? `${row}, two for each guest` : row}</li>
          ))}
        </ul>
      )}
    </ScrollFade>
  );
}
