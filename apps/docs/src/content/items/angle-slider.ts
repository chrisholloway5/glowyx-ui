import type {
  AngleSliderMarkOwnProps,
  AngleSliderOwnProps,
  AngleSliderValueOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<AngleSliderOwnProps> = {
  value: { type: "number", description: "The value, when you control it." },
  defaultValue: {
    type: "number",
    default: "min",
    description: "The value at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      'Runs with each new value, many times in a drag. details has the event and a reason: "drag", "keyboard" or "input".',
  },
  onValueCommitted: {
    type: "(value, details) => void",
    description:
      "Runs once at the end of a drag, after each key, and when a typed number is finished.",
  },
  min: { type: "number", default: "0", description: "The least value." },
  max: {
    type: "number",
    default: "360",
    description:
      "The most. On a circle that wraps it is the same place as min, and the value there is min.",
  },
  step: {
    type: "number",
    default: "1",
    description: "What a key adds, and what a drag rounds to.",
  },
  snap: {
    type: "readonly number[]",
    description: "Values that catch the pointer within 5 degrees, unless Alt is held.",
  },
  startAngle: {
    type: "number",
    default: "0, or 225 for a knob",
    description: "Where min is, in degrees: 0 is at the top.",
  },
  endAngle: {
    type: "number",
    default: "once around, or 135 for a knob",
    description: "Where max is.",
  },
  direction: {
    type: '"clockwise" | "counter"',
    default: '"clockwise"',
    description: "Which way the value grows, in every writing direction.",
  },
  wrap: {
    type: "boolean",
    default: "true",
    description:
      "Whether a full circle goes on from its end to its start. A part of a circle never does.",
  },
  variant: {
    type: '"dial" | "knob" | "ring"',
    default: '"dial"',
    description: "A dial with a hand, a knob to turn, or a ring that fills.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "64, 112 or 160px across." },
  marks: {
    type: "readonly number[]",
    description:
      "Values that get a tick. Default: every 30 degrees of a dial, and none on the others.",
  },
  format: {
    type: "(value: number) => string",
    description:
      'Writes the value, in the middle and for screen readers. Default "45°", said as "45 degrees", or the number alone where the values aren\'t degrees.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the number. Default: the visitor's.",
  },
  name: {
    type: "string",
    description: "The name in the form's data. The name of a Field around it comes first.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes it out of use. A form gets nothing.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "It can be focused and is sent, but not changed.",
  },
};

const markProps: PropDocs<AngleSliderMarkOwnProps> = {
  value: { type: "number", description: "Where it stands." },
  children: {
    type: "ReactNode",
    description:
      "A short word outside the circle, such as N or 0. Without it there is only a tick.",
  },
};

const valueProps: PropDocs<AngleSliderValueOwnProps> = {
  input: {
    type: "boolean",
    default: "false",
    description: "Makes the number a field to type in. It needs the size md or lg.",
  },
  children: {
    type: "(text: string, value: number) => ReactNode",
    description: "Writes it in another way than format does. It isn't called for an input.",
  },
};

const attributes = (element: string) => ({
  text: `Also takes any ${element} attribute.`,
  label: "HTML's global attributes",
  href: "https://developer.mozilla.org/docs/Web/HTML/Reference/Global_attributes",
});

export default {
  kind: "component",
  id: "angle-slider",
  title: "Angle Slider",
  description: "Turns a dial to choose an angle, or a value on a knob.",
  category: "forms",
  keywords: ["knob", "dial", "rotation", "degrees", "compass", "volume", "circular slider"],
  imports: ["AngleSlider", "AngleSliderValue"],
  usage:
    'export function Rotation() {\n  return (\n    <AngleSlider aria-label="Rotation" name="rotation" defaultValue={45}>\n      <AngleSliderValue />\n    </AngleSlider>\n  );\n}',
  examples: [
    "angle-slider-basic",
    "angle-slider-knob",
    "angle-slider-compass",
    "angle-slider-form",
  ],
  exampleTitles: {
    "angle-slider-basic": "The direction of a gradient",
    "angle-slider-knob": "A knob from 0 to 100",
    "angle-slider-compass": "Steps of 45 degrees, with words",
    "angle-slider-form": "With a number to type",
  },
  notes: [
    {
      id: "circle-or-knob",
      title: "A circle or a knob",
      text: "A full circle goes on: after 359 comes 0. A part of a circle, which `startAngle` and `endAngle` make, ends at both sides. A drag that leaves it across the gap stays at the end it came from, so a volume never jumps from the least to the most.",
      code: '<AngleSlider variant="knob" aria-label="Balance" min={-50} max={50} defaultValue={0} />',
    },
    {
      id: "other-ways",
      title: "Without turning",
      text: "Turning is hard with a shaking hand, and slow with the keys. Where people need an exact value, put `AngleSliderValue` with `input` in the middle. For an amount that isn't an angle, a `Slider` is often easier.",
    },
  ],
  props: [
    { component: "AngleSlider", rows: props, inherits: attributes("div") },
    { component: "AngleSliderValue", rows: valueProps, inherits: attributes("span") },
    { component: "AngleSliderMark", rows: markProps, inherits: attributes("span") },
  ],
  variants: {
    axes: {
      variant: ["dial", "knob", "ring"],
      size: ["sm", "md", "lg"],
      range: ["circle", "part of a circle"],
      marks: ["none", "ticks", "labels"],
      value: ["hidden", "text", "input"],
      state: ["default", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { variant: ["dial"], range: ["part of a circle"] },
        why: "A dial is a whole face. A part of a circle is a ring or a knob.",
      },
      {
        when: { variant: ["knob"], range: ["circle"] },
        why: "A knob has a least and a most. A whole circle is a dial or a ring.",
      },
      { when: { size: ["sm"], value: ["input"] }, why: "There is no room to type in it." },
    ],
  },
  size: {
    limit: 4_800,
    why: "It is a control of its own, from the angle under a finger to the keys, with three looks, marks and a number to type. The browser has none that turns.",
  },
  keyboard: [
    { keys: "Up or Right Arrow", action: "One step more, from right to left too." },
    { keys: "Down or Left Arrow", action: "One step less." },
    {
      keys: "Page Up, Page Down",
      action:
        "Ten steps, or a quarter of the way where ten are more. Shift with an arrow does the same.",
    },
    { keys: "Home, End", action: "To the least and to the most." },
    { keys: "Escape", action: "During a drag, puts back the value from before it." },
  ],
  accessibility:
    'A slider to a screen reader, which says "45 degrees" or what `format` writes. Name it with FieldLabel in a Field, or with `aria-label`. The words of the marks are for the eye only: put them into `format` where they carry the meaning. An angle isn\'t mirrored on a right-to-left page. The middle and the corners leave a finger to the page, so it can still be scrolled there.',
  variables: [
    {
      name: "--glowyx-angle-slider-size",
      default: "7rem",
      description: "How large the dial is.",
    },
  ],
} as const satisfies Item;
