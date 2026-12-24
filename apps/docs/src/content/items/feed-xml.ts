import type { Item } from "../item.ts";

// Without `exports`: the templates take it from its own file, and it stays out of glowyx-ui.
export default {
  kind: "lib",
  id: "feed-xml",
  title: "Feed XML",
  description:
    "Writes an Atom feed from a list of entries, for changelogs, status, jobs and blogs.",
} as const satisfies Item;
