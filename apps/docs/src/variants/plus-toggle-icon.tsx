import { PlusToggleIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type plusToggleIcon from "../content/items/plus-toggle-icon.ts";

export default function PlusToggleIconVariant({
  state,
  ...props
}: CombinationOf<typeof plusToggleIcon>) {
  return <PlusToggleIcon {...props} on={state === "on"} />;
}
