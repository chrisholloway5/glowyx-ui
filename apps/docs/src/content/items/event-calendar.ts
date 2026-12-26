import type {
  EventCalendarContentOwnProps,
  EventCalendarEventOwnProps,
  EventCalendarOwnProps,
  UseEventCalendarReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<EventCalendarOwnProps> = {
  events: {
    type: "readonly CalendarEvent[]",
    description:
      "Needed. { id, title, start, end, calendarId?, resourceId?, tone?, readOnly?, data? }. start and end are both days, or both times. The calendar changes none of them.",
  },
  calendars: {
    type: "readonly { id, label, tone? }[]",
    description:
      "The calendars that events come from, by their calendarId. Each has a name and a tone: a usual one, or chart-1 to chart-5.",
  },
  date: {
    type: "PlainDate",
    description: 'The day the views are about, such as "2026-12-24". Use with onDateChange.',
  },
  defaultDate: {
    type: "PlainDate",
    description:
      "The day at the start. Without it, today, also when midnight comes, until somebody goes elsewhere.",
  },
  onDateChange: {
    type: "(date: PlainDate) => void",
    description: "Runs when somebody goes to another day.",
  },
  views: {
    type: "readonly (string | { value, label?, shortcut?, unit?, count? })[]",
    default: '["month"]',
    description:
      "The views that stand inside, in the order in which they are offered. month, week, day, agenda, resources and year have a name, a letter and a span. For one of your own, say how long it is: unit is day, week, month or year.",
  },
  view: { type: "string", description: "The view that is shown. Use with onViewChange." },
  defaultView: {
    type: "string",
    description: "The view at the start. Without it, the first of views.",
  },
  onViewChange: {
    type: "(view: string) => void",
    description: "Runs when somebody chooses another view. The day stays.",
  },
  onRangeChange: {
    type: "(range: { start, end }, details: { view }) => void",
    description:
      "Says which days can be seen, those around a month too: once when the calendar appears, and then once for each change. Load their events here.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "A line runs above the view. The events of before stay to be read.",
  },
  onEventPress: {
    type: "(event: CalendarEvent, details: { element, event, view }) => void",
    description: "Runs when an event is pressed. Its element is there to anchor a popover.",
  },
  onEventChange: {
    type: "(event: CalendarEvent, change: { start, end, resourceId? }, details) => unknown",
    description:
      "An event was moved or stretched: change your data here. Return a promise, and the event goes back when it fails. Without this no event can be moved.",
  },
  onEventCreate: {
    type: "(change: { start, end, resourceId? }, details) => unknown",
    description: "Somebody drew a new event in an empty place.",
  },
  onEventPlace: {
    type: "(item: EventDragItem, change, details) => unknown",
    description: "Something from outside was put into the calendar.",
  },
  canDrop: {
    type: "(event: CalendarEvent, details: { reason, slot, from, events }) => boolean | string",
    description:
      "Asked with the event as it would be. false, or the reason in words, refuses the place. events are all of yours, also those of a hidden calendar, with those that are being saved in their new place.",
  },
  canEdit: {
    type: "(event: CalendarEvent) => boolean",
    description:
      "Which events can be moved and stretched. Without it, all that aren't readOnly. One that is readOnly never can.",
  },
  editable: {
    type: "boolean",
    default: "true",
    description: "false lets nobody move, draw or place anything.",
  },
  renderEvent: {
    type: "(event: CalendarEvent, details: { view, compact, time }) => ReactNode",
    description:
      "Draws the inside of an event in every view. compact says that there is one line only. Screen readers read the event's name and not what you draw.",
  },
  hiddenCalendars: {
    type: "readonly string[]",
    description: "The ids of the calendars that are switched off.",
  },
  defaultHiddenCalendars: {
    type: "readonly string[]",
    default: "[]",
    description: "The ids of those that are off at the start.",
  },
  onHiddenCalendarsChange: {
    type: "(hidden: readonly string[]) => void",
    description: "Runs when one is switched on or off.",
  },
  eventVariant: {
    type: '"soft" | "solid" | "outline"',
    default: '"soft"',
    description: "How events are filled.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The size of the header, its buttons and the events.",
  },
  shortcuts: {
    type: "boolean",
    default: "true",
    description:
      "T goes to today, and M, W, D, A, R and Y to a view that is there, while the focus is inside.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "The title's level among the headings of the page.",
  },
  timeZone: {
    type: "string",
    description:
      'Where the times are shown, such as "Europe/London". Without it, the reader\'s own zone.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of days and times. Without it, the reader's own, or what a DateSettingsProvider says. This holds for the settings below as well.",
  },
  weekStartsOn: {
    type: "Weekday",
    description: "0 for Sunday to 6 for Saturday. Without it, the locale's.",
  },
  weekend: { type: "readonly Weekday[]", description: "Days off. Without it, the locale's." },
  hourCycle: { type: "12 | 24", description: "A clock with AM and PM, or one to 23." },
  now: {
    type: "string | number | Date",
    description: "The moment on the server, so that its HTML can show today.",
  },
  labels: {
    type: "Partial<EventCalendarLabels>",
    description:
      "Your own words: views, chooseView, today, allDay, loading, calendars, the functions previous(unit, count), next(unit, count) and event(title, when, calendar), and drag for useEventDrag. Those you leave out are English, or a DateSettingsProvider's.",
  },
};

const content: PropDocs<EventCalendarContentOwnProps> = {
  view: {
    type: "string",
    description: "Shows what is inside only while this view is chosen. Without it, always.",
  },
};

const event: PropDocs<EventCalendarEventOwnProps> = {
  event: { type: "CalendarEvent", description: "Needed. The event." },
  layout: {
    type: '"block" | "line" | "dot"',
    default: '"block"',
    description:
      "A box with the time below the title, a bar of one line, or one line with a dot and no fill.",
  },
  startsBefore: {
    type: "boolean",
    default: "false",
    description: "It began before what is shown, so it has no corners and no bar there.",
  },
  endsAfter: {
    type: "boolean",
    default: "false",
    description: "It goes on after what is shown.",
  },
  showTime: {
    type: "boolean",
    default: "true",
    description: "Writes when it begins. An all-day event has no time.",
  },
};

const returned: PropDocs<UseEventCalendarReturn> = {
  events: {
    type: "readonly CalendarEvent[]",
    description: "The events to draw, without those of a calendar that is off.",
  },
  range: {
    type: "{ start: PlainDate; end: PlainDate } | null",
    description: "The first and the last day that can be seen.",
  },
  date: {
    type: "PlainDate | null",
    description: "The day the views are about. null on a server that isn't told the day.",
  },
  setDate: { type: "(date: PlainDate) => void", description: "Goes to a day." },
  today: { type: "PlainDate | null", description: "null until the browser knows it." },
  view: { type: "string", description: "The view that is shown." },
  setView: { type: "(view: string) => void", description: "Shows another one." },
  views: {
    type: "readonly { value, label, shortcut }[]",
    description: "The views that stand inside, with their names.",
  },
  title: { type: "string", description: "The days in words, such as “December 2026”." },
  previous: { type: "{ label: string; go: () => void }", description: "The arrow back." },
  next: { type: "{ label: string; go: () => void }", description: "The arrow on." },
  goToToday: { type: "() => void", description: "Goes to today." },
  openDay: {
    type: "(date: PlainDate) => void",
    description: "Shows one day, in the day view when there is one. For a press on its number.",
  },
  calendars: { type: "readonly { id, label, tone? }[]", description: "As you gave them." },
  hiddenCalendars: { type: "readonly string[]", description: "The ids of those that are off." },
  setHiddenCalendars: {
    type: "(hidden: readonly string[]) => void",
    description: "Switches them on and off.",
  },
  canEdit: {
    type: "(event: CalendarEvent) => boolean",
    description: "Whether an event can be moved.",
  },
  toneOf: {
    type: "(event: CalendarEvent) => EventCalendarTone",
    description: "Its own tone, or that of its calendar.",
  },
  nameOf: {
    type: "(event: CalendarEvent) => string",
    description: "Its title, when it is, and its calendar, as screen readers hear it.",
  },
  dragOptions: {
    type: "UseEventDragOptions",
    description:
      "Hand it to useEventDrag in a view of your own, and its events can be moved and drawn.",
  },
  resources: {
    type: "{ label, list: { id, label, group? }[] } | null",
    description:
      "The people or things that the view has rows for, as Resource Scheduler tells it. An Event Tray asks for one of them.",
  },
  setResources: {
    type: "(resources: EventCalendarResources | null) => void",
    description: "For a view of your own with such rows. Call it with null when the view goes.",
  },
  contentRef: {
    type: "RefObject<HTMLDivElement | null>",
    description: "The element of EventCalendarContent.",
  },
  setGuest: {
    type: "(event: CalendarEvent | null) => void",
    description: "Shows an event that is only on its way into the calendar, or none.",
  },
  settings: {
    type: "UseDateSettingsReturn",
    description: "The language, the time zone, the first day of the week and the like.",
  },
  labels: { type: "EventCalendarLabels", description: "All words." },
  onEventPress: { type: "function | undefined", description: "As you gave it." },
  renderEvent: { type: "function | undefined", description: "As you gave it." },
  eventVariant: { type: '"soft" | "solid" | "outline"', description: "As you gave it." },
  size: { type: '"sm" | "md"', description: "As you gave it." },
  loading: { type: "boolean", description: "As you gave it." },
  headingLevel: { type: "1 to 6", description: "As you gave it." },
};

export default {
  kind: "component",
  id: "event-calendar",
  title: "Event Calendar",
  description: "The frame of a full calendar: its events, its views, its heading and its days.",
  category: "dates",
  keywords: [
    "full calendar",
    "scheduler",
    "agenda",
    "events",
    "appointments",
    "week view",
    "planner",
    "booking calendar",
  ],
  imports: [
    "EventCalendar",
    "EventCalendarContent",
    "EventCalendarEvent",
    "EventCalendarHeader",
    "EventCalendarNav",
    "EventCalendarTitle",
    "eventsOnDay",
    "useEventCalendar",
  ],
  usage: `const events = [
  { id: "1", title: "Team lunch", start: "2026-12-24T12:00", end: "2026-12-24T13:00" },
  { id: "2", title: "Studio closed", start: "2026-12-25", end: "2026-12-27" },
];

export function Diary() {
  return (
    <EventCalendar events={events} views={["day"]}>
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <Day />
      </EventCalendarContent>
    </EventCalendar>
  );
}

function Day() {
  const { date, events, settings } = useEventCalendar();
  return (
    <div className="grid min-h-40 content-start gap-1.5 p-3">
      {date &&
        eventsOnDay(events, date, settings.timeZone).map((event) => (
          <EventCalendarEvent key={event.id} event={event} />
        ))}
    </div>
  );
}`,
  clientUsage: true,
  examples: [
    "event-calendar-basic",
    "event-calendar-calendars",
    "event-calendar-loading",
    "event-calendar-details",
    "event-calendar-own-event",
    "event-calendar-drag",
  ],
  exampleTitles: {
    "event-calendar-basic": "A week and a day",
    "event-calendar-calendars": "Several calendars to show and hide",
    "event-calendar-loading": "Events that are loaded week by week",
    "event-calendar-details": "A press opens the details",
    "event-calendar-own-event": "Events drawn by you",
    "event-calendar-drag": "Events that can be moved",
  },
  notes: [
    {
      id: "views",
      title: "The frame and its views",
      text: "The frame holds the events, the day and the view, and draws the header. What stands inside `EventCalendarContent` is a view: a component that reads `useEventCalendar()` and draws the `events` of the `range`, as the examples do. With several views, give each its own `EventCalendarContent` with a `view`, and an app loads only those it shows. `eventsOnDay`, `layoutDayEvents` and `layoutWeekEvents` say which events stand where.",
      code: `<EventCalendar events={events} views={["week", { value: "days", label: "3 days", unit: "day", count: 3 }]}>
  <EventCalendarHeader>
    <EventCalendarTitle />
    <EventCalendarNav />
    <EventCalendarViews />
  </EventCalendarHeader>
  <EventCalendarContent view="week">
    <MyWeek />
  </EventCalendarContent>
  <EventCalendarContent view="days">
    <MyDays />
  </EventCalendarContent>
</EventCalendar>`,
    },
    {
      id: "header",
      title: "The header",
      text: "Place the parts as you like; the header wraps where it is narrow. `EventCalendarViews` offers the `views` as buttons, or as a select in a narrow calendar, and draws nothing when there is only one. `EventCalendarLegend` lists the `calendars` with a box for each. It fits in the header or below the view.",
    },
    {
      id: "times",
      title: "Days and times",
      text: "An event from `2026-12-24` to `2026-12-26` is all day: it is on these three days in every time zone. A time with a zone, such as `2026-12-24T14:00:00Z`, stands where `timeZone` has it. A time without one, `2026-12-24T14:00`, stays at 14:00 everywhere.",
    },
    {
      id: "loading",
      title: "Loading events",
      text: "Load in `onRangeChange` and set `loading` meanwhile. The events of before stay until you replace them. If two answers can overtake each other, keep only the one for the latest range. When loading fails, write that between the header and the content.",
    },
    {
      id: "repeats",
      title: "Events that repeat",
      text: "The calendar doesn't count out repeats. Give each date an event of its own with an id of its own, such as `yoga/2026-12-24`. Two events with one id warn while you develop.",
    },
    {
      id: "drag",
      title: "Moving events",
      text: "Give the calendar `onEventChange`, and in your view hand `dragOptions` to `useEventDrag`. It has the events, the zone, who may move what, and the words. Without `onEventChange`, or with `editable={false}`, the same view is only to read.",
    },
  ],
  props: [
    {
      component: "EventCalendar",
      rows: root,
    },
    { component: "EventCalendarContent", rows: content },
    { component: "EventCalendarEvent", rows: event },
    { component: "useEventCalendar", rows: returned },
  ],
  variants: {
    axes: {
      size: ["sm", "md"],
      eventVariant: ["soft", "solid", "outline"],
      tone: ["default", "chart-1", "chart-2", "chart-3", "chart-4", "chart-5"],
      state: ["default", "loading"],
    },
    except: [
      {
        when: {
          state: ["loading"],
          tone: ["default", "chart-2", "chart-3", "chart-4", "chart-5"],
        },
        why: "The line that runs while events load has the brand's colour, whatever tone the events have.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the buttons of the header and then the events." },
    {
      keys: "Enter or Space",
      action: "Presses an event. On one that can be moved, Space picks it up.",
    },
    { keys: "T", action: "Goes to today." },
    {
      keys: "M, W, D, A, R or Y",
      action: "Shows the month, week, day, agenda, resources or year, if there is such a view.",
    },
  ],
  accessibility:
    "The calendar is a section named by its title. The arrows say how far they go, such as “Previous week”, and the new title is announced. An event is a button when it can be pressed or moved, and else a text. Its name has all of it: “Team lunch, Thursday 24 December, 12:00 to 13:00, Work”. So the colour is never the only sign of a calendar. The letters work only while the focus is inside and not in a field, and shortcuts={false} turns them off. When an event can be both pressed and moved, Space picks it up and Enter presses it.",
  motion:
    "Only the line above the view moves, while events load. With reduced motion it holds still, as pale stripes.",
  size: {
    limit: 6600,
    why: "The day, the view, the range, the calendars and the words are kept here once, with nine small parts that read them, so that a view has only to draw.",
  },
  variables: [
    {
      name: "--glowyx-event-calendar-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the frame.",
    },
    {
      name: "--glowyx-event-calendar-event-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of an event.",
      part: "event-calendar-event",
    },
    {
      name: "--glowyx-event-calendar-today-fill",
      type: "color",
      default: "var(--primary)",
      description: "The mark of today's date. Its number stays `--primary-foreground`.",
      part: "event-calendar-month-number",
    },
  ],
} as const satisfies Item;
