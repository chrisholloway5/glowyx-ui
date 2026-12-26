import type { EventFormOwnProps, EventFormRowOwnProps, RepeatScopeDialogOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const formRows: PropDocs<EventFormOwnProps> = {
  event: {
    type: "EventFormEvent",
    description:
      "The event to change, or a new one: { start } is enough. Its times are days, times without a zone or moments, as Event Calendar takes them.",
  },
  onSubmit: {
    type: "(event, details) => Promise<FormResult | void> | void",
    description:
      "Runs with the event to save. details has the scope, the day of the date that was opened, the cut rule in before, and the form's data.",
  },
  onDelete: {
    type: "(event, details) => Promise<FormResult | void> | void",
    description: "Shows a button that deletes an event with an id. It gets the event as it was.",
  },
  onCancel: {
    type: "() => void",
    description: "Shows a button to leave, which asks first when something has been changed.",
  },
  actionsRef: {
    type: "Ref<{ leave: () => void }>",
    description: "Does what Cancel does, for a dialog that somebody closes with Escape.",
  },
  calendars: {
    type: "{ id, label, tone? }[]",
    description: "The calendars to choose from. With one or none there is no row for them.",
  },
  showTimeZone: {
    type: "boolean",
    default: "false",
    description: "Lets people choose the event's zone, for an event whose times are moments.",
  },
  defaultMinutes: {
    type: "number",
    default: "60",
    description: "How long an event is that has no end yet.",
  },
  allowUntitled: {
    type: "boolean",
    default: "false",
    description: "Saves an event without a title, as “(No title)”.",
  },
  readOnly: {
    type: "boolean",
    description: "Shows the event as text. Without it, what the event itself says.",
  },
  density: {
    type: '"quick" | "full"',
    default: '"full"',
    description: "quick has the title and the times, for a popover.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language. Without it, a DateSettingsProvider's, else the reader's.",
  },
  timeZone: {
    type: "string",
    description: "The calendar's zone. With it, hours of a new event are moments.",
  },
  weekStartsOn: {
    type: "0 | 1 | 2 | 3 | 4 | 5 | 6",
    description: "The first day of a week. Without it, the locale's.",
  },
  hourCycle: { type: "12 | 24", description: "The clock. Without it, the locale's." },
  now: {
    type: "string | number | Date",
    description: "The time on the server, for what today is in its HTML.",
  },
  labels: {
    type: "Partial<EventFormLabels>",
    description:
      "Your own words. scope has those of the question, and recurrence those of Recurrence Editor.",
  },
  children: {
    type: "ReactNode",
    description:
      "The rows you want, with fields of your own among them. Without it, all that density has.",
  },
};

const scopeRows: PropDocs<RepeatScopeDialogOwnProps> = {
  open: { type: "boolean", description: "Whether it is open, when you keep that yourself." },
  defaultOpen: { type: "boolean", default: "false", description: "Whether it starts open." },
  onOpenChange: {
    type: "(open, details) => void",
    description: "Runs when it opens or closes.",
  },
  purpose: {
    type: '"change" | "delete"',
    default: '"change"',
    description: "What is about to happen to the event.",
  },
  scopes: {
    type: '("this" | "following" | "all")[]',
    description: "What can be answered, the first one to begin with. Without it, all three.",
  },
  description: {
    type: "ReactNode",
    description: "Below the title, such as what the event is called.",
  },
  onConfirm: {
    type: "(scope: RepeatScope) => void",
    description: "Runs with the answer, and the dialog closes. Cancel and Escape only close it.",
  },
  labels: { type: "Partial<RepeatScopeLabels>", description: "The words, for another language." },
};

const iconRows: PropDocs<EventFormRowOwnProps> = {
  icon: { type: "ReactNode", description: "At its start, in a quiet colour." },
};

const div = {
  text: "It takes the props of",
  label: "a div",
  href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
} as const;

export default {
  kind: "component",
  id: "event-form",
  title: "Event Form",
  description: "Makes or changes a calendar event: title, times, all day, repeats and place.",
  category: "dates",
  keywords: [
    "calendar",
    "appointment",
    "meeting",
    "new event",
    "edit event",
    "recurring",
    "all day",
  ],
  imports: ["EventForm"],
  usage:
    'export function NewEvent() {\n  return <EventForm event={{ start: "2026-12-24T14:00" }} onSubmit={(event) => save(event)} />;\n}',
  examples: [
    "event-form-basic",
    "event-form-quick",
    "event-form-own-field",
    "event-form-read-only",
    "event-form-after-a-drag",
  ],
  exampleTitles: {
    "event-form-basic": "An event that repeats",
    "event-form-quick": "Quick, in a popover",
    "event-form-own-field": "A room of your own",
    "event-form-read-only": "To read only",
    "event-form-after-a-drag": "The question alone",
  },
  notes: [
    {
      id: "scope",
      title: "One date, or all of them",
      text: "Give an event that repeats its `rule`, and `seriesStart` when it isn't the first. After a change the form asks what it is for. With `this`, save the event by itself and leave `details.occurrence` out of the series. With `following`, the old series gets the rule in `details.before`, and the event is a new series. With `all`, the event is the first of the series, moved as far as this one. If the rule itself was changed, “Only this one” isn't offered.",
    },
    {
      id: "drag",
      title: "After a drag",
      text: "Repeat Scope Dialog is that question alone. For “This one and all that follow”, `splitRecurrence` of the Recurrence Split lib cuts the rule in two.",
    },
    {
      id: "times",
      title: "Whose clock",
      text: "The event comes back in the form it came in: days, times without a zone, or moments. An event with its own `timeZone` is shown by that clock, with the calendar's time below. Another zone keeps the time on the clock and moves the moment.",
    },
    {
      id: "leaving",
      title: "Leaving with changes",
      text: "Cancel asks once when something would be lost. In a popover or a dialog, call `leave()` of `actionsRef` instead of closing it, as the second example does, so that Escape and a press outside ask as well. Fields of your own don't count as a change.",
    },
    {
      id: "delete",
      title: "Deleting",
      text: "Delete runs at once for an event that doesn't repeat. Offer a way back in a toast, or ask first in `onDelete`.",
    },
  ],
  props: [
    {
      component: "EventForm",
      rows: formRows,
      inherits: {
        text: "Every other prop goes to the form. It takes the props of",
        label: "Form",
        href: "/docs/components/form",
      },
    },
    {
      component: "EventFormTitle",
      description: "The title, in large letters.",
      rows: {},
      inherits: div,
    },
    {
      component: "EventFormTime",
      description: "All day or not, the start and the end, and the zone.",
      rows: {},
      inherits: div,
    },
    { component: "EventFormRepeat", description: "How it repeats.", rows: {}, inherits: div },
    {
      component: "EventFormCalendar",
      description: "The calendar it is in, with its colour.",
      rows: {},
      inherits: div,
    },
    { component: "EventFormPlace", description: "Where it is.", rows: {}, inherits: div },
    {
      component: "EventFormReminder",
      description: "When somebody is told of it, for an event with reminders.",
      rows: {},
      inherits: div,
    },
    {
      component: "EventFormNotes",
      description: "Whatever else there is to say.",
      rows: {},
      inherits: div,
    },
    {
      component: "EventFormRow",
      description: "A row with an icon, for a Field of your own.",
      rows: iconRows,
      inherits: div,
    },
    {
      component: "EventFormFooter",
      description: "What went wrong, and the buttons.",
      rows: {},
      inherits: div,
    },
    {
      component: "RepeatScopeDialog",
      description: "Asks what a change to an event that repeats is for.",
      rows: scopeRows,
      inherits: {
        text: "Every other prop goes to the dialog. It takes the props of",
        label: "AlertDialogContent",
        href: "/docs/components/alert-dialog",
      },
    },
  ],
  variants: {
    axes: {
      density: ["quick", "full"],
      state: ["new", "editing", "repeated", "all-day", "read-only"],
    },
    except: [
      {
        when: { density: ["quick"], state: ["repeated"] },
        why: "The quick form has no row for how it repeats.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves from field to field, and to the buttons." },
    { keys: "Enter", action: "Saves, from every field but the notes." },
    { keys: "Space", action: "Switches All day, or presses a button." },
    { keys: "Escape", action: "Closes a question, and changes nothing." },
  ],
  accessibility:
    "A form in which each field has a name, though most of them show an icon instead. In a dialog the title takes the focus first. The question of scope is an alert dialog with radio buttons. A field that is wrong says so in its own words, and the first of them gets the focus on Save. Give the popover or dialog around it a name.",
  motion: null,
  size: {
    limit: 5600,
    why: "Nine rows that can each stand alone, as fields and as text, two questions, and saving that can fail, for events of three forms.",
  },
} as const satisfies Item;
