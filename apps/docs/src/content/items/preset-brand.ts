import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "preset-brand",
  title: "Brand colour presets",
  description: "Eighteen colours for buttons, links and focus, over any theme and any grey.",
  category: "themes",
  keywords: ["accent colour", "accent color", "primary", "main colour", "white label", "tenant"],
  usage:
    'import { Button, ThemeScope } from "glowyx-ui";\n\nexport function Booking() {\n  return (\n    <ThemeScope brand="teal" className="rounded-lg p-6">\n      <Button>Book a table</Button>\n    </ThemeScope>\n  );\n}',
  notes: [
    {
      id: "classes",
      title: "On a page, or on a part",
      text: "`brand-<name>` on `html` colours the whole page, on any other element that part alone. `ThemeScope` and `ThemeProvider` take the name as `brand`, and `themeSettings.brand` lists them all for a menu. The nearest class wins. On one element a brand wins over a theme, and a theme further inside keeps its own main colour.",
      code: '<html lang="en" className="brand-teal">',
    },
    {
      id: "day-and-night",
      title: "One shade for day, one for night",
      text: "White has to be readable on a button by day, and nearly black by night, so each name has two shades. By day amber and yellow are a dark gold and lime is an olive, because the bright ones can't carry white. By night all three are bright.",
    },
    {
      id: "what-stays",
      title: "What stays as it is",
      text: "Charts, the accent tint and the colours for success, warnings and errors don't follow. With `brand-red` the main button looks like one that deletes. Let the one that deletes have an outline then.",
      lang: "css",
      code: '[data-slot="button"] {\n  --glowyx-button-danger-fill: var(--background);\n  --glowyx-button-danger-text: var(--destructive);\n  --glowyx-button-danger-line: inset 0 0 0 1px var(--destructive);\n}',
    },
    {
      id: "own-colour",
      title: "A colour of your own",
      text: "With the package, a `--primary` that your own CSS sets in no layer wins over these classes. Give your colour as its two sources in the layer `theme` instead: then the page and its dark parts have it, and a class still changes it. A file that the shadcn CLI copied is in no layer itself, so there a class wins.",
      lang: "css",
      code: "@layer theme {\n  :root {\n    --glowyx-light-primary: oklch(0.5 0.13 155);\n    --glowyx-dark-primary: oklch(0.78 0.14 155);\n  }\n}",
    },
  ],
  examples: ["preset-brand-setting", "preset-brand-customers", "preset-brand-all"],
  exampleTitles: {
    "preset-brand-setting": "Somebody picks the colour",
    "preset-brand-customers": "The colour of each customer",
    "preset-brand-all": "One card in all eighteen",
  },
  accessibility:
    "Over the default theme and every grey preset, the label of a button has at least 5:1 in all eighteen, words in the main colour on the page, on cards and on a quiet fill at least 4.5:1, and the focus ring 3:1. In a menu of colours write the name of each, or give it as the label: a swatch alone says nothing to a screen reader.",
} as const satisfies Item;
