import type { IconButtonOwnProps, IconButtonProps, IconToggleProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const iconButtonOwnProps: PropDocs<IconButtonOwnProps> = {
  label: {
    type: "string",
    description:
      "Required. What the button does, in a word or two: its accessible name, and the words of its tooltip.",
  },
  children: { type: "ReactNode", description: "The icon." },
  variant: {
    type: '"default" | "secondary" | "outline" | "ghost" | "destructive"',
    default: '"ghost"',
    description: "How much the button stands out.",
  },
  size: {
    type: '"xs" | "sm" | "md" | "lg"',
    default: '"md"',
    description: "24, 32, 40 or 44px on each side.",
  },
  shape: {
    type: '"circle" | "square"',
    default: '"circle"',
    description: "The corners of a square follow --radius.",
  },
  tooltip: {
    type: "boolean | string",
    default: "true",
    description:
      "Whether the label shows in a tooltip. A string shows other words than the label, which screen readers then read as the button's description.",
  },
  tooltipSide: {
    type: '"top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"',
    default: '"top"',
    description: "The side the tooltip shows on. It moves to the other side if there is no room.",
  },
  tooltipCloseOnPress: {
    type: "boolean",
    default: "true",
    description: "Whether a press hides the tooltip.",
  },
  shortcut: {
    type: "string",
    description:
      'The keys that do the same, such as "mod+k", shown in the tooltip and told to screen readers. mod is Command on a Mac and Ctrl elsewhere. The button doesn\'t listen for them.',
  },
  badge: {
    type: "number | true",
    description:
      "A count at the corner, or true for a dot. A count of 0 or less shows nothing, and at the size xs a count is a dot.",
  },
  badgeMax: {
    type: "number",
    default: "99",
    description: "The highest count that is written out. Above it the badge says 99+.",
  },
  badgeLabel: {
    type: "(count: number | true) => string",
    default: '"3 new", or "New" for a dot',
    description: "What the badge says to screen readers, from the whole count.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "Shows a spinner in the icon's place and ignores presses. The button keeps its focus, name and width. A link ignores it.",
  },
};

const iconButtonProps = {
  ...iconButtonOwnProps,
  disabled: {
    type: "boolean",
    default: "false",
    description: "Dims the button and takes it out of use, with its tooltip. A link ignores it.",
  },
  focusableWhenDisabled: {
    type: "boolean",
    default: "false",
    description:
      "Keeps a disabled button in the Tab order and its tooltip working, for when people must learn why it is disabled.",
  },
  render: {
    type: "ReactElement | ((props, state) => ReactElement)",
    description:
      "Renders another element. An <a>, or a router's link with href or to, stays a link that looks like the button.",
  },
} satisfies Partial<PropDocs<IconButtonProps>>;

const iconToggleProps = {
  variant: {
    type: '"ghost" | "outline"',
    default: '"ghost"',
    description: "With outline it has a line around it before it is pressed too.",
  },
  pressed: {
    type: "boolean",
    description: "Whether it is pressed. Use it with onPressedChange.",
  },
  defaultPressed: {
    type: "boolean",
    default: "false",
    description: "Whether it is pressed at first.",
  },
  onPressedChange: {
    type: "(pressed: boolean, details) => void",
    description: "Called when it is pressed or released.",
  },
  value: {
    type: "string",
    description:
      "Its value in a ToggleGroup, which then holds the state and sets variant and size.",
  },
} satisfies Partial<PropDocs<IconToggleProps>>;

export default {
  kind: "component",
  id: "icon-button",
  title: "Icon Button",
  description: "A button with only an icon, that always has a name and shows it in a tooltip.",
  category: "forms",
  keywords: [
    "icon only button",
    "notification badge",
    "toolbar button",
    "icon toggle",
    "tooltip button",
    "round button",
  ],
  imports: ["IconButton"],
  usageImports: [{ from: "lucide-react", names: ["Pencil"] }],
  usage:
    'export function EditButton({ onEdit }: { onEdit: () => void }) {\n  return (\n    <IconButton label="Edit" onClick={onEdit}>\n      <Pencil />\n    </IconButton>\n  );\n}',
  clientUsage: true,
  examples: [
    "icon-button-basic",
    "icon-button-badge",
    "icon-button-toggle",
    "icon-button-shortcut",
    "icon-button-as-a-link",
    "icon-button-menu",
  ],
  notes: [
    {
      id: "label",
      title: "The label",
      text: "`label` is required, so a button without a name doesn't compile. Say what a press does, not what the icon shows: Delete, and not Bin.",
    },
    {
      id: "row",
      title: "Several in a row",
      text: "Put them in one `TooltipProvider`. The first tooltip opens after a moment, and the ones beside it then open at once. Buttons that belong together, such as minus and plus, join in a `ButtonGroup`.",
    },
    {
      id: "toggle",
      title: "A label that stays the same",
      text: "`IconToggle` says by itself whether it is pressed. Keep its label the same in both states: Mute, and not Unmute, or a screen reader says that Unmute is on.",
    },
    {
      id: "shortcut",
      title: "Shortcuts are shown, not bound",
      text: "`shortcut` writes the keys into the tooltip and into `aria-keyshortcuts`. Listen for them where the action is. `matchesHotkey` reads the same words:",
      code: 'function onKeyDown(event: KeyboardEvent) {\n  if (matchesHotkey(event, "mod+k")) search();\n}',
    },
    {
      id: "counts",
      title: "When a count changes",
      text: 'The badge describes the button, so a screen reader says it with the button and not when it changes. If people should hear of a new message at once, write it in an element with `role="status"` as well.',
    },
  ],
  props: [
    {
      component: "IconButton",
      rows: iconButtonProps,
      inherits: everyPropOf("button", "Base UI Button"),
    },
    {
      component: "IconToggle",
      rows: iconToggleProps,
      inherits: {
        ...everyPropOf("toggle", "Base UI Toggle"),
        text: "Also takes label, size, shape, badge, shortcut and the tooltip's props as above, and every prop of",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["default", "secondary", "outline", "ghost", "destructive"],
      size: ["xs", "sm", "md", "lg"],
      shape: ["circle", "square"],
      state: ["default", "count", "dot", "loading", "disabled"],
    },
    except: [
      {
        when: { size: ["xs"], state: ["count"] },
        why: "A number can't be read on 24px, so there it is a dot.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the button, and shows its tooltip at once." },
    { keys: "Enter or Space", action: "Presses it. On a link, Enter follows it." },
    { keys: "Escape", action: "Hides the tooltip. Focus stays on the button." },
  ],
  accessibility:
    "The label is the button's name, and the badge's words are its description, so the name stays the same while a count changes. The tooltip isn't read a second time. While a menu or a dialog of the button's own is open it shows no tooltip, which would cover it. A tooltip needs a pointer or a keyboard: on a touch screen nobody sees it, so put a word beside an icon that isn't known to everybody. The smallest size is 24px, the least that WCAG 2.2 asks for.",
  motion:
    "The tooltip fades in over 150 ms, and at once with reduced motion. The spinner then stands still.",
  variables: [
    {
      name: "--glowyx-icon-button-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.625)",
      description: "The corner of a `square` one.",
    },
  ],
} as const satisfies Item;
