import type {
  FloatingButtonOwnProps,
  SpeedDialContentOwnProps,
  SpeedDialItemOwnProps,
  SpeedDialItemProps,
  SpeedDialLinkItemProps,
  SpeedDialProps,
  SpeedDialTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, everyPropOf } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const floatingButtonProps: PropDocs<FloatingButtonOwnProps> = {
  position: {
    type: '"bottom-end" | "bottom-start" | "top-end" | "top-start"',
    default: '"bottom-end"',
    description: "The corner it stands in.",
  },
  offset: {
    type: "number | string",
    default: "6",
    description: "How far it is from the edges. A number counts quarter rems, as in Stack.",
  },
  strategy: {
    type: '"fixed" | "absolute"',
    default: '"fixed"',
    description: "Fixed in the window, or absolute in the nearest positioned box.",
  },
  shape: {
    type: '"round" | "pill"',
    default: '"round"',
    description: "round holds an icon alone and needs an aria-label, pill holds words too.",
  },
  size: { type: '"md" | "lg"', default: '"md"', description: "Its height: 48 or 56px." },
  variant: {
    type: '"default" | "surface"',
    default: '"default"',
    description: "default is filled with the primary colour, surface looks like a popup.",
  },
  hideOnScroll: {
    type: "boolean",
    default: "false",
    description:
      "Goes while people scroll down and comes back when they turn round. It stays while it has the keyboard's focus, or is open.",
  },
  target: {
    type: "RefObject<HTMLElement | null>",
    description: "For hideOnScroll: the area that scrolls, when it isn't the page.",
  },
};

const speedDialProps: PropDocs<Pick<SpeedDialProps, "open" | "defaultOpen" | "onOpenChange">> = {
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you do not control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes.",
  },
};

const triggerProps: PropDocs<SpeedDialTriggerOwnProps> = {
  icon: {
    type: "ReactNode",
    default: "a plus",
    description: "The icon while it is closed. It gives way to a cross.",
  },
};

const contentProps: PropDocs<
  SpeedDialContentOwnProps & { container?: HTMLElement | null | undefined }
> = {
  direction: {
    type: '"up" | "down" | "start" | "end"',
    default: "away from the edge",
    description: "Which way the actions come out.",
  },
  labels: {
    type: '"visible" | "tooltip"',
    default: '"visible"',
    description:
      "Whether the names stand beside the actions, or show under a pointer and with the focus. With the directions start and end they are always tooltips.",
  },
  container: containerRow("the list of actions"),
};

const itemProps: PropDocs<
  SpeedDialItemOwnProps & Pick<SpeedDialItemProps, "onClick" | "disabled" | "closeOnClick">
> = {
  icon: { type: "ReactNode", description: "Its picture. The children are its name. Required." },
  onClick: {
    type: "(event) => void",
    description: "Called when the action is chosen, by a press or by Enter or Space.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Greys it, and it can't be chosen. The arrow keys still stop at it: say in its text why it is out of use.",
  },
  closeOnClick: {
    type: "boolean",
    default: "true",
    description: "Whether choosing it closes the list.",
  },
};

const linkItemProps: PropDocs<
  SpeedDialItemOwnProps & Pick<SpeedDialLinkItemProps, "href" | "closeOnClick">
> = {
  icon: itemProps.icon,
  href: { type: "string", description: "The address of the page it goes to." },
  closeOnClick: itemProps.closeOnClick,
};

export default {
  kind: "component",
  id: "speed-dial",
  title: "Speed Dial",
  description: "A floating button for the main action, or one that opens a few of them.",
  category: "overlays",
  keywords: ["floating action button", "fab", "floating button", "create button", "quick actions"],
  imports: [
    "SpeedDial",
    "SpeedDialContent",
    "SpeedDialItem",
    "SpeedDialLinkItem",
    "SpeedDialTrigger",
  ],
  usageImports: [{ from: "lucide-react", names: ["FileTextIcon", "UploadIcon"] }],
  usage:
    'export function Create() {\n  return (\n    <SpeedDial>\n      <SpeedDialTrigger aria-label="Create" />\n      <SpeedDialContent>\n        <SpeedDialLinkItem href="/new" icon={<FileTextIcon />}>\n          Document\n        </SpeedDialLinkItem>\n        <SpeedDialItem icon={<UploadIcon />}>Upload files</SpeedDialItem>\n      </SpeedDialContent>\n    </SpeedDial>\n  );\n}',
  examples: [
    "speed-dial-basic",
    "speed-dial-single",
    "speed-dial-directions",
    "speed-dial-over-a-list",
    "speed-dial-with-a-banner",
  ],
  exampleTitles: {
    "speed-dial-basic": "Three things to create",
    "speed-dial-single": "One action: a floating button",
    "speed-dial-directions": "From each corner",
    "speed-dial-over-a-list": "Out of the way while reading on",
    "speed-dial-with-a-banner": "Room for a banner",
  },
  notes: [
    {
      id: "how-many",
      title: "How many actions",
      text: "With one, use `FloatingButton`. Two to six fit in a Speed Dial. With more, open a Menu from a FloatingButton: the development build says so in the console.",
    },
    {
      id: "where-to-put-it",
      title: "Where to put it",
      text: "First in `main`. It stands in its corner all the same, and people who use a keyboard or a screen reader come to it before the list and not after its last row.",
      code: '<main>\n  <SpeedDial>…</SpeedDial>\n  <Documents className="pb-24" />\n</main>',
    },
    {
      id: "last-row",
      title: "The last row",
      text: "Leave room at the end of what scrolls, or the button covers the last row for good: its height and twice its offset, which is `pb-24` for one of 48px. Add `var(--glowyx-inset-bottom, 0px)` on a page that has a bar at the bottom.",
    },
    {
      id: "bars",
      title: "Above other bars",
      text: "A Banner, a Bottom Nav, and any bar of yours that calls `useEdgeInset`, moves a fixed button by its height. So does the strip that a phone keeps for its home bar.",
    },
    {
      id: "names",
      title: "Names that everybody sees",
      text: 'Leave the names visible where people use their fingers: a touch screen shows no tooltips. `labels="tooltip"` suits a tool for the desktop whose icons people know.',
    },
  ],
  props: [
    {
      component: "FloatingButton",
      rows: floatingButtonProps,
      inherits: everyPropOf("button", "Base UI Button"),
    },
    {
      component: "SpeedDial",
      rows: speedDialProps,
      inherits: {
        text: "For the other props of SpeedDial and its parts, see",
        label: "Base UI Menu",
        href: baseUi("menu"),
      },
    },
    {
      component: "SpeedDialTrigger",
      rows: triggerProps,
      inherits: {
        text: "Also takes every prop of FloatingButton but render, and those of",
        label: "Base UI Button",
        href: baseUi("button"),
      },
    },
    { component: "SpeedDialContent", rows: contentProps },
    { component: "SpeedDialItem", rows: itemProps },
    { component: "SpeedDialLinkItem", rows: linkItemProps },
  ],
  size: {
    limit: 3_600,
    why: "Two things in one file: the floating button, which is also a link and gives way to scrolling, and the menu with its five parts, four directions and tooltips.",
  },
  // The closed button. How it looks open is in the examples.
  variants: {
    axes: {
      variant: ["default", "surface"],
      shape: ["round", "pill"],
      size: ["md", "lg"],
    },
  },
  keyboard: [
    { keys: "Enter or Space", action: "On the button, opens the list. On an action, chooses it." },
    {
      keys: "Arrow keys",
      action:
        "Move between the actions: up and down, or left and right when they come out sideways.",
    },
    { keys: "Home and End", action: "Go to the first and the last action." },
    { keys: "Typing", action: "Jumps to the action that starts with the letters typed." },
    { keys: "Escape", action: "Closes the list." },
  ],
  accessibility:
    "The button opens a menu, and is read as such. It opens on a press only, never under a pointer or with the focus, so that a tap doesn't choose an action by accident. After choosing, or with Escape, the focus goes back to the button. A press beside the actions closes them and presses nothing else. Each action has its name in the page, also when only a tooltip shows it. A button that hides while scrolling stays reachable: the focus brings it back.",
  motion:
    "The actions come out one after another, 30 ms apart, and the icon turns into a cross. With reduced motion they are there at once.",
  variables: [
    {
      name: "--glowyx-speed-dial-size",
      default: "3rem",
      description: "How large the round button is.",
      part: ["speed-dial-trigger", "floating-button"],
    },
    {
      name: "--glowyx-speed-dial-action-size",
      default: "2.75rem",
      description: "How large the circle of an action is.",
      part: "speed-dial-item-icon",
    },
    {
      name: "--glowyx-speed-dial-gap",
      default: "0.5rem",
      description: "The space between two actions.",
      part: "speed-dial-content",
    },
    {
      name: "--glowyx-speed-dial-action-fill",
      type: "color",
      default: "var(--primary)",
      description:
        "The circle of the action that the pointer or the keys are on. Its icon stays `--primary-foreground`.",
      part: "speed-dial-item-icon",
    },
  ],
} as const satisfies Item;
