import type {
  ExpandingPanelOwnProps,
  ExpandingPanelProps,
  ExpandingPanelsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const panelsProps: PropDocs<ExpandingPanelsOwnProps> = {
  value: {
    type: "string",
    description: "The value of the open panel. Use it with onValueChange.",
  },
  defaultValue: {
    type: "string",
    default: "the first panel's",
    description: "The value of the panel that is open at first.",
  },
  onValueChange: {
    type: "(value: string, details: { reason, event }) => void",
    description: 'Called when another panel opens. The reason is "hover" or "press".',
  },
  label: {
    type: "string",
    description: "Names the group for screen readers.",
  },
  expandOn: {
    type: '"hover" | "press"',
    default: '"hover"',
    description: "Whether a pointer that rests on a panel opens it too, or only a press.",
  },
  direction: {
    type: '"row" | "column"',
    default: '"row"',
    description: "Side by side, or under each other.",
  },
  grow: {
    type: "number",
    default: "4",
    description: "How many times the room of a closed panel the open one takes, from 1 to 20.",
  },
  gap: {
    type: "number",
    default: "8",
    description: "The room between two panels, in pixels, from 0 to 64.",
  },
  narrow: {
    type: '"column" | "scroll"',
    default: '"column"',
    description:
      "What a row does where it has less than 40rem: its panels lie under each other, or stay side by side and scroll.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the panels' headings. Take the one that fits your page.",
  },
};

const panelProps: PropDocs<ExpandingPanelOwnProps & Pick<ExpandingPanelProps, "children">> = {
  value: {
    type: "string",
    description: "What the group's value says while this panel is open. Required.",
  },
  title: {
    type: "ReactNode",
    description:
      "Its words while it is closed, and its heading when it is open. They name its button. Required.",
  },
  background: {
    type: "ReactNode",
    description:
      "The picture behind it, such as an Image. Without one the panel is a plain surface.",
  },
  children: {
    type: "ReactNode",
    description: "An ExpandingPanelContent, if there is more than the title.",
  },
};

const contentProps = {
  children: {
    type: "ReactNode",
    description: "What only the open panel shows: words, a link, a button.",
  },
};

export default {
  kind: "effect",
  id: "expanding-panels",
  title: "Expanding Panels",
  description: "A row of panels in which the chosen one grows and the others make room.",
  category: "interactive-effects",
  keywords: [
    "expanding cards",
    "image accordion",
    "horizontal accordion",
    "flex gallery",
    "hover gallery",
  ],
  imports: ["ExpandingPanel", "ExpandingPanelContent", "ExpandingPanels", "Image"],
  usage:
    'export function Places() {\n  return (\n    <ExpandingPanels label="Where to walk">\n      <ExpandingPanel value="coast" title="The coast" background={<Image src="/coast.jpg" alt="" />}>\n        <ExpandingPanelContent>Eleven coves, and a path that joins them.</ExpandingPanelContent>\n      </ExpandingPanel>\n      <ExpandingPanel value="lake" title="The lake" background={<Image src="/lake.jpg" alt="" />}>\n        <ExpandingPanelContent>Boats for hire from the first of May.</ExpandingPanelContent>\n      </ExpandingPanel>\n    </ExpandingPanels>\n  );\n}',
  notes: [
    {
      id: "height",
      title: "The height is yours",
      text: "The group is 24rem high until a class or a style says otherwise. In a narrow place its panels lie under each other, so give them more room there: `h-[34rem] sm:h-96`.",
    },
    {
      id: "how-many",
      title: "How many",
      text: "Three to seven. A closed panel is never narrower than 48px, and with more of them than fit the row scrolls. Make the panels direct children: from them the group knows how many there are, and which one is first.",
    },
    {
      id: "pictures",
      title: "Pictures",
      text: 'A picture has the size of the open panel at all times and is only uncovered, so nothing is stretched. Its middle stays in sight. The words lie on a dark gradient and stay readable on a white picture. Give a picture that only sets a mood `alt=""`.',
    },
    {
      id: "one-open",
      title: "One is always open",
      text: "Pressing the open panel does nothing. For sections that people may close, use `Accordion`.",
    },
  ],
  examples: [
    "expanding-panels-places",
    "expanding-panels-services",
    "expanding-panels-column",
    "expanding-panels-press",
  ],
  exampleTitles: {
    "expanding-panels-places": "Five landscapes",
    "expanding-panels-services": "Without pictures, with a link",
    "expanding-panels-column": "Under each other",
    "expanding-panels-press": "Only on a press, and from outside",
  },
  props: [
    { component: "ExpandingPanels", rows: panelsProps, inherits: renderNote("div") },
    { component: "ExpandingPanel", rows: panelProps, inherits: renderNote("div") },
    { component: "ExpandingPanelContent", rows: contentProps, inherits: renderNote("div") },
  ],
  variants: {
    axes: {
      direction: ["row", "column"],
      background: ["picture", "plain"],
      narrow: ["column", "scroll"],
    },
    except: [
      {
        when: { direction: ["column"], narrow: ["scroll"] },
        why: "Panels under each other fit a narrow place as they are.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Moves from title to title, and through what is in the open panel. It opens nothing.",
    },
    { keys: "Enter, Space", action: "Opens the panel whose title has the focus." },
  ],
  accessibility:
    "Each title is a button in a heading, and says whether its panel is open. The open one's says that it can't be closed. What is in a closed panel can't be reached by the keyboard or a screen reader. A pointer opens a panel after resting on it for a tenth of a second, and a tap or a press opens it at once. While the keyboard is in the open panel, such as in a field there, no pointer takes it away.",
  motion:
    "The panels change their share of the room in one movement of half a second, so they fill the row at every moment. With reduced motion they change at once.",
  size: {
    limit: 3_500,
    why: "It is three parts in one file, and most of it is CSS: a row, a column and a row that becomes one where it is narrow, words and pictures that are uncovered without being laid out anew, and rules for paper, forced colours and reduced motion.",
  },
  variables: [
    {
      name: "--glowyx-expanding-panels-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of a panel.",
      part: "expanding-panel",
    },
    {
      name: "--glowyx-expanding-panels-pad",
      default: "1.25rem",
      description: "The space round the words of a panel.",
      part: "expanding-panel>div",
    },
    {
      name: "--glowyx-expanding-panels-gap",
      default: "8px",
      description: "The space between two panels; the gap prop comes before it.",
      part: ">div",
    },
    {
      name: "--glowyx-expanding-panels-closed-width",
      default: "3rem",
      description: "How narrow a closed panel may get, or how low where they lie under each other.",
      part: "expanding-panel>span",
    },
    {
      name: "--glowyx-expanding-panels-duration",
      type: "time",
      default: ".5s",
      description: "How long a panel takes to open.",
      part: "expanding-panel",
    },
  ],
} as const satisfies Item;
