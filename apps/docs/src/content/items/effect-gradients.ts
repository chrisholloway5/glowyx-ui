import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "effect-gradients",
  title: "Gradients",
  description: "Seventy-two gradients as classes, each with the text colour that reads on it.",
  category: "themes",
  keywords: ["gradient background", "linear gradient", "radial gradient", "cover", "swatches"],
  usage:
    'export function Cover() {\n  return (\n    <div className="gradient-candle-flame flex h-48 items-end rounded-xl p-6 text-neutral-950">\n      Evening class\n    </div>\n  );\n}',
  notes: [
    {
      id: "text",
      title: "Text on a gradient",
      text: "The first example shows each name in the text colour for it. 34 take near-black, `text-neutral-950`, and 7 take `text-white`: these have a contrast of 4.5:1 along the whole run, not only at its ends. On the other 31 no colour reads everywhere, so put a panel under the words.",
    },
    {
      id: "direction",
      title: "Direction",
      text: "`gradient-<name>` runs from the upper left to the lower right, or where `--glowyx-angle` points. `radial-<name>` has the same colours from a point, which `--glowyx-gradient-at` moves.",
      code: '<div className="gradient-polar [--glowyx-angle:90deg]" />\n<div className="radial-polar [--glowyx-gradient-at:50%_0%]" />',
    },
    {
      id: "theme",
      title: "The same in every theme",
      text: "These are pictures, so neither a theme nor the dark mode changes them. For a gradient in the theme's own colours take its variables, such as `--glowyx-gradient-brand`.",
    },
  ],
  examples: ["effect-gradients-all", "effect-gradients-cover", "effect-gradients-radial"],
  accessibility:
    "In forced colours the picture is gone, and the words have the system's colours. On paper a browser leaves it out too, but for the seven with white text, which ask to be printed. Never let a gradient alone say that something is chosen.",
} as const satisfies Item;
