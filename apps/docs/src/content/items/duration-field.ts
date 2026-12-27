import type { DurationFieldNumberProps, DurationFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { datePartsMotion, datePartsRows } from "../shared/date-parts.ts";
import type { PropDocs } from "../types.ts";

const { name, form, disabled, readOnly, invalid, size, variant, clearable } = datePartsRows;

const valueRows: PropDocs<DurationFieldNumberProps> = {
  value: {
    type: "number | null",
    description:
      'The length, when you keep it yourself: a number of unit, or a text such as "PT1H30M" with valueAs="iso". null is empty, and 0 is not.',
  },
  defaultValue: {
    type: "number | null",
    default: "null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value: number | null) => void",
    description:
      "Called with the length: in parts with each key that changes it, as a text when the text is taken. null is an empty field, or a text that can't be read.",
  },
  valueAs: {
    type: '"number" | "iso"',
    default: '"number"',
    description: 'Whether the value counts unit, or is ISO text such as "PT1H30M".',
  },
};

const rows: PropDocs<DurationFieldOwnProps> = {
  unit: {
    type: '"day" | "hour" | "minute" | "second"',
    default: '"minute"',
    description: "What the value counts, and min, max, step and presets with it.",
  },
  units: {
    type: '("day" | "hour" | "minute" | "second")[]',
    description:
      "The parts that are shown. Without it, the hours and what is below them, down to unit.",
  },
  entry: {
    type: '"parts" | "text"',
    default: '"parts"',
    description: "A number for each unit, or one text such as “1h 30m”.",
  },
  min: {
    type: "number",
    default: "0",
    description: "The shortest length allowed. A shorter one can be typed and is then wrong.",
  },
  max: { type: "number", description: "The longest length allowed." },
  step: {
    type: "number",
    description:
      "What the arrow keys add, to the next full step. Without it, one of the smallest part.",
  },
  presets: {
    type: "(number | { value: number; label?: string })[]",
    description: "Lengths to choose with one press, as chips below the field.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the units and the digits. Without it, a DateSettingsProvider's, else en-US until the page is hydrated and the reader's own after that.",
  },
  name,
  form,
  required: {
    type: "boolean",
    default: "false",
    description: "Refuses an empty field. Zero is a value.",
  },
  disabled,
  readOnly,
  invalid,
  size,
  variant,
  clearable,
  prefix: { type: "ReactNode", description: "Stands before the length, such as an icon." },
  suffix: { type: "ReactNode", description: "Stands behind the length, such as a button." },
  onInvalid: {
    type: '(reason: "unreadable" | "too-short" | "too-long") => void',
    description:
      "Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used.",
  },
  inputRef: {
    type: "Ref<HTMLInputElement>",
    description:
      "The first part or the text, to focus the field from code. ref is the whole element's, which can't take the focus.",
  },
  autoFocus: {
    type: "boolean",
    default: "false",
    description: "Puts the focus in the field when it appears.",
  },
  labels: {
    type: "Partial<DurationFieldLabels>",
    description:
      "Your own words: tooShort, tooLong, unreadable, example for the line below an empty text, presets for the name of the chips, empty and clear.",
  },
};

export default {
  kind: "component",
  id: "duration-field",
  title: "Duration Field",
  description: "A length of time as hours and minutes, typed in parts or as 1h 30m.",
  category: "dates",
  keywords: [
    "duration input",
    "hours and minutes",
    "time spent",
    "timesheet",
    "estimate",
    "length",
    "timer",
    "ISO 8601 duration",
  ],
  imports: ["DurationField", "Field", "FieldError", "FieldLabel"],
  usage:
    'export function TimeSpentField() {\n  return (\n    <Field validationMode="onBlur">\n      <FieldLabel>Time spent</FieldLabel>\n      <DurationField name="minutes" defaultValue={90} max={480} />\n      <FieldError />\n    </Field>\n  );\n}',
  examples: [
    "duration-field-basic",
    "duration-field-text",
    "duration-field-presets",
    "duration-field-video",
  ],
  exampleTitles: {
    "duration-field-basic": "Time spent",
    "duration-field-text": "As one text",
    "duration-field-presets": "With common lengths",
    "duration-field-video": "Minutes and seconds",
  },
  notes: [
    {
      id: "values",
      title: "What the value is",
      text: 'A number of `unit`, which is the minute unless you say otherwise: 1 hour 30 minutes are `90`. With `valueAs="iso"` it is a text that databases and other programs know. A form gets the same, under `name`. If you show smaller parts than `unit`, the number has a fraction: 1.5 hours.',
      code: '<DurationField value={90} onValueChange={setMinutes} />\n<DurationField valueAs="iso" value="PT1H30M" onValueChange={setLength} />',
    },
    {
      id: "typing",
      title: "How people type",
      text: "Nobody has to do sums: 90 in the minutes becomes 1 hour 30 when the focus leaves. A part that is left out counts as zero, but a field without any number is empty, which isn't the same as 0. The h of `1h30`, a colon and a space go on to the next part, and a pasted `1h 30m` fills them all.",
    },
    {
      id: "text",
      title: "What a text may say",
      text: "`1h 30m`, `90 min`, `1:30`, `1.5h`, `2 days`, and the same in the words of the reader's language: `1,5 h` or `1 Std. 30 Min.` in German. A number alone counts the smallest part. `1:30` is hours and minutes, or minutes and seconds where the smallest part is the second. Below the field stands what the text was taken for, before it is taken.",
    },
    {
      id: "limits",
      title: "Limits and steps",
      text: "`min`, `max`, `step` and `presets` count `unit` too. Any length can be typed, and one outside the limits is refused in words: “Enter 8 hours or less.” for a `max` of 480. With `step={15}` the arrow keys go to the next full quarter, from 1:10 to 1:15.",
    },
    {
      id: "beyond",
      title: "Seconds it doesn't show",
      text: "A value of 5,430 seconds in a field of hours and minutes shows 1 hour 30, and stays 5,430 until somebody changes it.",
    },
    {
      id: "not-a-time",
      title: "Not a time of day",
      text: "A day is 24 hours here, and months and years aren't offered, as no two have to be equally long. For half past two in the afternoon use a Time Field.",
    },
  ],
  props: [
    {
      component: "DurationField",
      rows: { ...valueRows, ...rows },
      inherits: {
        text: "className, ref and every other prop go to the element around the field and its chips. It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
  ],
  variants: {
    axes: {
      entry: ["parts", "text"],
      units: ["hour-minute", "minute-second", "day-hour-minute"],
      size: ["sm", "md", "lg"],
      state: ["default", "filled", "disabled", "read-only", "invalid"],
    },
    except: [
      {
        when: {
          units: ["minute-second", "day-hour-minute"],
          state: ["disabled", "read-only", "invalid"],
        },
        why: "They look as they do in hours and minutes.",
      },
    ],
  },
  keyboard: [
    {
      keys: "0 to 9",
      action:
        "Fill the part, and go on when no further digit could fit. The last part takes any number.",
    },
    {
      keys: "Arrow Up or Arrow Down",
      action:
        "To the next or the last full step, over the hour too. In a larger part, one more or less of it.",
    },
    {
      keys: "Page Up or Page Down",
      action: "A larger step: 15 minutes or seconds, 6 hours, 7 days.",
    },
    {
      keys: "Home or End",
      action: "The smallest or the largest number of the part, if it has one.",
    },
    { keys: "Arrow Left or Arrow Right", action: "Goes to the part beside it." },
    {
      keys: "H, colon or space",
      action: "Goes on to the next part, as does the first letter of its unit.",
    },
    { keys: "Backspace", action: "Empties the part. In an empty one, goes back." },
    { keys: "Enter", action: "Takes a text, and sends the form." },
  ],
  accessibility:
    "In parts it is a group with the name, hint and error of its Field, and each part is a spinbutton named after its unit in the language of `locale`: hours, read as “1 hour”. As one text it is a text box, described by what was read, which is announced when somebody stops typing. Without a Field, give it an `aria-label`. If the field has limits, say them in a FieldDescription, so that people know them before they type. The chips are toggle buttons in a group of their own, one Tab stop with arrow keys between them.",
  motion: datePartsMotion,
  size: {
    limit: 4000,
    why: "Two ways to type one length, each with its own keys, and with limits, chips and a form's side that are the same for both.",
  },
} as const satisfies Item;
