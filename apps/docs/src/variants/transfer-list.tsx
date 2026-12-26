import { TransferList } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type transferList from "../content/items/transfer-list.ts";

const rights = [
  { value: "read", label: "Read" },
  { value: "write", label: "Write" },
  { value: "publish", label: "Publish" },
];

export default function TransferListVariant({
  size,
  actions,
  searchable,
  order,
  state,
}: CombinationOf<typeof transferList>) {
  return (
    <TransferList
      aria-label="Rights"
      items={state === "empty" ? [] : rights}
      defaultValue={state === "empty" ? [] : ["write"]}
      size={size}
      actions={actions}
      searchable={searchable === "yes"}
      sortable={order === "sortable"}
      max={state === "full" ? 1 : undefined}
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      height="8rem"
      className="w-64"
    />
  );
}
