import type {
  DateWheelOwnProps,
  TimeWheelOwnProps,
  WheelPickerColumnOwnProps,
  WheelPickerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs, PropRow } from "../types.ts";

const look = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Rows of 32, 36 or 44 pixels. Take lg for thumbs.",
  },
  visibleItems: { type: "3 | 5", default: "5", description: "How many rows are seen at once." },
  disabled: { type: "boolean", default: "false", description: "Takes every column out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "The columns can be focused and read, and don't roll.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description: "Marks the wheel as wrong. In a Field, use the Field's invalid.",
  },
} as const satisfies Record<string, PropRow>;

const control = {
  ...look,
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of names and digits, and the order of the columns. Without it, the reader's own, or what a DateSettingsProvider says.",
  },
  name: { type: "string", description: "The name the value is submitted under." },
  form: { type: "string", description: "The id of a form that isn't around the wheel." },
  required: {
    type: "boolean",
    default: "false",
    description: "Refuses to be left without a value.",
  },
} as const satisfies Record<string, PropRow>;

const picker: PropDocs<WheelPickerOwnProps> = look;

const column: PropDocs<WheelPickerColumnOwnProps> = {
  items: {
    type: "readonly { value, label, disabled? }[]",
    description:
      "Needed. What can be chosen, from the top. A value is a text or a number, a label one line of text.",
  },
  value: {
    type: "Value | null",
    description:
      "The value of the item in the middle, when you keep it yourself. null is none yet.",
  },
  defaultValue: { type: "Value | null", default: "null", description: "What it starts with." },
  onValueChange: {
    type: "(value: Value) => void",
    description: "Called once with the item that the column comes to rest on.",
  },
  onValueChanging: {
    type: "(value: Value) => void",
    description: "Called with each item that passes the middle on the way.",
  },
  startValue: {
    type: "Value",
    description:
      "The item it stands on, faintly, while nothing is chosen. Without it, the first that can be.",
  },
  loop: {
    type: "boolean",
    default: "false",
    description: "Goes on with the first item after the last.",
  },
};

const date: PropDocs<DateWheelOwnProps> = {
  value: {
    type: "string | null",
    description: 'The date, when you keep it yourself: "2026-12-24". null is none yet.',
  },
  defaultValue: {
    type: "string | null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called with the date when a column has come to rest on another one.",
  },
  startValue: {
    type: "string",
    default: "today",
    description: "The date it stands on, faintly, while none is chosen.",
  },
  min: {
    type: "string | null",
    description: "The first date that can be chosen. Without it the years go back 100.",
  },
  max: {
    type: "string | null",
    description: "The last date that can be chosen. Without it the years go on for 10.",
  },
  loop: { type: "boolean", default: "false", description: "Days and months go round." },
  timeZone: { type: "string", description: "Whose today it is. Without it, the reader's own." },
  now: {
    type: "string | number | Date",
    description: "The moment on the server, so that its HTML can stand on today.",
  },
  outOfRangeLabel: {
    type: "string",
    default: '"This date isn\'t available. Choose another."',
    description: "What a form says of a date outside min and max.",
  },
  ...control,
};

const time: PropDocs<TimeWheelOwnProps> = {
  value: {
    type: "string | null",
    description:
      'The time, when you keep it yourself: "14:30", on a clock to 24 whatever is shown. null is none yet.',
  },
  defaultValue: {
    type: "string | null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called with the time when a column has come to rest on another one.",
  },
  startValue: {
    type: "string",
    default: '"12:00"',
    description: "The time it stands on, faintly, while none is chosen.",
  },
  min: {
    type: "string | null",
    description:
      'The first time that can be chosen. After max it means the evening before: "22:00" to "06:00" is the night.',
  },
  max: { type: "string | null", description: "The last time that can be chosen." },
  minuteStep: {
    type: "number",
    default: "1",
    description: "How many minutes lie between two rows.",
  },
  hourCycle: {
    type: "12 | 24",
    description: "A clock with AM and PM, or one to 23. Without it, the locale's.",
  },
  loop: { type: "boolean", default: "true", description: "Hours and minutes go round." },
  outOfRangeLabel: {
    type: "string",
    default: '"This time isn\'t available. Choose another."',
    description: "What a form says of a time outside min and max.",
  },
  ...control,
};

export default {
  kind: "component",
  id: "wheel-picker",
  title: "Wheel Picker",
  description: "Columns that roll and snap to a value, for dates and times on a phone.",
  category: "dates",
  keywords: [
    "scroll picker",
    "spinner",
    "drum",
    "iOS picker",
    "date of birth",
    "alarm",
    "time wheel",
    "snap",
  ],
  imports: ["Field", "FieldLabel", "TimeWheel"],
  usage:
    'export function AlarmField() {\n  return (\n    <Field className="w-fit">\n      <FieldLabel>Alarm</FieldLabel>\n      <TimeWheel name="alarm" defaultValue="06:45" />\n    </Field>\n  );\n}',
  examples: ["wheel-picker-time", "wheel-picker-date", "wheel-picker-height", "wheel-picker-touch"],
  exampleTitles: {
    "wheel-picker-time": "A time",
    "wheel-picker-date": "A date of birth",
    "wheel-picker-height": "Columns of your own",
    "wheel-picker-touch": "For fingers only",
  },
  notes: [
    {
      id: "when",
      title: "When to use it",
      text: "A wheel is quick under a thumb and slow under a mouse. Show it where the pointer is a finger, and a TimeField or DateField to everybody else, as the last example does. Both take the same values.",
    },
    {
      id: "rest",
      title: "One value for one roll",
      text: "`onValueChange` runs once, when the wheel has come to rest, not for each row that goes by. If something should follow the wheel on its way, a column of your own has `onValueChanging`.",
    },
    {
      id: "empty",
      title: "Nothing chosen yet",
      text: "A wheel always stands on something. While its value is `null` that row is faint, and nothing is submitted. Rolling any column chooses, and so does a press on the row in the middle. `startValue` says where it stands: for a date of birth, a year in the middle saves half of the way.",
    },
    {
      id: "limits",
      title: "What can't be chosen",
      text: "Values outside `min` and `max` are fainter than the others. The wheel can roll over them, and goes on to the nearest one that can be chosen. The 31st rolls back in the same way when the month gets shorter.",
    },
    {
      id: "forms",
      title: "Your own columns in a form",
      text: "DateWheel and TimeWheel submit by themselves. Only you know what the columns of a WheelPicker mean together, so put that into a hidden input, as the example with feet and inches does.",
    },
  ],
  props: [
    {
      component: "DateWheel",
      rows: date,
      inherits: {
        text: "aria-label and every other prop go to the frame. It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    { component: "TimeWheel", rows: time },
    { component: "WheelPicker", rows: picker },
    { component: "WheelPickerColumn", rows: column },
  ],
  variants: {
    axes: {
      kind: ["date", "time", "custom"],
      visibleItems: [3, 5],
      size: ["sm", "md", "lg"],
      state: ["default", "disabled", "invalid"],
    },
    except: [
      {
        when: { kind: ["custom"], state: ["invalid"] },
        why: "The mark is the one of the date and the time.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the next column." },
    { keys: "Arrow Up or Arrow Down", action: "Moves by one row." },
    { keys: "Page Up or Page Down", action: "Moves by five rows." },
    { keys: "Home or End", action: "Goes to the first or the last item." },
    {
      keys: "Letters and digits",
      action: "Go to the item that begins with them: 24 to the 24th, s to September.",
    },
    { keys: "Enter or Space", action: "Chooses the row in the middle while nothing is chosen." },
  ],
  accessibility:
    "Each column is a listbox with a name of its own, in the language of `locale` for dates and times: “month”, “hour”. Its items are options that can also be pressed one by one, so a screen reader on a phone reaches all of them. The frame is a group with the name, hint and error of its Field. Without a Field, give it an `aria-label`, and give each WheelPickerColumn one. The copies that let a column go round are hidden from screen readers. While a column rolls, the page behind it stays where it is.",
  motion:
    "The browser scrolls, with its own momentum. With reduced motion the keys and a press jump to the row at once.",
  size: {
    limit: 5800,
    why: "It is four components: the frame, a column, and the date and the time made of them.",
  },
  variables: [
    {
      name: "--glowyx-wheel-picker-row-height",
      default: "2.25rem",
      description: "How high a row is.",
      part: "wheel-picker-item",
    },
    {
      name: "--glowyx-wheel-picker-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of the band that marks what is chosen.",
      part: "wheel-picker-band",
    },
  ],
} as const satisfies Item;
