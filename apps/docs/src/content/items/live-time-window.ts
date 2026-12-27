import type { LiveTimeWindowOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<LiveTimeWindowOwnProps> = {
  value: {
    type: "{ last: number } | { from: number; to: number }",
    description:
      "The stretch shown, when you control it: the last so many seconds, or two moments in milliseconds.",
  },
  defaultValue: {
    type: "TimeWindow",
    default: "{ last: 900 }",
    description: "The stretch at first.",
  },
  onValueChange: {
    type: '(value: TimeWindow, details: { reason: "choose" | "step" | "zoom" | "type" | "now" | "hold" }) => void',
    description: "Runs with the new stretch and what was done.",
  },
  choices: {
    type: "number[]",
    default: "[300, 900, 3600, 10800, 86400]",
    description: "The lengths of the list, in seconds.",
  },
  min: { type: "number", default: "60", description: "The shortest stretch, in seconds." },
  max: { type: "number", description: "The longest stretch, in seconds." },
  earliest: { type: "number | Date", description: "A held window begins no earlier than this." },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "32, 40 or 44px high." },
  variant: {
    type: '"outline" | "ghost"',
    default: '"outline"',
    description: "How much the buttons stand out.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the times and of typed lengths.",
  },
  timeZone: {
    type: "string",
    description: "The zone of the times and of what is typed. Default: the visitor's.",
  },
  now: {
    type: "string | number | Date",
    description: "The time on the server, for its HTML. After that the reader's own clock counts.",
  },
  labels: {
    type: "Partial<LiveTimeWindowLabels>",
    description: "Its words, and the words it reads in the field, for another language.",
  },
};

export default {
  kind: "component",
  id: "live-time-window",
  title: "Live Time Window",
  description: "Sets the stretch of time a live page shows: moving on, held, typed or enlarged.",
  category: "dates",
  keywords: [
    "time range picker",
    "relative time range",
    "last 15 minutes",
    "monitoring",
    "live chart",
    "zoom time",
  ],
  imports: ["LiveTimeWindow"],
  usage: "<LiveTimeWindow defaultValue={{ last: 3600 }} />",
  examples: ["live-time-window-basic", "live-time-window-typed", "live-time-window-held"],
  exampleTitles: {
    "live-time-window-typed": "Lengths of your own",
    "live-time-window-held": "Held still",
  },
  notes: [
    {
      id: "both-ends",
      title: "Both ends for your chart",
      text: "`useTimeWindow(value)` gives `from`, `to` and `live`, and moves a live window on every second, or every `step` milliseconds. It is the same object while nothing moved, so a chart isn't drawn for nothing. Before the page is hydrated, without `now`, a live window ends at 0.",
    },
    {
      id: "clocks",
      title: "Whose clock counts",
      text: "A live window ends at the time the reader's own clock shows, which may be minutes off. To load the newest figures send `last` to your server and let it count back from its own time. Both ends are written in `timeZone`, with its name in the popover, and also on the button when the clocks change between them.",
    },
    {
      id: "typing",
      title: "What can be typed",
      text: "A length, such as `last 90 min` or `2h`, and two times of day, such as `14:00 to 14:30`, read in `timeZone`. Times that would lie ahead are yesterday's, and an end before the start is on the next day. Times before `earliest` can't be shown. For another language pass `lastWords`, `toWords` and `fromWords` in `labels`.",
    },
  ],
  props: [
    {
      component: "LiveTimeWindow",
      rows: { ...ownProps, render: renderRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      variant: ["outline", "ghost"],
      size: ["sm", "md", "lg"],
      state: ["live", "held", "disabled"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "To Back, the stretch and On." },
    { keys: "Enter or Space", action: "Steps, or opens the lengths and the field." },
    {
      keys: "Alt + Left / Right",
      action: "Back and on, except in the field. The two change places from right to left.",
    },
    { keys: "Enter in the field", action: "Shows what was typed." },
    { keys: "Escape", action: "Closes the popover." },
  ],
  accessibility:
    "A group named Time shown with Back, the stretch as a button and On, which can't be used while it is live. Live is a word beside the dot. The popover holds the lengths, a button that holds the window still, a named field and both ends. What a step, a zoom, Hold still or Now shows is said, and what can't be read is an alert. A live window that moves on is never said.",
  motion: "Nothing moves by itself: a live window changes its ends, not its looks.",
} as const satisfies Item;
