import { SortableTree } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type sortableTree from "../content/items/sortable-tree.ts";

const pages = [
  { id: "about", label: "About us", children: [{ id: "team", label: "Team" }] },
  { id: "contact", label: "Contact" },
];

export default function SortableTreeVariant({
  state,
  ...props
}: CombinationOf<typeof sortableTree>) {
  return (
    <SortableTree
      label="Pages"
      defaultValue={pages}
      disabled={state === "disabled"}
      className="min-w-52"
      {...props}
    />
  );
}
