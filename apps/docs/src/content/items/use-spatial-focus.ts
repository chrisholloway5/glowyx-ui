import type { UseSpatialFocusOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseSpatialFocusOptions> = {
  selector: {
    type: "string",
    description:
      "What the arrows reach in the area, as a selector. Without it, all that Tab reaches.",
  },
  onLeave: {
    type: '(direction: "up" | "down" | "left" | "right") => unknown',
    description:
      "Called when nothing more stands in that direction, to go to another page or part. The arrow is taken then, unless you return `false`, and the page scrolls with it as ever.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "Whether the arrows move the focus.",
  },
};

export default {
  kind: "hook",
  id: "use-spatial-focus",
  title: "useSpatialFocus",
  description: "Moves the focus with the four arrows to whatever stands next in that direction.",
  category: "hooks",
  keywords: [
    "arrow keys",
    "spatial navigation",
    "tv navigation",
    "remote control",
    "kiosk",
    "directional focus",
    "information board",
  ],
  imports: ["Button", "useSpatialFocus"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `const films = ["Dune", "Past Lives", "Anatomy of a Fall", "Poor Things"];

export function Wall({ onPlay }: { onPlay: (film: string) => void }) {
  const area = useRef<HTMLDivElement>(null);
  useSpatialFocus(area);

  return (
    <div ref={area} className="grid grid-cols-2 gap-3">
      {films.map((film) => (
        <Button key={film} variant="outline" onClick={() => onPlay(film)}>
          {film}
        </Button>
      ))}
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-spatial-focus-basic", "use-spatial-focus-pages"],
  exampleTitles: {
    "use-spatial-focus-basic": "A wall of tiles",
    "use-spatial-focus-pages": "A shelf with pages",
  },
  notes: [
    {
      id: "when",
      title: "When to take it",
      text: "For a page that people use with a remote control or a few keys: on a television, in a kiosk, on a board. For a toolbar or a group of buttons that is one stop for Tab, take `useRovingFocus`.",
    },
    {
      id: "next",
      title: "Which one is next",
      text: "It is measured at each press, so tiles may move, come and go. The nearest in the same row or column comes first, and of several beside one another the one at the middle. Down and up again leads back to the tile where it began. Only when the row or column has nothing more, a tile further to the side is taken.",
    },
    {
      id: "scrolling",
      title: "Boxes that scroll",
      text: "Inside such a box the arrows go to its last tile before they go on beside it, and from outside they reach what it shows just then. A box with text alone needs `tabIndex={0}`: then the arrows stop there, scroll it to its end and go on.",
    },
    {
      id: "fields",
      title: "Fields and lists",
      text: "What needs the arrows itself keeps them: a slider, a number, a select, radio buttons, a text of several lines, a grid, a menu. A remote control has no Tab to get out of those again, so give its page buttons in their place. In a single line of text left and right move the caret, and up and down go on. So it is with tabs in a row. The button of a menu opens it with up and down: leave a way past it to the side. A handler of your own keeps an arrow with `preventDefault`.",
    },
    {
      id: "first",
      title: "Where it begins",
      text: "The arrows go on from what has the focus. A page for a television should give it to its first tile when it opens, since a remote control has no Tab. When the tile with the focus is taken away, the next arrow goes to what stands in its place.",
    },
  ],
  signature:
    "useSpatialFocus(ref: RefObject<HTMLElement | null>, options?: UseSpatialFocusOptions): void",
  parameters: {
    ref: {
      type: "RefObject<HTMLElement | null>",
      required: true,
      description: "The area the arrows work in: the element round the tiles.",
    },
    "options.selector": options.selector,
    "options.onLeave": options.onLeave,
    "options.enabled": options.enabled,
  },
  returns: {
    type: "void",
    description: "Nothing. The focus moves on its own when an arrow is pressed.",
  },
  accessibility:
    "Tab reaches every element as before. A screen reader keeps the arrows for itself, so nothing may be reached with them alone. Give the tiles a focus ring that can be seen from across the room.",
  size: {
    limit: 2000,
    why: "It measures every tile at each press, knows what a box that scrolls shows just now and what is still to come in it, and finds the place of a tile that has gone.",
  },
} as const satisfies Item;
