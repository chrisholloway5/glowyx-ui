import type { AddressCheckOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<AddressCheckOwnProps> = {
  entered: { type: "Address", description: "What the customer typed." },
  suggested: {
    type: "Address | readonly Address[]",
    description: "What your address service knows: one address, or the best three.",
  },
  verdict: {
    type: '"changed" | "incomplete" | "unknown" | "same"',
    description:
      "What the check has found. By itself it is changed when something differs, same when nothing does, incomplete with missing, and unknown without a suggestion.",
  },
  missing: {
    type: "readonly AddressField[]",
    description:
      'What an incomplete address lacks: ["line2"] for the flat. It has a field for each.',
  },
  value: {
    type: '"entered" | number | null',
    description: "What is chosen: the typed address, the place of a suggestion, or nothing yet.",
  },
  defaultValue: {
    type: '"entered" | number | null',
    default: "null",
    description: "What is chosen at first, after a form's reset, and for another address.",
  },
  onValueChange: {
    type: "(value, address: Address) => void",
    description:
      "Called with the choice and its whole address, to send. A suggestion keeps the name that was typed.",
  },
  onEdit: {
    type: "() => void",
    description: "Leads back to the form. Without it there is no button for that.",
  },
  layout: {
    type: '"cards" | "rows"',
    default: '"cards"',
    description: "Cards beside each other, or rows in one frame with each address on one line.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The text, the room and the buttons.",
  },
  name: {
    type: "string",
    description:
      'Sends "entered", or the place of the suggestion, with a form. A missing part is sent as name.line2, also in a Field, whose own name goes to the choice alone.',
  },
  required: { type: "boolean", default: "false", description: "The form waits for a choice." },
  ignore: {
    type: "(entered: string, suggested: string) => boolean",
    description: "Says of two texts that differ that it doesn't matter.",
  },
  from: {
    type: "string",
    description:
      'The country you send from: "AT". Its own name is left out, unless the two differ.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the country's name. The visitor's, when left out.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "Which heading the question is.",
  },
  autoFocus: {
    type: "boolean",
    default: "false",
    description:
      "Puts the focus on the question when it appears. Use it when it comes after a press.",
  },
  labels: {
    type: "Partial<AddressCheckLabels>",
    description:
      "The words, for another language: changed, incomplete, unknown, entered, suggested, difference, parts, keep, complete, anyway, edit and used.",
  },
};

export default {
  kind: "component",
  id: "address-check",
  title: "Address Check",
  description: "Shows a typed address beside the one the post knows, and lets the customer decide.",
  category: "commerce",
  keywords: [
    "address validation",
    "address verification",
    "suggested address",
    "checkout",
    "shipping",
  ],
  imports: ["AddressCheck"],
  usage:
    '<AddressCheck\n  entered={{ line1: "21 Mill Lane", city: "London", postalCode: "NW6 1NA", country: "GB" }}\n  suggested={{ line1: "21 Mill Lane", city: "London", postalCode: "NW6 1NB", country: "GB" }}\n  name="address"\n/>',
  examples: [
    "address-check-basic",
    "address-check-incomplete",
    "address-check-unknown",
    "address-check-in-a-dialog",
  ],
  exampleTitles: {
    "address-check-incomplete": "Something is missing",
    "address-check-unknown": "A new house",
    "address-check-in-a-dialog": "In a dialog, after the address step",
  },
  notes: [
    {
      id: "service",
      title: "It asks no service",
      text: "Your server asks the post or an address service, and you pass what it said: `suggested` for a better address, `missing` for a part that isn't there, neither for one it doesn't know.",
    },
    {
      id: "same",
      title: "Small things are no difference",
      text: "Capitals, accents, spaces, “St.” for “Street”, a house number before or behind the street and the last four digits of an American ZIP code count for nothing. If nothing else differs it draws nothing, and a form gets “entered”. Leave out more with `ignore`.",
      code: '<AddressCheck ignore={(typed, known) => typed === "Wien" && known === "Vienna"} … />',
    },
    {
      id: "decide",
      title: "The customer has the last word",
      text: "Nothing is chosen beforehand, and the typed address can always be kept. A silent correction sends parcels to the wrong door, and a refusal turns away everybody with a new house. If you do choose for them with `defaultValue`, the marks still show what would change.",
    },
  ],
  props: [{ component: "AddressCheck", rows: props, inherits: renderNote("div") }],
  variants: {
    axes: {
      layout: ["cards", "rows"],
      size: ["sm", "md"],
      verdict: ["changed", "incomplete", "unknown"],
    },
  },
  size: {
    limit: 5600,
    why: "It compares two addresses word by word, with accents and short forms, and holds the three questions that can come out of that.",
  },
  keyboard: [
    { keys: "Tab", action: "Goes to the addresses, and then to the buttons." },
    { keys: "Arrow keys", action: "Choose one of the addresses." },
    { keys: "Enter / Space", action: "Chooses the address in focus, or presses a button." },
  ],
  accessibility:
    "A radio group named by its question. Each radio is named by its title and its address. What differs is marked, and as a mark alone is silent, it is also said in a sentence that describes the radio: “Postcode: 1016 GV instead of 1001 GV”. With `autoFocus` the focus goes to the question. After “Use it anyway” a screen reader hears that the address is used.",
  motion: "Nothing moves but the colours of a card, over 150 ms.",
  variables: [
    {
      name: "--glowyx-address-check-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of an address, or of the frame round both.",
      part: ["choice-card", "address-check-address"],
    },
  ],
} as const satisfies Item;
