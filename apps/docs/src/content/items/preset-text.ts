import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "preset-text",
  title: "Text size presets",
  description: "Four text sizes for a page or a part of it, on top of what the browser is set to.",
  category: "themes",
  keywords: ["font size", "text size", "large text", "zoom", "type scale", "accessibility"],
  usage:
    'export function Help() {\n  return (\n    <article className="letters-large">\n      <h2 className="text-lg">Opening times</h2>\n      <p className="text-sm">We are open from 9 to 17, and until 20 on Thursday.</p>\n    </article>\n  );\n}',
  notes: [
    {
      id: "values",
      title: "The four",
      text: "`letters-small` is 0.9375 times the usual size, `letters-normal` is the default, `letters-large` is 1.125 and `letters-largest` 1.25 times as large. They come on top of what the reader's browser is set to, and never replace it. In the small one nothing over 12px goes under 12px, and what is smaller already stays as it is.",
    },
    {
      id: "what-follows",
      title: "What follows",
      text: "The text of every component, and line heights with it. With Tailwind your own `text-sm`, `text-lg` and so on follow as well, also where your theme has given them other sizes. The height of a button and of a field stays: it has room for the largest text. Take `density-touch` with it where they should grow too. Text without a size, such as a bare `p`, stays as the browser has it.",
    },
    {
      id: "copied",
      title: "With copied files",
      text: "Tailwind's sizes follow by a rule in the package's `theme.css`, which the CLI doesn't copy. Without it buttons, fields and headings follow and most other text doesn't. Copy the rule that sets `--text-xs` to `--text-9xl` from that file into your stylesheet.",
    },
    {
      id: "own",
      title: "Your own text",
      text: "A size that you write yourself follows if it reads the same factor.",
      code: ".price {\n  font-size: calc(2.5rem * var(--glowyx-type-scale, 1));\n}",
    },
    {
      id: "between",
      title: "Any size in between",
      text: "Set `--glowyx-type-scale` in the `style` of the element that has the class, for a setting with finer steps. A theme may have a factor of its own, `--glowyx-type-base`, and the two are multiplied. With Tailwind it counts inside one of the four classes, so give the page `letters-normal`.",
      code: '<html className="letters-normal" style={{ "--glowyx-type-scale": 1.0625 }}>',
    },
    {
      id: "fields",
      title: "Fields on a phone",
      text: "The text of a field is never under 16px on a small screen or under a finger, in the small size too. Below that, iOS zooms the page when somebody taps the field.",
    },
  ],
  examples: ["preset-text-setting", "preset-text-all"],
  exampleTitles: {
    "preset-text-setting": "A setting in an app",
    "preset-text-all": "Side by side",
  },
  accessibility:
    "It is no replacement for the zoom of the browser, which works beside it: WCAG 1.4.4 asks for text that can be made twice as large. All sizes are in rem, so a reader who has set larger letters in the browser gets those times the factor. Keep the reader's choice, and set the class on the server or before the page is drawn, or the text jumps.",
} as const satisfies Item;
