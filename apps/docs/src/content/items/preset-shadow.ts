import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "preset-shadow",
  title: "Depth presets",
  description: "Six kinds of depth: flat, line, quiet, soft, deep and hard.",
  category: "themes",
  keywords: ["shadow", "elevation", "flat design", "neobrutalism", "border", "surface"],
  usage:
    'export function Plans() {\n  return (\n    <section className="depth-soft">\n      <Card>\n        <CardTitle>For one</CardTitle>\n      </Card>\n    </section>\n  );\n}',
  notes: [
    {
      id: "values",
      title: "The six",
      text: "`depth-flat` has no shadows, and no line around a card: its surface is a step darker than the page, or lighter at night. `depth-line` has strong lines and no shadows. `depth-quiet` is the default. `depth-soft` has wide, pale shadows and `depth-deep` dark ones that reach far. `depth-hard` has lines of 2px and shadows without blur, like cut card.",
    },
    {
      id: "what-follows",
      title: "What follows",
      text: "Buttons, fields, cards, menus, popovers, messages, dialogs and rows that are being dragged, each in proportion to the others. A shadow of your own from `className` stays.",
    },
    {
      id: "popups",
      title: "Popups without a shadow",
      text: "In the flat and the line one, menus and dialogs have a line around them, or nobody could tell them from the page. Set the class on the `html` element, or use ThemeScope for a part: it hands the class to the popups, which are drawn at the end of the page.",
    },
    {
      id: "hard",
      title: "Room for the hard one",
      text: "A card in `depth-hard` has a margin of 4px at the end and below, so that a box that scrolls doesn't cut its shadow. A margin that you give it wins, so leave the 4px in yours. A button goes down into its shadow while it is pressed.",
    },
    {
      id: "own",
      title: "Shadows of your own",
      text: 'Each kind reads a variable: `--glowyx-shadow-control` for buttons and fields, `--glowyx-shadow-card`, `--glowyx-shadow-popup`, `--glowyx-shadow-dialog` and `--glowyx-shadow-drag`. They count in every depth but the quiet one, which looks as if there were no class at all. Set them on the element that has the class, as in `<main className="depth-soft my-page">`: a rule of your own wins over it.',
      code: ".my-page {\n  --glowyx-shadow-card: 0 2px 8px oklch(0.3 0.05 155 / 0.12);\n}",
    },
  ],
  examples: ["preset-shadow-switch", "preset-shadow-all"],
  exampleTitles: {
    "preset-shadow-switch": "A card and a menu in all six",
    "preset-shadow-all": "Side by side",
  },
  accessibility:
    "No shadow is needed to understand a page: popups have a line where they have no shadow, and fields keep their edge in every one. Forced colours draw no shadows at all, and every surface that needs an edge has one there.",
} as const satisfies Item;
