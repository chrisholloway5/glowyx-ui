import type { DeliveryEstimateFormOwnProps, DeliveryEstimateOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const estimate: PropDocs<DeliveryEstimateOwnProps> = {
  arrives: {
    type: "string | number | Date | [from, to]",
    description:
      'The day it arrives, such as "2027-01-06", or the first and the last of several. A moment is read in timeZone.',
  },
  arrivesText: {
    type: "string",
    description: 'Words of your own in its place, such as "Ready to collect in two hours".',
  },
  orderBy: {
    type: "string | number | Date | null",
    description:
      "Until when to order for that day: a Date, milliseconds or an ISO text with its zone.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on your server, for visitors whose clock is wrong. Only what passes from then on is measured here.",
  },
  onExpire: {
    type: "(way: number) => void",
    description:
      "Called once when the time to order has passed, or the day itself has, with the number of the way in ways.",
  },
  price: {
    type: "MoneyAmount | null",
    description: "What it costs. 0 is written as free.",
  },
  freeFrom: {
    type: "MoneyAmount | null",
    description: "What a cart has to be worth for free delivery.",
  },
  title: {
    type: "ReactNode",
    description: 'What this way is called, such as "Express". One alone needs no name.',
  },
  icon: {
    type: "ReactNode",
    default: "a van",
    description: "The icon before it. null leaves it out.",
  },
  ways: {
    type: "readonly DeliveryWay[]",
    description:
      "Several ways, each with title, icon, arrives, arrivesText, orderBy, price and freeFrom of its own.",
  },
  status: {
    type: '"ready" | "loading" | "unknown" | "not-delivered" | "error"',
    default: '"ready"',
    description:
      "loading while your server works out the day, unknown when it needs the place for that, not-delivered when there is no way to it.",
  },
  onRetry: {
    type: "() => void",
    description: "Adds a button to an estimate that failed.",
  },
  place: { type: "string", description: 'Where it goes, such as "1010 Vienna".' },
  onPlaceChange: {
    type: "(text: string, signal: AbortSignal) => void | Promise<void | { error?: string }>",
    description:
      "Makes the place a button that asks for another, and gets what was typed. The form waits for the promise.",
  },
  form: {
    type: "ReactNode",
    default: "<DeliveryEstimateForm />",
    description: "What the button opens.",
  },
  variant: {
    type: '"line" | "card"',
    default: '"line"',
    description: "A line of text, or a card with the place on top.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Text of 13 or 14px." },
  timeZone: {
    type: "string",
    description:
      "Where the days are counted. Default: that of DateSettingsProvider, else the visitor's.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of days and prices. Default: that of the providers, else the visitor's.",
  },
  currency: {
    type: "string",
    description: 'An ISO 4217 code such as "EUR". Default: the MoneyProvider\'s.',
  },
  labels: {
    type: "Partial<DeliveryEstimateLabels>",
    description:
      "The words: free, ask, form, later, failed, retry and loading are texts; arrives, near, range, within, by, price, freeFrom, place, changePlace and notDelivered take what is written into them.",
  },
  children: {
    type: "ReactNode",
    description: "What stands below it, such as a Free Shipping Meter.",
  },
};

const form: PropDocs<DeliveryEstimateFormOwnProps> = {
  label: {
    type: "ReactNode",
    default: '"Postcode"',
    description: 'What people there call it: "ZIP code", "Eircode".',
  },
  hint: {
    type: "ReactNode",
    description: 'A line below the field, such as "Four digits, such as 1010".',
  },
  pattern: {
    type: "string",
    description:
      'What it looks like, written as HTML\'s pattern: "\\d{4}". Where it has digits alone, a phone shows its number keys.',
  },
  patternHint: {
    type: "string",
    default: '"Please check this."',
    description: "What to say for one that looks otherwise. It isn't sent.",
  },
  defaultValue: {
    type: "string",
    description: "What is in the field at first. Default: what was typed the last time.",
  },
  onPlaceChange: {
    type: "(text: string, signal: AbortSignal) => void | Promise<void | { error?: string }>",
    description: "Default: that of the DeliveryEstimate it stands in.",
  },
  children: {
    type: "ReactNode",
    description: "Fields of your own above it, such as a Country Select.",
  },
  labels: {
    type: "Partial<DeliveryEstimateFormLabels>",
    description: "The other words: submit, empty and failed.",
  },
};

export default {
  kind: "component",
  id: "delivery-estimate",
  title: "Delivery Estimate",
  description: "Says on the product page when it would arrive, and until when to order for that.",
  category: "commerce",
  keywords: [
    "delivery date",
    "shipping estimate",
    "order within",
    "arrives by",
    "cut-off time",
    "countdown",
    "postcode",
  ],
  imports: ["DeliveryEstimate"],
  usage:
    '<DeliveryEstimate\n  arrives="2027-01-05"\n  orderBy="2027-01-04T14:00:00+01:00"\n  timeZone="Europe/Vienna"\n/>',
  examples: [
    "delivery-estimate-basic",
    "delivery-estimate-order-by",
    "delivery-estimate-postcode",
    "delivery-estimate-free-from",
  ],
  exampleTitles: {
    "delivery-estimate-order-by": "Until when to order",
    "delivery-estimate-postcode": "Another place",
    "delivery-estimate-free-from": "Free from an amount on",
  },
  notes: [
    {
      id: "true",
      title: "Only what is true",
      text: "The time left is counted by the minute, and once. When it is over, the day is no longer claimed: `onExpire` asks you for the next one, and a placeholder stands there until it comes. Without `onExpire` the line says that the day is shown at the checkout. It never starts over by itself. A day that has passed, on a page left open, is treated in the same way.",
      code: "const [dates, setDates] = useState(first);\n\n<DeliveryEstimate {...dates} onExpire={async () => setDates(await nextDates())} />",
    },
    {
      id: "clock",
      title: "Whose clock",
      text: "A visitor's clock may be wrong by minutes or by a day. Pass the time on your server as `now`, together with the dates, and only the time that passes from then on is measured here. Drawn a second time with the same `now`, as in a tab that is opened again, it goes on from the first time. A page from a cache brings an old one: ask for the dates and the time once the page is there. What the server draws has the day, and only the room for the time left, which comes in when the page wakes.",
    },
    {
      id: "place",
      title: "Asking for the place",
      text: "With `onPlaceChange` the place is a button that opens a small form. It gets what was typed, and a signal that is aborted when the form is closed or something else is sent. Keep the postcode yourself, for the next product. A postcode is called and written differently in each country, so give a DeliveryEstimateForm its `label`, its `hint` and its `pattern`. By itself, outside of a DeliveryEstimate, it takes an `onPlaceChange` of its own.",
      code: '<DeliveryEstimate\n  place="1010 Vienna"\n  onPlaceChange={async (postcode, signal) => {\n    const answer = await shop.estimate(postcode, { signal });\n    if (!answer) return { error: "We don\'t know this postcode." };\n    setAnswer(answer);\n  }}\n  form={<DeliveryEstimateForm hint="Four digits, such as 1010" pattern="\\d{4}" />}\n/>',
    },
  ],
  props: [
    { component: "DeliveryEstimate", rows: estimate, inherits: renderNote("div") },
    {
      component: "DeliveryEstimateForm",
      rows: form,
      inherits: {
        text: "Also takes any other prop of",
        label: "Form",
        href: "/docs/components/form/",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["line", "card"],
      size: ["sm", "md"],
      state: ["ready", "with time left", "loading", "unknown place", "not delivered", "failed"],
    },
  },
  size: {
    limit: 5300,
    why: "It writes days, ranges and the time left, keeps to your server's clock, falls back when the time is over, and asks for another place.",
  },
  keyboard: [
    { keys: "Enter or Space on the place", action: "Opens the form, with the focus in its field." },
    { keys: "Enter", action: "In the field: sends the postcode, and nothing of a form around it." },
    { keys: "Escape", action: "Closes the form. The focus goes back to the place." },
  ],
  accessibility:
    "Plain text, with the day in a time element. A range and the time left are read in full: “Thursday, 7 January to Monday, 11 January”, “3 hours 12 minutes”. The time left isn't a live region, which would talk every minute. After a new postcode the new day is said once. The place is a button named “Deliver to 1010 Vienna, change”.",
  motion: "The placeholder breathes, and stands still with reduced motion.",
} as const satisfies Item;
