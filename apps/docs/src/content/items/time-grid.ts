import type {
  TimeGridAllDayOwnProps,
  TimeGridBar,
  TimeGridColumnData,
  TimeGridColumnOwnProps,
  TimeGridHeaderOwnProps,
  TimeGridItem,
  TimeGridLabels,
  TimeGridOwnProps,
  UseTimeGridReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const grid: PropDocs<TimeGridOwnProps> = {
  columns: {
    type: "readonly TimeGridColumnData[]",
    description: "The columns, in order: the days of a week, or people on a day. Required.",
  },
  startHour: { type: "number", default: "0", description: "The first hour, 0 to 23." },
  endHour: { type: "number", default: "24", description: "The hour it ends at, up to 24." },
  hourHeight: {
    type: '"compact" | "default" | "roomy" | number',
    default: '"default"',
    description:
      "How high an hour is: 32, 48 or 72 px, or a number of px. It grows with the text size.",
  },
  slotMinutes: {
    type: "number",
    default: "30",
    description:
      "How long a slot is. Slots that would be lower than 24 px are joined, so compact ones have an hour.",
  },
  scrollTo: {
    type: 'string | "now"',
    default: '"08:00"',
    description:
      "Where it is scrolled to when it is first there. Never again after that, so new data doesn't move it.",
  },
  businessHours: {
    type: "readonly HoursSpan[] | WeeklyHours['week']",
    description:
      "When somebody is there: the same spans every day, or those of each weekday, 0 for Sunday. The rest of the day is shaded.",
  },
  timeZone: {
    type: "string",
    description:
      "The zone whose clock the hours are. It decides what is today, and which hours are missing. Without it, the reader's own.",
  },
  now: {
    type: "string | number | Date",
    description: "The time on the server, for its HTML. It counts only with a timeZone.",
  },
  visibleColumns: {
    type: "number",
    description:
      "How many columns are in sight; the others are reached by scrolling. Without it all are, three below 40rem of the grid's own width, and one below 25rem.",
  },
  minColumnWidth: {
    type: "number",
    default: "72",
    description: "The least width of a column in px. With many people it makes the grid scroll.",
  },
  onVisibleColumnsChange: {
    type: "(count: number) => void",
    description: "Runs when another number of columns is in sight, and once at the start.",
  },
  onSlotPress: {
    type: "(columnId, minutes, details) => void",
    description:
      "Runs when a slot is pressed, with the minutes since midnight at which it begins. details has the event, and the element to anchor a popover at.",
  },
  onSlotRange: {
    type: "(columnId, from, to, details) => void",
    description:
      "Runs when somebody has marked several slots of a column, by dragging or with Shift and the arrow keys.",
  },
  selected: {
    type: "{ columnId, from, to } | null",
    description: "A time to show as marked, such as the one a form is open for.",
  },
  renderHour: {
    type: "(minutes: number) => ReactNode",
    description: "What stands beside each full hour. Without it, the hour.",
  },
  hourCycle: { type: "12 | 24", description: "Without it, the locale's." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of days and times. Without it, the reader's own.",
  },
  labels: {
    type: "Partial<TimeGridLabels>",
    description: "Your own words for the names of slots and rows.",
  },
  children: {
    type: "ReactNode",
    description: "TimeGridHeader, a TimeGridColumn for each column, and TimeGridNow.",
  },
};

const column: PropDocs<TimeGridColumnData> = {
  id: {
    type: "string",
    description: "Its own in the grid. For a week, its date will do. Required.",
  },
  date: {
    type: "string",
    description:
      '"2026-12-24". Leave it out for a day of any week: then label names it, and there is no today.',
  },
  label: {
    type: "string",
    description: "The name of the person or the room. Without it the day stands above the column.",
  },
  businessHours: {
    type: "readonly HoursSpan[] | WeeklyHours['week']",
    description: "Its own hours, in place of the grid's. An empty list is closed all day.",
  },
  resourceId: {
    type: "string",
    description: "For you: whose column it is, when a person has several days.",
  },
};

const columnProps: PropDocs<TimeGridColumnOwnProps<TimeGridItem>> = {
  columnId: { type: "string", description: "The id of its column. Required." },
  items: {
    type: "readonly TimeGridItem[]",
    description:
      "What is in it, in the order to read it. layoutDayEvents gives them so that none hides another.",
  },
  children: {
    type: "(item, place: { outside }) => ReactNode",
    description:
      'Draws an item, which fills its place. outside is "before" or "after" for one that lies wholly outside the hours: it has a strip of 24 px at that end.',
  },
};

const item: PropDocs<TimeGridItem> = {
  id: { type: "string", description: "Its own in the column. Without it, that of event." },
  event: { type: "{ id: string }", description: "Whatever the item stands for." },
  top: {
    type: "number",
    description: "Minutes from midnight to its upper edge. Required.",
  },
  height: { type: "number", description: "Its height in minutes. Required." },
  column: {
    type: "number",
    default: "0",
    description: "Of the items side by side, where it begins, from 0.",
  },
  columns: {
    type: "number",
    default: "1",
    description: "How many stand side by side there.",
  },
  span: { type: "number", default: "1", description: "How many of their places it takes." },
};

const header: PropDocs<TimeGridHeaderOwnProps> = {
  renderColumn: {
    type: "(column: TimeGridColumnData) => ReactNode",
    description:
      "Draws the head of a column. Without it, its label, or the weekday over the day of the month.",
  },
  corner: {
    type: "ReactNode",
    description: "A short text above the hours, such as the zone. Screen readers don't get it.",
  },
  children: {
    type: "ReactNode",
    description: "What stays in sight below the heads: a TimeGridAllDay.",
  },
};

const allDay: PropDocs<TimeGridAllDayOwnProps<TimeGridBar>> = {
  lanes: {
    type: "readonly (readonly TimeGridBar[])[]",
    description:
      "Rows of bars, as layoutWeekEvents gives them. A bar has the column it begins in, from 0, and a span.",
  },
  children: {
    type: "(bar) => ReactNode",
    description:
      "Draws a bar. It fills 24 px of height, and the width of its days. Text that is `sticky` in it stays in sight when the bar began further back.",
  },
  onDayPress: {
    type: "(columnId, details) => void",
    description: "Runs when the free part of a day in this row is pressed.",
  },
};

const labels: PropDocs<TimeGridLabels> = {
  allDay: { type: "string", default: '"All day"', description: "The row above the hours." },
  slot: {
    type: "(day: string, time: string) => string",
    description: 'The name of a slot: "Thursday 24 December, 14:30".',
  },
  today: { type: "(day: string) => string", description: "The name of today's column." },
  missing: {
    type: "(slot: string) => string",
    description: "The name of a slot that doesn't exist on that day.",
  },
  repeated: {
    type: "(slot: string, first: string, second: string) => string",
    description: "The name of a slot that comes twice, with the two offsets of the clock.",
  },
  range: {
    type: "(start: string, end: string) => string",
    description: "Stands on what is being marked.",
  },
};

const measures: PropDocs<UseTimeGridReturn> = {
  columns: { type: "readonly TimeGridColumnData[]", description: "The columns of the grid." },
  startMinute: { type: "number", description: "The first minute of the grid, since midnight." },
  endMinute: { type: "number", description: "The minute it ends at." },
  slotMinutes: {
    type: "number",
    description: "How long a slot is, after slots that were too low have been joined.",
  },
  hourHeight: {
    type: "number",
    description: "The height of an hour in px, at a root font size of 16 px.",
  },
  pointAt: {
    type: "(clientX, clientY) => { columnId, minutes } | null",
    description: "The column and the time under a point of the window. null beside the columns.",
  },
};

export default {
  kind: "component",
  id: "time-grid",
  title: "Time Grid",
  description:
    "Columns of days or people against the hours: the ground for week views and planners.",
  category: "dates",
  keywords: [
    "week view",
    "day view",
    "timetable",
    "schedule",
    "planner",
    "calendar",
    "time slots",
    "booking",
  ],
  imports: ["TimeGrid", "TimeGridHeader", "TimeGridColumn", "TimeGridNow"],
  usage: `<TimeGrid
  aria-label="Today"
  columns={[{ id: "today", date: "2026-12-24" }]}
  startHour={8}
  endHour={18}
>
  <TimeGridHeader />
  <TimeGridColumn columnId="today" />
  <TimeGridNow />
</TimeGrid>`,
  examples: ["time-grid-room", "time-grid-week", "time-grid-people", "time-grid-pick"],
  exampleTitles: {
    "time-grid-room": "A timetable",
    "time-grid-week": "A week with events",
    "time-grid-people": "People on a day",
    "time-grid-pick": "Picking a time",
  },
  notes: [
    {
      id: "ground",
      title: "The ground, not a calendar",
      text: "Time Grid knows hours, columns and slots, and nothing of events: you give it boxes in minutes and draw what is in them. `layoutDayEvents` and `layoutWeekEvents` make such boxes from events, side by side where they overlap. An item is clipped at the first and the last hour. One that lies wholly outside is a strip at that edge, so begin it with its time.",
    },
    {
      id: "height",
      title: "Give it a height",
      text: "The hours scroll inside the grid, below the heads. It is at most 40rem or 85% of the window high; a class such as `h-120` changes that, and `max-h-none` lets the page scroll in place of the grid. A server can't scroll: its HTML shows the first hour, and the grid goes to `scrollTo` when the page is hydrated. Where the night doesn't matter, a `startHour` of 8 or later avoids that.",
    },
    {
      id: "narrow",
      title: "On a phone",
      text: "All columns stay in the page. When there is room for one or three, the others are a swipe or an arrow key away, and it begins with today. The first one in sight stays the first when the phone is turned. `onVisibleColumnsChange` tells how many are in sight, for buttons that go on by as many. The hours take 3.5rem at the side, which `--glowyx-time-grid-gutter` changes.",
    },
    {
      id: "clocks",
      title: "Days of 23 and 25 hours",
      text: "The rows are the hours on the wall, as many on every day. When the clocks change in `timeZone`, the hour that doesn't exist is hatched and can't be picked, and the one that comes twice shows its two offsets. `toInstant` makes a moment from the day and the minutes that `onSlotPress` gives.",
      code: "onSlotPress={(date, minutes) =>\n  book(toInstant(`${date}T${minutesToTime(minutes)}`, timeZone))\n}",
    },
    {
      id: "moving",
      title: "Items that can be moved",
      text: "`useTimeGrid`, inside the grid, says which column and minute are under the pointer. Offer the same without dragging, in a menu or a form.",
      code: "const { pointAt, slotMinutes } = useTimeGrid();\nconst point = pointAt(event.clientX, event.clientY);",
    },
  ],
  props: [
    { component: "TimeGrid", rows: grid },
    { component: "TimeGridColumnData", rows: column },
    { component: "TimeGridHeader", rows: header },
    { component: "TimeGridAllDay", rows: allDay },
    { component: "TimeGridColumn", rows: columnProps },
    { component: "TimeGridItem", rows: item },
    { component: "TimeGridLabels", rows: labels },
    { component: "useTimeGrid", rows: measures },
  ],
  variants: {
    axes: {
      hourHeight: ["compact", "default", "roomy"],
      hours: ["all", "business"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the grid and out of it: the slots are one stop." },
    {
      keys: "Arrow keys",
      action:
        "Go to the next slot or column. Up from the first slot goes to the row for whole days.",
    },
    { keys: "Page Up, Page Down", action: "Go three hours up or down." },
    {
      keys: "Home, End",
      action: "Go to the first or last column. With Ctrl, to the first or last slot.",
    },
    {
      keys: "Enter",
      action:
        "Picks what is marked. Else goes into the items of a slot when it has several, or picks the slot.",
    },
    { keys: "Space", action: "Picks the slot, or what is marked." },
    {
      keys: "Shift + Enter",
      action:
        "Picks the slot also while an item in it has the focus, such as for something beside it.",
    },
    { keys: "Shift + Up, Shift + Down", action: "Mark several slots, with onSlotRange." },
    { keys: "Ctrl + A", action: "Marks the whole column, with onSlotRange." },
    { keys: "Escape", action: "Goes back from an item to its slot, or marks nothing." },
  ],
  accessibility:
    'It is a grid with a columnheader for each column and a gridcell for each slot, which has its whole name, such as "Thursday 24 December, 14:30". Name the grid with an aria-label. The slots of a day follow each other in the page and each item is in the slot it begins in, so it is read day by day and in the order of time. A slot with one button hands the focus on to it. The hours at the side and the line of the present time are hidden from screen readers, since the names say both. What is dragged over can also be marked with the keyboard.',
  motion: "Nothing moves by itself but the line of the present time, once a minute.",
  size: {
    limit: 7500,
    why: "The ground that week views, planners and booking grids share: heads that stay, slots to pick by pointer and keyboard, days when the clocks change, and the row for whole days.",
  },
  variables: [
    {
      name: "--glowyx-time-grid-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the frame.",
    },
    {
      name: "--glowyx-time-grid-height",
      default: "min(40rem, 85dvh)",
      description: "The most height before the hours scroll.",
    },
    {
      name: "--glowyx-time-grid-today-fill",
      type: "color",
      default: "var(--primary)",
      description: "The mark of today's date. Its number stays `--primary-foreground`.",
      part: "time-grid-day",
    },
  ],
} as const satisfies Item;
