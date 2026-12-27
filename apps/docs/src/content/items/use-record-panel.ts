import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-record-panel",
  title: "useRecordPanel",
  description: "Holds which record of a table is open, fetches it, and keeps the address in step.",
  exports: [
    "RecordPanelChangeDetails",
    "RecordPanelModel",
    "UseRecordPanelOptions",
    "useRecordPanel",
  ],
  size: {
    limit: 2700,
    why: "The place in the list with its gaps, the pages of a server, the record that is fetched and the browser's history hang together: each step asks all four.",
  },
} as const satisfies Item;
