import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "render-email",
  title: "Render Email",
  description:
    "Writes an email out of React elements: HTML for mail programs, and the same as text.",
  exports: ["RenderedEmail", "renderEmail"],
  size: {
    limit: 5600,
    why: "It writes an email twice, as HTML and as text, and looks through both for what would go wrong. It also reads the HTML that an app puts in itself. It runs where emails are sent, and no page carries it.",
  },
} as const satisfies Item;
