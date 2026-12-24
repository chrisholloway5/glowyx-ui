import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "preset-gray",
  title: "Grey presets",
  description: "Six casts for the greys of a page: neutral, cool, violet, green, sand or clay.",
  category: "themes",
  keywords: ["gray", "neutral", "slate", "zinc", "stone", "warm grey", "cool grey", "base colour"],
  usage:
    'import { ThemeScope } from "glowyx-ui";\nimport type { ReactNode } from "react";\n\nexport function Reader({ children }: { children: ReactNode }) {\n  return (\n    <ThemeScope gray="sand" className="rounded-lg p-6">\n      {children}\n    </ThemeScope>\n  );\n}',
  notes: [
    {
      id: "which",
      title: "Which is which",
      text: "`grays-gray` has no hue at all, `grays-slate` is cool like steel, `grays-heather` has a trace of violet, `grays-sage` one of green, `grays-sand` is warm, and `grays-clay` a little redder. Put one on `html`, or on any part. `ThemeScope` and `ThemeProvider` take the name as `gray`.",
    },
    {
      id: "with-a-brand",
      title: "With a main colour",
      text: "The grey and the main colour are two choices, so the two presets go together in any mixture. A theme on the same element keeps its main colour, its accent, its corners and its shadows, and gets quiet greys.",
      code: '<html lang="en" className="grays-sand brand-emerald">',
    },
    {
      id: "changes",
      title: "What changes",
      text: "The page, cards, popups, lines, the edges of fields, quiet fills and all words. Each keeps its lightness, so contrast stays as it is; at night muted words are a little lighter. Cards stay white by day: a cast on them would make photographs look wrong.",
    },
    {
      id: "own-greys",
      title: "Greys of your own",
      text: "With the package, a `--background` that your own CSS sets in no layer wins over these classes. A file that the shadcn CLI copied is in no layer itself, so there a class wins, also over the greys that `init` wrote.",
    },
  ],
  examples: ["preset-gray-pair", "preset-gray-all"],
  exampleTitles: {
    "preset-gray-pair": "A grey and a main colour, chosen apart",
    "preset-gray-all": "One page on all six, by day and by night",
  },
  accessibility:
    "With each of the six, over the default theme and with every brand colour, words have at least 4.5:1 and the edges of fields 3:1, by day and by night. The cast is faint, so never let it alone tell two things apart.",
} as const satisfies Item;
