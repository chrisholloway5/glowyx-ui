import type { InheritedSettingOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<InheritedSettingOwnProps<unknown>> = {
  value: {
    type: "{ own: boolean; value: T }",
    description: "The setting, when you keep it yourself.",
  },
  defaultValue: {
    type: "{ own: boolean; value: T }",
    description: "The setting at first. Default: the value from above, not as an own one.",
  },
  onValueChange: {
    type: "(next: { own: boolean; value: T }) => void",
    description: "Runs when somebody sets an own value, changes it or goes back.",
  },
  above: {
    type: "{ value: T; from: string; href?: string; chain?: { from: string; value: T | null }[] }",
    description: "What counts without an own value, and who sets it.",
  },
  format: { type: "(value: T) => ReactNode", description: "Writes a value for people." },
  children: {
    type: "({ value, onValueChange, disabled }) => ReactNode",
    description: "Draws the control, only while there is an own value.",
  },
  locked: {
    type: "ReactNode",
    description: "Why no own value is possible. There is no button then.",
  },
  name: {
    type: "string",
    description: 'Posts "" while inherited, else the value as text.',
  },
  serialize: {
    type: "(value: T) => string",
    description: "Writes a value for the form. Default String, and JSON for an object.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The size of the text." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes the buttons and the control out of use.",
  },
  labels: {
    type: "Partial<InheritedSettingLabels>",
    description:
      "The words, for another language: same, setOwn, own, back, aboveNow, described, chain and notSet.",
  },
};

export default {
  kind: "component",
  id: "inherited-setting",
  title: "Inherited Setting",
  description: "A setting that comes from above, with an own value for those who want one.",
  category: "forms",
  keywords: [
    "override setting",
    "inherit from organization",
    "use default",
    "reset to default",
    "workspace settings",
  ],
  imports: ["InheritedSetting"],
  usage:
    'export function Days() {\n  return (\n    <InheritedSetting above={{ value: 30, from: "Company" }} format={String}>\n      {({ value }) => <input type="number" aria-label="Days" defaultValue={value} />}\n    </InheritedSetting>\n  );\n}',
  clientUsage: true,
  examples: ["inherited-setting-basic", "inherited-setting-chain", "inherited-setting-reset"],
  exampleTitles: {
    "inherited-setting-chain": "Every level on request",
    "inherited-setting-reset": "An own value, and a locked one",
  },
  notes: [
    {
      id: "store",
      title: "It stores nothing",
      text: "Keep whether there is an own value apart from the value: an own one that equals the one above stays own.",
    },
    {
      id: "server",
      title: "Locked is a sign, not a lock",
      text: "Your server has to refuse an own value where none may be set.",
    },
  ],
  props: [{ component: "InheritedSetting", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { size: ["md", "sm", "lg"] } },
  keyboard: [
    { keys: "Tab", action: "Goes to the control and the button." },
    {
      keys: "Enter, Space",
      action: "Sets an own value and moves into the control, or goes back and stays on the button.",
    },
  ],
  accessibility:
    "The switch between inherited and own is a button, described by the value from above. The control's description says that its value is an own one. Name the control yourself, and give the setting the same aria-label: it is a group of that name then, and says what the buttons are about.",
} as const satisfies Item;
