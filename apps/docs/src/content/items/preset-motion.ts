import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "preset-motion",
  title: "Motion presets",
  description: "Five temperaments, from no movement at all to springy.",
  category: "themes",
  keywords: ["animation", "transition", "speed", "duration", "spring", "reduced motion"],
  usage:
    'export default function Layout({ children }: { children: ReactNode }) {\n  return (\n    <html lang="en" className="motion-quick">\n      <body>{children}</body>\n    </html>\n  );\n}',
  notes: [
    {
      id: "values",
      title: "The five",
      text: "`motion-none` changes everything at once. `motion-calm` takes 1.3 times as long, and what opens only fades, a Drawer too. `motion-normal` is the default. `motion-quick` takes 0.6 times as long. `motion-springy` lets dialogs, popovers, messages and switches swing a little past their end and back, and a button gives way under a press; menus and tooltips stay as they are, as they come too often for that.",
    },
    {
      id: "reduced",
      title: "Who asks for less motion",
      text: "A reader who has set the system to less motion gets none, whichever of the five you choose. So take these for the temper of your app, and not to turn motion off for those who can't bear it: that is done already.",
    },
    {
      id: "work",
      title: "Signs that something works",
      text: "A Spinner and a Progress without a value go on in `motion-none`, or nobody could tell that something is still going on. They fade slowly in and out and don't turn.",
    },
    {
      id: "popups",
      title: "Popups",
      text: "Set the class on the `html` element, or use ThemeScope for a part of the page: it hands the class to the popups, which are drawn at the end of the page.",
    },
    {
      id: "own",
      title: "What follows, and a factor of your own",
      text: "Every change that a component makes with one of Tailwind's `transition` classes, and yours in the same part. Effects that are movement themselves, such as Marquee or Aurora, keep their own speed. For any other factor set `--glowyx-motion` in the `style` of the element that has the class: 0.5 is twice as fast.",
      code: '<html className="motion-normal" style={{ "--glowyx-motion": 0.8 }}>',
    },
  ],
  examples: ["preset-motion-switch", "preset-motion-all"],
  exampleTitles: {
    "preset-motion-switch": "The same dialog in all five",
    "preset-motion-all": "Side by side",
  },
  accessibility:
    "WCAG 2.3.3 asks that movement which isn't needed can be turned off. The setting of the system does that for every component, with and without this file. If you offer the choice in your app as well, `motion-none` is the value for it.",
} as const satisfies Item;
