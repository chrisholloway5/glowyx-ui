import type { SubscriptionOptionsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<SubscriptionOptionsOwnProps> = {
  value: {
    type: '{ type: "once" } | { type: "regular"; every: string } | null',
    description: "What is chosen, null while nothing is. Use it with onValueChange.",
  },
  defaultValue: {
    type: '{ type: "once" } | { type: "regular"; every: string } | null',
    default: "null",
    description:
      "The same at the start, and after a form's reset. Nothing is chosen for people unless you say so.",
  },
  onValueChange: {
    type: "(value) => void",
    description: "Called when another way is chosen, or how often it comes.",
  },
  once: {
    type: "{ price; unavailable? }",
    description:
      "Buying a single time. unavailable takes it out of use and says why. Without once, only the other way is there, as text.",
  },
  regular: {
    type: "{ price; was?; period?; intervals; terms; unavailable? }",
    description:
      "Getting it again and again: the price of one delivery, or of a period, the former price if there is one, how often it can come as { value, label }[], and how it ends.",
  },
  trial: {
    type: "{ price; length }",
    description:
      'A lower price at the start, and what it is for: "the first box". The later price stands beside it in the same size.',
  },
  order: {
    type: '"once-first" | "regular-first"',
    default: '"once-first"',
    description: "Which way comes first.",
  },
  variant: {
    type: '"cards" | "rows"',
    default: '"cards"',
    description: "Two frames, or two rows in one.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The room inside, and the text." },
  currency: {
    type: "string",
    description: 'An ISO 4217 code such as "EUR". Default: the MoneyProvider\'s. One is needed.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language prices are written in. Default: the visitor's.",
  },
  name: {
    type: "string",
    description:
      'The name in the form\'s data, for "once" or "regular". How often it comes is sent as <name>-every, and only with the regular way.',
  },
  required: {
    type: "boolean",
    default: "false",
    description: "The form isn't sent until one way is chosen.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes both ways out of use." },
  labels: {
    type: "Partial<SubscriptionOptionsLabels>",
    description:
      "The words: name, once, regular and every are texts; save, trial, later and per take what is written into them; onceName and regularName make what a screen reader hears.",
  },
};

export default {
  kind: "component",
  id: "subscription-options",
  title: "Subscription Options",
  description:
    "Chooses between buying once and getting it regularly, with how often and what it saves.",
  category: "commerce",
  keywords: [
    "subscribe and save",
    "subscription",
    "purchase options",
    "delivery frequency",
    "one-time purchase",
    "recurring order",
    "selling plan",
  ],
  imports: ["SubscriptionOptions"],
  size: {
    limit: 3600,
    why: "It draws the choice and the single way as text, with a list, a trial, both prices and the sentences a screen reader hears.",
  },
  usage:
    'export function HowToBuy() {\n  return (\n    <SubscriptionOptions\n      name="purchase"\n      currency="EUR"\n      once={{ price: 20 }}\n      regular={{\n        price: 17,\n        intervals: [\n          { value: "2-weeks", label: "other week" },\n          { value: "1-month", label: "month" },\n        ],\n        terms: "Pause or stop whenever you like.",\n      }}\n    />\n  );\n}',
  examples: [
    "subscription-options-basic",
    "subscription-options-trial",
    "subscription-options-in-a-form",
    "subscription-options-one-way",
  ],
  exampleTitles: {
    "subscription-options-trial": "A first box for less",
    "subscription-options-one-way": "Only one way",
  },
  notes: [
    {
      id: "terms",
      title: "What it says before people choose",
      text: "`terms` stands in the card from the start, and a screen reader hears it with the choice. Say how it ends and what it costs later. Without it there is a warning while you develop. Nothing is chosen beforehand: consumer law in many places asks for a choice that people make themselves.",
    },
    {
      id: "saving",
      title: "The saving",
      text: "It is worked out from the two prices and rounded down, so 19.9% is shown as 19%. With a former price in `regular.was`, it is reckoned from that. With a `period` it isn't shown, since a month can't be compared with one parcel.",
    },
    {
      id: "intervals",
      title: "Your intervals",
      text: 'Each `label` goes on after the word Every: "month", "other week". Nothing is reckoned with it: when the next parcel leaves is your server\'s to say. In a language that doesn\'t put it that way, set `labels.every` and `labels.regularName`.',
    },
  ],
  props: [
    {
      component: "SubscriptionOptions",
      rows: props,
      inherits: {
        text: "className, ref and any other attribute of a div go to the element around both ways. In a Field it takes the label from there; give it the name too, for how often. See",
        label: "Field",
        href: "/docs/components/field/",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["cards", "rows"],
      size: ["sm", "md"],
      state: ["nothing chosen", "once", "regular", "with a trial", "one way only", "disabled"],
    },
    except: [
      {
        when: { variant: ["rows"], state: ["one way only"] },
        why: "One way is one frame either way.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the chosen way, or the first, and then to the list." },
    { keys: "Arrow keys", action: "Choose the other way." },
    { keys: "Enter, Space, Arrow down", action: "On the list: open it, which chooses its card." },
  ],
  accessibility:
    "A radio group named How to buy. Each radio button is read with its price and rhythm, Regularly, €17.00 every month, save 15%, and then with its terms. The list has a name of its own, Every, and follows its radio button in the tab order. What is chosen shows by its dot and its border, and a way out of use says why in its card.",
  motion: "The border and the fill of a card change over 150 ms, and at once with reduced motion.",
} as const satisfies Item;
