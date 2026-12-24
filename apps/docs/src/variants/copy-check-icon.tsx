import { CopyCheckIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type copyCheckIcon from "../content/items/copy-check-icon.ts";

export default function CopyCheckIconVariant({
  state,
  ...props
}: CombinationOf<typeof copyCheckIcon>) {
  return <CopyCheckIcon {...props} on={state === "on"} />;
}
