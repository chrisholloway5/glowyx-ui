import type {
  TimePickerContentProps,
  TimePickerFieldOwnProps,
  TimePickerListOwnProps,
  TimePickerProps,
  TimePickerTriggerProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { alignRow, collisionPaddingRow, containerRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const pickerRows: PropDocs<Omit<TimePickerProps, "children">> = {
  value: {
    type: "string | null",
    description:
      'The value, when you keep it yourself: "14:30", on a clock to 24 whatever is shown. null is empty.',
  },
  defaultValue: {
    type: "string | null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value: string | null) => void",
    description:
      "Called with a whole time, typed or chosen, and with null when it is emptied. In the columns that is with each move.",
  },
  min: {
    type: "string | null",
    description:
      'The first time allowed. After max it means the evening before: "22:00" to "06:00" is the night.',
  },
  max: { type: "string | null", description: "The last time allowed." },
  step: {
    type: "number",
    default: "15",
    description:
      "How many minutes lie between two times on offer. Others can still be typed. Below 15 the popup has columns.",
  },
  granularity: {
    type: '"minute" | "second"',
    default: '"minute"',
    description: 'The last part of a time. With "second" the value is "14:30:05".',
  },
  isTimeDisabled: {
    type: "(time: string) => boolean",
    description: 'Rules out some times, also when they are typed. It gets one such as "14:30".',
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of the field: 32, 40 or 44px. The rows grow with it.",
  },
  name: { type: "string", description: "The name the value is submitted under." },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: { type: "boolean", default: "false", description: "Refuses an empty value." },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "It can be read, focused and submitted but not changed, and nothing opens.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description: "Marks it as wrong, whatever is in it. In a Field, use the Field's invalid.",
  },
  open: {
    type: "boolean",
    description: "Whether the times are open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you don't control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language the time is written in. Without it, a DateSettingsProvider's, else en-US until the page is hydrated and the reader's own after that.",
  },
  hourCycle: {
    type: "12 | 24",
    description: "A clock with AM and PM, or one to 23. Without it, the locale's.",
  },
  timeZone: {
    type: "string",
    description: "Whose present time the list opens at. Without it, the reader's.",
  },
  now: {
    type: "Date | number | string",
    description:
      "The moment on the server, so that its HTML knows the present too. The reader's own clock counts after that.",
  },
  labels: {
    type: "Partial<TimePickerLabels>",
    description: "Your own words: choose, change, clear and none.",
  },
};

const fieldRows: PropDocs<TimePickerFieldOwnProps> = {
  strictStep: {
    type: "boolean",
    default: "false",
    description:
      "Refuses a time between two steps, which can otherwise be typed. Steps count from midnight.",
  },
  onInvalid: {
    type: '(reason: "incomplete" | "too-early" | "too-late" | "step" | "unavailable") => void',
    description:
      "Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used.",
  },
  labels: {
    type: "Partial<TimePickerFieldLabels>",
    description:
      "Your own words: clear, empty, incomplete, tooEarly, tooLate, outside, step and unavailable.",
  },
};

const triggerRows: PropDocs<Pick<TimePickerTriggerProps, "placeholder" | "clearable" | "icon">> = {
  placeholder: {
    type: "ReactNode",
    default: '"Choose a time"',
    description: "Shown while no time is chosen.",
  },
  clearable: {
    type: "boolean",
    default: "false",
    description: "Shows a button that empties it, while there is a value.",
  },
  icon: { type: "ReactNode", description: "In place of the clock. null draws none." },
};

const contentRows: PropDocs<
  Pick<TimePickerContentProps, "side" | "align" | "collisionPadding" | "container">
> = {
  side: sideRow("the popup", "the field"),
  align: alignRow("the popup", "the field", '"start"'),
  collisionPadding: collisionPaddingRow("the popup"),
  container: containerRow("the popup"),
};

const listRows: PropDocs<TimePickerListOwnProps> = {
  durationFrom: {
    type: "string",
    description:
      "Begins one step after this time, such as the start of a meeting, and writes how long it is from there beside each. Without a max it goes on past midnight.",
  },
  getTimeDescription: {
    type: "(time: string) => string | undefined",
    description: 'What stands behind a time, such as "last table". Screen readers read it too.',
  },
};

export default {
  kind: "component",
  id: "time-picker",
  title: "Time Picker",
  description: "A time to type or to pick, from a list of steps or from columns.",
  category: "dates",
  keywords: [
    "time input",
    "clock",
    "time slots",
    "appointment",
    "hours and minutes",
    "AM PM",
    "opening hours",
    "duration",
  ],
  imports: ["Field", "FieldLabel", "TimePicker", "TimePickerContent", "TimePickerField"],
  usage:
    'export function PickupTime() {\n  return (\n    <Field>\n      <FieldLabel>Pick-up</FieldLabel>\n      <TimePicker name="pickup" min="08:00" max="18:00" step={30}>\n        <TimePickerField />\n        <TimePickerContent />\n      </TimePicker>\n    </Field>\n  );\n}',
  examples: [
    "time-picker-basic",
    "time-picker-columns",
    "time-picker-end-of-a-meeting",
    "time-picker-opening-hours",
  ],
  exampleTitles: { "time-picker-columns": "To the minute" },
  notes: [
    {
      id: "list-or-columns",
      title: "List or columns",
      text: "A list is the quickest for times such as 14:30: one press, and it closes. With a `step` below 15 or with seconds it would be endless, so the popup has columns of hours and minutes. They choose as people move, and stay open. To decide yourself, put a `TimePickerList` or `TimePickerColumns` in the content.",
    },
    {
      id: "typing",
      title: "Typing goes on",
      text: "The list shows a time every `step` minutes, and the field takes any other between `min` and `max`. Where only the steps are right, such as for bookings, set `strictStep`. If nobody should type at all, use `TimePickerTrigger` in place of the field.",
    },
    {
      id: "start-and-end",
      title: "A start and an end",
      text: 'Give the list of the end the start as `durationFrom`. It then begins one step later and writes the length beside each time. Past midnight the value is still only a time: `"00:30"` after a start at `"23:00"` is on the next day, and your code has to add it.',
    },
    {
      id: "ruled-out",
      title: "Times that are taken",
      text: "`isTimeDisabled` rules out times in the list and in the field. They stay in the list, crossed out, so that people see that they exist. Say why with `getTimeDescription`.",
    },
  ],
  props: [
    { component: "TimePicker", rows: pickerRows },
    {
      component: "TimePickerField",
      rows: fieldRows,
      inherits: {
        text: "What TimePicker doesn't have, such as prefix, variant and clearable, is that of",
        label: "Time Field",
        href: "/docs/components/time-field/",
      },
    },
    { component: "TimePickerTrigger", rows: triggerRows },
    { component: "TimePickerContent", rows: contentRows },
    {
      component: "TimePickerList",
      rows: listRows,
      inherits: {
        text: "Every other prop, and all of TimePickerColumns, is that of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
  ],
  variants: {
    axes: {
      anatomy: ["field", "button", "list", "columns"],
      hourCycle: [12, 24],
      size: ["sm", "md", "lg"],
      state: ["default", "filled", "disabled", "read-only", "invalid"],
    },
    except: [
      {
        when: { anatomy: ["list", "columns"], state: ["read-only", "invalid"] },
        why: "The field or the button around them shows it.",
      },
      {
        when: { anatomy: ["button"], hourCycle: [24], state: ["default"] },
        why: "Without a time there is no clock to see.",
      },
    ],
  },
  keyboard: [
    { keys: "Alt + Arrow Down", action: "In the field, opens the times." },
    { keys: "Arrow Up or Arrow Down", action: "The time before or after. A column chooses it." },
    { keys: "Arrow Left or Arrow Right", action: "The column beside it." },
    { keys: "Page Up or Page Down", action: "Six rows at once." },
    { keys: "Home or End", action: "The first or the last row." },
    { keys: "0 to 9, or letters", action: "Goes to what begins with them: 1430 finds 14:30." },
    { keys: "Enter or Space", action: "Chooses the time. Enter closes the columns too." },
    { keys: "Escape", action: "Closes the popup and returns the focus." },
  ],
  accessibility:
    "The field or the button takes the name, the hint and the error of its Field; without one, give it an `aria-label`. The list and each column are listboxes with one tab stop, and the columns are named hour, minute and AM/PM in the language of `locale`. A time is read with its length and its description: 10:30, 1 hr 30 min. Times that are ruled out can be reached by the keys but not chosen.",
  motion:
    "The popup fades and scales in over 150 ms, and at once with reduced motion. The list opens at the time without scrolling there.",
  size: {
    limit: 6000,
    why: "It is a list and columns with their own keyboard and typeahead, and the field, the button and the popup around them.",
  },
  variables: [
    {
      name: "--glowyx-time-picker-row-height",
      default: "2rem",
      description: "The least height of a time in the list.",
      part: "time-picker-option",
    },
    {
      name: "--glowyx-time-picker-list-height",
      default: "15.25rem",
      description: "The most height of the list before it scrolls.",
      part: ["time-picker-list", "time-picker-column"],
    },
    {
      name: "--glowyx-time-picker-fill",
      type: "color",
      default: "var(--primary)",
      description: "The time that is chosen, and the dot of the time it is now.",
      part: ["time-picker-option", "time-picker-now"],
    },
  ],
} as const satisfies Item;
