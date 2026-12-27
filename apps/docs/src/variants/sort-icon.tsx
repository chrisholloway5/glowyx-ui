import { SortIcon } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type sortIcon from "../content/items/sort-icon.ts";

export default function SortIconVariant(props: CombinationOf<typeof sortIcon>) {
  return <SortIcon {...props} />;
}
