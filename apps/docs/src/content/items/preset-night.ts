import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "preset-night",
  title: "Night presets",
  description: "Two other darks for any theme: dimmed for long hours, true black for OLED screens.",
  category: "themes",
  keywords: ["dim mode", "lights out", "oled", "amoled", "true black", "dark mode", "midnight"],
  usage:
    'import { ThemeScope } from "glowyx-ui";\nimport type { ReactNode } from "react";\n\nexport function Player({ children }: { children: ReactNode }) {\n  return (\n    <ThemeScope mode="dark" night="black" className="p-6">\n      {children}\n    </ThemeScope>\n  );\n}',
  notes: [
    {
      id: "which",
      title: "Which is which",
      text: "`night-dim` lifts everything a little, for long hours beside a lit room. `night-black` makes the page true black, where an OLED screen is off; cards and popups stay a shade above it, or they would have no edge. `night-normal` takes a part back to the theme's own dark. By day none of them does anything.",
    },
    {
      id: "with-dark",
      title: "Together with dark",
      text: "The class only says which dark it is, so the page needs `dark` as well, on the same element, outside or inside. Offer the choice below the one for the mode, as in the first example. `ThemeScope` and `ThemeProvider` take it as `night`.",
      code: '<html lang="en" className="dark night-dim">',
    },
    {
      id: "mixed",
      title: "How the colours come about",
      text: "Both are mixed from the colours that the theme and the grey have for the dark, so there is nothing to add to a theme. `night-dim` puts 5% white into the page, cards, popups, quiet fills and lines, and 10% into the edges of fields, the danger colour and the series of a chart, whose labels turn black. Muted words go halfway to the colour of the text. A theme that is a mid grey at night already hardly gains from it.",
    },
    {
      id: "own-dark",
      title: "A dark of your own",
      text: "The mix starts from the sources `--glowyx-dark-background`, `--glowyx-dark-card` and so on. With the package, a `--background` that your own CSS sets in `.dark` and in no layer wins over these classes, so name your dark colours by their sources instead. With a copied file, keep yours and name the sources as well, as only these classes read them.",
      lang: "css",
      code: "@layer theme {\n  :root {\n    --glowyx-dark-background: oklch(0.17 0.02 250);\n    --glowyx-dark-card: oklch(0.21 0.02 250);\n  }\n}",
    },
  ],
  examples: ["preset-night-setting", "preset-night-all"],
  exampleTitles: {
    "preset-night-setting": "A choice below the dark mode",
    "preset-night-all": "One page in three darks",
  },
  accessibility:
    "Over the default theme, with every grey and every brand colour, words keep at least 4.5:1 and edges, series and the focus ring 3:1 in both. In `night-dim` muted words read better than in the normal dark.",
} as const satisfies Item;
