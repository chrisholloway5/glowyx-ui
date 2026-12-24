import type { RovingItemOptions, UseRovingFocusOptions, UseRovingFocusReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseRovingFocusOptions> = {
  orientation: {
    type: '"horizontal" | "vertical" | "both"',
    default: '"horizontal"',
    description: "Which arrows move: left and right, up and down, or all four.",
  },
  columns: {
    type: 'number | "auto"',
    description:
      "Makes a grid, in which up and down keep the column. auto reads the rows from the page, for tiles that wrap.",
  },
  loop: {
    type: "boolean",
    default: "true",
    description: "The end leads to the beginning, in a grid within the row or the column.",
  },
  typeahead: {
    type: "boolean",
    default: "false",
    description: "Typing jumps to the item whose aria-label or text begins so.",
  },
  skipDisabled: {
    type: "boolean",
    default: "true",
    description: "Passes over disabled items. With false they take the focus, but no press.",
  },
  active: {
    type: "string | null",
    description:
      "The key of the item last used, when you hold it, or null. It doesn't move the focus.",
  },
  defaultActive: {
    type: "string | null",
    default: "null",
    description: "The key of the item to begin with. null is the first one.",
  },
  onActiveChange: {
    type: "(active: string, details: RovingFocusDetails) => void",
    description:
      "Called when the focus comes to another item, but not when it leaves the group. details has the event and a reason: keyboard for the arrows, Home, End and typing, focus for a press, Tab or a script.",
  },
};

const itemOptions: PropDocs<RovingItemOptions> = {
  selected: {
    type: "boolean",
    default: "false",
    description: "The chosen item: Tab comes to it, whichever was last used.",
  },
  disabled: { type: "boolean", default: "false", description: "Out of use." },
};

const rows: PropDocs<UseRovingFocusReturn> = {
  rootProps: {
    type: "RovingRootProps",
    description: "For the element round the items: its handlers for keys, focus and presses.",
  },
  itemProps: {
    type: "(key: string, options?: RovingItemOptions) => RovingItemProps",
    description: `For each item, by a key of its own: a ref, tabIndex and what says that it is disabled. Options: selected (${itemOptions.selected.description}) and disabled (${itemOptions.disabled.description}) Both are false by default.`,
  },
  active: {
    type: "string | null",
    description: "The key of the item that Tab comes to, or null when there is none.",
  },
};

export default {
  kind: "hook",
  id: "use-roving-focus",
  title: "useRovingFocus",
  description: "One tab stop for a group of controls, and arrow keys to move inside it.",
  category: "hooks",
  keywords: [
    "roving tabindex",
    "arrow keys",
    "keyboard navigation",
    "typeahead",
    "grid navigation",
    "toolbar",
    "focus group",
  ],
  imports: ["Button", "useRovingFocus"],
  usage: `const tools = ["Pen", "Brush", "Eraser"];

export function Tools() {
  const { rootProps, itemProps } = useRovingFocus();

  return (
    <div role="toolbar" aria-label="Tools" {...rootProps}>
      {tools.map((tool) => (
        <Button key={tool} variant="ghost" {...itemProps(tool)}>
          {tool}
        </Button>
      ))}
    </div>
  );
}`,
  clientUsage: true,
  examples: [
    "use-roving-focus-basic",
    "use-roving-focus-grid",
    "use-roving-focus-typeahead",
    "use-roving-focus-removing",
  ],
  exampleTitles: {
    "use-roving-focus-basic": "A row of cards",
    "use-roving-focus-grid": "Colours that wrap",
    "use-roving-focus-typeahead": "A list that finds what is typed",
    "use-roving-focus-removing": "Items that go away",
  },
  notes: [
    {
      id: "when",
      title: "When to take it",
      text: "For a group that no component covers: a palette, an emoji grid, a row of cards. Menus, tabs, radio groups, selects and toggle groups of the library do all this by themselves.",
    },
    {
      id: "tab-stop",
      title: "Where Tab comes in",
      text: "At the selected item. Without one, at the item last used, and before that at the first. So somebody who only looks at other colours with the arrows comes back to the chosen one. When the item is removed, the next one takes its place, and the focus too if the removed one had it. After the last item there is nobody to take it: move the focus yourself.",
    },
    {
      id: "keys",
      title: "Keys",
      text: "The arrows move, and left and right turn around in right-to-left text. Home and End go to the ends, in a grid to those of the row, and with Ctrl to those of the whole grid. Shift with an arrow, and every other key with Ctrl, Alt or Command, is left to you and the browser.",
    },
    {
      id: "fields",
      title: "Fields in the group",
      text: "A text area, a select, a number, a slider and radio buttons keep their keys. In a text field of one line, left and right leave the field from the edge of its text.",
    },
    {
      id: "choosing",
      title: "Choosing with the arrows",
      text: "Moving the focus chooses nothing. Where it should, choose in `onActiveChange` when the reason is `keyboard`; for the reason `focus`, Tab alone would choose too.",
      code: `useRovingFocus({
  onActiveChange: (key, { reason }) => {
    if (reason === "keyboard") setChosen(key);
  },
});`,
    },
    {
      id: "own-handlers",
      title: "Handlers of your own",
      text: "Put them on the items. A key on which one of them calls `preventDefault` is left alone. A handler of the same name on the group replaces the hook's, so call that one from yours. Call `itemProps` in the component that calls the hook, and hand its result to a part of your own.",
    },
  ],
  signature: "useRovingFocus(options?: UseRovingFocusOptions): UseRovingFocusReturn",
  parameters: {
    "options.orientation": options.orientation,
    "options.columns": options.columns,
    "options.loop": options.loop,
    "options.typeahead": options.typeahead,
    "options.skipDisabled": options.skipDisabled,
    "options.active": options.active,
    "options.defaultActive": options.defaultActive,
    "options.onActiveChange": options.onActiveChange,
  },
  returns: {
    type: "UseRovingFocusReturn",
    description: "Props for the group and its items, and which item has the tab stop.",
    rows,
  },
  accessibility:
    "It is the roving tabindex of the ARIA practices, and sets no role. Give the group one that tells people to use the arrows, such as `toolbar` or `listbox`, and a name. Set `skipDisabled` to false in a toolbar, so that people find out what is there: a disabled item then has `aria-disabled`, takes the focus and ignores presses. Until the script runs, Tab reaches every item.",
  size: {
    limit: 2700,
    why: "It holds the whole keyboard behaviour: grids that wrap, finding by typing, fields inside the group, and the focus of an item that is removed. A group that does without part of it would have to write the rest by hand.",
  },
} as const satisfies Item;
