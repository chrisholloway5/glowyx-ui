import type { EventCalendarMonthOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const month: PropDocs<EventCalendarMonthOwnProps> = {
  weeks: {
    type: '"auto" | 1 | 2 | 3 | 4 | 5 | 6',
    default: '"auto"',
    description:
      "“auto” is the four to six weeks that a month has, and 6 always six. 1 to 5 begin with the week of the calendar's day, and the arrows go on by as many.",
  },
  maxLanes: {
    type: '"auto" | number',
    default: '"auto"',
    description:
      "How many rows a day has. The last one has the count of the events there is no room for. “auto” is as many as the height has room for.",
  },
  weekends: {
    type: "boolean",
    default: "true",
    description: "Shows the days off too, which depend on the language's country.",
  },
  showWeekNumbers: {
    type: "boolean",
    default: "false",
    description: "Puts the number of each week before it.",
  },
  density: {
    type: '"auto" | "comfortable" | "compact"',
    default: '"auto"',
    description:
      "“comfortable” has the events in their days. “compact” has dots there, and the events of the chosen day in a list below. “auto” is compact where the calendar is narrower than 40rem.",
  },
  onDayPress: {
    type: "(date, { element, event }) => void",
    description:
      "What a press on the number of a day does. Without it, the press opens the view “day”, if the calendar has one.",
  },
  renderMore: {
    type: "(date, events) => ReactNode",
    description: "Draws what is behind “3 more”, in place of the list of the day's events.",
  },
  labels: {
    type: "Partial<EventCalendarMonthLabels>",
    description:
      "Your own words: events(count), today(day), more(count), dayOf(day, days), hint(canCreate), empty and create(day).",
  },
};

export default {
  kind: "component",
  id: "event-calendar-month",
  title: "Event Calendar Month",
  description:
    "A month of events, with long ones running over its days and the rest behind a count.",
  category: "dates",
  keywords: [
    "month view",
    "month grid",
    "full calendar",
    "big calendar",
    "fortnight",
    "two weeks",
    "planner",
    "schedule",
  ],
  imports: [
    "EventCalendar",
    "EventCalendarContent",
    "EventCalendarHeader",
    "EventCalendarMonth",
    "EventCalendarNav",
    "EventCalendarTitle",
  ],
  usage: `const events = [
  { id: "1", title: "Team lunch", start: "2026-12-24T12:00", end: "2026-12-24T13:00" },
  { id: "2", title: "Studio closed", start: "2026-12-25", end: "2026-12-27" },
];

export function Diary() {
  return (
    <EventCalendar events={events} views={["month"]}>
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarMonth />
      </EventCalendarContent>
    </EventCalendar>
  );
}`,
  clientUsage: true,
  examples: [
    "event-calendar-month-month",
    "event-calendar-month-two-weeks",
    "event-calendar-month-phone",
    "event-calendar-month-drag",
  ],
  exampleTitles: {
    "event-calendar-month-month": "The month of a team",
    "event-calendar-month-two-weeks": "Two weeks without weekends",
    "event-calendar-month-phone": "On a phone",
    "event-calendar-month-drag": "Move and draw, with a week and a day",
  },
  notes: [
    {
      id: "weeks",
      title: "Which weeks",
      text: "`EventCalendarMonth` stands inside an `EventCalendar`, which has the events and the day. Every month is as high as the others, so nothing below it moves. `weeks={2}` shows the week of that day and the next one.",
      code: `<EventCalendar events={events} views={[{ value: "fortnight", label: "Two weeks", unit: "week", count: 2 }]}>
  <EventCalendarContent>
    <EventCalendarMonth weeks={2} weekends={false} />
  </EventCalendarContent>
</EventCalendar>`,
    },
    {
      id: "room",
      title: "Where there is no room",
      text: "A day shows as many events as its height has room for, and the rest is a count. A press on it lists all events of the day. For other heights, set one with `className`, such as `h-[36rem]`, or give `maxLanes` a number.",
    },
    {
      id: "places",
      title: "Where events stand",
      text: "An event of whole days, or of a day and longer, is a bar. It keeps its row through a week, and has its title again in the next one, with an arrow where it goes on. An event of some hours stands on the day it begins, also when it ends after midnight.",
    },
    {
      id: "phone",
      title: "On a phone",
      text: "Where the calendar is narrow, each day has up to three dots. A press on a day chooses it, and its events stand in a list below. They can be dragged from there to another day.",
    },
    {
      id: "change",
      title: "Moving and drawing",
      text: "Give the calendar `onEventChange`, and events can be moved to other days. They keep their time. The ends of a bar can be dragged as well. With `onEventCreate`, a press on an empty place makes an event of that day, and dragging makes one of several days.",
    },
  ],
  props: [{ component: "EventCalendarMonth", rows: month }],
  variants: {
    axes: {
      weeks: ["auto", "six", "two"],
      weekends: ["shown", "hidden"],
      density: ["comfortable", "compact"],
      state: ["default", "empty", "loading"],
    },
    except: [
      {
        when: { state: ["empty", "loading"], weeks: ["six", "two"] },
        why: "Without events and while they load, more or fewer weeks are the same picture.",
      },
      {
        when: { state: ["empty", "loading"], weekends: ["hidden"] },
        why: "The same goes for five days in place of seven.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes to one day of the month, and on out of it." },
    {
      keys: "Arrow keys",
      action: "Go by days and weeks, and past the last week on to the next month.",
    },
    { keys: "Home, End", action: "Go to the first and the last day of the week." },
    { keys: "Page Up, Page Down", action: "Go to the month before and after." },
    {
      keys: "Enter",
      action:
        "Goes to the events of the day, where the arrow keys go from one to the next. On an event it presses it.",
    },
    { keys: "Escape", action: "Comes back to the day, or puts an event back where it was." },
    { keys: "C", action: "Begins a new event, when the calendar takes new ones." },
    {
      keys: "Space",
      action:
        "On an event picks it up. The arrow keys move it, with Shift its end, and Enter puts it down.",
    },
  ],
  accessibility:
    "The view is one grid with one stop for Tab, named by its month. What is read for a day begins with its date and how many events it has, and goes on with the events themselves. A long event is in the cell of its first day in a week, and on the days after it is said which of its days they are. It can be reached from each of them. In the narrow form the list of the chosen day is a group named by the day.",
  motion: null,
  size: {
    limit: 6750,
    why: "It has two forms, events that lie over many days, a count that knows the height, and its own way for the keys.",
  },
} as const satisfies Item;
