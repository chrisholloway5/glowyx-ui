import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "magazine",
  title: "Magazine",
  description: "TODO: say what it is for in one plain sentence of at most 90 characters.",
  category: "templates",
  keywords: [
    "TODO: three to eight other names for it and jobs people have for it, each a text of its own",
  ],
  // TODO: the version of the package that it comes with, which is the next one.
  since: "0.3.0",
  pages: [
    {
      path: "/",
      title: "Home",
      does: "TODO: say what people can do on this page.",
      sections: ["cta-centered"],
    },
  ],
  // TODO: choose a look that no other template has.
  look: { pairing: "font-pairing-clear", settings: { brand: "blue" } },
  makeItYours: [{ text: "TODO: say what to change first, and where it stands." }],
  accessibility:
    "TODO: say what holds for the whole site, and what somebody who changes it has to keep.",
} as const satisfies Item;
