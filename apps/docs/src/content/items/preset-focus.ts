import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "preset-focus",
  title: "Focus presets",
  description: "Five focus styles that are all strong enough to find at a glance.",
  category: "themes",
  keywords: ["focus ring", "focus visible", "outline", "keyboard", "accessibility", "wcag"],
  shown: "focus-style-block",
  usage:
    'export function Banner() {\n  return (\n    <div className="focus-style-double bg-primary p-6">\n      <Button variant="secondary">See the plans</Button>\n    </div>\n  );\n}',
  notes: [
    {
      id: "values",
      title: "The five",
      text: "`focus-style-ring` is the default: a ring of 3px in the colour of the theme, with a gap of 2px around a button. `focus-style-double` draws a light and a dark line, 2px each. `focus-style-block` fills a button or a link yellow and gives it a thick dark edge below; everything else gets a yellow band. `focus-style-inset` draws its two lines inside. `focus-style-glow` adds a glow to the ring.",
    },
    {
      id: "when",
      title: "Which one where",
      text: "Take the double one on fills in the colour of the ring, such as a banner in the primary colour, and on pictures: one of its two lines stands out from any colour. Take the inset one where a ring outside would be cut off or would lie on its neighbours: in a box with `overflow-hidden`, or in a grid without gaps. The block is the one that nobody misses.",
    },
    {
      id: "keyboard",
      title: "When it shows",
      text: "As without these classes: when the focus comes from the keyboard, and in a field always. A press with the pointer shows none of them on a button.",
    },
    {
      id: "what-follows",
      title: "What follows",
      text: "Buttons, links, fields and all else that draws its ring around itself. What draws it around one of its parts, such as the heading of an Accordion, keeps the plain ring in every style. So does a link in `focus-style-inset`, as words have no room inside; a Checkbox, a Radio Group and a Switch are too small for it as well, and have the two lines outside.",
    },
    {
      id: "own",
      title: "Your own colour and width",
      text: "The ring and the glow take their colour from `--ring`. `--glowyx-ring-width` and `--glowyx-ring-offset` set the width of the ring and its gap. The other three have fixed colours, so that they are as strong in every theme.",
      code: ":root {\n  --glowyx-ring-width: 4px;\n}",
    },
  ],
  examples: ["preset-focus-switch", "preset-focus-all", "preset-focus-inset"],
  exampleTitles: {
    "preset-focus-switch": "One form in all five",
    "preset-focus-all": "Side by side",
    "preset-focus-inset": "Inset in a grid without gaps",
  },
  accessibility:
    "WCAG 2.4.13 asks for a mark as large as a line of 2px all round, with a contrast of 3:1 to how the same place looked before. All five have that on a page, on a card and in the dark. The ring and the glow lose it on a fill of their own colour, so take the double one there. In forced colours the system draws its own outline in each.",
} as const satisfies Item;
