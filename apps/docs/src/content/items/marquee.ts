import type { MarqueeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const marqueeProps: PropDocs<MarqueeOwnProps> = {
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description:
      "vertical makes it a column that runs up. It needs a height from you, such as h-96: without one it shows its items once and stands still.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "Speed multiplier: 2 is twice as fast, and 0 or less does what paused does. At 1 the row moves 40 pixels a second, however much it holds.",
  },
  gap: {
    type: "number",
    default: "48",
    description: "Space between items, in pixels, from 0 to 1000.",
  },
  fade: {
    type: "number",
    default: "64",
    description:
      "Length of the soft fade at each end, in pixels, from 0 to 1000 and up to 12% of the row. 0 for none.",
  },
  reverse: {
    type: "boolean",
    default: "false",
    description:
      "Moves towards the end of the line instead of the start, and a column down instead of up.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description:
      "Stops the row and lets people scroll it by hand. Give them a button that sets it: hovering alone is not enough.",
  },
};

export default {
  kind: "effect",
  id: "marquee",
  title: "Marquee",
  description: "A row or a column of logos, quotes or links that scrolls without end.",
  category: "interactive-effects",
  keywords: [
    "ticker",
    "logo cloud",
    "logo carousel",
    "infinite scroll",
    "testimonials",
    "news",
    "vertical marquee",
  ],
  imports: ["Button", "Marquee"],
  usage:
    'export function Teams() {\n  const [paused, setPaused] = useState(false);\n\n  return (\n    <section>\n      <Button\n        variant="ghost"\n        size="sm"\n        className="motion-reduce:hidden"\n        onClick={() => setPaused(!paused)}\n      >\n        {paused ? "Resume motion" : "Pause motion"}\n      </Button>\n      <Marquee paused={paused}>\n        <a href="/halden">Halden</a>\n        <a href="/fernmoor">Fernmoor</a>\n        <a href="/quillet">Quillet</a>\n      </Marquee>\n    </section>\n  );\n}',
  usageImports: [{ from: "react", names: ["useState"] }],
  clientUsage: true,
  notes: [
    {
      id: "weight",
      title: "The row has weight",
      text: "Move the pointer onto it: it glides to a stop, and picks up again when you leave.",
    },
    {
      id: "items",
      title: "What to put in it",
      text: "Each direct child is one item. Your items are rendered more than once, so avoid form fields, players and elements with an `id`. The row takes the width of its parent, so the parent needs one: it stays empty in a parent that shrinks to fit, such as one with `w-fit`.",
    },
    {
      id: "up-and-down",
      title: "Up and down",
      text: '`orientation="vertical"` turns the row into a column for walls of quotes and pictures. Give it a height, with a class or in `style`; a `max-height` is not enough. Every item is as wide as the column. Several columns side by side are several Marquees: let one run the other way with `reverse`, or a little faster. On a phone show one column, and give it everything, so that nothing is lost there.',
      code: '<Marquee orientation="vertical" className="h-96" gap={16}>\n  <Quote />\n  <Quote />\n</Marquee>',
    },
    {
      id: "height",
      title: "Cards of one height",
      text: 'Items of different heights are centred. To stretch them all to the tallest one, use `className="[&_[data-marquee-group]]:items-stretch"`. Without Tailwind, put this in your stylesheet:',
      code: "[data-glowyx-marquee] [data-marquee-group] {\n  align-items: stretch;\n}",
      lang: "css",
    },
  ],
  examples: [
    "marquee-logos",
    "marquee-quotes",
    "marquee-columns",
    "marquee-pictures",
    "marquee-news",
  ],
  exampleTitles: {
    "marquee-columns": "A wall of quotes",
    "marquee-pictures": "Pictures that pass each other",
    "marquee-news": "News beside a form",
  },
  props: [{ component: "Marquee", rows: marqueeProps, inherits: renderNote("div") }],
  // A row or a column, soft or cut ends, and either direction. Pace and gap are anybody's own.
  variants: {
    axes: { orientation: ["horizontal", "vertical"], fade: [64, 0], reverse: [false, true] },
  },
  size: {
    limit: 4_300,
    why: "It is a row and a column, each of them a moving one and one to scroll by hand, and it goes from one to the other without a jump. It also glides, brings what the keyboard reaches into view, and keeps its repeats away from Tab and screen readers.",
  },
  accessibility:
    'Screen readers and the Tab key meet each item once; the repeats that fill the row are hidden from both but still work with a mouse. Tabbing to a link stops the row and brings the link into view. Stopping on hover is not enough for people who can\'t hover, so give the page a pause button, as in the first example. While `paused` is set the row can be scrolled by hand, and a column with the up and down arrows, so nothing in it is out of reach. If nothing in it takes focus, as with quotes, the paused row is a Tab stop itself: give it `role="group"` and an `aria-label`, so that the stop has a name.',
  motion:
    "One transform moves the whole row, at the same pace however much it holds. It pauses while it is off-screen or the tab is hidden. When the visitor has asked their system for reduced motion, the items stand still and wrap onto as many lines as they need. A column then becomes a wall as high as its items, whatever height you gave it.",
  variables: [
    {
      name: "--glowyx-marquee-gap",
      default: "48px",
      description: "The space between two items; the gap prop comes before it.",
      part: ">div",
    },
  ],
} as const satisfies Item;
