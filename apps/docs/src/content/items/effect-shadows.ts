import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "effect-shadows",
  title: "Shadows",
  description: "Forty-eight shadows as classes, in eight characters and six heights.",
  category: "themes",
  keywords: ["box shadow", "elevation", "depth", "drop shadow", "neubrutalism", "soft shadow"],
  usage:
    'export function Ticket() {\n  return (\n    <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-deep-3">\n      Row 9, seat 14\n    </div>\n  );\n}',
  notes: [
    {
      id: "names",
      title: "Which is which",
      text: "`shadow-<character>-<height>`: the characters are `soft`, `crisp`, `quiet`, `deep`, `tinted`, `long`, `hard` and `lifted`, the heights go from 1, on the page, to 6, far above it. One character for a whole app looks best, with the height by how far a thing floats.",
    },
    {
      id: "on-components",
      title: "On a component",
      text: "The class wins over a shadow that a component has already, wherever the two stand, and a focus ring stays. It works with `hover:` and `dark:` too, but not with `before:` or `after:`: give the shadow to an element of its own.",
      code: '<Card className="shadow-long-4 dark:shadow-crisp-2" />',
    },
    {
      id: "variables",
      title: "One place for all",
      text: "`--shadow-color` colours every shadow, `--glowyx-shadow-strength` makes them stronger, and at 0 they are gone. At night they are twice as strong by themselves, as a shadow hardly shows on a dark page. The hard ones have the colour of the text, or what `--glowyx-shadow-hard` says. Tailwind's `shadow-red-500` does nothing here.",
      code: ":root {\n  --shadow-color: oklch(0.25 0.06 40);\n  --glowyx-shadow-strength: 1.4;\n}",
      lang: "css",
    },
    {
      id: "theme-shadows",
      title: "The theme's own shadows",
      text: "The file also has the shadow variables of the theme as classes: `shadow-step-xs` to `shadow-step-2xl`, `shadow-inset-sm` to `shadow-inset-lg`, and by what they are for, `shadow-role-control`, `shadow-role-card`, `shadow-role-popup`, `shadow-role-dialog`, `shadow-role-floating` and `shadow-role-drag`. A theme that changes `--glowyx-shadow-popup` changes `shadow-role-popup` with it. The roles look like the components do, so but for `drag` they don't follow `--shadow-color` and `--glowyx-shadow-strength` until a theme gives them a shadow that does.",
    },
  ],
  examples: [
    "effect-shadows-all",
    "effect-shadows-hover",
    "effect-shadows-strength",
    "effect-shadows-right-to-left",
  ],
  accessibility:
    "A shadow is decoration. Where the edge of a thing matters, give it a border as well: shadows are gone in forced colours, and hardly show on a dark page. Never let a shadow alone say that something is chosen.",
} as const satisfies Item;
