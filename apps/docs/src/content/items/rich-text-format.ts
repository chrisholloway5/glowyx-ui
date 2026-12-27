import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "rich-text-format",
  title: "Rich Text Format",
  description:
    "What a rich text may hold: writes it as HTML or JSON, and keeps it to what is allowed.",
  size: {
    limit: 4_500,
    why: "It writes HTML that says the same when it is read again, has the editor's divider and picture, and goes over everything that comes into a text.",
  },
} as const satisfies Item;
