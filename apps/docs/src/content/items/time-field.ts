import type { TimeFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  datePartsAccessibility,
  datePartsKeys,
  datePartsMotion,
  datePartsRows,
} from "../shared/date-parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<TimeFieldOwnProps> = {
  value: {
    type: "string | null",
    description:
      'The value, when you keep it yourself: "14:30" or "14:30:05", on a clock to 24 whatever is shown. null is empty.',
  },
  defaultValue: {
    type: "string | null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  granularity: {
    type: '"hour" | "minute" | "second"',
    default: '"minute"',
    description: 'The last part shown. With "hour" the value is a full hour: "14:00".',
  },
  min: {
    type: "string | null",
    description:
      'The first time allowed. After max it means the evening before: "22:00" to "06:00" is the night.',
  },
  max: { type: "string | null", description: "The last time allowed." },
  minuteStep: {
    type: "number",
    default: "1",
    description: "How many minutes the arrow keys add, to the next full step.",
  },
  strictStep: {
    type: "boolean",
    default: "false",
    description: "Refuses a time between two steps, which can otherwise be typed.",
  },
  timeZone: {
    type: "string",
    description:
      "Names a time zone behind the time, such as CET. The value doesn't change with it.",
  },
  date: {
    type: "string",
    default: "today",
    description: "The day the time is on, since a zone has another name in summer.",
  },
  labels: {
    type: "Partial<TimeFieldLabels>",
    description: "Your own words: clear, empty, incomplete, tooEarly, tooLate, outside and step.",
  },
  onInvalid: {
    type: '(reason: "incomplete" | "too-early" | "too-late" | "step") => void',
    description:
      "Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used.",
  },
  ...datePartsRows,
};

export default {
  kind: "component",
  id: "time-field",
  title: "Time Field",
  description: "A time of day typed part by part, on a 12 or a 24 hour clock.",
  category: "dates",
  keywords: [
    "time input",
    "hours and minutes",
    "clock",
    "AM PM",
    "opening hours",
    "appointment",
    "24-hour",
  ],
  imports: ["Field", "FieldError", "FieldLabel", "TimeField"],
  usage:
    'export function StartField() {\n  return (\n    <Field validationMode="onBlur">\n      <FieldLabel>Starts at</FieldLabel>\n      <TimeField name="start" locale="en-GB" min="08:00" max="18:00" />\n      <FieldError />\n    </Field>\n  );\n}',
  examples: ["time-field-basic", "time-field-quarters", "time-field-night", "time-field-seconds"],
  exampleTitles: {
    "time-field-quarters": "Steps of 15 minutes",
    "time-field-night": "Over midnight",
    "time-field-seconds": "To the second",
  },
  notes: [
    {
      id: "clock",
      title: "Two clocks, one value",
      text: 'What people see follows `locale`: American, Arabic and Korean clocks have AM and PM, British, German and Japanese ones count to 23. The value is on a clock to 24 for all of them, so 12:15 AM is `"00:15"` and 12:15 PM is `"12:15"`. Set `hourCycle` where everybody has to read the same, as in a hospital.',
    },
    {
      id: "typing",
      title: "How people type",
      text: "The colon isn't needed: 1430 is enough, and on a clock with AM and PM it gives 2:30 PM. There, a and p choose the half of the day from any part, and so does a press on AM or PM. A pasted `9.30pm`, `21h30` or `0930` is read too.",
    },
    {
      id: "steps",
      title: "Steps",
      text: "With `minuteStep={15}` the arrow keys go to the next full quarter, from 14:07 to 14:15. Any time can still be typed, unless you set `strictStep`.",
    },
    {
      id: "zones",
      title: "A time has no zone",
      text: "A time alone doesn't know its zone, nor when the clocks change. `timeZone` only writes the zone's name behind it. For a moment, keep a date with it: a Date Field with `granularity=\"minute\"`, and `toInstant` when you store it.",
      code: 'toInstant("2026-12-24T14:30", "Europe/Berlin"); // "2026-12-24T13:30:00.000Z"',
    },
    {
      id: "beyond",
      title: "Seconds it doesn't show",
      text: 'If the value has seconds and the field has none, they are kept: `"14:30:05"` with one minute more is `"14:31:05"`.',
    },
  ],
  props: [
    {
      component: "TimeField",
      rows,
      inherits: {
        text: "aria-label and every other prop go to the frame. It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      granularity: ["hour", "minute", "second"],
      hourCycle: [12, 24],
      state: ["default", "filled", "disabled", "read-only", "invalid"],
    },
    except: [
      {
        when: { granularity: ["hour", "second"], state: ["read-only", "invalid"] },
        why: "They look as they do by the minute.",
      },
    ],
  },
  keyboard: [
    ...datePartsKeys,
    { keys: "A or P", action: "Chooses AM or PM, from any part of a clock to 12." },
  ],
  accessibility: `${datePartsAccessibility} On a clock with AM and PM the hour is read with its half: 2 PM.`,
  motion: datePartsMotion,
} as const satisfies Item;
