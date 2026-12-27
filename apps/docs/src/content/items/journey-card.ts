import type { JourneyCardLeg, JourneyCardOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const card: PropDocs<JourneyCardOwnProps> = {
  legs: {
    type: "readonly JourneyCardLeg[]",
    required: true,
    description: "What one goes by, one after the other. The card draws nothing without one.",
  },
  price: {
    type: "number | string | null",
    description: "What it costs, with a point in every language.",
  },
  currency: {
    type: "string",
    description: "An ISO 4217 code such as “EUR”. Default: the MoneyProvider's.",
  },
  priceNote: {
    type: "string",
    description: "What the price is for, such as “2nd class, 1 adult”.",
  },
  badges: { type: "readonly string[]", description: "What stands out, such as “Cheapest”." },
  showDate: {
    type: "boolean",
    default: "false",
    description: "Writes the day over the times.",
  },
  tightBelow: {
    type: "number",
    description:
      "A change with fewer minutes is marked. Default 10, and 60 before and after a flight.",
  },
  selected: {
    type: "boolean",
    default: "false",
    description: "Whether it is the chosen one.",
  },
  onSelectedChange: {
    type: "(selected: boolean) => void",
    description: "Adds a button that chooses it, and runs when that is pressed.",
  },
  soldOut: {
    type: "boolean",
    default: "false",
    description: "There is no seat left: it can be read, and not chosen.",
  },
  open: {
    type: "boolean",
    description: "Whether the legs show, when you hold that yourself.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the legs show at first.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Runs when the legs open or close.",
  },
  density: {
    type: '"comfortable" | "compact"',
    default: '"comfortable"',
    description: "Times of 24px, or of 18px with less room around them.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the heading, which only screen readers get.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the times and the price. Default: the providers', or the visitor's.",
  },
  hourCycle: {
    type: "12 | 24",
    description: "12 for AM and PM, or 24. Default: the locale's.",
  },
  labels: {
    type: "Partial<JourneyCardLabels>",
    description:
      "The words, for another language: tight, missed, cancelled, soldOut, details, choose, chosen and insteadOf are text, modes has one for each, and sentence, changes, days and change are functions.",
  },
  children: {
    type: "ReactNode",
    description: "What stands below the times, such as the fares.",
  },
};

const leg: PropDocs<JourneyCardLeg> = {
  mode: {
    type: '"train" | "tram" | "bus" | "plane" | "ferry" | "car" | "walk"',
    required: true,
    description: "What one goes by.",
  },
  from: { type: "string", required: true, description: "Where it starts." },
  to: { type: "string", required: true, description: "Where it ends." },
  leaves: {
    type: "string",
    required: true,
    description:
      'When it leaves by plan, with the offset of the place: "2026-12-24T14:30:00+01:00". One without a zone throws.',
  },
  arrives: {
    type: "string",
    required: true,
    description: "When it arrives by plan, with the offset of the place.",
  },
  fromZone: {
    type: "string",
    description:
      "Where the clocks are that leaves is shown by, such as “Europe/Vienna”, for a time in UTC.",
  },
  toZone: {
    type: "string",
    description: "Where the clocks are that arrives is shown by, for a time in UTC.",
  },
  line: { type: "string", description: "What it is called on the board, such as “RJX 42”." },
  carrier: { type: "string", description: "Who runs it." },
  fromDetail: { type: "string", description: "Where to get on, such as “Platform 4”." },
  toDetail: { type: "string", description: "Where one gets off." },
  note: {
    type: "ReactNode",
    description: "What else there is to know, such as “Seat reservation needed”.",
  },
  delay: { type: "number", description: "How many minutes late it is." },
  arrivalDelay: {
    type: "number",
    description: "How many minutes late it arrives. Default: as many as it leaves.",
  },
  cancelled: { type: "boolean", default: "false", description: "It doesn't run." },
};

export default {
  kind: "component",
  id: "journey-card",
  title: "Journey Card",
  description: "One connection by train, bus or plane, with its times, its changes and its price.",
  category: "commerce",
  keywords: ["travel", "train", "flight", "ticket", "timetable", "itinerary", "delay", "layover"],
  imports: ["JourneyCard"],
  usage:
    '<JourneyCard\n  legs={[\n    {\n      mode: "train",\n      line: "RJX 42",\n      from: "Vienna",\n      to: "Salzburg",\n      leaves: "2026-12-24T10:30:00+01:00",\n      arrives: "2026-12-24T12:52:00+01:00",\n    },\n  ]}\n  price="34.90"\n  currency="EUR"\n/>',
  examples: [
    "journey-card-basic",
    "journey-card-changes",
    "journey-card-delayed",
    "journey-card-flight",
  ],
  exampleTitles: {
    "journey-card-basic": "Choosing one of three trains",
    "journey-card-changes": "Two legs overnight, opened",
    "journey-card-delayed": "Late by 25 minutes, and what that does to the change",
    "journey-card-flight": "A flight over time zones, with AM and PM",
  },
  notes: [
    {
      id: "times",
      title: "Whose clock",
      text: "Travellers read the clock of the place they are at, so each end shows its own. Write every time with the offset that holds there: `2026-12-24T14:30:00+01:00`. If your server has UTC, pass the zones as well. The length is worked out from the moments, so neither time zones nor a change of the clocks bend it, and a small +1 says that the calendar has moved on.",
      code: '{\n  mode: "plane",\n  from: "London",\n  to: "New York",\n  leaves: "2026-12-24T10:00:00Z",\n  arrives: "2026-12-24T18:05:00Z",\n  fromZone: "Europe/London",\n  toZone: "America/New_York",\n}',
    },
    {
      id: "changes",
      title: "Changes",
      text: "The time between two legs is worked out with their delays. Fewer than ten minutes are marked “Little time to change”, and before and after a flight fewer than sixty. When the next one leaves before the last one is there, the card says so without being opened. A leg with the mode `walk` is no change: it begins once you have got off, however late that is, and the time that is left after it is what counts. How much time a station really takes you know better: set `tightBelow`.",
    },
    {
      id: "late",
      title: "Late or cancelled",
      text: "`delay` moves the time and keeps the old one beside it, struck out, since that is the one on the ticket. A leg that makes up for it on the way has an `arrivalDelay` of its own. With a cancelled leg the whole journey is cancelled and can't be chosen.",
    },
    {
      id: "choosing",
      title: "Choosing",
      text: "The card holds no choice. Pass `selected` to the chosen one of your list, and `onSelectedChange` for the button. For fares or a link of your own leave the function out and put them in `children`.",
    },
  ],
  props: [
    {
      component: "JourneyCard",
      rows: card,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any article attribute. More on render in",
      },
    },
    { component: "JourneyCardLeg", rows: leg },
  ],
  variants: {
    axes: {
      density: ["comfortable", "compact"],
      state: ["default", "selected", "delayed", "sold out", "cancelled"],
      details: ["closed", "open"],
    },
  },
  size: {
    limit: 4300,
    why: "It draws a journey twice, as a line and leg by leg, with delays, changes and seven ways to travel.",
  },
  accessibility:
    "An article whose heading says the whole journey in a sentence: “Vienna to Hamburg, 21:10 to 08:25 the next day, 11 hours 15 minutes, 1 change”, with the date where `showDate` writes it. The line with the large times says the same to the eye, and is left out for screen readers. The legs are a list behind a button that says whether it is open. A time that isn't true any more is read as “instead of 21:10”. The button says Choose or Chosen, and the heading describes it, so ten of them can be told apart.",
  keyboard: [
    { keys: "Tab", action: "Goes to Choose, and then to Details." },
    { keys: "Enter, Space", action: "Chooses the journey, or opens and closes its legs." },
  ],
  motion: "The legs open in height. With reduced motion they are there at once.",
} as const satisfies Item;
