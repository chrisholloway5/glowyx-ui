import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "mode-signals",
  title: "Clear signals mode",
  description:
    "Status colours over any theme that people who confuse red and green can tell apart.",
  category: "themes",
  keywords: [
    "colour blind",
    "color blind",
    "colorblind mode",
    "deuteranopia",
    "protanopia",
    "tritanopia",
    "status colours",
    "accessibility",
  ],
  usage:
    'import { ThemeScope } from "glowyx-ui";\nimport type { ReactNode } from "react";\n\nexport function Timetable({ clear, children }: { clear: boolean; children: ReactNode }) {\n  return <ThemeScope signals={clear}>{children}</ThemeScope>;\n}',
  notes: [
    {
      id: "colours",
      title: "Which colours",
      text: "Success turns blue, danger a burnt orange, warnings yellow and information grey, each with its label, by day and by night. The soft fills, lines and texts made of them follow, and so do up and down in a chart. All else of the theme stays.",
    },
    {
      id: "offer-it",
      title: "Offer it as a setting",
      text: "About one man in twelve mixes up red and green. Put a switch into your settings, and keep the choice with `ThemeProvider`, which calls it `signals`. The class goes on `html`, or on any part; a theme inside gets the clear colours too, and nothing inside can leave them.",
    },
    {
      id: "own-colours",
      title: "Colours you wrote by hand",
      text: "A green in your own CSS stays green. Use the theme's colours for whatever has a meaning: `bg-success`, `text-destructive`, `var(--chart-up, var(--success))`.",
    },
    {
      id: "blue-themes",
      title: "With a blue main colour",
      text: "Success and the main button then look alike. That is no harm where each message has its icon and its words, as those of this library do.",
    },
  ],
  examples: ["mode-signals-switch", "mode-signals-before-and-after"],
  exampleTitles: {
    "mode-signals-switch": "A setting in an app",
    "mode-signals-before-and-after": "The same four messages in four kinds of sight",
  },
  accessibility:
    "Any two of the four stay 13 apart or more, measured as CIEDE2000, when protanopia, deuteranopia or tritanopia is simulated; of the default theme's the closest come down to 7. Labels have 5:1 or more. It helps, but it doesn't replace words: say each status with an icon or a word as well.",
} as const satisfies Item;
