import { ChevronToggleIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type chevronToggleIcon from "../content/items/chevron-toggle-icon.ts";

export default function ChevronToggleIconVariant({
  state,
  ...props
}: CombinationOf<typeof chevronToggleIcon>) {
  return <ChevronToggleIcon {...props} on={state === "on"} />;
}
