import type { TimeSlotGroupOwnProps, TimeSlotOwnProps, TimeSlotsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs, PropRow } from "../types.ts";

const selection = {
  multiple: {
    type: "boolean",
    default: "false",
    description: "Takes several times, and value is a list then.",
  },
  value: {
    type: "string | string[] | null",
    description: "The start of the chosen time, when you keep it yourself.",
  },
  defaultValue: {
    type: "string | string[] | null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value) => void",
    description:
      "Called with the start as slots has it, and with null when the chosen time is taken in the meantime.",
  },
  onConfirm: {
    type: "(value: string) => unknown",
    description:
      "Puts a button beside the chosen time. Return a promise and it turns until that is done. Not with multiple.",
  },
} as const satisfies Record<string, PropRow>;

const rows: PropDocs<TimeSlotsOwnProps> = {
  date: {
    type: "string",
    description:
      'The day that the times are for, such as "2026-12-24". A time that falls on another day gets its weekday.',
  },
  slots: {
    type: "(string | TimeSlotOption)[] | null",
    description:
      'The times as moments: "2026-12-24T14:00:00Z", or objects with start, end, disabled, note and seats. null while they load.',
  },
  timeZone: {
    type: "string",
    description:
      "Whose clock the times are written in. Without it, a DateSettingsProvider's, else the reader's own once the page is hydrated.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language. Without it, a DateSettingsProvider's, else the reader's own.",
  },
  hourCycle: {
    type: "12 | 24",
    description: "12 for AM and PM. Without it, what the language uses.",
  },
  group: {
    type: '"none" | "part-of-day" | (slot, time) => string',
    description:
      "Morning, afternoon and evening, or the title that a function gives. Without it, parts of the day for more than eight times, except in a row.",
  },
  layout: {
    type: '"grid" | "list" | "row"',
    default: '"grid"',
    description:
      'As many side by side as fit, one below the other, or a row that scrolls. With onConfirm the default is "list".',
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "The height: 32, 40 or 44px." },
  showTaken: {
    type: "boolean",
    default: "false",
    description: "Keeps taken times in their place, struck through. Otherwise they are left out.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Draws grey tiles, as many and as high as the last times were.",
  },
  empty: {
    type: "ReactNode",
    description: "What stands there without a free time. Without it, a sentence with the day.",
  },
  onFindNext: {
    type: "() => unknown",
    description:
      "Adds the button “Next free time” to a day without one. Return a promise and it turns until that is done.",
  },
  loadError: {
    type: "ReactNode",
    description:
      "What stands there when the times could not be loaded. true for a sentence of ours.",
  },
  onRetry: {
    type: "() => unknown",
    description: "Adds the button “Try again” to loadError. It may return a promise too.",
  },
  name: {
    type: "string",
    description: "Sent with the form: the start of the time. In a Field, set it there.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back without a time, also while the times load.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "The times can be read, and not changed.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description: "Marks it as wrong. In a Field, use the Field's invalid.",
  },
  labels: {
    type: "Partial<TimeSlotsLabels>",
    description:
      "Your own words: times, morning, afternoon, evening, left, taken, gone, count, loading, empty, findNext, error, retry and confirm.",
  },
  children: {
    type: "ReactNode",
    description: "Your own TimeSlotGroups and TimeSlots, in place of those made of slots.",
  },
};

const groupRows: PropDocs<TimeSlotGroupOwnProps> = {
  title: {
    type: "ReactNode",
    description: "What stands over the times. Without it, the weekday of date.",
  },
  date: {
    type: "string",
    description: "The day of these times, if it isn't that of the TimeSlots around them.",
  },
  children: { type: "ReactNode", description: "TimeSlots of this group." },
};

const slotRows: PropDocs<TimeSlotOwnProps> = {
  value: {
    type: "string",
    description: "The moment it starts. onValueChange gives it as it stands here.",
  },
  end: { type: "string", description: "The moment it ends, written behind the start." },
  note: { type: "string", description: "A few words below the time." },
  seats: {
    type: "number",
    description: "Places left, written below the time. With 0 it is taken.",
  },
  disabled: { type: "boolean", default: "false", description: "It is taken." },
  children: {
    type: "ReactNode",
    description: "Your own content, in place of the time and its note.",
  },
};

export default {
  kind: "component",
  id: "time-slots",
  title: "Time Slots",
  description: "Free times of one day as buttons, in groups for morning, afternoon and evening.",
  category: "dates",
  keywords: ["booking", "appointment", "availability", "schedule", "reservation", "time picker"],
  imports: ["TimeSlots"],
  usage:
    'export function Times({ free }: { free: string[] | null }) {\n  return <TimeSlots date="2026-12-24" slots={free} />;\n}',
  examples: ["time-slots-basic", "time-slots-groups", "time-slots-confirm", "time-slots-seats"],
  exampleTitles: {
    "time-slots-basic": "One day",
    "time-slots-groups": "Parts of the day, in any zone",
    "time-slots-confirm": "Confirm in two presses",
    "time-slots-seats": "Places left",
  },
  notes: [
    {
      id: "moments",
      title: "Moments, and whose clock",
      text: "Every time is a moment, so the same list can be shown to somebody in another country: pass `timeZone` and nothing else changes. A time that falls on the next day there says so. In the hour that a clock goes through twice, each time has its offset behind it, so that nobody comes an hour early.",
    },
    {
      id: "news",
      title: "When a time is taken meanwhile",
      text: "Pass new `slots` whenever you hear of them. A chosen time that is still free stays chosen. If it is gone, the choice is emptied, `onValueChange` gets `null`, and a line below says which time it was. A time that was confirmed here goes without that line. While another day is in view, the choice stays as it is and is sent with the form.",
    },
    {
      id: "loading",
      title: "Between two days",
      text: "While `slots` is `null` the last times stay in their place as grey tiles, so nothing below them jumps. For a very long day, pass a `className` with a height, `overflow-y-auto` and a small padding for the focus ring.",
    },
  ],
  props: [
    {
      component: "TimeSlots",
      rows: { ...rows, ...selection },
      inherits: {
        text: "aria-label names the times, and every other prop goes to the frame. It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    { component: "TimeSlotGroup", rows: groupRows },
    { component: "TimeSlot", rows: slotRows },
  ],
  variants: {
    axes: {
      layout: ["grid", "list", "row"],
      size: ["sm", "md", "lg"],
      selection: ["single", "multiple"],
      state: ["default", "selected", "taken", "loading", "empty"],
    },
    except: [
      {
        when: { layout: ["list", "row"], state: ["loading", "empty"] },
        why: "These states are drawn as a grid here. In a list and a row they have the same tiles and the same message.",
      },
      {
        when: { selection: ["multiple"], state: ["loading", "empty"] },
        why: "Without times there is nothing to choose, so one and several look the same.",
      },
      {
        when: { layout: ["row"], selection: ["multiple"] },
        why: "Several times are easier to compare when all are in view.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the chosen time or the first, on to Confirm, and out." },
    {
      keys: "Arrow keys",
      action: "Choose the next or the last time, through all groups. With several they only move.",
    },
    { keys: "Space", action: "Chooses the time, or takes it back when several can be chosen." },
  ],
  accessibility:
    "A radio group named “Times on Thursday 24 December”, or by the label of its Field. With `multiple` it is a group of toggle buttons. The parts of the day are named groups inside. A taken time that is shown says “taken” and can't be chosen. While times load the frame is busy; how many came, and that a chosen time is gone, are announced politely. A right-to-left page needs DirectionProvider around it as well as `dir`, or the arrow keys run the wrong way.",
  motion:
    "The colours change over 150 ms, Confirm fades in, and the grey tiles pulse. With reduced motion all of it is still.",
  size: {
    limit: 5600,
    why: "Times in any zone with the hour that comes twice, groups, three layouts, one or several to choose, news of taken times, and the loading, empty and failed day, each with its look in forced colours.",
  },
  variables: [
    {
      name: "--glowyx-time-slots-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of a time.",
      part: "time-slot",
    },
    {
      name: "--glowyx-time-slots-height",
      default: "2.5rem",
      description: "The least height of a time.",
      part: "time-slot",
    },
    {
      name: "--glowyx-time-slots-gap",
      default: "0.5rem",
      description: "The space between two times.",
      part: "time-slots-items",
    },
    {
      name: "--glowyx-time-slots-fill",
      type: "color",
      default: "var(--primary)",
      description: "The time that is chosen. What stands on it stays `--primary-foreground`.",
      part: "time-slot",
    },
  ],
} as const satisfies Item;
