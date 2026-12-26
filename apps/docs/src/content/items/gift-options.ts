import type { GiftOptionsLabels, GiftOptionsOwnProps, GiftOptionsValue, GiftWrap } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<GiftOptionsOwnProps> = {
  value: { type: "GiftOptionsValue", description: "What is chosen, when you hold it." },
  defaultValue: {
    type: "GiftOptionsValue",
    default: "{ gift: false }",
    description:
      "What it begins with, and goes back to when its form is reset. Switching it on hides the prices, unless hidePrices is false here.",
  },
  onValueChange: {
    type: "(value: GiftOptionsValue) => void",
    description: "Called with every change.",
  },
  itemName: {
    type: "string",
    description: "For one of several goods: its name, which the switch then says.",
  },
  wraps: {
    type: "readonly GiftWrap[]",
    description: "The kinds of wrapping. One alone is a checkbox.",
  },
  suggestions: {
    type: "readonly string[]",
    description:
      "Messages to begin with. They show while the message is empty, so none takes the place of a text.",
  },
  maxLength: {
    type: "number",
    default: "200",
    description: "How many characters the card holds, as people count them.",
  },
  maxLines: { type: "number", default: "6", description: "How many lines it holds." },
  allowed: {
    type: "RegExp",
    description:
      "What each character has to match so that your printer can set it. Spaces are always allowed.",
  },
  preview: {
    type: "boolean",
    default: "false",
    description: "Shows the card as it will be printed.",
  },
  variant: {
    type: '"card" | "plain"',
    default: '"card"',
    description: "A frame around it, or none, for inside a card of your own.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The text, the fields and the room." },
  name: {
    type: "string",
    default: '"gift"',
    description: "The start of the names in a form: gift, gift.wrap, gift.to and so on.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description:
      "Only shows what was chosen, for a finished order. Draws nothing when it is no gift.",
  },
  onEdit: {
    type: "() => void",
    description: "With readOnly: puts an Edit button beside what was chosen.",
  },
  disabled: { type: "boolean", default: "false", description: "Puts all of it out of use." },
  currency: {
    type: "string",
    description: "The currency of the prices. Default: the MoneyProvider's.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the prices. Default: the MoneyProvider's, else the visitor's.",
  },
  labels: {
    type: "Partial<GiftOptionsLabels>",
    description: "The words, for another language. They are listed below.",
  },
  children: {
    type: "ReactNode",
    description: "The parts, in an order of your own. Default all that have something to show.",
  },
};

const value: PropDocs<GiftOptionsValue> = {
  gift: {
    type: "boolean",
    description: "Whether it is a gift. When it isn't, nothing else is in the value.",
  },
  wrap: { type: "string", description: "The id of the chosen wrapping. Left out for none." },
  to: { type: "string", description: "Who it is for." },
  from: { type: "string", description: "Who it is from." },
  message: { type: "string", description: "As it was typed, line breaks included." },
  hidePrices: { type: "boolean", description: "Whether the parcel has a slip without prices." },
};

const wrap: PropDocs<GiftWrap> = {
  id: { type: "string", description: "What the value holds." },
  label: { type: "string", description: "What it is called." },
  price: {
    type: "number | string",
    description: "What it costs. 0 is written as “Free”.",
  },
  image: { type: "ReactNode", description: "The address of its picture, or one of your own." },
  disabled: { type: "boolean", default: "false", description: "It can't be chosen now." },
  reason: { type: "string", default: '"Sold out"', description: "Why it can't be chosen." },
};

const labels: PropDocs<GiftOptionsLabels> = {
  gift: { type: "string", default: '"This is a gift"', description: "The switch." },
  itemGift: {
    type: "(itemName) => string",
    description: 'The switch for one of several goods. Default "Linen shirt is a gift".',
  },
  wrap: { type: "string", default: '"Wrapping"', description: "The name of the choice." },
  noWrap: { type: "string", default: '"No wrapping"', description: "The first choice." },
  soldOut: { type: "string", default: '"Sold out"', description: "For a disabled one." },
  to: { type: "string", default: '"To"', description: "A field, and a word on the card." },
  from: { type: "string", default: '"From"', description: "A field, and a word on the card." },
  message: { type: "string", default: '"Message"', description: "The text." },
  suggestions: {
    type: "string",
    default: '"Ideas for the message"',
    description: "The name of the group of suggestions.",
  },
  hidePrices: {
    type: "string",
    default: '"Send no prices along"',
    description: "The switch for the prices.",
  },
  pricesHidden: {
    type: "string",
    default: '"A slip without prices is in the parcel. The bill goes to you by mail."',
    description: "What is in the parcel then. Say what is true in your shop.",
  },
  pricesShown: {
    type: "string",
    default: '"The bill with the prices is in the parcel."',
    description: "What is in it otherwise.",
  },
  tooLong: {
    type: "(over) => string",
    description:
      'When the form is sent with too much text. Default "The message is 12 characters too long."',
  },
  tooManyLines: {
    type: "(max, lines) => string",
    description: 'Default "The card has room for 6 lines, and this has 8."',
  },
  notPrinted: {
    type: "(characters) => string",
    description: 'Default "The card can\'t show these: ♥ 🎉".',
  },
  edit: { type: "string", default: '"Edit"', description: "The button beside a finished choice." },
};

export default {
  kind: "component",
  id: "gift-options",
  title: "Gift Options",
  description: "Makes an order a gift: wrapping, a message on a card, no prices in the parcel.",
  category: "commerce",
  keywords: ["gift wrap", "gift message", "greeting card", "present", "gift receipt", "checkout"],
  imports: ["GiftOptions"],
  usage:
    '<GiftOptions\n  wraps={[\n    { id: "kraft", label: "Kraft paper", price: "2.50" },\n    { id: "cloth", label: "Linen cloth", price: "6.50" },\n  ]}\n  suggestions={["Happy birthday!", "Thank you!"]}\n  currency="EUR"\n/>',
  examples: [
    "gift-options-basic",
    "gift-options-one-item",
    "gift-options-preview",
    "gift-options-read-only",
  ],
  exampleTitles: {
    "gift-options-one-item": "One thing in the cart",
    "gift-options-preview": "The card as it is printed",
    "gift-options-read-only": "In a finished order",
  },
  notes: [
    {
      id: "switched-off",
      title: "Switched off again",
      text: "The value is then `{ gift: false }` and nothing more, so nobody pays for a wrapping they can't see. What was typed is kept until the page goes, and is back when the switch is. It is stored nowhere: a gift message is personal.",
    },
    {
      id: "prices",
      title: "Say what is in the parcel",
      text: "People ask first whether the one who gets it sees the price. Switching it on hides the prices, and the line below says what is in the parcel instead. If yours begins switched on, say `hidePrices: true` in `defaultValue` as well. Change `pricesHidden` and `pricesShown` if it is otherwise with you, for instance because customs want a bill.",
      code: '<GiftOptions labels={{ pricesHidden: "The parcel has no papers in it. You get the bill by mail." }} />',
    },
    {
      id: "too-long",
      title: "A text that is too long",
      text: "It can be typed and pasted, and says how much is too much. In a `Form` it can't be sent like that. Check it on your server too, with `countText` from this library: it counts as the field does, an emoji as one character.",
    },
    {
      id: "printer",
      title: "What your printer can't set",
      text: "Pass `allowed`, a pattern for one character. What doesn't match is named below the message, and stays in it until somebody takes it out.",
      code: "<GiftOptions allowed={/[\\p{L}\\p{M}\\p{N}\\p{P}]/u} />",
    },
    {
      id: "form",
      title: "In a form",
      text: "It sends `gift`, `gift.hidePrices`, `gift.wrap`, `gift.to`, `gift.from` and `gift.message`. While the switch is off it sends none of them. Give each of several goods a `name` of its own.",
    },
  ],
  props: [
    { component: "GiftOptions", rows: props },
    { component: "GiftOptionsValue", rows: value },
    { component: "GiftWrap", rows: wrap },
    { component: "GiftOptionsLabels", rows: labels, inherits: partsNote },
  ],
  variants: {
    axes: {
      about: ["order", "item"],
      variant: ["card", "plain"],
      size: ["sm", "md"],
      state: ["off", "on", "message too long", "read only"],
    },
  },
  keyboard: [
    { keys: "Space or Enter", action: "Turns the switch, and opens or closes the rest." },
    { keys: "Arrow keys", action: "Choose a wrapping." },
    { keys: "Tab", action: "Goes on into the rest while it is open." },
  ],
  accessibility:
    "The switch says whether the rest is open, and the rest follows it in the page. Opening doesn't move the focus. Each wrapping has its price in its name, and says why it can't be chosen. The count is read near the limit only. What is wrong with the message is read with it. A suggestion moves the focus to the message, because its button goes. The card is hidden from screen readers, as it repeats the text.",
  motion: "The rest opens for 200 ms. With reduced motion it is there at once.",
  size: {
    limit: 4500,
    why: "It has four parts with their fields, checks, a preview and a summary.",
  },
  variables: [
    {
      name: "--glowyx-gift-options-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the frame.",
    },
    {
      name: "--glowyx-gift-options-pad",
      default: "1rem",
      description: "The space inside the frame.",
    },
  ],
} as const satisfies Item;
