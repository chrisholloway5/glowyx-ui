import type { DateTextInputOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { datePartsRows } from "../shared/date-parts.ts";
import type { PropDocs } from "../types.ts";

const { hourCycle, form, required, disabled, readOnly, invalid, size, variant } = datePartsRows;

const rows: PropDocs<DateTextInputOwnProps> = {
  value: {
    type: "string | null",
    description:
      'The date, when you keep it yourself: "2026-12-24", or "2026-12-24T15:00" with withTime. null is empty.',
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value: string | null) => void",
    description:
      "Runs when a text is taken: by Enter, Tab, leaving the field or choosing a suggestion. null is an empty field, or a text that can't be read.",
  },
  suggestions: {
    type: "boolean",
    default: "true",
    description:
      "Lists the readings while a text has more than one, such as “next friday”. Without it the best one is taken.",
  },
  bias: {
    type: '"future" | "past" | "nearest"',
    default: '"future"',
    description: "Which “friday” and which “24/12” are meant: the next, the last or the closest.",
  },
  withTime: {
    type: "boolean",
    default: "false",
    description: "Reads a time too, such as “tomorrow at 3pm”, and gives date-times.",
  },
  defaultTime: {
    type: "string",
    default: '"09:00"',
    description: "The time of a date that was typed without one, with withTime.",
  },
  parse: {
    type: "(text: string, context: { today: string; locale: Intl.LocalesArgument }) => string | null",
    description: "Reads words of your own. It is asked first, and gives a date or null.",
  },
  min: {
    type: "string | null",
    description: "The first date allowed. An earlier one can be typed and is then wrong.",
  },
  max: { type: "string | null", description: "The last date allowed, with all its hours." },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language that is read and written. Without it, a DateSettingsProvider's, else en-US until the page is hydrated and the reader's own after that.",
  },
  timeZone: {
    type: "string",
    description: "Where it is today. Default: that of DateSettingsProvider, else the visitor's.",
  },
  hourCycle,
  name: {
    type: "string",
    description: "The name the date is submitted under: the date, and not the text.",
  },
  form,
  required,
  disabled,
  readOnly,
  invalid,
  size,
  variant,
  icon: {
    type: "ReactNode",
    description: "Before the text. Without it, a calendar; null for none.",
  },
  clearable: {
    type: "boolean",
    default: "false",
    description: "Shows a button that empties the field, while there is something in it.",
  },
  onInvalid: {
    type: '(reason: "unreadable" | "too-early" | "too-late") => void',
    description: "Called when a text or a date that can't be used is taken.",
  },
  labels: {
    type: "Partial<DateTextInputLabels>",
    description:
      "Your own words: example for the line below the empty field, unreadable, tooEarly, tooLate, and clear.",
  },
};

export default {
  kind: "component",
  id: "date-text-input",
  title: "Date Text Input",
  description: "One text field that understands dates as people write them, and says what it read.",
  category: "dates",
  keywords: [
    "natural language date",
    "date input",
    "tomorrow",
    "next friday",
    "due date",
    "fuzzy date",
    "date parser",
    "quick add",
    "reminder",
  ],
  imports: ["DateTextInput", "Field", "FieldError", "FieldLabel"],
  usage:
    'export function DueField() {\n  return (\n    <Field validationMode="onBlur">\n      <FieldLabel>Due date</FieldLabel>\n      <DateTextInput name="due" />\n      <FieldError />\n    </Field>\n  );\n}',
  examples: [
    "date-text-input-basic",
    "date-text-input-with-time",
    "date-text-input-past",
    "date-text-input-german",
    "date-text-input-own-words",
  ],
  exampleTitles: {
    "date-text-input-basic": "A due date",
    "date-text-input-with-time": "A reminder with a time",
    "date-text-input-past": "Something that happened",
    "date-text-input-german": "In German",
    "date-text-input-own-words": "Words of your own",
  },
  notes: [
    {
      id: "reads",
      title: "What it reads",
      text: "Dates in the reader's order (`24/12`, `24 dec`, `2026-12-24`), days near today (`tomorrow`, `in 3 weeks`), weekdays and months. The words come from the browser, in every language it knows: `übermorgen` works in German. English also reads `next friday`, `end of month` and `a fortnight from now`. It reads a date, not a sentence: `lunch tomorrow` is no date.",
    },
    {
      id: "guess",
      title: "When a text means two dates",
      text: "People disagree about `next friday`, and `2/3` is another day in New York than in London. Then the field lists both, each with its weekday and how far away it is. With one meaning there is no list: it stands below the field. `bias` says which year or week a short date is in.",
    },
    {
      id: "taken",
      title: "When it is taken",
      text: "The text never changes while somebody types. Enter, Tab or leaving the field takes it and writes the date in full. The first Enter only does that, so that a wrong guess is seen; the next one sends the form. A text that can't be read stays as it is, and the value is `null`.",
    },
    {
      id: "server",
      title: "Without the field",
      text: "`parseLooseDate` reads the same texts anywhere, also on a server: for a chat command, an import or a line that adds tasks. It gives up to five readings, the best first.",
      code: 'const [best] = parseLooseDate("in 3 weeks", { locale: "en-GB", today: "2026-12-24" });\n\nbest?.value; // "2027-01-14"',
    },
    {
      id: "choose",
      title: "Which date field",
      text: "This one is for people who enter many dates or paste them. For a birthday, or a date from a document, Date Field asks for day, month and year one by one. To see a week or a month at once, take Date Picker.",
    },
  ],
  props: [
    {
      component: "DateTextInput",
      rows,
      inherits: {
        text: "className goes to the element around the field and the line below. ref and every other prop go to the input. It takes the props of",
        label: "an input",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["outline", "soft", "plain"],
      size: ["sm", "md", "lg"],
      state: ["default", "filled", "disabled", "read-only", "invalid"],
    },
  },
  keyboard: [
    {
      keys: "Enter",
      action: "Takes the text, or the highlighted suggestion. Again, sends the form.",
    },
    { keys: "Tab", action: "Takes the text, or the highlighted suggestion, and leaves the field." },
    {
      keys: "Arrow Down or Arrow Up",
      action: "Moves between the suggestions, when there are any.",
    },
    { keys: "Escape", action: "Closes the list and keeps the text." },
  ],
  accessibility:
    "A combobox with a list, or a plain text field with `suggestions={false}`. The line below is its description. The reading is announced shortly after the last key, with weekday and year: “Friday 25 December 2026”. Inside a Field it takes the label, the hint and the error, and an error says how to write a date. Without a Field, give it an `aria-label`; what is wrong then stands in the line below.",
  motion: "The list fades and scales in over 150 ms, and appears at once with reduced motion.",
} as const satisfies Item;
