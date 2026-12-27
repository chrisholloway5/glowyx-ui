import type { SwitchProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const switchProps = {
  checked: {
    type: "boolean",
    description: "Whether the switch is on. Use with onCheckedChange to control it.",
  },
  defaultChecked: {
    type: "boolean",
    default: "false",
    description:
      "Whether the switch starts on, when you do not control it. A form reset goes back to it.",
  },
  onCheckedChange: {
    type: "(checked: boolean, details) => void",
    description: "Called with the new state when the switch is turned on or off.",
  },
  name: {
    type: "string",
    description:
      "The name the value is submitted under in a form. A checked switch submits the value on.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Stops the switch from being turned on or off. A disabled Fieldset around it does so only when the switch is in a Field, and a native disabled fieldset never does: pass disabled here or to its Field.",
  },
} satisfies Partial<PropDocs<SwitchProps>>;

export default {
  kind: "component",
  id: "switch",
  title: "Switch",
  description: "An on/off control for settings that take effect at once.",
  category: "forms",
  keywords: ["toggle switch", "on off", "setting", "preference"],
  imports: ["Label", "Switch"],
  usage:
    'export function AirplaneMode() {\n  return (\n    <Label>\n      <Switch name="airplane" /> Airplane mode\n    </Label>\n  );\n}',
  examples: ["switch-basic", "switch-description"],
  props: [
    {
      component: "Switch",
      rows: switchProps,
      inherits: everyPropOf("switch", "Base UI Switch"),
    },
  ],
  variants: { axes: { checked: ["off", "on"], state: ["default", "invalid", "disabled"] } },
  keyboard: [{ keys: "Space", action: "Turns it on or off." }],
  accessibility:
    "A switch changes a setting at once. For a choice saved with a form's submit button, use a Checkbox.",
  motion: "The thumb slides over 150 ms; with reduced motion it jumps.",
  variables: [
    { name: "--glowyx-switch-width", default: "2.5rem", description: "The width of the track." },
    { name: "--glowyx-switch-height", default: "1.5rem", description: "The height of the track." },
    {
      name: "--glowyx-switch-thumb",
      default: "1.25rem",
      description: "The part that moves.",
      part: "switch-thumb",
    },
    {
      name: "--glowyx-switch-pad",
      default: "0.125rem",
      description: "Between the track's edge and the thumb.",
    },
    {
      name: "--glowyx-switch-radius",
      type: "radius",
      default: "calc(var(--radius) * 4)",
      description: "The corner of track and thumb.",
      part: ["switch", "switch-thumb"],
    },
    {
      name: "--glowyx-switch-fill",
      type: "color",
      default: "var(--primary)",
      description: "The track while it is on. The thumb stays `--primary-foreground`.",
    },
  ],
} as const satisfies Item;
