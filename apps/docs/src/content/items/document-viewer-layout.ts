import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "document-viewer-layout",
  title: "Document Viewer Layout",
  description: "Where the pages of a document stand at each zoom, and which of them show.",
} as const satisfies Item;
