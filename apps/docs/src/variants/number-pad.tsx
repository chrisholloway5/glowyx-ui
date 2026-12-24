import { NumberPad } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type numberPad from "../content/items/number-pad.ts";

export default function NumberPadVariant({ state, ...props }: CombinationOf<typeof numberPad>) {
  return <NumberPad {...props} currency="EUR" locale="en-IE" disabled={state === "disabled"} />;
}
