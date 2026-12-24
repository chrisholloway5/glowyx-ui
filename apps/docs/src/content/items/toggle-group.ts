import type { ToggleGroupProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import { pressedColourNote, toggleOwnProps } from "../shared/toggles.ts";
import type { PropDocs } from "../types.ts";

const toggleGroupProps = {
  value: {
    type: "string[]",
    description:
      "The values of the pressed toggles. Use with onValueChange to control the group. Both keep the type of your values, such as a union of strings.",
  },
  defaultValue: {
    type: "string[]",
    description: "The values of the toggles that start pressed, when you do not control it.",
  },
  onValueChange: {
    type: "(value: string[], details) => void",
    description: "Called with the values of every pressed toggle when one changes.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description:
      "Lets several toggles be pressed at once. Otherwise pressing one releases the rest.",
  },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "The direction the toggles run, and which arrow keys move between them.",
  },
} satisfies Partial<PropDocs<ToggleGroupProps>>;

export default {
  kind: "component",
  id: "toggle-group",
  title: "Toggle Group",
  description: "A row of toggles where one or several can be pressed.",
  category: "forms",
  keywords: ["segmented control", "button group", "view switch", "formatting toolbar"],
  imports: ["Toggle", "ToggleGroup"],
  usage:
    'export function Alignment() {\n  return (\n    <ToggleGroup aria-label="Text alignment" defaultValue={["left"]}>\n      <Toggle value="left">Left</Toggle>\n      <Toggle value="right">Right</Toggle>\n    </ToggleGroup>\n  );\n}',
  examples: ["toggle-group-basic", "toggle-group-multiple"],
  props: [
    {
      component: "ToggleGroup",
      rows: { ...toggleOwnProps, ...toggleGroupProps },
      inherits: everyPropOf("toggle-group", "Base UI Toggle Group"),
    },
  ],
  // "default" is left out of the sizes: it is another name for "md".
  variants: {
    axes: {
      variant: ["default", "outline"],
      size: ["sm", "md", "lg", "icon-sm", "icon", "icon-lg"],
      orientation: ["horizontal", "vertical"],
    },
  },
  notes: [
    {
      id: "layout",
      title: "Size and layout",
      text: "Toggles that don't fit side by side go on to the next line. In a flex row the group doesn't shrink to make room for what is beside it: give a row that has to fit a phone `flex-wrap`. A vertical group is one column, as wide as its widest toggle.",
    },
    pressedColourNote,
    {
      id: "toggle",
      title: "The Toggle that goes with it",
      text: "The group is made for our Toggle, which takes its `variant` and `size` from it. The first shadcn command under Installation copies the group alone, and the second adds Toggle. If you keep a `toggle.tsx` of your own, one built on Base UI's Toggle still works in the group, but set its `variant` and `size` on each toggle. One built on another library, such as Radix, doesn't take part in the group.",
    },
  ],
  keyboard: [
    { keys: "Arrow keys", action: "Move between toggles, and from the last to the first." },
    { keys: "Home or End", action: "Moves to the first or last toggle." },
    { keys: "Enter or Space", action: "Presses or releases the focused toggle." },
  ],
  accessibility:
    "Give an icon-only toggle an aria-label, and the group one too. A toggle is not a form field: use Switch or Checkbox for values a form submits.",
  motion: "Colours change over 150 ms; at once with reduced motion.",
  variables: [
    { name: "--glowyx-toggle-group-gap", default: "0.375rem", description: "Between the toggles." },
  ],
} as const satisfies Item;
