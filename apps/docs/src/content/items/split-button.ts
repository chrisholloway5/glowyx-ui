import type {
  SplitButtonActionProps,
  SplitButtonMenuOwnProps,
  SplitButtonOwnProps,
  SplitButtonTriggerProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const splitButtonProps: PropDocs<SplitButtonOwnProps> = {
  variant: {
    type: '"default" | "secondary" | "outline" | "ghost" | "destructive"',
    default: '"default"',
    description: "How much both parts stand out.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Button's: 32, 40 or 44 pixels.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Takes both parts out of use. Disable SplitButtonAction alone to leave the menu usable.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Shows a spinner in the main part and blocks both. The focus stays where it is.",
  },
  items: {
    type: "Record<string, ReactNode>",
    description:
      "The ways to do it, each value with its label. With them the menu chooses what the main part says and does.",
  },
  value: { type: "string", description: "The chosen one of items, when you control it." },
  defaultValue: {
    type: "string",
    default: "the first of items",
    description: "The one of items it starts with.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Runs when another one of items is chosen.",
  },
  open: { type: "boolean", description: "Whether the menu is open, when you control it." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the menu is open at the start.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Runs when the menu opens or closes.",
  },
};

const actionProps: PropDocs<Pick<SplitButtonActionProps, "children" | "disabled">> = {
  children: {
    type: "ReactNode",
    default: "the label of the chosen one of items",
    description: "What the main part says.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes only the main part out of use. The menu still opens.",
  },
};

const triggerProps: PropDocs<Pick<SplitButtonTriggerProps, "aria-label" | "children">> = {
  "aria-label": {
    type: "string",
    description: "Its name, and that of the menu. Needed when it holds only an icon.",
  },
  children: { type: "ReactNode", default: "an arrow", description: "The icon." },
};

const menuProps: PropDocs<SplitButtonMenuOwnProps> = {
  label: {
    type: "string",
    default: '"More options"',
    description: "The name of the arrow and of its menu. Say what the options are about.",
  },
  trigger: {
    type: "ReactNode",
    description: "A SplitButtonTrigger of your own, in place of the arrow.",
  },
};

export default {
  kind: "component",
  id: "split-button",
  title: "Split Button",
  description: "A main action with a second button that opens the other ways to do it.",
  category: "forms",
  keywords: ["dropdown button", "button with menu", "combo button", "merge button", "more actions"],
  imports: ["MenuItem", "SplitButton", "SplitButtonAction", "SplitButtonMenu"],
  usage:
    'export function Publish() {\n  return (\n    <SplitButton aria-label="Publish">\n      <SplitButtonAction>Publish</SplitButtonAction>\n      <SplitButtonMenu label="More ways to publish">\n        <MenuItem>Publish tomorrow</MenuItem>\n        <MenuItem>Save as a draft</MenuItem>\n      </SplitButtonMenu>\n    </SplitButton>\n  );\n}',
  examples: ["split-button-basic", "split-button-remember", "split-button-form"],
  exampleTitles: {
    "split-button-remember": "Remembers the choice",
    "split-button-form": "In a form",
  },
  notes: [
    {
      id: "two-kinds",
      title: "Acts at once, or remembers",
      text: "Without `items` each MenuItem is an action of its own and happens when it is chosen. With `items` the menu only chooses: the main part takes the new label, and nothing happens until it is pressed. Take the second kind for something that can't be undone, or that people do the same way each time.",
    },
    {
      id: "value",
      title: "What was chosen",
      text: 'The main part carries the chosen value, so `event.currentTarget.value` has it in `onClick`. With `type="submit"` and a `name` it goes into the form\'s data. The browser adds it for the button that was pressed: in a submit handler, pass that as the second argument of `FormData`.',
      code: "const { submitter } = event.nativeEvent as SubmitEvent;\nconst data = new FormData(event.currentTarget, submitter);",
    },
    {
      id: "own-items",
      title: "More than a label",
      text: "With `items`, SplitButtonMenu lists them by itself. To add a description or an icon, put a MenuRadioItem for each value inside, with `closeOnClick`. The MenuRadioGroup around them is there already.",
    },
    {
      id: "trigger",
      title: "Another icon",
      text: "Pass a SplitButtonTrigger as `trigger`. It needs a name of its own.",
      code: '<SplitButtonMenu\n  trigger={\n    <SplitButtonTrigger aria-label="Other formats">\n      <MoreHorizontal aria-hidden="true" />\n    </SplitButtonTrigger>\n  }\n>\n  <MenuItem>As a table</MenuItem>\n</SplitButtonMenu>',
    },
  ],
  props: [
    { component: "SplitButton", rows: splitButtonProps, inherits: partsNote },
    {
      component: "SplitButtonAction",
      rows: actionProps,
      inherits: {
        text: "Also takes every prop of Button but variant, size and loading, which are SplitButton's. See",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
    {
      component: "SplitButtonMenu",
      rows: menuProps,
      inherits: {
        text: "Also takes every prop of MenuContent, such as side and align. See",
        label: "Menu",
        href: "/docs/components/menu/",
      },
    },
    {
      component: "SplitButtonTrigger",
      rows: triggerProps,
      inherits: {
        text: "Also takes every prop of the trigger of",
        label: "Base UI Menu",
        href: baseUi("menu"),
      },
    },
  ],
  variants: {
    axes: {
      variant: ["default", "secondary", "outline", "ghost", "destructive"],
      size: ["sm", "md", "lg"],
      mode: ["actions", "remember"],
      state: ["default", "loading", "disabled", "main disabled"],
    },
    except: [
      {
        when: { mode: ["remember"], state: ["main disabled"] },
        why: "The menu then only chooses what the main part does, so it would do nothing.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves from the main part to the arrow: each is a stop of its own." },
    { keys: "Enter or Space", action: "Acts on the main part, or opens the menu on the arrow." },
    { keys: "Arrow Down", action: "On the arrow, opens the menu. In it, moves to the next item." },
    { keys: "Letters", action: "In the menu, jump to the item that starts with them." },
    { keys: "Escape", action: "Closes the menu and gives the focus back to the arrow." },
  ],
  accessibility:
    'Two real buttons in a role group, which takes an aria-label. The arrow is named by `label`: "More ways to send" says more than "More options". With `items`, the new label of the main part is announced when it is chosen, since the focus goes back to the arrow.',
  motion:
    "The menu fades and scales in over 150 ms; with reduced motion it appears at once. The spinner stands still then.",
} as const satisfies Item;
