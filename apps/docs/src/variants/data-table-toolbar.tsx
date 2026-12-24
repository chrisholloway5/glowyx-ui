import {
  Button,
  DataTableActions,
  DataTableRefresh,
  DataTableSearch,
  DataTableToolbar,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type toolbar from "../content/items/data-table-toolbar.ts";

export default function DataTableToolbarVariant({
  size,
  search,
  state,
}: CombinationOf<typeof toolbar>) {
  return (
    <DataTableToolbar size={size} sticky={state === "sticky"} className="w-80 max-w-full">
      {search !== "none" && (
        <DataTableSearch
          collapsible={search === "collapsible"}
          loading={state === "searching"}
          defaultValue={state === "searching" ? "ash" : ""}
        />
      )}
      <DataTableActions max={2}>
        <DataTableRefresh onRefresh={() => {}} refreshing={state === "refreshing"} />
        <Button variant="outline">Export</Button>
        <Button>New</Button>
      </DataTableActions>
    </DataTableToolbar>
  );
}
