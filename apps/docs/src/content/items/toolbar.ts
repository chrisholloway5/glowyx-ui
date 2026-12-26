import type {
  ToolbarButtonOwnProps,
  ToolbarButtonProps,
  ToolbarGroupOwnProps,
  ToolbarInputOwnProps,
  ToolbarInputProps,
  ToolbarLinkOwnProps,
  ToolbarOwnProps,
  ToolbarToggleGroupOwnProps,
  ToolbarToggleOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, everyPropOf, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const toolbarProps = {
  label: {
    type: "string",
    description: 'What the tools are for, such as "Text": the name that screen readers read.',
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description:
      "Upright, the up and down arrow keys move from tool to tool, and tooltips open beside the bar.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of a tool: 28, 36 or 44px.",
  },
  variant: {
    type: '"plain" | "framed" | "floating"',
    default: '"plain"',
    description:
      "framed has a hairline and the surface of a card, floating the surface of a popup with its shadow.",
  },
  overflow: {
    type: '"wrap" | "scroll" | "menu"',
    default: '"wrap"',
    description:
      "What tools do that have no room: they go on in the next line, the row scrolls, or they move into a menu at its end. An upright bar scrolls instead of having a menu.",
  },
  loopFocus: {
    type: "boolean",
    default: "true",
    description: "Whether the arrow keys go on from the last tool to the first.",
  },
  keepSelection: {
    type: "boolean",
    default: "false",
    description:
      "For editors: pressing a tool with the pointer leaves the focus and the selection in the text.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Puts all tools out of use but links. They can still be reached and read.",
  },
  moreLabel: {
    type: "string",
    default: '"More tools"',
    description: "The name of the button that opens the tools without room.",
  },
} satisfies PropDocs<ToolbarOwnProps>;

const toolProps = {
  tooltip: {
    type: "string",
    description:
      "What it does, in a word or two, shown in a tooltip. It is also the name of a tool with only an icon.",
  },
  shortcut: {
    type: "string",
    description:
      'The keys that do the same, such as "mod+b". They are shown and told to screen readers. Listening for them is your part.',
  },
  priority: {
    type: "number",
    default: "0",
    description:
      'With overflow="menu": the tools with the lowest leave the row first, those with the same from the end on.',
  },
  menuItem: {
    type: "ReactNode",
    description:
      "What stands for it in the menu, such as a MenuSub. Default: an item with its icon and its words. A tool with a popup of its own has none, and stays in the row without this.",
  },
} satisfies PropDocs<ToolbarButtonOwnProps & ToolbarLinkOwnProps>;

const buttonProps = {
  ...toolProps,
  disabled: {
    type: "boolean",
    default: "false",
    description: "Puts it out of use. With render too it goes here, not on the trigger.",
  },
  focusableWhenDisabled: {
    type: "boolean",
    default: "true",
    description: "Whether the arrow keys still stop at it while it is out of use.",
  },
  render: {
    type: "ReactElement | ((props, state) => ReactElement)",
    description:
      "Draws it as another element: with a MenuTrigger, SelectTrigger, PopoverTrigger or DialogTrigger it opens that.",
  },
} satisfies PropDocs<ToolbarButtonOwnProps> & Partial<PropDocs<ToolbarButtonProps>>;

const toggleProps = {
  pressed: {
    type: "boolean",
    description: "Whether it is pressed. Use it with onPressedChange.",
  },
  defaultPressed: {
    type: "boolean",
    default: "false",
    description: "Whether it is pressed at first, when you do not control it.",
  },
  onPressedChange: {
    type: "(pressed: boolean) => void",
    description: "Called when a press changes it, in the row or in the menu.",
  },
  value: {
    type: "string",
    description:
      "What it stands for in a ToolbarToggleGroup, which then knows whether it is pressed.",
  },
  ...toolProps,
} satisfies PropDocs<ToolbarToggleOwnProps>;

const groupProps = {
  label: {
    type: "string",
    description:
      'What its tools have in common, such as "Alignment": its name, and a heading in the menu.',
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Puts its tools out of use. They can still be reached.",
  },
  priority: {
    type: "number",
    default: "the highest of its tools",
    description: 'With overflow="menu": the group\'s rank. It leaves as a whole.',
  },
} satisfies PropDocs<ToolbarGroupOwnProps>;

const toggleGroupProps = {
  value: {
    type: "string[]",
    description: "The values of the toggles that are pressed. Use it with onValueChange.",
  },
  defaultValue: {
    type: "string[]",
    default: "[]",
    description: "Those that are pressed at first, when you do not control it.",
  },
  onValueChange: {
    type: "(value: string[]) => void",
    description: "Called with all pressed values. With none pressed the list is empty.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description: "Whether several can be pressed. Otherwise pressing one releases the other.",
  },
  ...groupProps,
} satisfies PropDocs<ToolbarToggleGroupOwnProps>;

const inputProps = {
  label: {
    type: "string",
    description: 'What people write there, such as "Filter by name": its name for screen readers.',
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Puts it out of use. It can still be reached.",
  },
  priority: {
    type: "number",
    default: "0",
    description: 'With overflow="menu": its rank, once it has a menuItem.',
  },
  menuItem: {
    type: "ReactNode",
    description:
      "What stands for it in the menu, such as an item that opens a dialog. Without this the field always stays in the row.",
  },
} satisfies PropDocs<ToolbarInputOwnProps> & Partial<PropDocs<ToolbarInputProps>>;

export default {
  kind: "component",
  id: "toolbar",
  title: "Toolbar",
  description: "A row of tools with one Tab stop, for editors, tables and canvases.",
  category: "navigation",
  keywords: ["tool bar", "editor buttons", "formatting", "action bar", "ribbon", "overflow menu"],
  needs: ["menu", "scroll-fade", "tooltip", "tooltip-extras"],
  imports: ["Toolbar", "ToolbarButton", "ToolbarSeparator", "ToolbarToggle"],
  usageImports: [{ from: "lucide-react", names: ["BoldIcon", "ItalicIcon"] }],
  usage:
    'export function TextTools() {\n  return (\n    <Toolbar label="Text">\n      <ToolbarToggle tooltip="Bold" shortcut="mod+b">\n        <BoldIcon />\n      </ToolbarToggle>\n      <ToolbarToggle tooltip="Italic" shortcut="mod+i">\n        <ItalicIcon />\n      </ToolbarToggle>\n      <ToolbarSeparator />\n      <ToolbarButton>Clear</ToolbarButton>\n    </Toolbar>\n  );\n}',
  examples: [
    "toolbar-basic",
    "toolbar-overflow",
    "toolbar-vertical",
    "toolbar-table-tools",
    "toolbar-with-menus",
    "toolbar-status-line",
  ],
  notes: [
    {
      id: "editors",
      title: "Beside an editor",
      text: 'With `keepSelection` a press leaves the focus and the selection in the text, so the tool can work on it. People who use the keyboard reach the tools with Shift and Tab. Many editors also have Alt+F10 for it: listen for it with `useHotkey`, and focus the tool in the toolbar that has `tabindex="0"`, as the first example does.',
    },
    {
      id: "menu",
      title: "Tools without room",
      text: 'With `overflow="menu"` each child of the toolbar moves as a whole, so a group stays together. A toggle becomes an item with a check. An item presses the tool itself, which stays in the page unseen: its handlers and its state need nothing more. The tool that Tab leads to always stays in the row, and so do a field and a tool with a popup of its own, unless you give them a `menuItem`. Where those that stay need more than there is, the row scrolls.',
    },
    {
      id: "popups",
      title: "Tools that open something",
      text: "Put the `Menu`, `Select`, `Popover` or `Dialog` around a `ToolbarButton`, and give it the trigger: `render={<MenuTrigger />}`. `disabled` then goes on the `ToolbarButton`, or the arrow keys would pass it by. In an upright bar the arrow keys move on, so there Enter or Space opens it.",
    },
    {
      id: "field",
      title: "A text field",
      text: "In a `ToolbarInput` the arrow keys move the caret, and leave only from the end of the text. That is slow for people who use the keyboard, so have one at most, and put it last.",
    },
  ],
  props: [
    {
      component: "Toolbar",
      rows: toolbarProps,
      inherits: everyPropOf("toolbar", "Base UI Toolbar"),
    },
    {
      component: "ToolbarButton",
      rows: buttonProps,
      inherits: everyPropOf("toolbar", "Base UI Toolbar Button"),
    },
    {
      component: "ToolbarToggle",
      rows: toggleProps,
      inherits: everyPropOf("toolbar", "Base UI Toolbar Button"),
    },
    {
      component: "ToolbarGroup",
      rows: groupProps,
      inherits: everyPropOf("toolbar", "Base UI Toolbar Group"),
    },
    {
      component: "ToolbarToggleGroup",
      rows: toggleGroupProps,
      inherits: everyPropOf("toolbar", "Base UI Toolbar Group"),
    },
    {
      component: "ToolbarLink",
      rows: toolProps,
      inherits: everyPropOf("toolbar", "Base UI Toolbar Link"),
    },
    {
      component: "ToolbarInput",
      rows: inputProps,
      inherits: everyPropOf("toolbar", "Base UI Toolbar Input"),
    },
    {
      component: "ToolbarSeparator",
      rows: { className: classNameRow },
      inherits: everyPropOf("toolbar", "Base UI Toolbar Separator"),
    },
    {
      component: "ToolbarSpacer",
      rows: { render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      variant: ["plain", "framed", "floating"],
      size: ["sm", "md", "lg"],
      orientation: ["horizontal", "vertical"],
      overflow: ["wrap", "scroll", "menu"],
    },
    except: [
      {
        when: { orientation: ["vertical"], overflow: ["menu"] },
        why: "An upright bar scrolls instead.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the tool used last, and from there out of the toolbar." },
    {
      keys: "Arrow Left or Arrow Right",
      action: "Moves from tool to tool. In an upright bar, Arrow Up and Arrow Down do.",
    },
    { keys: "Home or End", action: "Moves to the first or the last tool." },
    { keys: "Enter or Space", action: "Presses the tool." },
    {
      keys: "Arrow keys in the text field",
      action: "Move the caret, and from the end of the text on to the next tool.",
    },
  ],
  accessibility:
    "The row has the role toolbar with your label and its orientation, and is one Tab stop. Groups have names. Toggles say whether they are pressed with aria-pressed, also in a group where only one can be. A tooltip names a tool with only an icon, and describes one with words. A tool out of use can still be reached, so that people know it is there. Where people read from right to left, Left and Right swap when the app says so with DirectionProvider.",
  motion: "Colours change over 150 ms and tooltips fade in; at once with reduced motion.",
  size: {
    limit: 6500,
    why: "Nine parts, and the menu with what each kind of tool becomes in it.",
  },
  variables: [
    {
      name: "--glowyx-toolbar-height",
      default: "2.25rem",
      description: "The height of a button.",
      part: ["toolbar-button", "toolbar-toggle"],
    },
    {
      name: "--glowyx-toolbar-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.75)",
      description: "The corner of a bar with a frame.",
    },
    {
      name: "--glowyx-toolbar-pad",
      default: "0.25rem",
      description: "The space between a frame and the buttons.",
    },
  ],
} as const satisfies Item;
