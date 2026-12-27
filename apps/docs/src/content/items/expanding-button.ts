import type { ExpandingButtonOwnProps, ExpandingButtonProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const expandingButtonProps = {
  icon: {
    type: "ReactNode",
    description: "The icon. It stays where it is while the words come in beside it. Required.",
  },
  label: {
    type: "string",
    description:
      "What the button does, in a word or two: its words when it is open, and its name at all times. Required.",
  },
  expanded: {
    type: "boolean",
    default: "false",
    description: "Holds it open, such as for the current page or on a phone.",
  },
  expandOn: {
    type: '"hover" | "none"',
    default: '"hover"',
    description:
      "What opens it besides expanded: a pointer that rests on it and the keyboard's focus, or nothing.",
  },
  side: {
    type: '"start" | "end"',
    default: '"end"',
    description: "The side of the icon on which the words come in.",
  },
  reserve: {
    type: "boolean",
    default: "false",
    description: "Keeps room for the words at all times, so that nothing beside it moves.",
  },
  variant: {
    type: '"default" | "secondary" | "outline" | "ghost" | "destructive"',
    default: '"default"',
    description: "How much it stands out, as with Button.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Its height: 32, 40 or 44px.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "Shows a spinner in the icon's place and ignores presses. It keeps its focus and name. A link ignores it.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Dims it and takes it out of use. A link ignores it.",
  },
  render: {
    type: "ReactElement | ((props, state) => ReactElement)",
    description:
      "Renders another element. An <a>, or a router's link with href or to, stays a link that looks like the button.",
  },
} satisfies PropDocs<ExpandingButtonOwnProps> & Partial<PropDocs<ExpandingButtonProps>>;

export default {
  kind: "component",
  id: "expanding-button",
  title: "Expanding Button",
  description: "An icon button that opens to show its words when it matters.",
  category: "forms",
  keywords: [
    "icon button with text on hover",
    "extended floating action button",
    "pill button",
    "expandable button",
    "toolbar labels",
  ],
  imports: ["ExpandingButton"],
  usageImports: [{ from: "lucide-react", names: ["PenLine"] }],
  usage:
    'export function Write() {\n  return <ExpandingButton icon={<PenLine />} label="Write a letter" />;\n}',
  notes: [
    {
      id: "side",
      title: "Which side",
      text: 'The icon stays under the pointer as long as the words come in on the free side. In a row that begins at the start of the page that is `"end"`, the default. In a corner at the end of the page, or in a row that is pushed to the end, take `side="start"`.',
    },
    {
      id: "neighbours",
      title: "What stands beside it",
      text: 'The open button pushes its neighbours aside. Where they mustn\'t move, `reserve` keeps the room free. In a bar of many tools, let only the chosen one be open: `expandOn="none"` with `expanded`.',
    },
    {
      id: "touch",
      title: "On touch screens",
      text: "A tap does the button's job and doesn't open it first. If people on phones need the words, set `expanded`, or use a `Button` with an icon.",
    },
    {
      id: "others",
      title: "Its neighbours in the library",
      text: "`IconButton` shows its name in a tooltip and never changes its size. For several actions that come out of one button, use `SpeedDial`.",
    },
  ],
  examples: [
    "expanding-button-links",
    "expanding-button-write",
    "expanding-button-toolbar",
    "expanding-button-back-to-top",
    "expanding-button-reserve",
  ],
  picture: { hover: "Call the shop" },
  exampleTitles: {
    "expanding-button-write": "In a corner",
    "expanding-button-toolbar": "The chosen tool is open",
    "expanding-button-back-to-top": "Open while people scroll up",
    "expanding-button-reserve": "With room kept free",
  },
  props: [
    {
      component: "ExpandingButton",
      rows: expandingButtonProps,
      inherits: everyPropOf("button", "Base UI Button"),
    },
  ],
  variants: {
    axes: {
      variant: ["default", "secondary", "outline", "ghost", "destructive"],
      size: ["sm", "md", "lg"],
      side: ["start", "end"],
      state: ["closed", "open", "loading", "disabled"],
    },
    except: [
      {
        when: { side: ["start"], state: ["closed", "loading", "disabled"] },
        why: "While it is closed, nobody sees on which side the words would come in.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the button, which opens. It closes when the focus leaves." },
    { keys: "Enter, Space", action: "Does what the button does. A link answers to Enter alone." },
  ],
  accessibility:
    "One button or link whose name is label at all times, so nothing depends on seeing it open, and the words people see are the ones they can say to press it. No tooltip is needed beside it. A label that is wider than 20rem ends in an ellipsis, and screen readers still read all of it.",
  motion:
    "It opens after 80 ms and closes after 150, so a pointer that passes over a row opens none. The words are uncovered and never squeezed. With reduced motion it opens at once.",
} as const satisfies Item;
