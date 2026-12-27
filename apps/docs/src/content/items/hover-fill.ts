import type { HoverFillOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const hoverFillProps: PropDocs<HoverFillOwnProps> = {
  from: {
    type: '"pointer" | "start" | "bottom" | "center"',
    default: '"pointer"',
    description:
      "Where the colour comes from: the point where the pointer crosses the edge, or always the same place. With pointer it drains to where the pointer leaves.",
  },
  shape: {
    type: '"circle" | "edge"',
    default: '"circle"',
    description: "A growing disc, or a straight front.",
  },
  color: {
    type: "string",
    default: '"var(--primary)"',
    description: "The colour that fills the parent.",
  },
  textColor: {
    type: "string",
    default: '"var(--primary-foreground)"',
    description: "The colour of the parent's words while it is filled.",
  },
  duration: {
    type: "number",
    default: "0.35",
    description: "How long it takes, in seconds, from 0 to 5.",
  },
  current: {
    type: "boolean",
    default: "true",
    description: "Keeps the parent filled while it has aria-current.",
  },
};

export default {
  kind: "effect",
  id: "hover-fill",
  title: "Hover Fill",
  description: "Colour that fills a button or row from the side the pointer comes in.",
  category: "interactive-effects",
  keywords: [
    "button fill animation",
    "direction aware hover",
    "ripple hover",
    "liquid button",
    "background slide",
  ],
  imports: ["Button", "HoverFill"],
  usage:
    'export function Visit() {\n  return (\n    <Button variant="outline" style={{ position: "relative", isolation: "isolate" }}>\n      <HoverFill />\n      Plan a visit\n    </Button>\n  );\n}',
  notes: [
    {
      id: "parent",
      title: "The parent",
      text: "Put Hover Fill first in the button, link or row. That element needs `position: relative` and `isolation: isolate` (Tailwind: `relative isolate`), or the colour lands behind something else. Its corners are followed, and its border is covered.",
    },
    {
      id: "words",
      title: "Words with a colour of their own",
      text: "The parent's text takes `textColor` by itself. Text inside with a colour of its own keeps it, such as a muted line in a card. The parent has `data-filled` while it is filled, so let the text follow:",
      code: '<a className="group relative isolate …">\n  <HoverFill />\n  <span className="text-muted-foreground group-data-filled:text-inherit">…</span>\n</a>',
    },
    {
      id: "current",
      title: "The current page",
      text: "A parent with `aria-current` is filled from the start, before a script has loaded. Its text colour comes with the script. Give it the same colour yourself, and the first paint is right too: `aria-[current=page]:text-primary-foreground`.",
    },
    {
      id: "colours",
      title: "Colours that go together",
      text: "`color` and `textColor` need a contrast of 4.5:1 between them. Primary, muted, secondary and accent each have a partner in the theme that does. For a list, take `var(--muted)` with `var(--foreground)`: a whole row in the primary colour is too loud.",
    },
  ],
  examples: ["hover-fill-button", "hover-fill-menu-rows", "hover-fill-current", "hover-fill-card"],
  picture: { example: "hover-fill-card", hover: "The boathouse" },
  exampleTitles: {
    "hover-fill-menu-rows": "Rows of a list",
    "hover-fill-current": "The current page",
  },
  props: [{ component: "HoverFill", rows: hoverFillProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      from: ["pointer", "start", "bottom", "center"],
      shape: ["circle", "edge"],
      state: ["rest", "current"],
    },
    except: [
      {
        when: { state: ["current"], from: ["start", "bottom", "center"] },
        why: "The current one is filled wholly, wherever the colour comes from.",
      },
      {
        when: { state: ["current"], shape: ["edge"] },
        why: "The current one is filled wholly, so its shape can't be seen.",
      },
    ],
  },
  accessibility:
    "The colour is hidden from screen readers and takes no press. Keyboard focus fills the parent from its middle, and the focus ring stays outside. Being filled says nothing by itself: the current page is told by aria-current. On a touch screen nothing fills, so nothing sticks after a tap. In forced colours and on paper there is no fill.",
  motion:
    "One pass of colour, and one back. A pointer that leaves early turns it round where it is. The words change over while the front passes the middle. With reduced motion the colours cross-fade and nothing moves.",
} as const satisfies Item;
