import type {
  NumberFieldCompactOwnProps,
  NumberFieldCompactProps,
  NumberScrubOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { baseUi, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const compactOwnProps: PropDocs<NumberFieldCompactOwnProps> = {
  label: {
    type: "string",
    description:
      'The name in full, such as "Width": read to screen readers, and shown when the mouse rests on the handle. A Field with a FieldLabel names it too.',
  },
  handle: {
    type: "ReactNode",
    description: "What stands at the start and can be dragged: a letter or an icon.",
  },
  unit: {
    type: "string",
    description:
      'A small unit after the number, such as "px". It isn\'t part of the text one edits. A number that is pasted with it is read without it, and so is a typed one with expression.',
  },
  pixelsPerStep: {
    type: "number",
    default: "2",
    description: "How far the pointer goes for one step.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The height: 28 or 32px." },
  variant: fieldVariantRow,
  steppers: { type: "boolean", default: "false", description: "Shows minus and plus buttons too." },
  mixed: {
    type: "boolean",
    default: "false",
    description:
      "Says that several things with different numbers are selected. The word stands there until the first change, which is meant for all of them. A value beside it is where a change begins.",
  },
  mixedLabel: { type: "string", default: '"Mixed"', description: "What stands there then." },
  expression: {
    type: "boolean",
    default: "false",
    description:
      'Lets people type a sum, such as "120/2+8", with brackets and + - * /. Enter or leaving the field works it out; one that makes no sense goes back to the last number. No code is run.',
  },
};

const compactProps = {
  value: {
    type: "number | null",
    description: "The number. Use with onValueChange to control it.",
  },
  onValueChange: {
    type: "(value: number | null, details) => void",
    description: 'Runs with each new number, also during a drag. details.reason is then "scrub".',
  },
  onValueCommitted: {
    type: "(value: number | null, details) => void",
    description:
      "Runs once at the end of a drag, and once for a typed number: one step for an undo.",
  },
} satisfies Partial<PropDocs<NumberFieldCompactProps>>;

const scrubProps: PropDocs<NumberScrubOwnProps> = {
  direction: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Which way to drag: to the right for more, or up for more.",
  },
  pixelsPerStep: {
    type: "number",
    default: "2",
    description: "How far the pointer goes for one step.",
  },
  htmlFor: {
    type: "string",
    description: "The id of the field's input, for a scrub that doesn't stand in its FieldLabel.",
  },
};

export default {
  kind: "component",
  id: "number-scrub",
  title: "Number Scrub",
  description: "Changes a number by dragging its label sideways, as design tools do.",
  category: "forms",
  keywords: [
    "drag to change",
    "scrubber",
    "inspector",
    "property panel",
    "compact number field",
    "mixed value",
    "math in input",
  ],
  size: {
    limit: 4300,
    why: "It holds the drag, which no browser has, and a whole field with typed sums and mixed numbers.",
  },
  imports: ["NumberFieldCompact"],
  usage:
    'export function SizeFields() {\n  return (\n    <div className="grid w-60 grid-cols-2 gap-2">\n      <NumberFieldCompact label="Width" handle="W" unit="px" defaultValue={320} min={0} />\n      <NumberFieldCompact label="Height" handle="H" unit="px" defaultValue={180} min={0} />\n    </div>\n  );\n}',
  examples: [
    "number-scrub-inspector",
    "number-scrub-label",
    "number-scrub-mixed",
    "number-scrub-expression",
  ],
  exampleTitles: {
    "number-scrub-inspector": "A panel of numbers",
    "number-scrub-label": "The label of a Number Field",
    "number-scrub-mixed": "Several things selected",
    "number-scrub-expression": "Typed sums",
  },
  notes: [
    {
      id: "undo",
      title: "One step for undo",
      text: "`onValueChange` runs all the time during a drag, so the drawing follows. Keep the step for your undo in `onValueCommitted`, which runs once when the drag ends, and not at all after Escape.",
    },
    {
      id: "any-number-field",
      title: "With a Number Field of yours",
      text: "Put `NumberScrub` around the words in the FieldLabel. It finds the NumberField that the label belongs to and takes its `min`, `max`, `step`, `smallStep` and `largeStep`.",
      code: "<Field>\n  <FieldLabel>\n    <NumberScrub>Duration</NumberScrub>\n  </FieldLabel>\n  <NumberField defaultValue={30} min={0} />\n</Field>",
    },
  ],
  props: [
    {
      component: "NumberFieldCompact",
      rows: { ...compactOwnProps, ...compactProps },
      inherits: {
        text: "Also takes the props of our Number Field, such as min, max, step, format, name and disabled, but maxLength. They are those of",
        label: "Base UI Number Field",
        href: baseUi("number-field"),
      },
    },
    { component: "NumberScrub", rows: scrubProps, inherits: renderNote("span") },
  ],
  variants: {
    axes: {
      size: ["sm", "md"],
      variant: ["outline", "soft", "plain"],
      handle: ["letter", "icon", "label above"],
      state: ["default", "mixed", "invalid", "disabled"],
    },
    except: [
      {
        when: { handle: ["label above"], variant: ["soft", "plain"] },
        why: "The label is the same above every look.",
      },
    ],
  },
  keyboard: [
    { keys: "Arrow Up or Arrow Down", action: "Adds or subtracts one step." },
    {
      keys: "Shift + Arrow Up or Arrow Down",
      action: "Adds or subtracts largeStep, 10 by default. A drag with Shift does too.",
    },
    {
      keys: "Alt + Arrow Up or Arrow Down",
      action: "Adds or subtracts smallStep, 0.1 by default. A drag with Alt does too.",
    },
    { keys: "Enter", action: "Works out a typed sum, and selects the result." },
    {
      keys: "Escape",
      action: "During a drag, brings the number back. In a typed sum, drops it.",
    },
  ],
  accessibility:
    'Dragging is an extra: typing and the arrow keys do all of it, so the handle is no tab stop and is hidden from screen readers. They read the full name from label or FieldLabel, the unit after it, and "Mixed" in place of a number. A press on the handle without a move puts the focus in the field and selects the number, as a label would.',
  motion:
    "The handle's colour and the frame's ring change over 150 ms; at once with reduced motion. During a drag with the mouse the pointer is hidden, so that it never comes to the edge of the screen; where the browser doesn't allow that, as in Safari, it stays in sight and the drag ends at the edge.",
} as const satisfies Item;
