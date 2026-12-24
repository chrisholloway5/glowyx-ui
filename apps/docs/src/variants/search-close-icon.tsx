import { SearchCloseIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type searchCloseIcon from "../content/items/search-close-icon.ts";

export default function SearchCloseIconVariant({
  state,
  ...props
}: CombinationOf<typeof searchCloseIcon>) {
  return <SearchCloseIcon {...props} on={state === "on"} />;
}
