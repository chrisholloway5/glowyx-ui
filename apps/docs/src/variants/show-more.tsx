import { ShowMore } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type showMore from "../content/items/show-more.ts";

const long =
  "The boat is out of the water. Two planks near the keel are soft, so they have to come out before we paint. I can bring the oak on Saturday: it has been drying in the barn since spring.";

export default function ShowMoreVariant({
  by,
  fade,
  align,
  size,
  state,
}: CombinationOf<typeof showMore>) {
  return (
    <ShowMore
      {...(by === "lines" ? { lines: 3 } : { height: 66 })}
      fade={fade === "on"}
      align={align}
      size={size}
      defaultOpen={state === "open"}
      hiddenLabel={`(${by}, ${fade}, ${align}, ${size}, ${state})`}
      className="w-56 text-sm"
    >
      {state === "fits" ? "The boat is out of the water." : long}
    </ShowMore>
  );
}
