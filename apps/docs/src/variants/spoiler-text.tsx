import { SpoilerText } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type spoilerText from "../content/items/spoiler-text.ts";

export default function SpoilerTextVariant({
  state,
  hideAgain,
  variant,
}: CombinationOf<typeof spoilerText>) {
  return (
    <p>
      The winner is{" "}
      <SpoilerText variant={variant} defaultOpen={state === "open"} hideAgain={hideAgain === "yes"}>
        the boat from Ostend
      </SpoilerText>
      .
    </p>
  );
}
