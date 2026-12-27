import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-paste-preview",
  title: "Data Grid Paste Preview",
  description: "Asks before a large block is pasted into a Data Grid, and says what won't work.",
  exports: ["PastePreview", "PastePreviewLabels", "PastePreviewProps"],
} as const satisfies Item;
