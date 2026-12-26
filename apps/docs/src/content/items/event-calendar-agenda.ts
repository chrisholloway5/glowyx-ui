import type { EventCalendarAgendaOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const alone = "Only for an agenda alone.";

const agenda: PropDocs<EventCalendarAgendaOwnProps> = {
  events: {
    type: "readonly CalendarEvent<Data>[]",
    description:
      "The events of an agenda that stands alone. Inside an EventCalendar leave them out: it takes them from there.",
  },
  from: {
    type: "PlainDate",
    default: "today",
    description: `The first day, such as “2026-12-24”. ${alone}`,
  },
  span: {
    type: '"month" | "week" | number',
    description:
      "So many days from the calendar's day on, or the whole week or month it is in. Without it the agenda has the days of the calendar's view, which are 30 for “agenda”.",
  },
  group: {
    type: '"day" | "week"',
    default: '"day"',
    description: "Whether each day has a heading, or each week.",
  },
  density: {
    type: '"comfortable" | "compact"',
    default: '"comfortable"',
    description: "Rows of 48px and more, or of 32px.",
  },
  showEmptyDays: {
    type: "boolean",
    default: "false",
    description: "Days without events are there too. Without it only today is.",
  },
  limit: {
    type: "number",
    description: "Only the next few that aren't over, for a small panel.",
  },
  repeatLong: {
    type: "boolean",
    default: "true",
    description:
      "Puts an event of several days under each of them. With `false`, and with a `limit`, it stands there once with its first and last day.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the days among the headings of the page.",
  },
  renderEvent: {
    type: "(event, { view, compact, time }) => ReactNode",
    description:
      "Draws what stands beside the time in place of the title. Default: the calendar's own `renderEvent`.",
  },
  renderDetails: {
    type: "(event) => ReactNode",
    description: "What stands below the title: where it is, for example.",
  },
  renderEnd: {
    type: "(event) => ReactNode",
    description: "What stands at the end of the row: a button, or who comes.",
  },
  hrefFor: {
    type: "(event) => string | undefined",
    description: "The address of an event, which makes its row a link.",
  },
  renderLink: {
    type: "({ href, event }) => ReactElement",
    description: "Draws those links with your router's own.",
  },
  emptyText: {
    type: "ReactNode",
    default: '"Nothing planned"',
    description: "What stands there when there are no events at all.",
  },
  emptyAction: { type: "ReactNode", description: "A button below it." },
  onReachEnd: {
    type: "({ signal }) => unknown",
    description:
      "Somebody comes to the end, or presses the button there: load later events and give a longer `span`. A promise that fails shows an error. Leave it out when nothing comes later.",
  },
  autoLoad: {
    type: "boolean | number",
    default: "true",
    description:
      "How often `onReachEnd` runs by itself as people come near the end: always, never, or so many times.",
  },
  onShowEarlier: {
    type: "({ signal }) => unknown",
    description:
      "Somebody presses the button at the start: load earlier events and give an earlier day.",
  },
  labels: {
    type: "Partial<EventCalendarAgendaLabels>",
    description:
      "Your own words: dayOf(day, days), since(date), until(time), nothing, over, now, later, earlier, upTo(date), from(date), added(count), error and retry. An agenda alone also takes allDay, event, loading, range and week.",
  },
  calendars: {
    type: "readonly EventCalendarSource[]",
    description: `The calendars that events come from, with a name and a colour. ${alone}`,
  },
  onEventPress: {
    type: "(event, { element, event, view }) => void",
    description: `Runs when an event is pressed. ${alone}`,
  },
  loading: {
    type: "boolean",
    default: "false",
    description: `Events are on their way. ${alone}`,
  },
  size: { type: '"sm" | "md"', default: '"md"', description: `The size of the text. ${alone}` },
  locale: {
    type: "Intl.LocalesArgument",
    description: `The language of the dates. Default: that of DateSettingsProvider, else the visitor's. ${alone}`,
  },
  timeZone: {
    type: "string",
    description: `The zone the times are shown in. Default: that of DateSettingsProvider, else the visitor's. ${alone}`,
  },
  weekStartsOn: {
    type: "0 | 1 | 2 | 3 | 4 | 5 | 6",
    description: `The first day of a week. Default: the language's. ${alone}`,
  },
  hourCycle: {
    type: "12 | 24",
    description: `The clock. Default: the language's. ${alone}`,
  },
  now: {
    type: "InstantLike",
    description: `The time on the server, for what depends on today in its HTML. ${alone}`,
  },
};

export default {
  kind: "component",
  id: "event-calendar-agenda",
  title: "Event Calendar Agenda",
  description: "Events as a list under the day they are on: the view that works on every phone.",
  category: "dates",
  keywords: [
    "agenda view",
    "list view",
    "schedule",
    "upcoming events",
    "next events",
    "programme",
    "tour dates",
    "what's on",
    "timetable",
  ],
  imports: [
    "EventCalendar",
    "EventCalendarAgenda",
    "EventCalendarContent",
    "EventCalendarHeader",
    "EventCalendarNav",
    "EventCalendarTitle",
  ],
  usage: `const events = [
  { id: "1", title: "Team lunch", start: "2026-12-24T12:00", end: "2026-12-24T13:00" },
  { id: "2", title: "Studio closed", start: "2026-12-25", end: "2026-12-27" },
];

export function Diary() {
  return (
    <EventCalendar events={events} views={["agenda"]}>
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarAgenda />
      </EventCalendarContent>
    </EventCalendar>
  );
}`,
  examples: [
    "event-calendar-agenda-basic",
    "event-calendar-agenda-alone",
    "event-calendar-agenda-with-more",
    "event-calendar-agenda-panel",
  ],
  exampleTitles: {
    "event-calendar-agenda-basic": "The next 30 days",
    "event-calendar-agenda-alone": "A site's list of dates",
    "event-calendar-agenda-with-more": "Later and earlier ones",
    "event-calendar-agenda-panel": "The next four in a panel",
  },
  notes: [
    {
      id: "alone",
      title: "Without a calendar around it",
      text: "Give it `events`, and it needs no `EventCalendar`: a site's list of dates, or a panel on a dashboard. It begins today, or with the day `from`.",
      code: `<EventCalendarAgenda events={concerts} span="month" hrefFor={({ id }) => \`/concerts/\${id}\`} />`,
    },
    {
      id: "long",
      title: "Events of several days",
      text: "They stand under each of their days, with “day 2 of 4”. One that began before the first day of the list is on that day, with “since 21 December”. With `repeatLong={false}` each stands there once. An event over midnight is under the day it begins on.",
    },
    {
      id: "later",
      title: "Later and earlier events",
      text: "`onReachEnd` runs as people come near the end, and with the button there. Load the events of the next days and give a longer `span`. If something stands below the list, such as a footer, say with `autoLoad={2}` that it loads by itself only twice. `onShowEarlier` is a button at the start. What one reads stays where it is.",
      code: `<EventCalendarAgenda
  events={events}
  span={days}
  onReachEnd={async () => {
    await loadUntil(days + 30);
    setDays(days + 30);
  }}
/>`,
    },
    {
      id: "paper",
      title: "On paper",
      text: "A grid of hours that is cut by the end of a page says little. Put the agenda beside a view, and let it be there in print only. It has the days of that view.",
      code: `<EventCalendarContent view="week">
  <EventCalendarWeek className="print:hidden" />
  <EventCalendarAgenda className="hidden print:block" />
</EventCalendarContent>`,
    },
    {
      id: "sticky",
      title: "Headings that stay",
      text: "The heading of a day stays at the top while its events pass. Below a bar of your own that does the same, set `--glowyx-sticky-top` to its height. On another colour than the page's, set `--glowyx-event-calendar-agenda-surface` to that colour.",
    },
  ],
  props: [{ component: "EventCalendarAgenda", rows: agenda }],
  variants: {
    axes: {
      group: ["day", "week"],
      density: ["comfortable", "compact"],
      emptyDays: ["hidden", "shown"],
      state: ["default", "empty", "loading"],
    },
    except: [
      {
        when: { state: ["empty", "loading"], group: ["week"] },
        why: "Without events there is nothing to put into weeks.",
      },
      {
        when: { state: ["empty", "loading"], emptyDays: ["shown"] },
        why: "Without any events one sentence stands for all days.",
      },
      {
        when: { state: ["empty"], density: ["compact"] },
        why: "The sentence is the same with rows of any height.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the events, when they can be pressed or are links." },
    { keys: "Enter", action: "Presses the event, or follows its link." },
    { keys: "Space", action: "Presses the event." },
  ],
  accessibility:
    "Each day has a heading and a list that it names, so one can go from day to day. The heading of today is marked as the present date. An event is named by its title, day, time and calendar, and it is said when it is over or goes on now. How many events a press on “Show later events” has brought is said too.",
  size: {
    limit: 5500,
    why: "It writes the time of an event in eight ways, has days and weeks, and stands alone too.",
  },
} as const satisfies Item;
