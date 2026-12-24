import type {
  DatePickerCalendarProps,
  DatePickerContentProps,
  DatePickerFieldProps,
  DatePickerFooterOwnProps,
  DatePickerProps,
  DatePickerTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { calendarRows } from "../shared/calendars.ts";
import {
  pickerContentRows,
  pickerControlRows,
  pickerKeys,
  pickerMotion,
  pickerOpenRows,
  pickerSettingsRows,
} from "../shared/date-pickers.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const pickerRows: PropDocs<DatePickerProps> = {
  value: {
    type: "PlainDate | null, or readonly PlainDate[]",
    description:
      'The day, such as "2026-12-24", when you keep it yourself. null is none. With multiple, a list.',
  },
  defaultValue: {
    type: "PlainDate | null, or readonly PlainDate[]",
    description: "What is chosen at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value) => void",
    description:
      "Runs with the day that was typed or chosen, and with null when the picker is emptied. With multiple it gets all chosen days, in order of date.",
  },
  min: {
    type: "PlainDate | null",
    description: "The first day allowed. An earlier one can be typed and is then wrong.",
  },
  max: { type: "PlainDate | null", description: "The last day allowed." },
  isDateDisabled: {
    type: "DateMatcher",
    description: "Days that can't be chosen: a function, or a list of days and ranges.",
  },
  closeOnSelect: {
    type: "boolean",
    description:
      "Closes the calendar once a day is chosen. Default: true, and false with multiple. With needsConfirm it closes on Apply.",
  },
  needsConfirm: {
    type: "boolean",
    default: "false",
    description:
      "What is chosen in the calendar counts only once “Apply” is pressed. Escape, “Cancel” and a press outside drop it.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description:
      "Several days can be chosen, and the value is a list. Use it with a DatePickerTrigger, as nobody types a list of days.",
  },
  maxSelected: {
    type: "number",
    description: "With multiple: how many days can be chosen at most.",
  },
  name: {
    type: "string",
    description: "The name the day is submitted under. Several days are sent under the same one.",
  },
  ...pickerControlRows,
  ...pickerOpenRows,
  ...pickerSettingsRows,
  labels: {
    type: "Partial<DatePickerLabels>",
    description:
      "Your own words: chooseDates, several, more and outOfRange, and those of DateSettingsProvider, such as chooseDate, changeDate, today, clear, apply and cancel.",
  },
  children: {
    type: "ReactNode",
    description: "A DatePickerField or a DatePickerTrigger, and a DatePickerContent.",
  },
};

const fieldRows: PropDocs<Pick<DatePickerFieldProps, "size" | "variant" | "prefix" | "clearable">> =
  {
    size: {
      type: '"sm" | "md" | "lg"',
      default: '"md"',
      description: "The height: 32, 40 or 44px, as Input's.",
    },
    variant: fieldVariantRow,
    prefix: { type: "ReactNode", description: "Stands before the date." },
    clearable: {
      type: "boolean",
      default: "false",
      description: "Shows a button that empties the field.",
    },
  };

const shownRows: PropDocs<
  Pick<DatePickerCalendarProps, "caption" | "marks" | "showWeekNumbers" | "footer">
> = {
  caption: calendarRows.caption,
  marks: calendarRows.marks,
  showWeekNumbers: calendarRows.showWeekNumbers,
  footer: calendarRows.footer,
};

const triggerRows: PropDocs<DatePickerTriggerOwnProps> = {
  dateStyle: {
    type: '"short" | "medium" | "long" | "full"',
    default: '"medium"',
    description:
      "How the day is written: 24/12/2026, 24 Dec 2026, 24 December 2026, or with its weekday.",
  },
  limit: {
    type: "number",
    default: "3",
    description: "How many of several days are named. The rest are counted: “and 5 more”.",
  },
  clearable: {
    type: "boolean",
    default: "false",
    description: "Shows a button that empties the picker.",
  },
  placeholder: {
    type: "ReactNode",
    default: '"Choose a date"',
    description: "What shows while there is no day.",
  },
  icon: {
    type: "ReactNode",
    default: "<CalendarIcon />",
    description: "Stands before the day. null for none.",
  },
  align: {
    type: '"start" | "end"',
    default: '"start"',
    description: "Where the text stands in the button.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height: 32, 40 or 44px, as Input's.",
  },
  variant: fieldVariantRow,
  children: {
    type: "(days: readonly PlainDate[]) => ReactNode",
    description: "Writes the chosen days your own way. It isn't called while there is none.",
  },
};

const contentRows: PropDocs<
  Pick<DatePickerContentProps, "children" | "side" | "sideOffset" | "align" | "container">
> = {
  children: {
    type: "ReactNode",
    description:
      "Your own arrangement of a DatePickerCalendar, DatePresets and a DatePickerFooter. Without it, the calendar alone, and the footer below it with needsConfirm.",
  },
  ...pickerContentRows,
};

const footerRows: PropDocs<DatePickerFooterOwnProps> = {
  showToday: {
    type: "boolean",
    description:
      "Shows a button that chooses today. Default: true, and false with multiple, where it adds today to the others.",
  },
  showClear: {
    type: "boolean",
    description:
      "Shows a button that empties the picker. Default: true, and false when it is required.",
  },
};

export default {
  kind: "component",
  id: "date-picker",
  title: "Date Picker",
  description: "A date to type or to pick from a calendar that opens below the field.",
  category: "dates",
  keywords: [
    "calendar popup",
    "date input",
    "datepicker",
    "choose date",
    "due date",
    "appointment",
    "multiple dates",
  ],
  imports: ["DatePicker", "DatePickerContent", "DatePickerField", "Field", "FieldLabel"],
  usage:
    'export function DueDate() {\n  return (\n    <Field>\n      <FieldLabel>Due</FieldLabel>\n      <DatePicker name="due">\n        <DatePickerField />\n        <DatePickerContent />\n      </DatePicker>\n    </Field>\n  );\n}',
  examples: [
    "date-picker-basic",
    "date-picker-button",
    "date-picker-presets",
    "date-picker-in-a-form",
    "date-picker-confirm",
    "date-picker-several",
  ],
  exampleTitles: {
    "date-picker-button": "Without typing",
    "date-picker-presets": "Ready days beside the calendar",
    "date-picker-in-a-form": "A server's answer",
    "date-picker-confirm": "Apply and cancel",
    "date-picker-several": "Days off, one by one",
  },
  notes: [
    {
      id: "typing",
      title: "Typing comes first",
      text: "Who knows the date types it faster than they find it, so the field is a whole Date Field and the calendar only helps. It opens by its button or with Alt and Arrow Down, never by itself when the field gets the focus: there it would cover the next field on a phone. While it is open one can go on typing, and it follows to the month. A day of birth is best typed alone: take a Date Field.",
    },
    {
      id: "values",
      title: "Days are texts",
      text: "The value is a text such as `2026-12-24`, and that is what a form gets, whatever the language shows. It has no time and no zone, so it can't become the day before on its way to a server.",
    },
    {
      id: "limits",
      title: "Days that can't be taken",
      text: "In the calendar they can't be pressed. They can still be typed, and then the field says why they don't work once the focus leaves, if its Field has `validationMode=\"onBlur\"`, or when the form is sent. Until then `onValueChange` has already told you of the day, so check it on your server as well.",
    },
    {
      id: "parts",
      title: "What stands in the popup",
      text: "DatePickerContent draws the calendar by itself. With children you arrange it: DatePickerCalendar takes the props of Calendar, such as `caption` and `marks`, and DatePresets need no props but their list, as the picker tells them the rest.",
      code: '<DatePickerContent>\n  <DatePickerCalendar caption="menus" showWeekNumbers />\n  <DatePickerFooter />\n</DatePickerContent>',
    },
  ],
  props: [
    { component: "DatePicker", rows: pickerRows },
    {
      component: "DatePickerField",
      rows: fieldRows,
      inherits: {
        text: "Takes every prop but the value and what DatePicker says already, of",
        label: "Date Field",
        href: "/docs/components/date-field/",
      },
    },
    {
      component: "DatePickerTrigger",
      rows: triggerRows,
      inherits: {
        text: "className goes to the frame, and every other prop to the button. It takes the props of",
        label: "a button",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button",
      },
    },
    {
      component: "DatePickerContent",
      rows: contentRows,
      inherits: everyPropOf("popover", "Base UI Popover"),
    },
    {
      component: "DatePickerCalendar",
      rows: shownRows,
      inherits: {
        text: "Takes every prop but the value and the limits, which DatePicker has, of",
        label: "Calendar",
        href: "/docs/components/calendar/",
      },
    },
    { component: "DatePickerFooter", rows: footerRows },
  ],
  // The field of the scene holds one day.
  panel: { controls: { DatePicker: { multiple: false, maxSelected: false } } },
  variants: {
    axes: {
      anatomy: ["field", "button"],
      size: ["sm", "md", "lg"],
      state: ["default", "filled", "open", "disabled", "read-only", "invalid"],
    },
    except: [
      {
        when: { anatomy: ["button"], state: ["read-only"] },
        why: "Where a value is only read, there is no reason to take typing away.",
      },
      {
        when: { state: ["open"], size: ["sm", "lg"] },
        why: "The popup is the same at every size of the field.",
      },
    ],
  },
  keyboard: [
    ...pickerKeys,
    { keys: "Enter or Space", action: "Chooses the day and closes the calendar." },
    {
      keys: "Escape",
      action: "Closes the calendar, not the dialog around it, and gives the focus back.",
    },
  ],
  accessibility:
    "The field is a group of spinbuttons named by its FieldLabel. The button beside them says what it does: “Choose a date”, or “Change date, Thursday, 24 December 2026”. The popup is a dialog, and the focus begins on the chosen day or on today. It isn't modal: the field stays in reach of a screen reader, and Tab goes round inside. The button version is a combobox with the FieldLabel's name and the day as its value. Without a Field, give either an `aria-label`.",
  motion: pickerMotion,
} as const satisfies Item;
