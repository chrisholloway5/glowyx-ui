import type { TimeZoneSelectOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { baseUi } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs, PropRow } from "../types.ts";

const own: PropDocs<TimeZoneSelectOwnProps> = {
  value: {
    type: "string | null",
    description:
      "The id of the chosen zone, such as Europe/London, or null for none. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "string | null",
    description:
      "The zone at the start, when you don't control it. When its form resets, it goes back to this.",
  },
  onValueChange: {
    type: "(value: string | null, details) => void",
    description: "Runs with the id of the chosen zone, and with null when the choice is cleared.",
  },
  zones: {
    type: "readonly string[]",
    description:
      "The zones to choose from. Without it, all that the browser knows, and UTC. Up to twelve stand in one list without heads.",
  },
  pinned: {
    type: 'readonly (string | "local")[]',
    default: '["local", "UTC"]',
    description: 'Those that stand first. "local" is the reader\'s own.',
  },
  at: {
    type: "string | number | Date",
    description:
      "The moment whose offsets and times are shown, such as a meeting's. A text needs its zone, as in 2027-07-06T14:00:00Z. Without it, now.",
  },
  showTime: {
    type: "boolean",
    default: "true",
    description: "Shows what time it is there in each row.",
  },
  rows: {
    type: '"two-lines" | "one-line"',
    default: '"two-lines"',
    description:
      "How a zone stands in the list: with its country and name below the city, or with its country beside it.",
  },
  getSearchTerms: {
    type: "(zone: string) => readonly string[]",
    description: "Other words to find a zone by, such as the names of your offices there.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of countries, names and times. Without it, the reader's own, or what a DateSettingsProvider says.",
  },
  hourCycle: {
    type: "12 | 24",
    description: "12 for a clock with AM and PM, or 24. Without it, the locale's.",
  },
  labels: {
    type: "Partial<TimeZoneSelectLabels>",
    description:
      "Your own words: suggested, local, empty, the parts of the world (americas, europe, africa, asia, oceania, antarctica), and the functions unknown(value) and city(zone, city).",
  },
  name: { type: "string", description: "The name the id is submitted under in a form." },
  form: {
    type: "string",
    description: "The id of the form it belongs to, when it stands outside of it.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Whether a zone must be chosen before the form is submitted.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Whether the choice is fixed. The list still opens, and a form submits the value.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Whether it is out of use. A form leaves its value out.",
  },
  open: {
    type: "boolean",
    description: "Whether the list is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the list is open at the start.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Runs when the list opens or closes.",
  },
  container: containerRow("the list"),
};

const field: Record<string, PropRow> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Button's: 32, 40 or 44 pixels.",
  },
  variant: fieldVariantRow,
  placeholder: {
    type: "string",
    default: '"Search a city or country"',
    description: "What the empty field shows.",
  },
  showClear: {
    type: "boolean",
    default: "false",
    description: "Shows a button that clears the choice.",
  },
};

export default {
  kind: "component",
  id: "time-zone-select",
  title: "Time Zone Select",
  description: "Find a time zone by city, country, short name or offset, with its time right now.",
  category: "dates",
  keywords: ["timezone", "time zone picker", "UTC offset", "GMT", "IANA", "EST", "world clock"],
  imports: ["Field", "FieldLabel", "TimeZoneSelect"],
  usage:
    '<Field>\n  <FieldLabel>Time zone</FieldLabel>\n  <TimeZoneSelect name="timeZone" defaultValue="Europe/London" />\n</Field>',
  examples: ["time-zone-select-basic", "time-zone-select-meeting", "time-zone-select-few"],
  picture: { press: "Time zone" },
  exampleTitles: {
    "time-zone-select-meeting": "On the day of a meeting",
    "time-zone-select-few": "Only your own regions",
  },
  notes: [
    {
      id: "finding",
      title: "What people type",
      text: "New York is found by its name, by “United States”, “Eastern”, “EST” and “-5”. So is a large city that no zone is named after, such as Beijing, Mumbai or San Francisco, and “UK” or “USA”. Accents and capitals don't matter. The short names work all year: EST finds New York in July too. Where one means several places, the best known comes first, so “IST” gives India before Dublin and Jerusalem. Add words of your own with `getSearchTerms`.",
    },
    {
      id: "meeting",
      title: "Offsets change with the seasons",
      text: "London is GMT in winter and GMT+1 in summer. When the zone is for something on another day, pass that moment as `at`: the list then shows the offsets of that day, and what the clocks will say there.",
    },
    {
      id: "value",
      title: "What to store",
      text: "The value is the zone's id, never an offset, which would be wrong half of the year. Ids are sometimes renamed: a saved `Asia/Calcutta` selects Kolkata, and stays as you saved it until somebody chooses again. New choices always have today's id, also in browsers that still list the old one.",
    },
    {
      id: "own-list",
      title: "The list by itself",
      text: "`timeZoneGroups` gives the same groups with their cities, countries, names and offsets, for a table or a list of your own.",
      code: 'const groups = timeZoneGroups({ at: "2027-07-06T14:00:00Z", locale: "en-GB" });\n// [{ label: "Suggested", items: [{ value: "Europe/London", offsetLabel: "GMT+1", … }] }, …]',
    },
    {
      id: "cities",
      title: "Cities in your language",
      text: "Browsers translate countries and the names of zones, but not cities: those come from the ids, in English. Translate the ones that matter with `labels.city`.",
      code: 'const cities: Record<string, string> = { "Europe/Vienna": "Wien", "Europe/Rome": "Rom" };\n\n<TimeZoneSelect labels={{ city: (zone, city) => cities[zone] ?? city }} />',
    },
  ],
  props: [
    {
      component: "TimeZoneSelect",
      rows: { ...own, ...field },
      inherits: {
        text: "Every other prop goes to the input; className styles the frame. More on the input in",
        label: "Base UI Combobox",
        href: baseUi("combobox"),
      },
    },
  ],
  variants: {
    axes: {
      variant: ["outline", "soft", "plain"],
      size: ["sm", "md", "lg"],
      state: ["default", "filled", "disabled", "read-only", "invalid"],
    },
  },
  keyboard: [
    { keys: "Typing", action: "Opens the list and finds zones. The best match comes first." },
    { keys: "Arrow Down or Arrow Up", action: "Opens the list and moves between zones." },
    { keys: "Enter", action: "Chooses the highlighted zone: while typing, the first one." },
    { keys: "Escape", action: "Closes the list. Pressed again, clears the choice." },
  ],
  accessibility:
    "Name it with a FieldLabel or an aria-label. A row is read in whole words, such as “New York, United States, Eastern Time, 09:30, GMT−5”, and the parts of the world are groups with names. An id that isn't known here stands in the field as text with the word “unknown”, so nobody takes it for an empty field.",
  motion:
    "The list fades and scales in over 150 ms; with reduced motion it appears at once. The list of about 420 zones is made when the field gets the focus, not before, and its times go on only while it is open.",
  size: {
    limit: 4300,
    why: "The rules of the search, which finds a zone by its city, country, short name and offset, and the groups that are also exported for lists of your own.",
  },
  variables: [
    {
      name: "--glowyx-time-zone-select-popup-width",
      default: "22.5rem",
      description: "The least width of the popup.",
      part: "combobox-content",
    },
    {
      name: "--glowyx-time-zone-select-list-height",
      default: "21rem",
      description: "The most height of the popup before its zones scroll.",
      part: "combobox-content",
    },
  ],
} as const satisfies Item;
