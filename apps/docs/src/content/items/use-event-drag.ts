import type {
  EventChange,
  EventDragItem,
  EventDragLabels,
  EventSlot,
  UseEventDragOptions,
  UseEventDragReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseEventDragOptions> = {
  events: {
    type: "readonly CalendarEvent[]",
    description:
      "Needed. The events: { id, title, start, end, resourceId?, tone?, readOnly?, data? }. start and end are both days, or both times. The hook changes none of them.",
  },
  gridRef: {
    type: "RefObject<HTMLElement | null>",
    description: "Needed. The element with all slots in it.",
  },
  onCommit: {
    type: "(event: CalendarEvent, change: EventChange, details) => unknown",
    description:
      "An event was moved or stretched: change your data here. Return a promise, and the event stays in its new place while it is open and goes back when it fails. Without onCommit nothing can be moved. details has reason, the event that ended it, and revert().",
  },
  onCreate: {
    type: "(change: EventChange, details) => unknown",
    description:
      "Somebody drew a new event in an empty place. It may return a promise too. Without it nobody can draw.",
  },
  onPlace: {
    type: "(item: EventDragItem, change: EventChange, details) => unknown",
    description: "Something from outside, with getSourceProps, was put into the grid.",
  },
  canDrop: {
    type: "(event: CalendarEvent, details: { reason, slot, from, events }) => boolean | string",
    description:
      "Asked with the event as it would be, at each new place, and once more when it is let go or the others change. false refuses the place, and so does a text, which is read to people as the reason. events are yours with those that are being saved in their new place.",
  },
  canMove: {
    type: "(event: CalendarEvent) => boolean",
    description:
      "Which events can be moved and stretched. Without it, all that aren't readOnly. One that is readOnly never can.",
  },
  snapMinutes: {
    type: "number",
    default: "15",
    description: "Starts and ends are put on multiples of so many minutes.",
  },
  resourceLabel: {
    type: "(resourceId: string) => string | undefined",
    description: "What people call a room or a person, for screen readers.",
  },
  timeZone: {
    type: "string",
    description:
      "The zone in which the grid shows its hours. Without it, the reader's own, or what a DateSettingsProvider says.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the days and times that are announced.",
  },
  hourCycle: {
    type: "12 | 24",
    description: "How times are announced. Without it, as the language has it.",
  },
  labels: {
    type: "Partial<EventDragLabels>",
    description: "Your own words. Those you leave out are English.",
  },
};

const slot: PropDocs<EventSlot> = {
  date: { type: "PlainDate", description: 'The day, such as "2026-12-24".' },
  startMinute: {
    type: "number",
    description:
      "The minute since midnight at which it begins. Without this and endMinute it is a whole day.",
  },
  endMinute: {
    type: "number",
    description: "The minute at which it ends, 1440 for the midnight after it.",
  },
  allDay: {
    type: "boolean",
    default: "false",
    description:
      "An event that comes here from the hours loses its times. In a day without this, as in a month, it keeps them.",
  },
  resourceId: {
    type: "string",
    description: "The person, room or machine whose place this is.",
  },
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description:
      "Which way its minutes run. A row of hours takes whole days as well, and an event goes over midnight into the next slot.",
  },
  offset: {
    type: "number",
    description:
      "How many minutes its clock is ahead of UTC, for slots in which each hour is as long as it really lasts. A day on which the clocks change is then two slots, and each of two equal hours is a place of its own.",
  },
};

const change: PropDocs<EventChange> = {
  start: { type: "string", description: "When it is to begin, in the form its own start has." },
  end: { type: "string", description: "When it is to end, in the same form." },
  resourceId: { type: "string", description: "Whose it is to be, where slots have resources." },
};

const item: PropDocs<EventDragItem> = {
  id: { type: "string", description: "Its own among the items and the events." },
  title: { type: "string", description: "What it is called in the grid." },
  duration: {
    type: "number | { days: number }",
    default: "60",
    description: "Minutes, or whole days.",
  },
  resourceId: { type: "string", description: "Whose it is, in slots without a resource." },
  tone: { type: "Tone", description: "The tone of the event that is drawn while it is dragged." },
  data: { type: "Data", description: "Whatever else you know about it." },
};

const labels: PropDocs<EventDragLabels> = {
  newEvent: {
    type: "string",
    default: '"New event"',
    description: "The title of an event while it is being drawn.",
  },
  allDay: { type: "string", default: '"all day"', description: "In the time of such an event." },
  hint: {
    type: "string",
    default: '"Press Space to move it."',
    description: "Describes each event that can be moved.",
  },
  pickedUp: {
    type: "(title: string) => string",
    description: "Said when Space takes hold of an event. It names the keys.",
  },
  at: {
    type: "(when: string, resource: string | undefined) => string",
    default: '"Friday 25 December, 10:15 to 11:15, Room 2"',
    description: "Said after each step.",
  },
  limit: {
    type: "string",
    default: '"Can\'t go further"',
    description: "Said where a step goes no further.",
  },
  refused: {
    type: "(when: string, why: string | undefined) => string",
    default: '"The studio is taken: Friday 25 December, 10:15 to 11:15"',
    description: "Said where it can't be put down.",
  },
  dropped: {
    type: "(title: string, when: string, reason) => string",
    default: '"Team lunch, moved to Friday 25 December, 10:15 to 11:15"',
    description: "Said when it was put down.",
  },
  canceled: {
    type: "(title: string) => string",
    default: '"Team lunch, put back"',
    description: "Said when it was called off.",
  },
  failed: {
    type: "(title: string) => string",
    default: '"Team lunch couldn\'t be saved and was put back"',
    description: "Said when the promise fails, or revert() is called.",
  },
};

const returned: PropDocs<UseEventDragReturn> = {
  events: {
    type: "readonly CalendarEvent[]",
    description:
      "The events to draw: yours, with those that are on their way already in their new place, and a new one while it is drawn.",
  },
  getEventProps: {
    type: "(event: CalendarEvent) => EventDragEventProps",
    description:
      "For the element of an event, which should be a button. It also gets data-dragging, data-refused where it can't be put down, and data-pending while a promise is open.",
  },
  getHandleProps: {
    type: '(event: CalendarEvent, edge: "start" | "end") => { onPointerDown, … }',
    description:
      "For an edge of an event, inside its element. It is hidden on an event that can't be stretched.",
  },
  getSlotProps: {
    type: "(slot: EventSlot) => { data-event-slot, … }",
    description:
      "For the element of a day, or of some hours. The events may stand in it or over it.",
  },
  getSourceProps: {
    type: "(item: EventDragItem) => { onPointerDown, onKeyDown, … }",
    description: "For a button outside the grid that can be dragged into it.",
  },
  startCreate: {
    type: "(slot: EventSlot, minute?: number) => void",
    description:
      "Draws a new event from the keyboard. The arrow keys move it, with Shift they stretch it, and Enter hands it to onCreate.",
  },
  preview: {
    type: "{ event, from, reason, allowed, pending } | null",
    description: "What is on its way under a pointer or the keys.",
  },
  status: {
    type: '"idle" | "dragging" | "pending"',
    description: "pending while a promise is open and nothing else is on its way.",
  },
  region: {
    type: "ReactNode",
    description: "Can't be seen: it tells screen readers what happens. Render it once, always.",
  },
};

export default {
  kind: "hook",
  id: "use-event-drag",
  title: "useEventDrag",
  description: "Moves, stretches and draws events by pointer, touch and keyboard, with a preview.",
  category: "hooks",
  keywords: [
    "calendar drag and drop",
    "scheduler",
    "resize event",
    "move event",
    "time grid",
    "booking",
    "planner",
    "timeline",
  ],
  imports: ["useEventDrag", "eventsOnDay"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `const days = ["2026-12-21", "2026-12-22", "2026-12-23"];

export function Plan() {
  const [events, setEvents] = useState([
    { id: "1", title: "Print the cards", start: "2026-12-21", end: "2026-12-21" },
  ]);
  const gridRef = useRef<HTMLOListElement>(null);
  const drag = useEventDrag({
    events,
    gridRef,
    onCommit: (event, change) =>
      setEvents((all) => all.map((own) => (own.id === event.id ? { ...own, ...change } : own))),
  });

  return (
    <>
      <ol ref={gridRef}>
        {days.map((date) => (
          <li key={date} {...drag.getSlotProps({ date })}>
            {date}
            {eventsOnDay(drag.events, date, "Europe/London").map((event) => (
              <button key={event.id} type="button" {...drag.getEventProps(event)}>
                {event.title}
              </button>
            ))}
          </li>
        ))}
      </ol>
      {drag.region}
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-event-drag-day", "use-event-drag-draw", "use-event-drag-list"],
  exampleTitles: {
    "use-event-drag-day": "The hours of a day",
    "use-event-drag-draw": "Drawing new events, with a server",
    "use-event-drag-list": "From a list into the days",
  },
  notes: [
    {
      id: "slots",
      title: "You draw, the slots say where",
      text: "The hook draws nothing and knows no layout. Each element with `getSlotProps` says which day and hours it stands for, and an event goes where the pointer is among them. A column of 24 hours can be one slot or many small ones. Draw the `events` that the hook returns, and an event is already in its new place while it is dragged: no copy flies over the page.",
    },
    {
      id: "times",
      title: "Lengths and clocks",
      text: "An event keeps its real length: moved over the hour that is skipped when clocks go forward, one hour stays one hour. A `start` with a zone, such as `2026-12-24T14:00:00Z`, comes back with one, a time without a zone comes back without, and a day stays a day. One that is drawn or brought in among the hours has times with a zone. An all-day event that is put among the hours lasts one hour. An event is never stretched to less than one snap. When clocks go back, one hour comes twice: only an event with a zone can be put into the second one, and only where the slots have an `offset`.",
    },
    {
      id: "refuse",
      title: "Places that are taken",
      text: "`canDrop` gets the event as it would be. Return the reason as a text, such as `The studio is taken`, and it is read aloud. The event is still drawn there with `data-refused`, so that people see why, and letting go puts it back. Look for others in the `events` that `canDrop` is given, and not in your own state: an event that is still being saved is there in its old place and in its new one, since nobody knows yet which it will be. If the others change while an event is held, the place is asked for again.",
    },
    {
      id: "server",
      title: "When a server decides",
      text: "Return the promise from `onCommit` and change your data when it is through. Until then the event has `data-pending` in its new place and can't be moved again. If the promise fails, the event goes back, that is announced, and the error goes on as an unhandled rejection, for your error log. To show a message as well, catch it, call `details.revert()` and return.",
    },
    {
      id: "scroll",
      title: "Styles and scrolling",
      text: "The hook sets no transition. For an event that glides from place to place, put one on `top` and `height`, and take it away with `motion-reduce:`. Near an edge the box around the grid scrolls, and once it can't go further, the page. The click after a drag is swallowed, so a press can still open an event.",
    },
    {
      id: "new",
      title: "A new event from the keyboard",
      text: "Drawing in an empty place needs a pointer. Give people a button too, and call `startCreate` with a slot and a minute: the new event is then moved and stretched with the arrow keys.",
    },
  ],
  signature: "useEventDrag(options: UseEventDragOptions): UseEventDragReturn",
  parameters: {
    "options.events": options.events,
    "options.gridRef": options.gridRef,
    "options.onCommit": options.onCommit,
    "options.onCreate": options.onCreate,
    "options.onPlace": options.onPlace,
    "change.start": change.start,
    "change.end": change.end,
    "change.resourceId": change.resourceId,
    "options.canDrop": options.canDrop,
    "options.canMove": options.canMove,
    "options.snapMinutes": options.snapMinutes,
    "options.resourceLabel": options.resourceLabel,
    "options.timeZone": options.timeZone,
    "options.locale": options.locale,
    "options.hourCycle": options.hourCycle,
    "options.labels": options.labels,
    "slot.date": slot.date,
    "slot.startMinute": slot.startMinute,
    "slot.endMinute": slot.endMinute,
    "slot.allDay": slot.allDay,
    "slot.resourceId": slot.resourceId,
    "slot.orientation": slot.orientation,
    "slot.offset": slot.offset,
    "item.id": item.id,
    "item.title": item.title,
    "item.duration": item.duration,
    "item.resourceId": item.resourceId,
    "item.tone": item.tone,
    "item.data": item.data,
    "labels.newEvent": labels.newEvent,
    "labels.allDay": labels.allDay,
    "labels.hint": labels.hint,
    "labels.pickedUp": labels.pickedUp,
    "labels.at": labels.at,
    "labels.limit": labels.limit,
    "labels.refused": labels.refused,
    "labels.dropped": labels.dropped,
    "labels.canceled": labels.canceled,
    "labels.failed": labels.failed,
  },
  returns: {
    type: "UseEventDragReturn",
    description: "The events to draw, props for your own elements, and what is on its way.",
    rows: returned,
  },
  accessibility:
    "Everything but drawing works from the keyboard as with a pointer, and drawing through startCreate. Space on an event picks it up, the arrow keys move it by a snap or a day, with Shift they move its end, Enter or Space puts it down, and Escape or Tab puts it back. Left and right follow the reading direction. The focus goes with the event from column to column. Each step is announced with the day and the times, such as “Friday 25 December, 10:15 to 11:15”, and a step that isn't possible says so. A finger has to rest on an event for a moment before it drags, so that it can still scroll. Handles are for pointers only and hidden from screen readers. Draw events as buttons, at least 24 px high, and render region once.",
  motion:
    "None of its own: an event is in its new place at once, and glides there only if you give it a transition. Near an edge the box around it scrolls while the pointer is held there, with reduced motion too.",
  size: {
    limit: 6200,
    why: "Moving, stretching, drawing and bringing in share one run, for a pointer, a finger and the keys: with scrolling at the edges, the focus that follows, promises that fail, and all that is announced.",
  },
} as const satisfies Item;
