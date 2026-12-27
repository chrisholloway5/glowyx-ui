import type { TruncateOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<TruncateOwnProps> = {
  children: {
    type: "string",
    description: "The text. Line breaks in it are shown as spaces.",
  },
  at: {
    type: '"end" | "middle" | "start"',
    default: '"end"',
    description:
      "Where the dots go when there is no room. middle is for names whose end tells them apart, start for paths.",
  },
  keepEnd: {
    type: 'number | "extension"',
    default: "8",
    description:
      'With at="middle", how many characters stay at the end. "extension" keeps the ending of a file\'s name, and three characters before it.',
  },
  tooltip: {
    type: "boolean",
    default: "true",
    description: "Shows the whole text in a tooltip when some of it is cut.",
  },
  side: {
    type: '"top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"',
    default: '"top"',
    description: "The side of the text that the tooltip prefers.",
  },
  focusable: {
    type: '"auto" | boolean',
    default: '"auto"',
    description:
      "Whether Tab stops at it, so that the tooltip opens by keyboard. auto does so only when something is cut and no link, button or other control is around it.",
  },
};

export default {
  kind: "component",
  id: "truncate",
  title: "Truncate",
  description: "Shortens a name, path or code to one line and shows all of it on demand.",
  category: "typography",
  keywords: [
    "ellipsis",
    "middle ellipsis",
    "text overflow",
    "shorten text",
    "file name",
    "tooltip when truncated",
    "one line",
  ],
  imports: ["Truncate"],
  usage:
    'export function Attachment({ name }: { name: string }) {\n  return (\n    <Truncate at="middle" keepEnd="extension">\n      {name}\n    </Truncate>\n  );\n}',
  examples: ["truncate-file-names", "truncate-table-cell", "truncate-path", "truncate-in-a-button"],
  exampleTitles: {
    "truncate-file-names": "File names that keep their ending",
    "truncate-table-cell": "In a table",
    "truncate-path": "A path that keeps its end",
    "truncate-in-a-button": "In a button",
  },
  notes: [
    {
      id: "nothing-is-cut",
      title: "When the text pushes its box instead",
      text: "Truncate gets shorter when its parent does. A parent in a flex row is as wide as its longest text at least, until you tell it otherwise: give it `min-w-0`. In a grid it is the column: `grid-cols-1` lets it shrink, and `grid` alone doesn't. A table needs `table-fixed`, with a width for the narrow columns, or else it widens the column.",
      code: '<div className="flex items-center gap-2">\n  <Avatar />\n  <div className="min-w-0">\n    <Truncate>{name}</Truncate>\n    <Truncate>{address}</Truncate>\n  </div>\n</div>',
    },
    {
      id: "which-end",
      title: "Cut where the least is lost",
      text: "Names of people and titles are told apart by their beginning: `end`. Files, branches and ids often begin alike: `middle`. In a path the last part counts: `start`. When people have to read or compare the texts, give them more room rather than dots.",
    },
    {
      id: "tooltips",
      title: "In something with a tooltip of its own",
      text: "Two tooltips would lie over each other. Set `tooltip={false}` and let the other one say the whole text. The same goes for a table of thousands of cells that all have to be drawn: each Truncate with a tooltip watches its own width.",
    },
    {
      id: "more-lines",
      title: "More than one line",
      text: "It is one line always. For a text of several lines, cut off after the third, use Tailwind's `line-clamp-3`, with `useIsCut` to offer a button only where there is more.",
    },
  ],
  props: [
    {
      component: "Truncate",
      rows,
      inherits: {
        text: "Also takes any attribute of a span. The tooltip is the library's",
        label: "Tooltip",
        href: "/docs/components/tooltip/",
      },
    },
  ],
  variants: {
    axes: { at: ["end", "middle", "start"], state: ["fits", "cut"] },
  },
  keyboard: [
    {
      keys: "Tab",
      action:
        "Goes to a text that is cut, and opens its tooltip. In a link or a button, that one's focus opens it.",
    },
    { keys: "Escape", action: "Closes the tooltip." },
  ],
  accessibility:
    "The whole text is in the page once, wherever the dots are: a screen reader reads all of it, the browser's search finds it, and selecting and copying give it exactly. On a touch screen, a finger that rests on it for half a second opens the tooltip. A text that fits has no tooltip and no tab stop.",
  motion:
    "Only the tooltip fades. The shortening is CSS alone: it is right before any script runs, and in every frame while a panel is dragged.",
  variables: [
    {
      name: "--glowyx-truncate-width",
      default: "24rem",
      description: "The most width of the popup with the whole text.",
      part: "tooltip-content",
    },
  ],
} as const satisfies Item;
