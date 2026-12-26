import type {
  CountdownLabels,
  CountdownOwnProps,
  CountdownTime,
  CountdownUnitOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const own: PropDocs<CountdownOwnProps> = {
  to: {
    type: "string | number | Date | null",
    description:
      "The moment it runs to: an ISO text with its zone, milliseconds since 1970 or a Date. null while you don't know it: the units then have dashes. A date alone throws, as it is another moment in each zone. Required.",
  },
  from: {
    type: "string | number | Date",
    description: "The moment it began. It says how full the first ring is.",
  },
  onEnd: {
    type: "(details: { overBy: number }) => void",
    description:
      "Runs once when it is over, with the seconds since then: a sleeping computer or a hidden tab is late. Not when it was over from the start.",
  },
  units: {
    type: 'readonly ("day" | "hour" | "minute" | "second")[]',
    default: "all four",
    description:
      "The units to show. The largest holds what those left out would have had: 52 hours, without days.",
  },
  variant: {
    type: '"text" | "tiles" | "flip" | "ring"',
    default: '"text"',
    description:
      "Text for a sentence, a tile for each unit, tiles whose halves turn over, or a ring round each number that empties.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the numbers and of their tiles.",
  },
  showLeadingZeros: {
    type: "boolean",
    default: "true",
    description:
      "Keeps the days, and then the hours, when they have come to 0. The last two units always stay.",
  },
  announceAt: {
    type: "readonly number[]",
    default: "[10, 1, 0]",
    description: "At how many minutes before the end screen readers are told. 0 is the end.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server, for its HTML. Without it the units have dashes until the page is hydrated.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of numbers and units. Without it, the reader's own.",
  },
  labels: {
    type: "Partial<CountdownLabels>",
    description: "Your own words for the units and for what screen readers hear.",
  },
  children: {
    type: "ReactNode | ((time: CountdownTime) => ReactNode)",
    description:
      "Stands after the units, such as a CountdownEnd. A function draws all of it from the numbers.",
  },
};

const labels: PropDocs<CountdownLabels> = {
  unit: {
    type: "(unit, count: number) => string",
    default: "the language's own",
    description: 'The name below a number: "days".',
  },
  left: {
    type: "(time: string) => string",
    default: '"… left"',
    description: 'What screen readers hear: "2 days 4 hours left".',
  },
  under: {
    type: "(unit) => string",
    default: '"under a minute"',
    description: "In place of a number when less than one of the smallest unit is left.",
  },
  ended: { type: "string", default: '"Time is up"', description: "Said at the end." },
};

const time: PropDocs<CountdownTime> = {
  days: {
    type: "number | null",
    description:
      "Whole days of 24 hours. null, as the others, while the time isn't known: on a server without now, and without to.",
  },
  hours: { type: "number | null", description: "Beyond 23 when days aren't among the units." },
  minutes: { type: "number | null", description: "Whole minutes." },
  seconds: { type: "number | null", description: "0 when seconds aren't among the units." },
  total: {
    type: "number | null",
    description:
      "All of it in seconds, rounded up to the smallest unit, so that it is 0 only at the end.",
  },
  ended: { type: "boolean", description: "Whether it is over." },
};

const unit: PropDocs<CountdownUnitOwnProps> = {
  unit: {
    type: '"day" | "hour" | "minute" | "second"',
    description: "Which one. It has to be among the units of the Countdown. Required.",
  },
};

export default {
  kind: "component",
  id: "countdown",
  title: "Countdown",
  description: "The time left until a moment in days, hours, minutes and seconds.",
  category: "dates",
  keywords: ["time left", "launch", "deadline", "flip clock", "sale ends", "days until", "event"],
  imports: ["Countdown"],
  usage: '<Countdown to="2030-01-01T00:00:00Z" variant="tiles" aria-label="Until 2030" />',
  examples: [
    "countdown-new-year",
    "countdown-offer",
    "countdown-flip",
    "countdown-ring",
    "countdown-end",
    "countdown-own",
  ],
  exampleTitles: {
    "countdown-new-year": "Tiles",
    "countdown-offer": "In a sentence",
    "countdown-ring": "Rings, from start to end",
    "countdown-end": "What happens at the end",
    "countdown-own": "Drawn by your own function",
  },
  notes: [
    {
      id: "moment",
      title: "A moment, not a date",
      text: 'A sale ends for everybody at once, so `to` is a moment with its zone. A date alone, such as "2026-12-31", throws: half the world would see the end at another time than you mean. For midnight where the reader is, make the moment in the browser with `toInstant`.',
      code: 'const to = toInstant("2027-01-01T00:00", localTimeZone());',
    },
    {
      id: "exact",
      title: "It can't fall behind",
      text: "It never takes one off a number: it reads the clock on each full second of the target, so it is right again as soon as a sleeping computer or a hidden tab wakes up. A hidden tab has no timer, so `onEnd` comes when somebody looks again, and `overBy` says how late that is. The clock is the reader's: what must not be bought after the end, your server has to refuse.",
    },
    {
      id: "days",
      title: "Days are 24 hours",
      text: "Where the clocks change in between, the calendar's days have 23 or 25 hours, and a time counted in them would differ by one hour.",
    },
    {
      id: "server",
      title: "On a server",
      text: "A server can't know when the page will be read, so it draws dashes in tiles of the full size, and as a rule nothing moves when the numbers come. Days with three digits make their tile wider then, a sentence may need another place, and units that `showLeadingZeros={false}` leaves out go away. If each request is rendered anew, pass its time as `now` and the numbers are in the HTML.",
      code: '<Countdown to={sale.endsAt} now={requestTime} variant="tiles" />',
    },
    {
      id: "timer",
      title: "A length of time instead",
      text: "For 25 minutes that somebody starts and pauses, take Timer.",
    },
  ],
  props: [
    { component: "Countdown", rows: own },
    { component: "CountdownLabels", rows: labels },
    { component: "CountdownTime", rows: time },
    { component: "CountdownUnit", rows: unit },
    {
      component: "CountdownEnd",
      rows: {
        children: {
          type: "ReactNode",
          description: "Takes the place of the units when the time is over.",
        },
        render: {
          type: "ReactElement | function",
          description: "Another element. By itself it is a div, and a span in text.",
        },
      },
    },
  ],
  variants: {
    axes: {
      variant: ["text", "tiles", "flip", "ring"],
      size: ["sm", "md", "lg"],
      units: ["days-to-seconds", "hours-to-seconds", "minutes"],
      state: ["running", "ended", "waiting"],
    },
    except: [
      {
        when: { size: ["sm", "lg"], state: ["ended", "waiting"] },
        why: "The zeros and the dashes stand in the same places in every size.",
      },
      {
        when: { variant: ["ring"], units: ["minutes"] },
        why: "One ring alone says nothing that its number doesn't.",
      },
    ],
  },
  accessibility:
    "It has the role timer, which isn't read out as it changes; say what it runs to with an aria-label. Screen readers get the time in whole minutes when they come to it, and are told politely when ten minutes and one minute are left, and at the end. announceAt changes that. What a function draws is read as you write it.",
  motion:
    "A new number slides in from 8 px below, the upper half of a flip tile falls in 400 ms, and rings shorten in 300 ms, all in CSS. With reduced motion the numbers change in place. It renders once a second, or once a minute without seconds, and all countdowns on a page share one timer.",
  exceptions: [
    {
      check: "reduced-motion",
      example: "variants",
      why: "The rings go on once a second, as the numbers in them do: in steps, without sliding.",
    },
  ],
  size: {
    limit: 5500,
    why: "Four ways to draw a number that share one clock: a line of text, tiles, tiles that turn and rings.",
  },
  variables: [
    {
      name: "--glowyx-countdown-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of a tile.",
      part: ["countdown-tile", "countdown-half"],
    },
    {
      name: "--glowyx-countdown-width",
      default: "4.5rem",
      description:
        "How wide a tile or a ring is. The number in it gets smaller where it would not fit.",
      part: "countdown-unit",
    },
    {
      name: "--glowyx-countdown-fill",
      type: "color",
      default: "var(--primary)",
      description: "What is left of a ring.",
      part: "countdown-ring-rest",
    },
  ],
} as const satisfies Item;
