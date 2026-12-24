import { VirtualList } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type virtualList from "../content/items/virtual-list.ts";

const towns = ["Aveiro", "Bergen", "Cork", "Delft", "Evora", "Fano", "Ghent", "Hoorn", "Izola"];
const items = Array.from({ length: 90 }, (_, index) => ({
  id: index,
  name: `${towns[index % towns.length]} ${index + 1}`,
}));
const groups = [0, 3, 30, 60].map((index, place) => ({ index, label: `Region ${place + 1}` }));

export default function VirtualListVariant({
  columns,
  groups: grouping,
  state,
}: CombinationOf<typeof virtualList>) {
  const auto = columns === "auto";
  return (
    <VirtualList
      items={state === "empty" ? [] : items.slice(0, state === "loading-more" ? 3 : undefined)}
      getKey={({ id }) => id}
      columns={auto ? "auto" : 1}
      minColumnWidth={88}
      groups={grouping === "on" ? groups.slice(0, state === "loading-more" ? 1 : undefined) : []}
      initialKey={state === "scrolled" ? 40 : undefined}
      loading={state === "loading-more"}
      empty="No towns yet"
      gap={auto ? 8 : 0}
      estimate={36}
      label={`Towns, ${state}`}
      height={180}
      className="w-60 rounded-lg border border-border"
    >
      {({ name }) => (
        <p
          className={
            auto
              ? "rounded-md bg-muted px-2 py-3 text-center text-sm"
              : "flex h-9 items-center px-3 text-sm"
          }
        >
          {name}
        </p>
      )}
    </VirtualList>
  );
}
