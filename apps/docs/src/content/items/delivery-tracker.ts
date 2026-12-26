import type {
  DeliveryTrackerEventsOwnProps,
  DeliveryTrackerHeaderOwnProps,
  DeliveryTrackerLabels,
  DeliveryTrackerOwnProps,
  DeliveryTrackerStepOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const trackerProps: PropDocs<DeliveryTrackerOwnProps> = {
  steps: {
    type: "{ id, label, at?, detail?, status? }[]",
    default: "[]",
    description:
      "The steps, in order. at is a moment or a day, detail what there is to say. status is only for a step that failed or isn't needed.",
  },
  current: {
    type: "string | null",
    description:
      "The id of the step it is at. Those before it are done, those after it aren't. Null: all are done.",
  },
  orientation: {
    type: '"auto" | "horizontal" | "vertical"',
    default: '"auto"',
    description:
      "auto puts the steps side by side where every label fits, and below each other elsewhere.",
  },
  variant: {
    type: '"line" | "bar"',
    default: '"line"',
    description: "Marks joined by a line, or a bar in segments, which always lies.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Marks of 24 or 28px, and the text." },
  tone: {
    type: '"brand" | "success"',
    default: '"brand"',
    description: "The colour of what is done.",
  },
  timeZone: {
    type: '"place" | string',
    default: '"place"',
    description:
      "place writes a time as the clock on the spot had it, by the offset in the text. Or one zone for all, such as Europe/Berlin.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of days and times. Default: that of DateSettingsProvider, else the visitor's.",
  },
  labels: {
    type: "Partial<DeliveryTrackerLabels>",
    description: "The words, for another language. They are listed below.",
  },
  children: {
    type: "ReactNode",
    description: "The parts. Without them it draws the steps alone.",
  },
};

const headerProps: PropDocs<DeliveryTrackerHeaderOwnProps> = {
  headline: {
    type: "ReactNode",
    description: "The most important thing in a few words. Default: when it arrives.",
  },
  arrives: {
    type: "string | Date | [first, last]",
    description: 'The day it arrives, "2027-01-06", or the first and the last it may.',
  },
  carrier: { type: "ReactNode", description: "Who brings it." },
  trackingNumber: { type: "string", description: "The number, with a button that copies it." },
  href: { type: "string", description: "The carrier's page about it. The number links there." },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the headline in the page.",
  },
  children: { type: "ReactNode", description: "What stands at the end, such as a Badge." },
};

const stepProps: PropDocs<DeliveryTrackerStepOwnProps> = {
  status: {
    type: '"done" | "current" | "upcoming" | "failed" | "skipped"',
    default: '"upcoming"',
    description: "What has become of it.",
  },
  label: { type: "ReactNode", description: "What has to happen: Packed." },
  at: {
    type: "string | number | Date",
    description: "When it did: a moment with its zone, or a day. Without one, no time is shown.",
  },
  detail: { type: "ReactNode", description: "What there is to say about it." },
};

const eventsProps: PropDocs<DeliveryTrackerEventsOwnProps> = {
  events: {
    type: "{ at, label, place? }[]",
    default: "[]",
    description: "Every scan, in any order. The newest is shown first, below the name of its day.",
  },
  maxVisible: {
    type: "number",
    default: "3",
    description: "How many are shown before the rest folds.",
  },
  children: {
    type: "ReactNode",
    description:
      "One DeliveryTrackerEvent for each scan in place of events, with at, label and place. They keep your order, and none folds.",
  },
};

const labels: PropDocs<DeliveryTrackerLabels> = {
  status: {
    type: "(status) => string",
    default: '"Done", "Now", "Not yet", "Failed", "Not needed"',
    description: "What a screen reader reads after each step.",
  },
  steps: {
    type: "string",
    default: '"Delivery progress"',
    description: "The name of the list of steps.",
  },
  arrives: {
    type: "(days: string) => string",
    default: '"Arrives Tuesday, January 5"',
    description: "The headline. The day or the days are written already.",
  },
  copy: {
    type: "string",
    default: '"Copy tracking number"',
    description: "The name of the button beside the number.",
  },
  showMore: {
    type: "(count: number) => string",
    default: '"Show 4 more"',
    description: "Opens the events that are folded.",
  },
  showFewer: { type: "string", default: '"Show fewer"', description: "Folds them again." },
  noEvents: {
    type: "string",
    default: '"No scans yet"',
    description: "Shown when there are no events.",
  },
};

export default {
  kind: "component",
  id: "delivery-tracker",
  title: "Delivery Tracker",
  description: "Shows how far an order or parcel has come, when it arrives and what went wrong.",
  category: "commerce",
  keywords: [
    "order status",
    "parcel",
    "shipment",
    "tracking",
    "shipping progress",
    "steps",
    "courier",
  ],
  imports: ["DeliveryTracker"],
  usage:
    '<DeliveryTracker\n  current="travelling"\n  steps={[\n    { id: "packed", label: "Packed", at: "2027-01-05" },\n    { id: "travelling", label: "On its way" },\n    { id: "delivered", label: "Delivered" },\n  ]}\n/>',
  examples: [
    "delivery-tracker-basic",
    "delivery-tracker-events",
    "delivery-tracker-failed-attempt",
    "delivery-tracker-two-parcels",
    "delivery-tracker-across",
  ],
  exampleTitles: {
    "delivery-tracker-events": "A bar, and every scan by day",
    "delivery-tracker-failed-attempt": "A failed attempt, and what comes next",
    "delivery-tracker-two-parcels": "One order in two parcels",
    "delivery-tracker-across": "Side by side in a wide card",
  },
  notes: [
    {
      id: "delivered",
      title: "Delivered",
      text: 'Pass `current={null}` once it has arrived: then every step is done. With `current="delivered"` the last step would still be going on.',
    },
    {
      id: "wrong",
      title: "When something goes wrong",
      text: 'Give the step `status: "failed"`, say in `detail` what happens now, and add the steps that follow, such as a second try or the way back. A step that isn\'t needed this time, such as customs, is `"skipped"`.',
    },
    {
      id: "zones",
      title: "Whose clock",
      text: "A parcel is scanned in many time zones. Pass each time with its offset, `\"2027-01-05T14:02+01:00\"`, and it is written as the clock on the spot had it, with the offset beside it when the reader's clock is another. A time that ends in Z or a Date doesn't know its place, and is written in the reader's own zone.",
    },
    {
      id: "auto",
      title: "Side by side or not",
      text: 'Only a browser can tell whether the labels fit, so a page from a server shows the steps below each other until it is hydrated. Where you know that there is room, pass `orientation="horizontal"`, and nothing moves. A bar always lies: where its labels don\'t fit, only the last step that was reached keeps its words.',
    },
    {
      id: "new",
      title: "New data",
      text: "It asks for nothing by itself. Render it with new `steps` or another `current`, and the line moves on and the change is said to screen readers once.",
    },
  ],
  props: [
    { component: "DeliveryTracker", rows: trackerProps },
    { component: "DeliveryTrackerHeader", rows: headerProps },
    {
      component: "DeliveryTrackerSteps",
      rows: {
        children: {
          type: "ReactNode",
          description: "One DeliveryTrackerStep for each step, in place of the tracker's steps.",
        },
      },
    },
    { component: "DeliveryTrackerStep", rows: stepProps },
    { component: "DeliveryTrackerEvents", rows: eventsProps },
    { component: "DeliveryTrackerLabels", rows: labels },
  ],
  panel: {
    controls: {
      DeliveryTracker: {
        current: { options: ["ordered", "packed", "travelling", "delivered"] },
      },
    },
  },
  variants: {
    axes: {
      variant: ["line", "bar"],
      orientation: ["horizontal", "vertical"],
      size: ["sm", "md"],
      tone: ["brand", "success"],
      state: ["on its way", "delivered", "failed attempt", "being returned"],
    },
    except: [{ when: { variant: ["bar"], orientation: ["vertical"] }, why: "A bar always lies." }],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "To the tracking number, its copy button and the button for more events.",
    },
    { keys: "Enter or Space", action: "Copies the number, or shows the events that are folded." },
  ],
  accessibility:
    "The steps are an ordered list. Each says its state in words, and the one it is at is marked as the current step. Marks, line and bar are decoration, and each state has a sign of its own beside its colour. A step that changes is said politely, once. The events of a day are a list named by that day.",
  motion:
    "The glow of the current step pulses twice and then rests, and colours change in 300 ms. With reduced motion there is no pulse and colours change at once.",
  size: {
    limit: 5_500,
    why: "It is a header, the steps in two forms and the list of events, and it reads the times of many zones.",
  },
  variables: [
    {
      name: "--glowyx-delivery-tracker-gap",
      default: "1.5rem",
      description: "The space between the parts: the heading, the steps and the events.",
    },
    {
      name: "--glowyx-delivery-tracker-mark-size",
      default: "1.75rem",
      description: "How large the circle of a step is.",
      part: "delivery-tracker-mark",
    },
  ],
} as const satisfies Item;
