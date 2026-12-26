import type { ScrollProgressOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<ScrollProgressOwnProps> = {
  target: {
    type: "RefObject<Element | null>",
    description:
      "An area that scrolls, or an article. With an article it is full as soon as the article's end can be seen, so that the comments below don't count. Without it, the page.",
  },
  variant: {
    type: '"line" | "ring" | "steps"',
    default: '"line"',
    description: "One bar, a ring around what is in it, or one short bar for each section.",
  },
  sections: {
    type: "string[]",
    description: "For the variant steps: the ids of the headings or sections, in their order.",
  },
  edge: {
    type: '"top" | "bottom" | "inline"',
    default: '"top"',
    description:
      "top and bottom stick to that edge and take no room. inline stays where it is, as a ring always does.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"sm"',
    description: "How thick it is: 2 or 4px.",
  },
  tone: {
    type: '"primary" | "glow"',
    default: '"primary"',
    description: "glow is a gradient of the theme's lights with a shine at its tip.",
  },
  axis: {
    type: '"y" | "x"',
    default: '"y"',
    description: "Which way the area scrolls. The line itself always runs along the text.",
  },
  label: {
    type: "string",
    description:
      "What it measures, such as Read. Makes it a progress bar with whole percents for screen readers, which skip it otherwise.",
  },
  children: {
    type: "ReactNode",
    description: "For the variant ring: what it goes round, a round button or a number.",
  },
};

export default {
  kind: "component",
  id: "scroll-progress",
  title: "Scroll Progress",
  description: "A thin line or ring that shows how far one has read.",
  category: "navigation",
  keywords: ["reading progress", "progress bar", "scroll indicator", "page progress", "article"],
  imports: ["ScrollProgress"],
  usage:
    "export function Page() {\n  return (\n    <main>\n      <ScrollProgress />\n      <article>Something long to read</article>\n    </main>\n  );\n}",
  examples: [
    "scroll-progress-basic",
    "scroll-progress-article",
    "scroll-progress-ring",
    "scroll-progress-steps",
  ],
  exampleTitles: {
    "scroll-progress-basic": "A line under the header",
    "scroll-progress-article": "Full where the comments begin",
    "scroll-progress-ring": "A ring around a button",
    "scroll-progress-steps": "A bar for each section",
  },
  notes: [
    {
      id: "where-to-put-it",
      title: "Where to put it",
      text: "For the top edge first in `main`, or last in a header that sticks. For the bottom edge last in `main`. It stays in view for as long as the element around it does. An element around it with `overflow: hidden` would hold it back, as it does everything sticky; `overflow: clip` doesn't.",
      code: '<header className="sticky top-0">\n  <Navbar>…</Navbar>\n  <ScrollProgress />\n</header>',
    },
    {
      id: "sections",
      title: "What the short bars count",
      text: "Each one belongs to a section, from its heading to the next, and fills as that is read, whether it is long or short. The place that counts moves down the screen from its upper edge at the start to its lower edge at the end. So the last bars fill too, though their headings never get to the top.",
    },
    {
      id: "nothing-to-scroll",
      title: "When there is nothing to scroll",
      text: "Then it is hidden, and what stands in a ring stays. It comes as soon as the text grows longer than its window.",
    },
  ],
  props: [
    {
      component: "ScrollProgress",
      rows: { ...rows, render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  picture: { example: "scroll-progress-article", end: true },
  variants: {
    axes: {
      variant: ["line", "ring", "steps"],
      size: ["sm", "md"],
      tone: ["primary", "glow"],
      edge: ["top", "bottom", "inline"],
    },
    except: [
      {
        when: { variant: ["ring"], edge: ["top", "bottom"] },
        why: "A ring goes round something, so it stands where that does.",
      },
    ],
  },
  accessibility:
    "Decoration by default, which screen readers skip: they know their place in a text better than a line does. With `label` it is a progress bar with that name and whole percents, and nothing is announced while it moves. What stands in a ring keeps its own role and name. In forced colours the bar has the colour of a selection.",
  motion:
    "It follows the scrolling, so it stays with reduced motion. The browser draws it by itself where it can; elsewhere a script moves it once a frame, and React doesn't render for it. When content comes late and the way gets longer, it goes back over 200 ms, and with reduced motion at once. It isn't printed.",
  variables: [
    {
      name: "--glowyx-scroll-progress-height",
      default: "0.125rem",
      description: "How thick the line is.",
      part: "scroll-progress-track",
    },
  ],
} as const satisfies Item;
