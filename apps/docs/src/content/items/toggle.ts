import type { ToggleProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import { pressedColourNote, toggleOwnProps } from "../shared/toggles.ts";
import type { PropDocs } from "../types.ts";

const toggleProps = {
  pressed: {
    type: "boolean",
    description: "Whether the toggle is pressed. Use with onPressedChange to control it.",
  },
  defaultPressed: {
    type: "boolean",
    default: "false",
    description: "Whether the toggle starts pressed, when you do not control it.",
  },
  onPressedChange: {
    type: "(pressed: boolean, details) => void",
    description: "Called with the new state when the toggle is pressed or released.",
  },
} satisfies Partial<PropDocs<ToggleProps>>;

export default {
  kind: "component",
  id: "toggle",
  title: "Toggle",
  description: "A button that stays pressed until it is pressed again.",
  category: "forms",
  keywords: ["toggle button", "pressed", "bold button", "on off"],
  imports: ["Toggle"],
  usage:
    'export function BoldToggle() {\n  return <Toggle size="icon" aria-label="Bold">B</Toggle>;\n}',
  picture: { example: "toggle-outline", press: "Remind me" },
  examples: ["toggle-basic", "toggle-outline"],
  props: [
    {
      component: "Toggle",
      rows: { ...toggleOwnProps, ...toggleProps },
      inherits: everyPropOf("toggle", "Base UI Toggle"),
    },
  ],
  // "default" is left out of the sizes: it is another name for "md".
  variants: {
    axes: {
      variant: ["default", "outline"],
      size: ["sm", "md", "lg", "icon-sm", "icon", "icon-lg"],
      pressed: ["off", "on"],
      state: ["default", "disabled"],
    },
  },
  notes: [
    pressedColourNote,
    {
      id: "own-toggle",
      title: "A toggle of your own",
      text: "`toggleVariants` gives the classes of a Toggle to one you build yourself. It takes `variant` and `size`, and the element looks pressed while it has `data-pressed`, which Base UI's Toggle sets. Its class `glowyx` is what lets `styles.css` style yours, so keep it. Call it in a client component: its file is one.",
    },
  ],
  keyboard: [{ keys: "Enter or Space", action: "Presses or releases it." }],
  accessibility:
    "Give an icon-only toggle an aria-label. To put several together, use Toggle Group. A toggle is not a form field: use Switch or Checkbox for values a form submits.",
  motion: "Colours change over 150 ms; at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-toggle-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description: "The corner; on a Toggle Group it sets that of all its toggles.",
    },
    {
      name: "--glowyx-toggle-height-sm",
      default: "var(--glowyx-control-sm, 2rem)",
      description: "The height of a small one.",
    },
    {
      name: "--glowyx-toggle-height-md",
      default: "var(--glowyx-control-md, 2.5rem)",
      description: "The height of the middle one.",
    },
    {
      name: "--glowyx-toggle-height-lg",
      default: "var(--glowyx-control-lg, 2.75rem)",
      description: "The height of a large one.",
    },
    {
      name: "--glowyx-toggle-pad-sm",
      default: "0.75rem",
      description: "The space at the sides of a small one.",
    },
    {
      name: "--glowyx-toggle-pad-md",
      default: "1rem",
      description: "The space at the sides of the middle one.",
    },
    {
      name: "--glowyx-toggle-pad-lg",
      default: "1.25rem",
      description: "The space at the sides of a large one.",
    },
  ],
} as const satisfies Item;
