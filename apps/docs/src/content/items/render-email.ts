import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "render-email",
  title: "Render Email",
  description: "Writes a mail out of React elements: HTML for mail programs, and the same as text.",
  exports: ["RenderedEmail", "renderEmail"],
  size: {
    limit: 3800,
    why: "It writes a mail twice, as HTML and as text, and looks through both for what would go wrong. It runs where mails are sent, and no page carries it.",
  },
} as const satisfies Item;
