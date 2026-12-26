import type { AddressCardOwnProps, AddressDisplayOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const written = {
  address: {
    type: "Address | null",
    description:
      "Its parts: name, company, line1 to line3, district, city, region, postalCode and country, the two letters of which are the only part it needs. Null has none yet.",
  },
  from: {
    type: "string",
    description:
      'The country you send from, such as "GB". Its own name is left out, as on a letter that stays inside it.',
  },
  hide: {
    type: 'readonly ("name" | "company" | "country" | …)[]',
    description: "Parts that aren't shown and aren't copied.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the country's name. Default: the visitor's.",
  },
  copyable: {
    type: "boolean",
    default: "false",
    description: "Shows a button that copies the address, line by line and without the title.",
  },
  copyLabel: {
    type: "string",
    default: '"Copy address"',
    description: "What that button is called.",
  },
  fallback: {
    type: "ReactNode",
    description: "What stands there without an address. Default: a dash.",
  },
  emptyLabel: {
    type: "string",
    default: '"No address"',
    description: "What a screen reader reads for that dash.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The text, 14 or 15px." },
} as const;

const displayProps: PropDocs<AddressDisplayOwnProps> = {
  ...written,
  layout: {
    type: '"lines" | "inline"',
    default: '"lines"',
    description: "Line by line, or all on one with commas, for a table.",
  },
};

const cardProps: PropDocs<AddressCardOwnProps> = {
  ...written,
  title: {
    type: "string",
    description:
      "What the person calls it: Home. It names the card and its buttons. Without one, the name in the address does.",
  },
  badge: { type: "string", description: "A word beside the title, such as Default." },
  value: {
    type: "string",
    description: "In a RadioGroup: what the card stands for. The whole card can then be pressed.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "As a choice: takes it out of use. Edit and remove still work.",
  },
  onEdit: { type: "() => void", description: "Shows a button with a pencil." },
  onRemove: { type: "() => void", description: "Shows a button with a bin." },
  actions: { type: "ReactNode", description: "Links or buttons of your own, before those two." },
  warning: {
    type: "ReactNode",
    description:
      "A question about the address, such as whether the house number is missing. The card can still be chosen.",
  },
  labels: {
    type: "{ edit?, remove?: (title: string) => string }",
    default: '"Edit Home", "Remove Home"',
    description: "The names of the two buttons, for another language.",
  },
};

export default {
  kind: "component",
  id: "address-display",
  title: "Address Display",
  description: "Writes a postal address the way its country does, as text or a card to choose.",
  category: "commerce",
  keywords: ["postal address", "shipping address", "billing address", "address book", "delivery"],
  imports: ["AddressDisplay"],
  usage:
    '<AddressDisplay\n  from="GB"\n  address={{\n    name: "Tom Ashby",\n    line1: "4 Quayside Row",\n    city: "Bristol",\n    postalCode: "BS1 4ST",\n    country: "GB",\n  }}\n/>',
  examples: [
    "address-display-basic",
    "address-display-choose",
    "address-display-inline",
    "address-display-card",
  ],
  exampleTitles: {
    "address-display-choose": "Saved addresses to choose from",
    "address-display-inline": "On one line of a table",
    "address-display-card": "In a frame",
  },
  notes: [
    {
      id: "order",
      title: "Who decides the order",
      text: "The country does. The postcode stands before the city in Tours and on a line of its own in Bristol, and a part that is missing leaves no comma behind. Nothing is changed in case or spelling. A part that a country's mail doesn't use, such as a region in Germany, isn't shown.",
    },
    {
      id: "choice",
      title: "A choice with buttons in it",
      text: "`value` makes a radio button of the card, for a RadioGroup. Its edit and remove buttons lie outside the radio button, so a press on them never chooses the address. Ask before you remove one.",
      code: '<RadioGroup aria-label="Deliver to" value={chosen} onValueChange={setChosen}>\n  {addresses.map(({ id, title, address }) => (\n    <AddressCard key={id} value={id} title={title} address={address} onEdit={() => edit(id)} />\n  ))}\n</RadioGroup>',
    },
    {
      id: "html",
      title: "No address element",
      text: "HTML's `address` is for the contact details of the page's owner, not for any postal address. Put one around it in your footer, and nowhere else.",
    },
  ],
  props: [
    {
      component: "AddressDisplay",
      rows: displayProps,
      inherits: {
        text: "Also takes any attribute of a",
        label: "span",
        href: "https://developer.mozilla.org/docs/Web/HTML/Element/span",
      },
    },
    { component: "AddressCard", rows: cardProps },
  ],
  variants: {
    axes: {
      frame: ["text", "card"],
      layout: ["lines", "inline"],
      size: ["sm", "md"],
      copy: ["plain", "copyable"],
      state: ["filled", "chosen", "with a warning", "empty"],
    },
    except: [
      { when: { frame: ["card"], layout: ["inline"] }, why: "A card has room for the lines." },
      {
        when: { frame: ["text"], state: ["chosen", "with a warning"] },
        why: "Only a card can be chosen or carry a question.",
      },
      {
        when: { copy: ["copyable"], state: ["empty"] },
        why: "Without an address there is nothing to copy.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the chosen card of the group, then to its buttons." },
    { keys: "Arrow keys", action: "Choose the next or the last card, as in Radio Group." },
  ],
  accessibility:
    "As a choice, the radio button is named by the title and the whole address, so that two cards called Home can be told apart, and a warning is its description. Edit and remove are named after the title. Each line keeps its own direction, so an Arabic address reads right in an English page and the other way round. A copy is said politely.",
  motion: "Only the frame of a chosen card changes, in 150 ms, and at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-address-display-card-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of an Address Card.",
      part: "address-card",
    },
    {
      name: "--glowyx-address-display-card-pad",
      default: "1rem",
      description: "The space inside an Address Card.",
      part: "address-card",
    },
  ],
} as const satisfies Item;
