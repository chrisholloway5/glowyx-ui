import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "preset-radius",
  title: "Corner presets",
  description: "Seven corner styles, from square to full, for a page or a part of it.",
  category: "themes",
  keywords: ["border radius", "rounded corners", "square corners", "pill", "sharp", "roundness"],
  usage:
    'export function Address() {\n  return (\n    <Card className="corners-small">\n      <CardContent>\n        <Input aria-label="Street" />\n        <Button>Save</Button>\n      </CardContent>\n    </Card>\n  );\n}',
  notes: [
    {
      id: "values",
      title: "The seven",
      text: "`corners-square`, `corners-sharp`, `corners-small`, `corners-medium`, `corners-round`, `corners-large` and `corners-pill` set `--radius` to 0, 2, 6, 10, 16, 24 and 24 pixels, and every corner is worked out from it. `corners-round` is the default. You need it only to take a part back to it.",
    },
    {
      id: "by-role",
      title: "What one number can't do",
      text: "Buttons are pills by themselves. In `corners-sharp` and `corners-small` buttons and badges get the corner of a field instead, or they would look out of place beside cards that are nearly square. In `corners-large` and `corners-pill` a card, a dialog and a Textarea stop at 24 pixels, and in `corners-pill` the fields become pills like the buttons. A radio and a switch stay round in all seven.",
    },
    {
      id: "where",
      title: "On the page or on a part",
      text: "Put the class on `html` for the whole page, menus and dialogs included, or on any element for what is inside it. The nearest one counts. A menu opens at the end of the page, outside the part: with Theme Scope it takes the corners along.",
      code: '<ThemeScope corners="square">\n  <PriceTable />\n</ThemeScope>',
    },
    {
      id: "with-a-theme",
      title: "With a theme of your own",
      text: "On the same element as a theme the preset wins, whichever file comes first. A theme that stands inside the part has its own corners again.",
    },
  ],
  examples: ["preset-radius-switch", "preset-radius-all", "preset-radius-nested"],
  exampleTitles: {
    "preset-radius-switch": "One card in all seven",
    "preset-radius-all": "Side by side",
    "preset-radius-nested": "A square table in a round card",
  },
  accessibility:
    "The ring of the focus follows each corner. A radio stays round and a checkbox square in every preset, so nobody has to guess whether one choice is allowed or several.",
} as const satisfies Item;
