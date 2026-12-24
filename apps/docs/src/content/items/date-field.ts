import type { DateFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  datePartsAccessibility,
  datePartsKeys,
  datePartsMotion,
  datePartsRows,
} from "../shared/date-parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<DateFieldOwnProps> = {
  value: {
    type: "string | null",
    description:
      'The value, when you keep it yourself: "2026-12-24", or in the form that granularity asks for. null is empty.',
  },
  defaultValue: {
    type: "string | null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  granularity: {
    type: '"month" | "day" | "hour" | "minute" | "second"',
    default: '"day"',
    description:
      'What the date ends with. "month" gives "2026-12", and "minute" gives "2026-12-24T14:30".',
  },
  min: {
    type: "string | null",
    description: "The first date allowed. An earlier one can be typed and is then wrong.",
  },
  max: {
    type: "string | null",
    description: "The last date allowed. A day counts with all its hours.",
  },
  isDateDisabled: {
    type: "DateMatcher",
    description:
      "Days that can't be taken: a function that says yes to them, or a list of days and ranges.",
  },
  minuteStep: {
    type: "number",
    default: "1",
    description: "How many minutes the arrow keys add. Others can still be typed.",
  },
  timeZone: {
    type: "string",
    description:
      "Names a time zone behind the time, such as CET. The value stays what the clock there shows.",
  },
  labels: {
    type: "Partial<DateFieldLabels>",
    description:
      "Your own words: clear, empty, incomplete, impossible, tooEarly, tooLate and unavailable.",
  },
  onInvalid: {
    type: '(reason: "incomplete" | "too-early" | "too-late" | "unavailable") => void',
    description:
      "Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used.",
  },
  ...datePartsRows,
};

export default {
  kind: "component",
  id: "date-field",
  title: "Date Field",
  description: "A date typed part by part, in the order the reader's language writes it.",
  category: "dates",
  keywords: [
    "date input",
    "datetime input",
    "month input",
    "birthday",
    "deadline",
    "date of birth",
    "masked input",
    "localized date",
  ],
  imports: ["DateField", "Field", "FieldError", "FieldLabel"],
  usage:
    'export function DeliveryField() {\n  return (\n    <Field validationMode="onBlur">\n      <FieldLabel>Delivery date</FieldLabel>\n      <DateField name="delivery" locale="en-GB" min="2026-12-24" />\n      <FieldError />\n    </Field>\n  );\n}',
  picture: { example: "date-field-date-and-time" },
  examples: [
    "date-field-basic",
    "date-field-limits",
    "date-field-month",
    "date-field-date-and-time",
    "date-field-locales",
  ],
  exampleTitles: {
    "date-field-limits": "A sentence for each reason",
    "date-field-month": "Month and year",
    "date-field-locales": "In four languages",
  },
  notes: [
    {
      id: "values",
      title: "Values are text",
      text: 'A date is `"2026-12-24"`, as native inputs submit and databases store it, whatever the reader sees. It has no time zone, so it can\'t slip to the day before. A moment such as `"2026-12-24T00:00:00Z"` is refused, with a message in the console while you develop: which day it is depends on where one stands. Convert it first.',
      code: 'const [day, setDay] = useState<string | null>(\n  toWallTime(order.createdAt, "Europe/London").slice(0, 10),\n);\n\n<DateField value={day} onValueChange={setDay} />;',
    },
    {
      id: "half-filled",
      title: "Half a date",
      text: 'A date without its year is no value. The field keeps what was typed, submits nothing and says "Enter the year too." A form isn\'t sent with it, also when the field isn\'t required. In a Form that sentence comes with the first submit; with `validationMode="onBlur"` on the Field it comes when the focus leaves.',
    },
    {
      id: "limits",
      title: "Dates that can't be used",
      text: "A date outside `min` and `max`, or one that `isDateDisabled` takes out, stays as it was typed, and `onValueChange` gives it to you. The field says what is wrong with it and the form isn't sent. Check it on your server as well.",
    },
    {
      id: "beyond",
      title: "What it doesn't show",
      text: 'If the value holds more than the field shows, that is kept. A month field that gets `"2026-12-01"` gives `"2026-11-01"` back.',
    },
    {
      id: "translate",
      title: "In other languages",
      text: "The names of the parts, their order, digits and separators come from the browser. The sentences about what is wrong are English: pass yours in `labels`. The locale has to be known on the server, or the first paint is American.",
      code: 'const labels = {\n  clear: "Leeren",\n  empty: "Leer",\n  incomplete: () => "Bitte das ganze Datum eingeben.",\n  tooLate: (max: string) => "Bitte spätestens " + max + " eingeben.",\n};\n\n<DateField locale="de-DE" labels={labels} />;',
    },
  ],
  props: [
    {
      component: "DateField",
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
      granularity: ["month", "day", "minute", "second"],
      state: ["default", "filled", "disabled", "read-only", "invalid"],
    },
  },
  keyboard: [
    ...datePartsKeys,
    { keys: "A letter", action: "In the month, picks the next one that begins with it." },
  ],
  accessibility: datePartsAccessibility,
  motion: datePartsMotion,
} as const satisfies Item;
