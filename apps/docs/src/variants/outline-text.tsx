import { OutlineText } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type outlineText from "../content/items/outline-text.ts";

export default function OutlineTextVariant({
  fill,
  thickness,
  direction,
  state,
}: CombinationOf<typeof outlineText>) {
  return (
    <p className="font-extrabold text-7xl">
      <OutlineText
        fill={fill}
        thickness={thickness}
        direction={direction}
        filled={state === "filled"}
      >
        Tide
      </OutlineText>
    </p>
  );
}
