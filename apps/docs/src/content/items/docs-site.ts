import type { Item } from "../item.ts";

export default {
  kind: "template",
  id: "docs-site",
  title: "Documentation",
  description: "A handbook for a product: guides and reference from Markdown files, with a search.",
  category: "templates",
  keywords: [
    "docs",
    "user guide",
    "manual",
    "knowledge base",
    "api documentation",
    "developer docs",
    "markdown website",
  ],
  trades: ["software"],
  since: "0.3.0",
  pages: [
    {
      path: "/",
      title: "First page",
      does: "Shows what the product does with a few lines of code, lists every sheet of the handbook with a sentence, and says what is new.",
      sections: [],
    },
    {
      path: "/docs/start/first-plot",
      title: "A sheet",
      does: "Holds one guide. A list beside it follows the reading, code can be copied in the language somebody chose, and a block at its foot says how current it is and leads on.",
      sections: [],
    },
    {
      path: "/docs/reference/sheet",
      title: "Reference",
      does: "Says of every call what it takes and gives back, in tables, with examples whose languages change together.",
      sections: [],
    },
    {
      path: "/docs/2/start/first-plot",
      title: "An older version",
      does: "Keeps the handbook of an older version, and says so on every sheet. The menu of versions stays on the sheet one reads.",
      sections: [],
    },
    {
      path: "/changelog",
      title: "What's new",
      does: "Lists every version with what people have to change on top. They can search it, look at one kind of change, and follow it by feed.",
      sections: ["changelog-page"],
    },
    {
      path: "/404",
      title: "For a wrong address",
      does: "Guesses which sheet was meant, among all versions.",
      sections: ["not-found-page"],
    },
  ],
  libs: ["feed-xml"],
  look: {
    pairing: "font-pairing-scoreboard",
    settings: {
      brand: "emerald",
      gray: "sage",
      corners: "square",
      depth: "line",
      density: "compact",
      motion: "quick",
    },
  },
  makeItYours: [
    {
      text: "Every page of the handbook is a Markdown file in `content/handbook/`. The numbers in the names of folders and files give the order, and the menu, the search, the sitemap and the links to the next sheet follow.",
    },
    {
      text: "Code in several languages is written as blocks that follow each other. Whoever picks a language has it on every page.",
      code: '```js tab="JavaScript"\npage.circle([105, 148.5], 40);\n```\n\n```python tab="Python"\npage.circle((105, 148.5), 40)\n```',
    },
    {
      text: "A link to another sheet names its file, as in `[Sizes](2-paper-and-coordinates.md#sizes)`. When the file or the heading isn't there, the build stops and says where.",
    },
    {
      text: "The name, the web address and the versions stand in `content/product.ts`, and the small words of buttons and labels in `content/words.ts`.",
    },
    {
      text: "Pictures lie in `public/pictures/`. The line drawings are worked out in `content/drawings.tsx`, and that of the first page in `content/figure.ts`, from the same numbers as the code beside it.",
    },
    {
      text: "The look stands in `content/look.ts` and `app/look.css`. Two places don't follow a new colour by themselves: `colour` in `content/product.ts` and `app/icon.svg`. Other typefaces also go into `app/fonts.ts`, which fetches them early.",
    },
    {
      text: "The site runs without a server. Only the question whether a sheet helped needs one: put your request into `lib/feedback.ts`.",
    },
  ],
  size: {
    limit: 335_000,
    why: "A sheet has a search, tabs for its code, a list that follows the reading and, on a phone, a menu.",
  },
  accessibility:
    "Each page has one h1 and a title of its own, and begins with a link to its content. Drawings say in words what they show. The line that the pen draws beside the list of headings says nothing that the list doesn't say too.",
  motion:
    "The drawing on the first page is plotted once, in under five seconds. With reduced motion it is there from the start.",
} as const satisfies Item;
