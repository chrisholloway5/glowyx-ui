import type {
  AppointmentPickerCalendarOwnProps,
  AppointmentPickerOwnProps,
  AppointmentPickerSlotsOwnProps,
  AppointmentPickerSummaryOwnProps,
  AppointmentPickerZoneOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<AppointmentPickerOwnProps> = {
  getSlots: {
    type: "(range: { start, end }, { signal }) => Promise<Slots> | Slots",
    description:
      "Asks your server for the times that begin in a range of moments, a month with a day more at either end. signal is aborted when nobody waits for the answer any more.",
  },
  slots: {
    type: "(string | TimeSlotOption)[] | null",
    description:
      'All free times, when you have them already: "2026-12-24T14:00:00Z", or objects with start, end, disabled, note and seats. null while they load.',
  },
  value: {
    type: "{ start: string; end?: string } | null",
    description: "The chosen time as moments, when you keep it yourself.",
  },
  defaultValue: {
    type: "{ start: string; end?: string } | null",
    default: "null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value: Appointment | null) => void",
    description:
      "Runs with the chosen time, its start as your slot has it, and with null when it is taken in the meantime.",
  },
  duration: {
    type: "number",
    description: "How long it takes in minutes, for times without an end of their own.",
  },
  min: { type: "PlainDate", default: "today", description: "The first day that can be booked." },
  max: { type: "PlainDate", description: "The last one." },
  layout: {
    type: '"columns" | "stacked" | "strip"',
    default: '"columns"',
    description:
      "A month with the times beside it, where there is room for both, a month with the times below, or one week with the times below.",
  },
  reserve: {
    type: "(value: Appointment, { signal }) => unknown",
    description:
      "Holds a time on your server while a form is filled in. onValueChange waits for its promise. When it throws, the time isn't chosen, and the last one that was held stays. signal is aborted when a time isn't wanted any more, as when another is held in its place: let it go then.",
  },
  onConfirm: {
    type: "(value: Appointment) => unknown",
    description:
      "Puts a button beside the chosen time. Return a promise and it turns until that is done.",
  },
  onError: {
    type: "(error: unknown) => void",
    default: "console.error",
    description: "Gets what getSlots or reserve threw.",
  },
  timeZone: {
    type: "string",
    description:
      "Whose clock the times are written in, such as “Europe/London”. Without onTimeZoneChange it is fixed, and only written.",
  },
  defaultTimeZone: {
    type: "string",
    default: "the reader's own",
    description: "The zone at the start, when you don't keep it yourself.",
  },
  onTimeZoneChange: {
    type: "(timeZone: string) => void",
    description: "Runs when somebody chooses another zone.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the days and the times.",
  },
  name: {
    type: "string",
    description: "Sent with the form: the start of the time. In a Field, set it there.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back without a time.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "The time can be read and not changed, as after booking.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description: "Marks it as wrong. In a Field, use the Field's invalid.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language. Without it, a DateSettingsProvider's, else the reader's own.",
  },
  weekStartsOn: {
    type: "0 | 1 | 2 | 3 | 4 | 5 | 6",
    description: "The first day of the week. Without it, the language's.",
  },
  hourCycle: {
    type: "12 | 24",
    description: "12 for AM and PM. Without it, what the language uses.",
  },
  now: {
    type: "InstantLike",
    description:
      "The time on your server, for the days in its HTML. Without it they come with the hydration.",
  },
  labels: {
    type: "Partial<AppointmentPickerLabels>",
    description:
      "Your own words: day, time, timeZone, findZone, showZones, free, freeOn, none, opening, zone, chosen, notChosen, holding and refused. slots has those of TimeSlots, and zones those of TimeZoneSelect.",
  },
  actionsRef: {
    type: "Ref<{ refresh: () => void }>",
    description: "Gets refresh, which asks again for the times in view.",
  },
  children: {
    type: "ReactNode",
    description: "The four parts, laid out by you. Without them all are there, in one card.",
  },
};

const calendarRows: PropDocs<AppointmentPickerCalendarOwnProps> = {
  marks: {
    type: "Record<PlainDate, CalendarMark | CalendarMark[]>",
    description: "Dots under days, as in Calendar.",
  },
  renderDay: {
    type: "(date: PlainDate) => ReactNode",
    description:
      "A second line under the number of a day, such as a price. Then use the size “lg”.",
  },
};

const slotsRows: PropDocs<AppointmentPickerSlotsOwnProps> = {
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the day among the headings of the page.",
  },
  group: {
    type: '"none" | "part-of-day" | (slot, time) => string',
    description:
      "Morning, afternoon and evening, or the title that a function gives. Without it, parts of the day for more than eight times.",
  },
  layout: {
    type: '"grid" | "list" | "row"',
    default: '"grid"',
    description:
      'As many side by side as fit, one below the other, or a row that scrolls. With onConfirm the default is "list".',
  },
  showTaken: {
    type: "boolean",
    default: "false",
    description: "Keeps taken times in their place, struck through.",
  },
};

const zoneRows: PropDocs<AppointmentPickerZoneOwnProps> = {
  zones: {
    type: "readonly string[]",
    description: "The zones to choose from. Without it, all that the browser knows.",
  },
  pinned: {
    type: 'readonly (string | "local")[]',
    default: '["local", "UTC"]',
    description: "Those that stand first. “local” is the reader's own.",
  },
};

const summaryRows: PropDocs<AppointmentPickerSummaryOwnProps> = {
  value: {
    type: "{ start: string; end?: string } | null",
    description: "The time to write. Needed only outside the picker: inside it is the chosen one.",
  },
  timeZone: { type: "string", description: "The zone it is written in, outside the picker." },
  locale: { type: "Intl.LocalesArgument", description: "The language, outside the picker." },
  hourCycle: { type: "12 | 24", description: "The clock, outside the picker." },
  labels: {
    type: "Partial<AppointmentPickerLabels>",
    description: "Your own words for it: chosen, notChosen and holding.",
  },
  children: {
    type: "ReactNode",
    description: "What stands behind the words, such as a button to change the time.",
  },
};

export default {
  kind: "component",
  id: "appointment-picker",
  title: "Appointment Picker",
  description: "Pick a day, then a free time, in one's own time zone: booking in one piece.",
  category: "dates",
  keywords: [
    "booking",
    "scheduling",
    "schedule a call",
    "reservation",
    "availability",
    "book a meeting",
    "time slots",
    "date and time",
  ],
  imports: ["AppointmentPicker"],
  clientUsage: true,
  usage: `export function Booking() {
  return (
    <AppointmentPicker
      aria-label="Eye test"
      duration={30}
      getSlots={async ({ start, end }, { signal }) => {
        const answer = await fetch(\`/api/slots?from=\${start}&to=\${end}\`, { signal });
        if (!answer.ok) throw new Error(answer.statusText);
        return answer.json();
      }}
    />
  );
}`,
  examples: [
    "appointment-picker-basic",
    "appointment-picker-hold",
    "appointment-picker-strip",
    "appointment-picker-fixed",
  ],
  exampleTitles: {
    "appointment-picker-basic": "Times from a function",
    "appointment-picker-hold": "A time that is kept while a form is open",
    "appointment-picker-strip": "A week at a time, and a button to confirm",
    "appointment-picker-fixed": "Times that you have already",
  },
  notes: [
    {
      id: "server",
      title: "What your server answers",
      text: "`getSlots` gets two moments, and answers with the times that begin from the first one on and before the second. It is asked once for each month, with a day more at either end: somebody in Tokyo has the last evening of your month on the first of theirs. `availableSpans` makes the answer from your hours and from what is taken. When a booking comes in, call it again and look for the time in the answer, as somebody may have been faster.",
      code: `const free = availableSpans(hours, { start, end }, { duration: 30, busy });
return Response.json(free);`,
    },
    {
      id: "first-day",
      title: "The first free day",
      text: "It opens by itself, also when it is weeks away, and a line says that nothing is free before it. After three months without a free time the picker stops and offers to look on. A month without any has the same button, “Next free time”.",
    },
    {
      id: "faster",
      title: "When somebody else is faster",
      text: "Throw in `reserve` or reject in `onConfirm`: the picker then asks for the times again, and after `reserve` it says that the time couldn't be kept. When your server tells you of a booking in the meantime, call `refresh` of `actionsRef`. A chosen time that is gone by then is given up, with a sentence that says which one it was.",
    },
    {
      id: "another",
      title: "Another person, or another service",
      text: "The months that are loaded belong to one question. When that changes, give the picker another `key`. It then begins anew, with the first free day of the other one.",
      code: "<AppointmentPicker key={doctor.id} getSlots={(range) => freeTimes(doctor.id, range)} />",
    },
    {
      id: "move",
      title: "An appointment that is moved",
      text: "Give the present time as `defaultValue`, and let your server count it among the free ones. The picker opens on its day. For one that can only be read, set `readOnly`: its time then stands there although it is taken.",
    },
    {
      id: "layout",
      title: "Your own layout",
      text: "Put the parts where you want them, and leave out what you don't need. The summary also works outside the picker, with the same `value`.",
      code: `<AppointmentPicker getSlots={getSlots} value={value} onValueChange={setValue}>
  <AppointmentPickerZone />
  <div className="grid gap-6 md:grid-cols-2">
    <AppointmentPickerCalendar />
    <AppointmentPickerSlots layout="list" />
  </div>
</AppointmentPicker>
<AppointmentPickerSummary value={value} />`,
    },
  ],
  props: [
    {
      component: "AppointmentPicker",
      rows,
      inherits: {
        text: "aria-label names it, unless a Field does. Every other prop goes to the element around it. It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    { component: "AppointmentPickerCalendar", rows: calendarRows },
    { component: "AppointmentPickerSlots", rows: slotsRows },
    { component: "AppointmentPickerZone", rows: zoneRows },
    { component: "AppointmentPickerSummary", rows: summaryRows },
  ],
  variants: {
    axes: {
      layout: ["columns", "stacked", "strip"],
      confirm: ["direct", "inline"],
      state: ["default", "loading", "empty", "error", "booked"],
    },
    except: [
      {
        when: { confirm: ["inline"], state: ["loading", "empty", "error", "booked"] },
        why: "The button stands beside a chosen time that can still be changed.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the days, on to the times, the time zone, and out." },
    {
      keys: "Arrow keys",
      action: "Move from day to day. Among the times they choose the next or the last one.",
    },
    { keys: "Enter, Space", action: "Open the marked day." },
    { keys: "Page Up, Page Down", action: "Show the month or the week before or after." },
  ],
  accessibility:
    "A group with the name you give it, or that of its Field. In it are the groups “Day” and “Time” and the field “Time zone”. Each day says how many times are free on it. When a day opens, that number is announced, as is a day that opens by itself. The summary is a status, so the choice is read out as a sentence with its zone. On a screen less than 640px wide a press on a day moves the focus to the heading of its times, which come into view. “Next free time” goes away when it is pressed, and then the first time has the focus. Nothing else moves it.",
  motion:
    "The colours of days and times change over 150 ms, and on a small screen the times slide into view. Reduced motion has neither.",
  size: {
    limit: 5700,
    why: "Five parts that share one state: a month or a week, its times, the zone, the choice in words, and a hold on the server that can fail, with variables and words of their own. What the parts are made of isn't in it.",
  },
  variables: [
    {
      name: "--glowyx-appointment-picker-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the frame round the calendar and the times.",
    },
    {
      name: "--glowyx-appointment-picker-pad",
      default: "1rem",
      description: "The space inside the frame.",
      part: ["appointment-picker-days", "appointment-picker-scroller", "appointment-picker-footer"],
    },
    {
      name: "--glowyx-appointment-picker-free-fill",
      type: "color",
      default: "var(--primary)",
      description: "The tint of a day that still has times.",
      part: "calendar-day",
    },
  ],
} as const satisfies Item;
