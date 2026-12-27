import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "table-model",
  title: "Table Model",
  description: "Types and pure functions that sort, filter, search and page rows of data.",
  exports: [
    "DataColumn",
    "DataTableState",
    "DataValue",
    "TableCellContext",
    "TableEntry",
    "TableFeature",
    "TablePlace",
    "TableSnapshot",
    "TableTextOptions",
    "arrangeColumns",
    "columnGroups",
    "columnLabel",
    "compareValues",
    "facetCounts",
    "filterRows",
    "pageRows",
    "searchRows",
    "sortRows",
  ],
} as const satisfies Item;
