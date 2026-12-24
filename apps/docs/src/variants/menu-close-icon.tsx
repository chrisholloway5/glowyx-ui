import { MenuCloseIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type menuCloseIcon from "../content/items/menu-close-icon.ts";

export default function MenuCloseIconVariant({
  state,
  ...props
}: CombinationOf<typeof menuCloseIcon>) {
  return <MenuCloseIcon {...props} on={state === "on"} />;
}
