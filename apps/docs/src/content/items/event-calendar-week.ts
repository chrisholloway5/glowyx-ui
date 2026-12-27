import type { EventCalendarWeekOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const week: PropDocs<EventCalendarWeekOwnProps> = {
  days: {
    type: 'number | "work"',
    default: "7",
    description:
      "How many days, 1 to 7. Seven begin on the first day of the week, fewer on the calendar's own day. “work” is the week without the days off.",
  },
  startHour: { type: "number", default: "0", description: "The first hour that is shown." },
  endHour: { type: "number", default: "24", description: "The hour it ends at." },
  hourHeight: {
    type: '"compact" | "default" | "roomy" | number',
    default: '"default"',
    description: "How high an hour is: 32, 48 or 72 px, or a number of px.",
  },
  slotMinutes: {
    type: "number",
    default: "30",
    description:
      "How long a slot is, and an event that is made with one press. Slots that would be lower than 24 px are joined.",
  },
  snapMinutes: {
    type: "number",
    default: "15",
    description:
      "Starts and ends of events that are moved are put on multiples of so many minutes.",
  },
  scrollTo: {
    type: 'PlainTime | "now"',
    default: '"08:00"',
    description: "Where the hours are scrolled to when the view appears.",
  },
  businessHours: {
    type: "readonly { start, end }[] | { [weekday]: readonly { start, end }[] }",
    description:
      "When somebody is there, for all days or by weekday, 0 for Sunday. The rest of the day is shaded.",
  },
  secondTimeZone: {
    type: "string",
    description: 'Adds the hours of another zone, such as "Asia/Tokyo".',
  },
  background: {
    type: "readonly { start, end, label?, tone? }[]",
    description:
      "Times that lie behind the events, such as holidays. start and end have the forms that those of events have.",
  },
  maxAllDay: {
    type: "number",
    default: "3",
    description:
      "How many rows of events that take whole days there are. The last one has the count of the rest.",
  },
  labels: {
    type: "Partial<EventCalendarWeekLabels>",
    description:
      "Your own words: allDay, the functions slot, today, missing, repeated and range as in Time Grid, and more(count), earlier(count), later(count), zone(days, zone, second) and zoneDay(second, day).",
  },
};

export default {
  kind: "component",
  id: "event-calendar-week",
  title: "Event Calendar Week",
  description: "A week, some days or one day of events against the hours, with an all-day row.",
  category: "dates",
  keywords: [
    "week view",
    "day view",
    "work week",
    "schedule",
    "timetable",
    "full calendar",
    "planner",
    "time zones",
  ],
  imports: [
    "EventCalendar",
    "EventCalendarContent",
    "EventCalendarHeader",
    "EventCalendarNav",
    "EventCalendarTitle",
    "EventCalendarWeek",
  ],
  usage: `const events = [
  { id: "1", title: "Team lunch", start: "2026-12-24T12:00", end: "2026-12-24T13:00" },
  { id: "2", title: "Studio closed", start: "2026-12-25", end: "2026-12-27" },
];

export function Diary() {
  return (
    <EventCalendar events={events} views={["week"]}>
      <EventCalendarHeader>
        <EventCalendarTitle />
        <EventCalendarNav />
      </EventCalendarHeader>
      <EventCalendarContent>
        <EventCalendarWeek />
      </EventCalendarContent>
    </EventCalendar>
  );
}`,
  examples: [
    "event-calendar-week-week",
    "event-calendar-week-day",
    "event-calendar-week-two-zones",
    "event-calendar-week-holidays",
    "event-calendar-week-drag",
  ],
  exampleTitles: {
    "event-calendar-week-week": "A week with opening hours",
    "event-calendar-week-day": "One day",
    "event-calendar-week-two-zones": "The hours of London and Tokyo",
    "event-calendar-week-holidays": "Work days with holidays behind them",
    "event-calendar-week-drag": "Move, stretch and draw",
  },
  notes: [
    {
      id: "days",
      title: "Which days",
      text: "`EventCalendarWeek` stands inside an `EventCalendar`, which has the events and the day. With `days={3}` it shows three days from that day on, and the arrows go on by three. `EventCalendarDay` is the same with one day. In a narrow place three days are in sight, and one on a phone. The others are a swipe away.",
      code: `<EventCalendar events={events} views={["week", "day"]}>
  <EventCalendarHeader>
    <EventCalendarTitle />
    <EventCalendarNav />
    <EventCalendarViews />
  </EventCalendarHeader>
  <EventCalendarContent view="week">
    <EventCalendarWeek days="work" />
  </EventCalendarContent>
  <EventCalendarContent view="day">
    <EventCalendarDay />
  </EventCalendarContent>
</EventCalendar>`,
    },
    {
      id: "places",
      title: "Where events stand",
      text: "Events at the same time share the width of their day. Under the pointer or with the focus, one comes to the front in the full width. An event that goes over midnight has a piece on both days, square where it goes on, and each piece moves the whole. One that takes whole days, or lasts a day and longer, is in the row above the hours.",
    },
    {
      id: "hours",
      title: "Events outside the hours",
      text: "With `startHour` and `endHour` nothing gets lost. An event outside them has a strip above or below the hours of its day. When there are more, the strip says how many, and a press shows their hours.",
    },
    {
      id: "change",
      title: "Moving and drawing",
      text: "Give the calendar `onEventChange`, and events can be moved and stretched. With `onEventCreate`, a press on a free slot makes an event, and so does dragging over some hours. An event that is dragged into the row above becomes one of whole days. Down among the hours it lasts an hour.",
    },
    {
      id: "zones",
      title: "Time zones",
      text: "The hours are those of the calendar's `timeZone`. When that isn't the reader's own, its offset stands above them. `secondTimeZone` adds other hours, and +1 marks those of the day after. If the clocks of one zone change within the days, the second hours are right for the first day only, and a note says so.",
    },
  ],
  props: [{ component: "EventCalendarWeek", rows: week }],
  variants: {
    axes: {
      days: ["one", "three", "work", "seven"],
      hourHeight: ["compact", "default", "roomy"],
      zones: ["one", "two"],
      state: ["default", "loading"],
    },
    except: [
      {
        when: { zones: ["two"], days: ["three", "work"] },
        why: "The hours of two zones stand beside three days as they do beside one and seven.",
      },
      {
        when: { state: ["loading"], hourHeight: ["compact", "roomy"] },
        why: "The line that runs while events load is above the view and doesn't know its hours.",
      },
      {
        when: { state: ["loading"], zones: ["two"] },
        why: "Nor does it know whose hours they are.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "Goes to the heads of the days, when they can be opened, and then into the grid.",
    },
    { keys: "Arrow keys", action: "Go from slot to slot, and up into the row of whole days." },
    {
      keys: "Enter",
      action:
        "Begins a new event in a free slot. In a slot with several events it goes to the first of them, and on an event it presses it.",
    },
    { keys: "Space", action: "Picks an event up." },
    {
      keys: "Arrow keys, with an event picked up",
      action: "Move it, and with Shift its end. Enter puts it down.",
    },
    { keys: "Escape", action: "Puts it back where it was." },
  ],
  accessibility:
    "The view is one grid with a stop for Tab, named by its days. A slot is named by its day and its time, and an event is in the slot in which it begins. The name of an event has its whole time, also on a piece of it. What is dragged is announced with its new time. Backgrounds are said with the head of their day. When the hours aren't in the reader's zone, or in two, the name of the grid says in which. The second hours are hidden from screen readers.",
  motion:
    "An event that others cover grows to the full width after a moment. With reduced motion it does so in one step.",
  size: {
    limit: 6700,
    why: "It joins the frame, the grid and the dragging, cuts events at midnight and at the hours, and has the second zone and the strips for what is outside the hours.",
  },
  variables: [
    {
      name: "--glowyx-event-calendar-week-height",
      default: "min(40rem, 85dvh)",
      description: "The most height before the hours scroll.",
    },
  ],
} as const satisfies Item;
