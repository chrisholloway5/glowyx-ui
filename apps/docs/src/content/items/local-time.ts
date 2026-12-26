import type { LocalTimeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<LocalTimeOwnProps> = {
  value: {
    type: "string | number | Date | null",
    description:
      "A moment, as an ISO text with its zone, milliseconds or a Date. A day, a time or a date-time without a zone is written as it is and never moved.",
  },
  start: {
    type: "string | number | Date | null",
    description: "The beginning of a span, in place of value.",
  },
  end: {
    type: "string | number | Date | null",
    description: "The end of a span. Without it the span is open.",
  },
  dateStyle: {
    type: '"full" | "long" | "medium" | "short" | "none"',
    default: '"medium"',
    description: "How the date is written. none is the time alone, and the default with live.",
  },
  timeStyle: {
    type: '"short" | "medium" | "none"',
    default: '"short"',
    description: "medium has the seconds, none leaves the time out.",
  },
  parts: {
    type: "DateParts",
    description:
      'The parts one by one, in place of the two styles, such as { weekday: "short", hour: "numeric" }.',
  },
  timeZone: {
    type: "string",
    description:
      "Writes the time in this zone, such as Europe/Berlin. Default: the reader's, or that of a DateSettingsProvider.",
  },
  showZone: {
    type: '"auto" | "always" | "never"',
    default: '"auto"',
    description: "Names the zone. auto does so when it isn't the reader's.",
  },
  zones: {
    type: "readonly (string | { timeZone: string; label: string })[]",
    description:
      "The same moment in other zones too. Without a label a zone is called by the city in its id.",
  },
  zonesIn: {
    type: '"tooltip" | "list"',
    default: '"tooltip"',
    description:
      "Where those stand: behind the time on hover and focus, which makes it a tab stop, or as a list with it.",
  },
  live: {
    type: "boolean",
    default: "false",
    description: "Shows the present time, and goes on. With a timeZone the city stands behind it.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Smaller than the text around, like it, or larger, for a clock.",
  },
  serverZone: {
    type: "string",
    default: '"UTC"',
    description: "The zone a server writes in, always with its name.",
  },
  fallback: {
    type: "ReactNode",
    default: '"Not set"',
    description: "What stands there without a value, or with one that is no time.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language. Default: that of DateSettingsProvider, else the visitor's once the page is hydrated, and en-US until then.",
  },
  hourCycle: { type: "12 | 24", description: "12 for AM and PM. Default: the locale's." },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server, for live. Without it a clock keeps its place empty until the page is hydrated.",
  },
  labels: {
    type: "Partial<LocalTimeLabels>",
    description:
      'Your own words: local ("Your time"), dayOffset(days) ("next day") and city(timeZone, city).',
  },
};

export default {
  kind: "component",
  id: "local-time",
  title: "Local Time",
  description: "A moment shown as date and time in the reader's own zone, or in several at once.",
  category: "dates",
  keywords: ["time zone", "timezone", "world clock", "date format", "event time", "webinar", "utc"],
  imports: ["LocalTime"],
  usage:
    'export function WebinarStart() {\n  return (\n    <p>\n      Starts <LocalTime value="2026-12-24T14:00:00Z" />\n    </p>\n  );\n}',
  examples: [
    "local-time-basic",
    "local-time-span",
    "local-time-cities",
    "local-time-tooltip",
    "local-time-clock",
    "local-time-server",
  ],
  exampleTitles: {
    "local-time-basic": "When a webinar starts",
    "local-time-span": "From when to when",
    "local-time-cities": "The same moment in three offices",
    "local-time-tooltip": "Other zones behind the time",
    "local-time-clock": "The time in a city now",
    "local-time-server": "What stands in the markup",
  },
  notes: [
    {
      id: "server",
      title: "On a server",
      text: "A server doesn't know where its reader is. So its HTML has the time in `serverZone` with the name of that zone, which is true for everybody, and it changes once to the reader's own when the page is hydrated. If you know the visitor's zone, from their settings for example, pass it to a DateSettingsProvider and nothing changes at all.",
      code: "<DateSettingsProvider timeZone={visitor.timeZone} locale={visitor.locale}>\n  <LocalTime value={event.startsAt} />\n</DateSettingsProvider>",
    },
    {
      id: "values",
      title: "Moments, days and times",
      text: "Only a moment is moved to another zone: an ISO text that ends in Z or an offset, milliseconds or a Date. A birthday (`2026-12-24`), an opening hour (`14:30`) and a time on the wall (`2026-12-24T14:30`) are the same everywhere, so they are written as they are.",
      code: '<LocalTime value="2026-12-24T14:00:00Z" />\n<LocalTime value="2026-12-24" />\n<LocalTime value="14:30" />',
    },
    {
      id: "spans",
      title: "Spans",
      text: "Pass `start` and `end`. What both share is said once. When the span goes over midnight where the reader is, both days stand there, even if it stays within one day for you. Two times without a day stay in their order, so `22:00` to `06:00` goes over midnight. The machine's date of the element is the start.",
    },
    {
      id: "cities",
      title: "Cities",
      text: "Zones are called by the city in their id, which is in English and may not be yours: Asia/Kolkata is also the time of Delhi. Pass `{ timeZone, label }` to say what the place is to your readers. The reader's own zone stands first in a list, unless it is one of `zones`.",
    },
  ],
  props: [
    {
      component: "LocalTime",
      rows,
      inherits: { ...renderNote("span"), text: "Also takes any time attribute. More on render in" },
    },
  ],
  variants: {
    axes: {
      zones: ["none", "tooltip", "list"],
      live: ["off", "on"],
      showZone: ["auto", "always"],
      size: ["sm", "md", "lg"],
    },
    except: [
      {
        when: { zones: ["list"], showZone: ["always"] },
        why: "Each row of a list has the name of its place, and no zone behind the time.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "With `zones` in a tooltip, moves to the time and shows them." },
    { keys: "Escape", action: "Hides the tooltip." },
  ],
  accessibility:
    "A `time` element with the machine's date in `dateTime`. It changes without a word, also with `live`: a clock that speaks would never stop. With `zonesIn=\"list\"` it is a list whose rows are read in full, such as “Tokyo, Friday 25 December 2026 at 04:00”. In a tooltip the same is the description of the time. A finger can't hover, so where people need the other zones, use the list.",
  motion:
    "The tooltip fades in. With reduced motion it appears at once. A clock changes its text once a minute, or once a second with seconds, and rests in a hidden tab.",
  size: {
    limit: 3350,
    why: "Spans, clocks, a list and a tooltip of zones are one element that writes the same moment, and most apps need two of them. 65 bytes keep it on one line in Firefox.",
  },
} as const satisfies Item;
