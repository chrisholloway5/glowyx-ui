import type { EventDragItem, EventTrayOwnProps, EventTrayUnplaceDetails } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const tray: PropDocs<EventTrayOwnProps> = {
  items: {
    type: "readonly EventDragItem[]",
    required: true,
    description:
      "What has no time yet. Yours to keep: take one out in the onEventPlace of the EventCalendar.",
  },
  label: { type: "string", default: '"To plan"', description: "Names the list." },
  side: {
    type: '"column" | "strip"',
    default: '"column"',
    description:
      "A column stands at the start of the calendar, or above it where the calendar is narrow. A strip runs below it.",
  },
  density: {
    type: '"comfortable" | "compact"',
    default: '"comfortable"',
    description: "How much room an item takes. In a small calendar the default is “compact”.",
  },
  collapsible: {
    type: "boolean",
    default: "false",
    description: "Lets people fold the list. Its name and the number of items stay.",
  },
  open: {
    type: "boolean",
    description: "Whether the list is unfolded, when you hold that yourself.",
  },
  defaultOpen: {
    type: "boolean",
    default: "true",
    description: "Whether the list is unfolded at first.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Runs when the list is folded or unfolded.",
  },
  onItemPress: {
    type: "(item, { element, event }) => void",
    description:
      "Runs when an item is pressed, to show what it is about. Without this a press asks for a day and a time.",
  },
  onEventUnplace: {
    type: "(event, { item, event }) => void | Promise<unknown>",
    description:
      "Somebody took an event out of the calendar: change your data here. Without this nobody can. An event that can't be moved can't be taken out either.",
  },
  renderItem: {
    type: "(item: EventDragItem) => ReactNode",
    description: "Draws the inside of an item, in place of its title and its length.",
  },
  snapMinutes: {
    type: "number",
    default: "15",
    description: "An item starts on a multiple of so many minutes. Give it what the view has.",
  },
  labels: {
    type: "Partial<EventTrayLabels>",
    description:
      "Your own words: empty, place, refused and hint are text, and count(count), plan(title), planned(title, when), failed(title) and taken(title) are functions.",
  },
  children: {
    type: "ReactNode",
    description: "What the list stands beside: the EventCalendarContent, or several of them.",
  },
};

const item: PropDocs<EventDragItem> = {
  id: {
    type: "string",
    required: true,
    description: "Its own among the items and the events. The event may keep it.",
  },
  title: { type: "string", required: true, description: "What it is called." },
  duration: {
    type: "number | { days: number }",
    default: "60",
    description: "How long it takes: minutes, or whole days.",
  },
  tone: {
    type: '"default" | "brand" | "info" | "success" | "warning" | "error"',
    default: '"brand"',
    description: "The colour of its bar, and of the event while it is on its way.",
  },
  resourceId: {
    type: "string",
    description: "The person or the room it is for, if that is known.",
  },
  data: { type: "Data", description: "Whatever else you know about it." },
};

const details: PropDocs<EventTrayUnplaceDetails> = {
  item: {
    type: "EventDragItem",
    required: true,
    description: "The event without its time, as long as it was: put it among your items.",
  },
  event: {
    type: "Event",
    required: true,
    description: "What ended it: a pointer that was let go, or a key.",
  },
};

export default {
  kind: "component",
  id: "event-tray",
  title: "Event Tray",
  description:
    "What has no time yet, beside a calendar, to drag onto its day or place by keyboard.",
  category: "dates",
  keywords: ["unscheduled", "backlog", "to plan", "drag", "tasks", "shifts", "planner", "dispatch"],
  imports: ["EventCalendar", "EventCalendarContent", "EventCalendarWeek", "EventTray"],
  usage:
    '<EventCalendar aria-label="Planner" events={[]} views={["week"]} onEventPlace={() => {}}>\n  <EventTray items={[{ id: "gate", title: "Paint the gate", duration: 90 }]}>\n    <EventCalendarContent>\n      <EventCalendarWeek />\n    </EventCalendarContent>\n  </EventTray>\n</EventCalendar>',
  clientUsage: true,
  examples: ["event-tray-tasks", "event-tray-back", "event-tray-strip", "event-tray-own-item"],
  exampleTitles: {
    "event-tray-tasks": "Tasks beside a week",
    "event-tray-back": "A month, and out of it again",
    "event-tray-strip": "A strip below, days that are closed, and a server that refuses",
    "event-tray-own-item": "Items drawn by you, beside a list of days",
  },
  notes: [
    {
      id: "data",
      title: "Who keeps what",
      text: "The items and the events are yours. When an item is put down, the EventCalendar calls `onEventPlace(item, { start, end })`: take the item out of `items` there and put an event among `events`. Return a promise if that takes time. Until it is through, the item stays in the list, dimmed, and the event stands in the calendar. If it fails, the event goes again and screen readers are told.",
    },
    {
      id: "ways",
      title: "Three ways to a time",
      text: "People drag an item, with a mouse or with a finger that rests on it for a quarter of a second. They press Space and move it with the arrow keys. Or they press the clock at its end, which asks for a day and a time and opens at the first gap from nine o'clock on that is long enough. Beside a Resource Scheduler it asks whose row it is for as well, and looks for the gap in that row. That last way works beside every view, also beside a list of days, which has nowhere to drag to.",
    },
    {
      id: "length",
      title: "As long as it is",
      text: "Among the hours an item has its true length from the first moment, so one sees whether it fits. `duration` counts minutes. One of whole days, `{ days: 2 }`, goes into the row above the hours or onto a day of a month, and nowhere else.",
    },
    {
      id: "back",
      title: "Back into the list",
      text: "With `onEventUnplace` an event can be dragged over the list, or sent there with Delete. You get it as an `item` as long as it was. The calendar's own rules hold: an event with `readOnly`, or one that `canEdit` refuses, stays where it is. Return a promise if that takes time: until it is through, the event stands dimmed in the calendar, and nobody can take it a second time. A list of days, the `EventCalendarAgenda`, only shows events, so nothing can be taken out of it.",
    },
  ],
  props: [
    {
      component: "EventTray",
      rows: tray,
      inherits: {
        text: "It stands inside an EventCalendar, whose canDrop, language and time zone hold here too. Also takes any div attribute. More on",
        label: "Event Calendar",
        href: "/docs/components/event-calendar/",
      },
    },
    { component: "EventDragItem", rows: item },
    { component: "EventTrayUnplaceDetails", rows: details },
  ],
  variants: {
    axes: {
      side: ["column", "strip"],
      density: ["comfortable", "compact"],
      state: ["default", "empty", "folded", "only to read"],
    },
  },
  accessibility:
    "A region with a heading that says how many items there are, and a list. Each item is a button. Space picks it up and takes the focus into the calendar, to today or the first day that is shown, the arrow keys move it, Enter puts it down, and Escape brings the focus back. The button behind each item does the same without a drag, as WCAG 2.5.7 asks. After an item has gone, the focus is on the next. What happens is said to screen readers, with the reason where a place is refused.",
  size: {
    limit: 5500,
    why: "It takes items into the calendar by pointer and by keys, takes events out again, asks for a day, a time and a row and finds the first gap there, and is a column, a strip, folded or compact.",
  },
  motion:
    "An item follows the pointer. Nothing else moves but the arrow of the fold, and that not with reduced motion.",
  variables: [
    {
      name: "--glowyx-event-tray-width",
      default: "15rem",
      description: "How wide the tray is where it stands beside the calendar.",
      part: "event-tray-list",
    },
    {
      name: "--glowyx-event-tray-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of an event that waits.",
      part: "event-tray-card",
    },
  ],
} as const satisfies Item;
