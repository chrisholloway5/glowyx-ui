import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "effect-glass",
  title: "Frosted surfaces",
  description:
    "Twelve see-through surfaces as classes, on which words stay readable whatever is behind.",
  category: "themes",
  keywords: ["glass", "glassmorphism", "backdrop blur", "frosted", "translucent", "acrylic"],
  usage:
    'export function Caption() {\n  return (\n    <div className="glass-medium-card absolute inset-x-4 bottom-4 rounded-lg p-4">\n      The harbour at six in the morning\n    </div>\n  );\n}',
  notes: [
    {
      id: "names",
      title: "Which is which",
      text: "`glass-<strength>-<tint>`: `thin`, `medium` and `thick` let less and less through and blur it more. `card` and `primary` follow the theme and its dark mode, `dark` and `light` look the same in both.",
    },
    {
      id: "text",
      title: "What may stand on it",
      text: "Text in the colour that the class brings has a contrast of 4.5:1 over pure black and pure white, and so over every photo. Muted text has it on `glass-thick-card` only, and coloured text needs a solid surface. `dark` on a light page wants the class `dark` beside it, and `light` on a dark page the class `light`, so that buttons and links inside take the colours of that mode.",
      code: '<div className="glass-medium-dark dark rounded-lg p-4" />',
    },
    {
      id: "weight",
      title: "Use it for what floats",
      text: "A blur costs time with its area, so keep it to bars, menus and captions. Glass inside glass has no blur of its own, only a faint tint. While a parent is faded or moved, a browser may blur nothing: fade the glass itself.",
    },
    {
      id: "variables",
      title: "Denser or clearer",
      text: "`--glowyx-glass-alpha` is 80%, and moves all three strengths by as much as you move it. Below 80% the promise about the text is off. `--glowyx-glass-tint` changes the colour, `--glowyx-blur-md` and `--glowyx-blur-lg` the blur.",
      code: ":root {\n  --glowyx-glass-alpha: 88%;\n}",
      lang: "css",
    },
  ],
  examples: [
    "effect-glass-all",
    "effect-glass-bar",
    "effect-glass-menu",
    "effect-glass-less-transparency",
  ],
  accessibility:
    "For people who ask their system for less transparency or for more contrast the glass is solid, with a line round it. In forced colours it has the system's own surface.",
} as const satisfies Item;
