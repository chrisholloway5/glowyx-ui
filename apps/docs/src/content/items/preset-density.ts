import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "preset-density",
  title: "Density presets",
  description: "Four densities that change heights and gaps, never the reading size.",
  category: "themes",
  keywords: [
    "density",
    "compact",
    "comfortable",
    "dense table",
    "touch targets",
    "spacing",
    "size",
  ],
  usage:
    'export function StockList() {\n  return (\n    <div className="density-compact">\n      <Input aria-label="Search the stock" />\n      <Button>Add an item</Button>\n    </div>\n  );\n}',
  notes: [
    {
      id: "values",
      title: "The four",
      text: "A button and a field are 32, 36, 40 and 48 pixels high: `density-compact`, `density-cozy`, `density-normal` and `density-touch`. Small and large ones follow, and so do the rows of a table and of a menu, the space in cards and dialogs, and the gaps in a form. The text keeps its size. `density-normal` is the default. You need it only to take a part back to it.",
    },
    {
      id: "where",
      title: "On the page or on a part",
      text: "Put the class on `html` for the whole page, menus and dialogs included, or on any element for what is inside it. The nearest one counts, so a compact table can stand in a page made for touch. A menu opens at the end of the page, outside the part: with Theme Scope it takes the density along.",
      code: '<ThemeScope density="compact">\n  <OrderTable />\n</ThemeScope>',
    },
    {
      id: "fingers",
      title: "Under a finger",
      text: "Where the finger is the main pointer, as on a tablet, `density-compact` is as high as `density-cozy`. If it has to stay compact there too, put `density-force` beside it.",
      code: '<div className="density-compact density-force">…</div>',
    },
    {
      id: "your-own",
      title: "Your own values",
      text: "Each density is a set of variables, such as `--glowyx-control-md` for the height of a button. Set one on the same element with `style`, or in a rule outside a layer, and it wins over the preset. In your own markup, read them too: `gap-(--glowyx-gap-stack,0.75rem)`.",
      lang: "css",
      code: ".till {\n  --glowyx-control-md: 3.5rem;\n}",
    },
  ],
  examples: ["preset-density-switch", "preset-density-all", "preset-density-nested"],
  exampleTitles: {
    "preset-density-switch": "One list in all four",
    "preset-density-all": "Side by side",
    "preset-density-nested": "A compact table on a till",
  },
  accessibility:
    "In every density what can be pressed is 24 pixels high or more, the least that WCAG 2.5.8 asks for. In `density-touch` buttons and fields are 40 or more, and a button that holds only a small icon is 32. The text is as large in all four, so a dense page is as easy to read as a wide one.",
} as const satisfies Item;
