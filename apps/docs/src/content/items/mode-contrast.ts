import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "mode-contrast",
  title: "More contrast mode",
  description: "Lifts any theme to 7:1 text and clear edges when somebody asks for it.",
  category: "themes",
  keywords: [
    "high contrast",
    "prefers-contrast",
    "contrast mode",
    "AAA",
    "7:1",
    "low vision",
    "accessibility",
  ],
  usage:
    'import { ThemeScope } from "glowyx-ui";\nimport type { ReactNode } from "react";\n\nexport function Reader({ clear, children }: { clear: boolean; children: ReactNode }) {\n  return <ThemeScope contrast={clear ? "more" : "system"}>{children}</ThemeScope>;\n}',
  notes: [
    {
      id: "by-itself",
      title: "It works by itself",
      text: "Import the file, and whoever has asked their system for more contrast gets it, as with Increase Contrast on a Mac or an iPhone. No class is needed, and for everybody else nothing changes.",
    },
    {
      id: "setting",
      title: "With a setting in your app",
      text: "`contrast-more` turns it on for the page or for any part, whatever the system says. `contrast-normal` turns it off, on `html` for the whole page and on a part for that part. `ThemeProvider` calls the setting `contrast`, and its value `system` gives no class.",
    },
    {
      id: "what-changes",
      title: "What changes",
      text: "All words take the colour of the text, quiet ones and placeholders too. Lines and the edges of fields get darker by day and lighter by night. Buttons, badges and messages in the main colour or a status colour keep their hue, at half its strength, and their label takes the colour of the page. Quiet fills lose half their tint and get a line. Links are underlined, glass is solid, popups have a line for a shadow, and what is out of use fades less.",
    },
    {
      id: "what-stays",
      title: "What stays",
      text: "The corners, the sizes and the hues of the theme. The colours of a chart stay as well: they have 3:1 already, and closer to the text they would look more like each other. A number that stands on one has 4.5:1. The yellow behind words that a search has found stays too: by night they have 5.5:1 on it.",
    },
    {
      id: "own-colours",
      title: "Colours of your own",
      text: "It is worked out from the colours that a theme or a preset gives. A grey text that you wrote by hand stays grey, so use `text-muted-foreground`, `border-input` and the other colours of the theme. If you set `--primary` on `:root` yourself, set `--glowyx-light-primary` and `--glowyx-dark-primary` in `@layer theme` instead, and this mode follows. A project with copied files keeps its own `--primary` and the rest that shadcn's `init` wrote to `:root`: there this mode changes them only in a part with the class `contrast-more`, and it needs the two sources as well.",
      code: "@layer theme {\n  :root {\n    --glowyx-light-primary: oklch(0.5 0.13 160);\n    --glowyx-dark-primary: oklch(0.78 0.14 160);\n  }\n}",
      lang: "css",
    },
  ],
  examples: ["mode-contrast-switch", "mode-contrast-automatic"],
  exampleTitles: {
    "mode-contrast-switch": "A setting in an app",
    "mode-contrast-automatic": "What follows the system, beside the two classes",
  },
  accessibility:
    "Words have 7:1 or more on the page, on cards, in popups and on the quiet fills, and labels on a filled colour 7.5:1: WCAG 1.4.6. Lines and the edges of fields have 4.5:1. That was measured for the default theme by day and by night, with each brand colour, grey and night preset. Forced colours, which Windows calls contrast themes, are something else: there the system paints, and this file leaves it to it.",
} as const satisfies Item;
