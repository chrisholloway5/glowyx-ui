import { SortableHandle, SortableItem, SortableList } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type sortableList from "../content/items/sortable-list.ts";

const names: Record<string, string> = { tea: "Tea", milk: "Milk", bread: "Bread" };

export default function SortableListVariant({
  state,
  ...props
}: CombinationOf<typeof sortableList>) {
  return (
    <SortableList
      label="Shopping"
      defaultValue={Object.keys(names)}
      getItemLabel={(id) => names[id] ?? id}
      disabled={state === "disabled"}
      className={props.orientation === "grid" ? "w-[min(20rem,70vw)]" : "min-w-48"}
      {...props}
    >
      {(id) => (
        <SortableItem value={id}>
          {props.variant === "tiles" ? (
            <p className="px-3 pt-12 pb-3">{names[id]}</p>
          ) : (
            <span className="flex-1">{names[id]}</span>
          )}
          <SortableHandle />
        </SortableItem>
      )}
    </SortableList>
  );
}
