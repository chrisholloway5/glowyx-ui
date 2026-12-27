import type {
  ResourceSchedulerBackground,
  ResourceSchedulerLabels,
  ResourceSchedulerOwnProps,
  ResourceSchedulerResource,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const scheduler: PropDocs<ResourceSchedulerOwnProps> = {
  resources: {
    type: "readonly ResourceSchedulerResource[]",
    required: true,
    description:
      "The rows from top to bottom. One with children is the head of a group, which folds.",
  },
  scale: {
    type: '"hour" | "day" | "week"',
    default: '"day"',
    description:
      "What a step along the line is. Hours show when somebody is there, days who is there at all, weeks a long plan.",
  },
  span: {
    type: '{ unit: "day" | "week" | "month" | "year"; count?: number }',
    description:
      "Which days there are, and how far the calendar's arrows go. Without it one day of hours, a week of days, or 12 weeks. count is for days and weeks.",
  },
  unitWidth: {
    type: "number",
    description:
      "The least width of an hour, a day or a week in px: 56, 44 and 88 without it, and 88 for a day of roomy bars. It grows with the text size, and where there is room the units share it.",
  },
  rowHeight: {
    type: '"compact" | "default" | "roomy"',
    default: '"default"',
    description: "How high a bar is: 24, 28 or 44 px. The last has its times below the title.",
  },
  startHour: {
    type: "number",
    default: "0",
    description: "The first hour that is shown of a day, on the scale of hours.",
  },
  endHour: { type: "number", default: "24", description: "The hour it ends at." },
  snapMinutes: {
    type: "number",
    default: "15",
    description: "Starts and ends are put on multiples of so many minutes, on the scale of hours.",
  },
  scrollTo: {
    type: 'PlainTime | "now"',
    default: '"08:00"',
    description: "Where the hours are scrolled to when they appear.",
  },
  nights: {
    type: "boolean",
    default: "false",
    description:
      "Whole days are nights: a booking goes from noon to noon, so that leaving and arriving share a day. Its end is the day of leaving.",
  },
  background: {
    type: "readonly ResourceSchedulerBackground[]",
    description:
      "Times that lie behind the events, such as holidays. One with a resourceId is for that row only.",
  },
  folded: { type: "readonly string[]", description: "The ids of the groups that are folded." },
  defaultFolded: {
    type: "readonly string[]",
    default: "[]",
    description: "Those that are folded at the start.",
  },
  onFoldedChange: {
    type: "(folded: readonly string[]) => void",
    description: "Runs when a group was folded or opened.",
  },
  renderTotal: {
    type: "(resource, { events, minutes }) => ReactNode",
    description:
      "Stands at the end of a name, such as the hours booked. It is given the events and the real minutes of the days that are shown.",
  },
  renderResource: {
    type: "(resource) => ReactNode",
    description: "Draws the name of a row in place of the media, the label and the description.",
  },
  renderDetails: {
    type: "(event, { close }) => ReactNode",
    description:
      "Your own content in the panel that a press on an event opens. With the calendar's onEventPress there is no panel.",
  },
  empty: {
    type: "ReactNode",
    description: "Stands there when resources is empty, in place of a line of text.",
  },
  labels: {
    type: "Partial<ResourceSchedulerLabels>",
    description: "Your own words. Those you leave out are English.",
  },
};

const resource: PropDocs<ResourceSchedulerResource> = {
  id: { type: "string", required: true, description: "The resourceId of its events." },
  label: { type: "string", required: true, description: "Its name. A long one wraps." },
  description: {
    type: "string",
    description: "Below the name, such as a role or how many beds a room has.",
  },
  media: { type: "ReactNode", description: "Before the name: an Avatar or an icon." },
  children: {
    type: "readonly ResourceSchedulerResource[]",
    description: "Makes it the head of a group. It has no events of its own then.",
  },
};

const background: PropDocs<ResourceSchedulerBackground> = {
  start: {
    type: "string",
    required: true,
    description: "A day, or a time in one of the forms that events have.",
  },
  end: {
    type: "string",
    required: true,
    description: "The last day, or the moment at which it is over.",
  },
  label: {
    type: "string",
    description: "What it is. Those for all rows are listed below the grid with their days.",
  },
  tone: {
    type: '"default" | "brand" | "info" | "success" | "warning" | "error"',
    default: '"default"',
    description: "Its colour.",
  },
  resourceId: { type: "string", description: "Whose row it is for. Without it, all." },
};

const labels: PropDocs<ResourceSchedulerLabels> = {
  resources: { type: "string", default: '"Name"', description: "Stands above the names." },
  events: {
    type: "(count: number) => string",
    default: '"2 events"',
    description: "How many events a cell has, which its name says at the end.",
  },
  cell: {
    type: "(resource: string, days: string, events: string) => string",
    default: '"Ana, Thursday 24 December, 2 events"',
    description: "Names a cell.",
  },
  today: {
    type: "(day: string) => string",
    default: '"Thursday 24 December, today"',
    description: "Names today.",
  },
  hint: {
    type: "(canCreate: boolean) => string",
    description: "What describes the grid to a screen reader.",
  },
  empty: {
    type: "string",
    default: '"There is nobody and nothing to plan for yet"',
    description: "Stands there when resources is empty.",
  },
  background: {
    type: "string",
    default: '"Special days"',
    description: "Names the list of the backgrounds that are for all.",
  },
  row: { type: "string", default: '"Row"', description: "The field for whose row it is in." },
  starts: { type: "string", default: '"Starts"', description: "The field for its start." },
  ends: { type: "string", default: '"Ends"', description: "The field for its end." },
  backwards: {
    type: "string",
    default: '"It ends before it begins."',
    description: "Below that field, when it is before the start.",
  },
  move: { type: "string", default: '"Move"', description: "The button that saves the fields." },
  cancel: { type: "string", default: '"Cancel"', description: "The button beside it." },
  refused: {
    type: "string",
    default: '"It can’t be moved there."',
    description: "Where canDrop refuses a place without a reason.",
  },
  failed: {
    type: "string",
    default: '"That didn’t work. Nothing has been changed."',
    description: "When the promise of onEventChange fails.",
  },
};

export default {
  kind: "component",
  id: "resource-scheduler",
  title: "Resource Scheduler",
  description: "People or things in rows against a line of days or hours, with bars to plan by.",
  category: "dates",
  keywords: [
    "shift planner",
    "rota",
    "roster",
    "leave planner",
    "room plan",
    "booking calendar",
    "dispatch board",
    "resource timeline",
  ],
  imports: [
    "EventCalendar",
    "EventCalendarContent",
    "EventCalendarHeader",
    "EventCalendarNav",
    "EventCalendarTitle",
    "ResourceScheduler",
  ],
  usage: `const team = [
  { id: "ana", label: "Ana Duarte" },
  { id: "bo", label: "Bo Lindqvist" },
];
const shifts = [
  { id: "1", resourceId: "ana", title: "Early", start: "2026-12-24T06:00", end: "2026-12-24T14:00" },
  { id: "2", resourceId: "bo", title: "Leave", start: "2026-12-23", end: "2026-12-27" },
];

export function Rota() {
  return (
    <EventCalendar events={shifts} defaultDate="2026-12-24" views={["resources"]}>
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <ResourceScheduler resources={team} />
      </EventCalendarContent>
    </EventCalendar>
  );
}`,
  examples: [
    "resource-scheduler-shifts",
    "resource-scheduler-leave",
    "resource-scheduler-rooms",
    "resource-scheduler-hours",
  ],
  exampleTitles: {
    "resource-scheduler-shifts": "The shifts of a week, with hours",
    "resource-scheduler-leave": "Who is away this month",
    "resource-scheduler-rooms": "Rooms by the night",
    "resource-scheduler-hours": "A day by the hour, with jobs nobody has yet",
  },
  notes: [
    {
      id: "calendar",
      title: "Inside an Event Calendar",
      text: "The calendar around it has the events, the day, the arrows and the words, as for its other views. An event stands in the row of its `resourceId`. One without, or with the id of a group, isn't drawn. The look of the bars is the calendar's `eventVariant`, and `editable={false}` makes it a plan to read.",
    },
    {
      id: "free",
      title: "One at a time",
      text: "Two events at the same time stand below each other, and the row grows. Where that can't be, such as in a room, let `canDrop` ask `isResourceFree` with the `events` it is given. The calendar then refuses the place with your words, however the event comes there, also one that somebody else has taken while the event was held. Two people can still book at the same moment, so the last word is the server's. The same function works there: name the `timeZone`, since a server has its own. Return a promise from `onEventChange`, and when the server refuses, the event goes back and people are told.",
      code: `<EventCalendar
  canDrop={(event, { events }) =>
    isResourceFree(event, events, { nights: true }) || "Taken"
  }
  onEventChange={(event, change) => save(event.id, change)}
/>`,
    },
    {
      id: "moving",
      title: "Three ways to move",
      text: "With `onEventChange` an event is dragged to another day and another row, or stretched by its ends. The keys do the same. A press opens a panel with its whole title and its times, and with fields for the row, the start and the end: for those who can't drag, and for a day that is far away. `renderDetails` adds your own buttons there. If the calendar has an `onEventPress`, that runs instead, and moving by fields is up to you.",
    },
    {
      id: "scales",
      title: "Hours, days and weeks",
      text: "Among days an event takes the whole width of its day, also one of some hours, and a shift over midnight stands on the day it begins. On the scale of hours it is as long as it really lasts: a day on which the clocks change has 23 or 25 hours, and an event goes over midnight into the next day. Of two equal hours only an event with a zone in its times can have the second. When `scale` changes, the day in the middle of the view stays there.",
    },
    {
      id: "many",
      title: "Thousands of rows",
      text: "Only what is near the view is in the page, in both directions. Give `resources`, `events` and `background` as lists that stay the same between renders, so that nothing is laid out twice.",
    },
  ],
  props: [
    { component: "ResourceScheduler", rows: scheduler },
    { component: "ResourceSchedulerResource", rows: resource },
    { component: "ResourceSchedulerBackground", rows: background },
    { component: "ResourceSchedulerLabels", rows: labels },
  ],
  variants: {
    axes: {
      scale: ["hour", "day", "week"],
      rowHeight: ["compact", "default", "roomy"],
      bar: ["soft", "solid"],
      state: ["default", "loading", "empty", "read-only"],
    },
    except: [
      {
        when: { state: ["loading", "empty"], rowHeight: ["compact", "roomy"] },
        why: "Without rows there is no height of one.",
      },
      {
        when: { state: ["loading", "empty"], bar: ["solid"] },
        why: "Nor is there a bar.",
      },
      {
        when: { state: ["loading", "empty"], scale: ["hour", "week"] },
        why: "The line of text and the grey rows are the same below every scale.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes into the grid, to one cell, and out of it." },
    {
      keys: "Arrow keys",
      action: "Go from cell to cell. Past the last day the calendar goes on.",
    },
    { keys: "Home and End", action: "Go to the first and the last day of the row." },
    { keys: "Control + Home and End", action: "Go to the first and the last row." },
    { keys: "Page Up and Page Down", action: "Go up and down by as many rows as are in sight." },
    {
      keys: "Enter",
      action:
        "Goes to the events of a cell, where the arrow keys go from one to the next. In an empty cell it begins a new event. On an event it opens the panel.",
    },
    { keys: "C", action: "Begins a new event in the cell." },
    {
      keys: "Space",
      action: "Picks an event up. The arrow keys move it, up and down to another row.",
    },
    { keys: "Shift + Arrow keys, with an event picked up", action: "Move its end." },
    {
      keys: "Escape",
      action: "Puts an event back that is on its way. Else it goes from an event to its cell.",
    },
    { keys: "Left Arrow and Right Arrow, on a group", action: "Fold and open it." },
  ],
  accessibility:
    "It is a grid with one stop for Tab. Each cell is named by its row, its day, what lies behind it and how many events it has, and an event is in the cell in which it begins. The number of rows and columns is given, also of those that aren't in the page. While an event is moved, its day and its row are said, and the reason where it can't be. What a drag does can be done with keys and with fields. Holidays have their names in a list below the grid, so that colour isn't all there is.",
  size: {
    limit: 10_600,
    why: "It draws two directions of a grid only near the view, has three scales with their heads, groups, backgrounds and nights, keeps the day in place when the scale changes, and has the panel to move without dragging.",
  },
  motion:
    "Bars follow the pointer. The arrow of a group turns for 150 ms, and at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-resource-scheduler-names",
      default: "13rem",
      description: "How wide the names are. Below 40rem they stand above their rows.",
      part: "resource-scheduler-name",
    },
    {
      name: "--glowyx-resource-scheduler-height",
      default: "min(40rem, 85dvh)",
      description: "The most height before the rows scroll.",
      part: "resource-scheduler-grid",
    },
    {
      name: "--glowyx-resource-scheduler-today",
      type: "color",
      default: "color-mix(in oklab, var(--primary) 8%, transparent)",
      description: "The column of today, among days.",
      part: "resource-scheduler-cell",
    },
  ],
} as const satisfies Item;
