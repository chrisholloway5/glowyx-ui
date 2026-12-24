import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "effect-lines",
  title: "Lines and edges",
  description: "Fourteen edges for boxes and six dividers as classes.",
  category: "themes",
  keywords: ["gradient border", "dashed border", "divider", "corner marks", "stitched", "outline"],
  usage:
    'export function Coupon() {\n  return (\n    <div className="edge-stitched rounded-xl bg-card p-6 text-card-foreground">\n      <p>Two for one, until Sunday</p>\n      <hr className="rule-dots my-4" />\n      <p>Show this at the till.</p>\n    </div>\n  );\n}',
  notes: [
    {
      id: "edges",
      title: "Edges",
      text: "`edge-<name>` draws a line inside the box, along its rounded corners and over any background. The size of the box stays, and on a component with a border the line takes the border's place. It is drawn in `::before` and `::after`, so the element can't have a `before:` or `after:` of its own, and it is made `relative` unless you place it yourself.",
    },
    {
      id: "rules",
      title: "Dividers",
      text: "`rule-<name>` is for an empty element as wide as what it divides, such as `hr` or a Separator. `fade`, `fade-start`, `double` and `dots` also stand upright, on a Separator that does. `rule-fade-start` fades towards the end of the line, so it turns round where the text runs from right to left.",
    },
    {
      id: "variables",
      title: "Colour and width",
      text: "The lines have the theme's colours: `--border`, `--primary` and the glow colours. `--glowyx-edge-color` gives one line another, `--glowyx-line` another width. `dashed`, `stitched`, `dotted`, `corners` and `brackets` know the corners from `rounded-none` to `rounded-2xl`: for any other, say it in `--glowyx-edge-radius` too. On a border wider than 1px, `--glowyx-edge-out` is its width.",
      code: '<div className="edge-dashed rounded-xl p-6 [--glowyx-edge-color:var(--primary)] [--glowyx-line:2px]" />',
    },
  ],
  examples: ["effect-lines-all", "effect-lines-quote"],
  accessibility:
    "Screen readers pass the lines by, and clicks go through them to what is in the box. In forced colours each becomes a plain line. The lines are decoration: an edge that people need in order to find a field wants a contrast of 3:1, which `border-input` has.",
} as const satisfies Item;
