import type {
  ShippingOptionOwnProps,
  ShippingOptionsGroupOwnProps,
  ShippingOptionsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const divNote = {
  text: "Also takes any div attribute. See",
  label: "HTML's global attributes",
  href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
};

const root: PropDocs<ShippingOptionsOwnProps> = {
  value: {
    type: "string | null",
    description: "The chosen option, null for none. Use it with onValueChange.",
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The one at the start, and after a form's reset. Nothing is chosen for people.",
  },
  onValueChange: {
    type: "(value: string | null) => void",
    description:
      "Called with what people choose, and with null when the options change and the chosen one isn't among them.",
  },
  options: {
    type: "ShippingOptionOwnProps[]",
    description: "The options as data. Each takes the props of ShippingOption.",
  },
  children: {
    type: "ReactNode",
    description: "ShippingOptions of your own in place of options, in groups or not.",
  },
  status: {
    type: '"ready" | "loading" | "error" | "no-options"',
    default: '"ready"',
    description:
      "Where the options stand. While they load, those you go on passing stay, faded. After an error none of them shows.",
  },
  onRetry: {
    type: "() => void",
    description: 'Adds a button to a failed list. Set status to "loading" in it.',
  },
  empty: {
    type: "ReactNode",
    description: "What people can do when there is no way to their address.",
  },
  autoSelect: {
    type: "boolean",
    default: "false",
    description:
      "Chooses the first option that can be had while nothing is chosen, and in place of one that is gone, which a message says.",
  },
  variant: {
    type: '"cards" | "rows"',
    default: '"cards"',
    description: "Frames of their own, or rows in one.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The room inside, and the text." },
  timeZone: {
    type: "string",
    description:
      "Where it is delivered. Moments are read there, and it decides what is tomorrow. Default: that of DateSettingsProvider, else the visitor's.",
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
  now: {
    type: "string | number | Date",
    description: "The time on the server, so that its HTML says already what is tomorrow.",
  },
  name: { type: "string", description: "The name in the form's data." },
  required: { type: "boolean", default: "false", description: "Whether the form needs a choice." },
  disabled: { type: "boolean", default: "false", description: "Takes all of it out of use." },
  labels: {
    type: "Partial<ShippingOptionsLabels>",
    description:
      "The words: name, free, loading, none, failed and retry are texts; near, range, option, found, gone and replaced take what is written into them.",
  },
};

const option: PropDocs<ShippingOptionOwnProps> = {
  value: {
    type: "string",
    required: true,
    description: "What onValueChange gets and the form sends.",
  },
  title: {
    type: "string",
    required: true,
    description: 'What the service is called, such as "Standard". It stands below the day.',
  },
  arrives: {
    type: "string | number | Date | [from, to]",
    description:
      'The day it arrives, such as "2027-01-06", or the first and the last of several. A moment is read in timeZone.',
  },
  arrivesText: {
    type: "string",
    description: 'Words of your own in its place, such as "Ready in two hours".',
  },
  price: {
    type: "number | string",
    description: "What it costs. 0 is written as Free, and without a price there is none.",
  },
  was: {
    type: "number | string",
    description: "What it cost before, struck through beside the price.",
  },
  icon: { type: "ReactNode", description: "An icon in a quiet square, before the text." },
  note: { type: "ReactNode", description: 'One more line, such as "With a signature".' },
  disabled: {
    type: "boolean",
    default: "false",
    description: "It can't be chosen. Say why in reason.",
  },
  reason: {
    type: "ReactNode",
    description: "Why it can't be. It shows while the option is disabled.",
  },
  children: {
    type: "ReactNode",
    description:
      "What belongs to it, such as the shop to collect from. It is there only while the option is chosen.",
  },
};

const group: PropDocs<ShippingOptionsGroupOwnProps> = {
  label: {
    type: "ReactNode",
    required: true,
    description: 'What these ways have in common: "To your door", "Collect it yourself".',
  },
};

export default {
  kind: "component",
  id: "shipping-options",
  title: "Shipping Options",
  description: "Chooses how and when an order arrives, by the day it comes and what it costs.",
  category: "commerce",
  keywords: [
    "delivery options",
    "shipping method",
    "delivery date",
    "shipping rates",
    "checkout",
    "pick-up",
  ],
  imports: ["ShippingOptions"],
  usage:
    'export function Delivery() {\n  return (\n    <ShippingOptions\n      name="delivery"\n      currency="EUR"\n      timeZone="Europe/Vienna"\n      options={[\n        { value: "express", title: "Express", arrives: "2027-01-05", price: "9.90" },\n        { value: "standard", title: "Standard", arrives: ["2027-01-06", "2027-01-08"], price: "4.90" },\n      ]}\n    />\n  );\n}',
  examples: [
    "shipping-options-basic",
    "shipping-options-pick-up",
    "shipping-options-new-address",
    "shipping-options-one-way",
  ],
  exampleTitles: {
    "shipping-options-pick-up": "Collect it yourself",
    "shipping-options-new-address": "A new address",
    "shipping-options-one-way": "Only one way",
  },
  notes: [
    {
      id: "days",
      title: "The day comes first",
      text: 'People ask when it comes, and a name such as Standard doesn\'t say. So pass the day your server has worked out, and not “2 to 3 working days”, which leaves the counting to them. A day such as `"2027-01-06"` is the same everywhere. A `Date` is a moment, which falls on another day further west, so it is read in `timeZone`. Tomorrow is written only when it is tomorrow there.',
    },
    {
      id: "changes",
      title: "When the options change",
      text: "Another address or another cart brings other options. The choice stays when the new ones have its `value`. If they don't, nothing takes its place in silence: `onValueChange` gets `null`, so its price leaves your total, and a line below the options asks people to choose again. With `autoSelect` the first one that can be had is chosen, and the line says so.",
    },
    {
      id: "one-way",
      title: "One way is no choice",
      text: "A single option is a fact, without a radio button, and a form gets its `value` all the same. If you keep the choice yourself, set `autoSelect`: `onValueChange` then tells you once. It counts the options among its children, in groups and fragments too, but can't look into a component of your own.",
    },
  ],
  props: [
    { component: "ShippingOptions", rows: root, inherits: divNote },
    {
      component: "ShippingOption",
      rows: option,
      inherits: {
        text: "className and style are the card's. ref and every other prop go to the radio button, or to the frame of the only way there is. See",
        label: "Choice Card",
        href: "/docs/components/choice-card/",
      },
    },
    { component: "ShippingOptionsGroup", rows: group, inherits: divNote },
  ],
  variants: {
    axes: {
      variant: ["cards", "rows"],
      size: ["sm", "md"],
      state: ["default", "chosen", "disabled with a reason", "loading", "one option", "none"],
    },
    except: [
      {
        when: { variant: ["rows"], state: ["one option", "none"] },
        why: "One frame looks the same either way.",
      },
    ],
  },
  size: {
    limit: 4600,
    why: "It writes the days, keeps or gives back a choice when the options change, and draws one way, none and a failed list.",
  },
  keyboard: [
    {
      keys: "Tab",
      action: "To the chosen option, or the first, and then into what belongs to it.",
    },
    {
      keys: "Arrow keys",
      action: "Choose another option. In a field that belongs to one, they stay there.",
    },
    { keys: "Space", action: "Chooses the option in focus." },
  ],
  accessibility:
    "A radio group named Delivery, or by the label of its Field. Each radio button is read with day, service and price in one go: Tuesday 5 January, Express, €9.90. Then comes its note, or why it can't be had. While options load the list is marked as busy, and afterwards a screen reader hears how many there are, or that the choice is gone.",
  motion:
    "What belongs to an option opens below it over 150 ms, and the list fades while others load. With reduced motion both happen at once.",
  variables: [
    {
      name: "--glowyx-shipping-options-gap",
      default: "0.75rem",
      description: "The space between two cards.",
      part: "radio-group",
    },
  ],
} as const satisfies Item;
