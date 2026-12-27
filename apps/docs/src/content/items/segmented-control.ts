import type {
  SegmentedControlItemProps,
  SegmentedControlOwnProps,
  SegmentedControlProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<SegmentedControlOwnProps> = {
  variant: {
    type: '"track" | "outline" | "line"',
    default: '"track"',
    description:
      "A raised segment on a grey track, cells with borders, or only a line under the chosen one.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The height: sm 32px, md 40px, lg 44px. Standing upright, each row has about that.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Side by side, or one below the other.",
  },
  fullWidth: {
    type: "boolean",
    default: "false",
    description: "Takes the width of what it stands in, and shares it equally.",
  },
};

const groupProps = {
  value: { type: "Value | null", description: "The chosen value, when you control it." },
  defaultValue: {
    type: "Value | null",
    default: "null",
    description: "The value at the start, and after a form's reset. Without it none is chosen.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description: "Runs with the value of the segment that somebody chose.",
  },
  name: {
    type: "string",
    description: "The name the value is sent under. In a Field, set it there.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back until one is chosen.",
  },
} satisfies Partial<PropDocs<SegmentedControlProps>>;

const itemProps = {
  value: { type: "Value", description: "What the segment stands for. Any type, one for each." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "It can't be chosen, and the arrow keys pass it by.",
  },
  "aria-label": {
    type: "string",
    description: "Its name, needed when there is nothing but an icon in it.",
  },
} satisfies Partial<PropDocs<SegmentedControlItemProps>>;

export default {
  kind: "component",
  id: "segmented-control",
  title: "Segmented Control",
  description: "One choice out of a few, all visible, that takes effect at once.",
  category: "forms",
  keywords: ["segmented button", "view switcher", "button group", "radio buttons", "toggle"],
  imports: ["SegmentedControl", "SegmentedControlItem"],
  usage:
    'export function Period() {\n  return (\n    <SegmentedControl aria-label="Period" defaultValue="week">\n      <SegmentedControlItem value="day">Day</SegmentedControlItem>\n      <SegmentedControlItem value="week">Week</SegmentedControlItem>\n      <SegmentedControlItem value="month">Month</SegmentedControlItem>\n    </SegmentedControl>\n  );\n}',
  examples: [
    "segmented-control-basic",
    "segmented-control-icons",
    "segmented-control-form",
    "segmented-control-vertical",
    "segmented-control-counts",
  ],
  exampleTitles: {
    "segmented-control-form": "A question in a form",
    "segmented-control-counts": "With a count in each",
  },
  notes: [
    {
      id: "when",
      title: "When to use something else",
      text: "It suits two to about six short words. For more, use a Select. To show another part of the page for each, use Tabs, which tell a screen reader what belongs together. To let people turn something off again by pressing it twice, use a Toggle Group.",
    },
    {
      id: "width",
      title: "How wide the segments are",
      text: "Up to four are as wide as the widest of them, and with five or more each is as wide as its text. When there isn't room, the text wraps, and after that the row scrolls sideways with the chosen one in view.",
    },
  ],
  props: [
    {
      component: "SegmentedControl",
      rows: { ...ownProps, ...groupProps },
      inherits: everyPropOf("radio-group", "Base UI Radio Group"),
    },
    {
      component: "SegmentedControlItem",
      rows: itemProps,
      inherits: everyPropOf("radio-group", "Base UI Radio"),
    },
  ],
  variants: {
    axes: {
      variant: ["track", "outline", "line"],
      size: ["sm", "md", "lg"],
      orientation: ["horizontal", "vertical"],
      width: ["content", "full"],
      content: ["text", "icon", "icon and text"],
      state: ["default", "invalid", "disabled"],
    },
    except: [
      {
        when: { state: ["invalid", "disabled"], content: ["icon", "icon and text"] },
        why: "These states are the same whatever is in the segments.",
      },
      {
        when: { orientation: ["vertical"], width: ["full"], content: ["icon"] },
        why: "A column of icons has no use for the width.",
      },
      {
        when: { variant: ["line"], orientation: ["vertical"], width: ["full"] },
        why: "The line stands beside the text, so more width shows nowhere.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the chosen segment, and out of the control." },
    { keys: "Arrow keys", action: "Move to the next or previous segment and choose it." },
    { keys: "Space", action: "Chooses the segment, when none is chosen yet." },
  ],
  accessibility:
    "A radio group to a screen reader. Name it with FieldLabel in a Field, or with `aria-label`. Each segment is named by its text. A right-to-left page needs DirectionProvider around it as well as `dir`, or the arrow keys run the wrong way.",
  motion:
    "The highlight slides to the segment that somebody chooses, over 200 ms, and jumps with reduced motion. It doesn't slide when the page loads, when a form resets or when your code sets the value.",
  variables: [
    {
      name: "--glowyx-segmented-control-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description: "The corner of the track and of the choices in it, or of the whole row.",
      part: ["segmented-control", "segmented-control-item"],
    },
    {
      name: "--glowyx-segmented-control-pad",
      default: "3px",
      description: "The space between the track and the choices in it.",
    },
  ],
} as const satisfies Item;
