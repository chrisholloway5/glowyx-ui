import type {
  OrderCardAction,
  OrderCardActionsOwnProps,
  OrderCardItem,
  OrderCardItemsOwnProps,
  OrderCardLabels,
  OrderCardOwnProps,
  OrderCardState,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<OrderCardOwnProps> = {
  number: {
    type: "string | number",
    description: "The order's number, as your customers know it.",
  },
  status: {
    type: "OrderCardState",
    description: "How it stands: label, tone, detail and icon. The words are yours.",
  },
  placedAt: {
    type: "string | number | Date | null",
    description: 'When it was placed: a moment, or a day such as "2026-03-06".',
  },
  timeZone: {
    type: "string",
    description:
      "The shop's time zone, such as \"Europe/Berlin\", in which the day is worked out. Default: the DateSettingsProvider's, else the reader's.",
  },
  total: { type: "number | string | null", description: "What it cost." },
  currency: {
    type: "string",
    description: "The currency of total. Default: the MoneyProvider's.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the total and the day. Default: the MoneyProvider's, else the visitor's.",
  },
  href: {
    type: "string",
    description: "Where the order is shown. The whole card leads there.",
  },
  linkRender: { type: "ReactElement", description: "Your router's link instead of href." },
  variant: {
    type: '"card" | "row"',
    default: '"card"',
    description: "row puts everything side by side, and is a card where it is under 30rem wide.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The headline, the room and pictures of 40 or 56px.",
  },
  progress: {
    type: "number",
    description: "How far it has come, from 0 to 1, as a thin line along the top edge.",
  },
  cancelled: {
    type: "boolean",
    default: "false",
    description: "Dims the pictures. The words stay as they are.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "The level of the headline.",
  },
  labels: {
    type: "Partial<OrderCardLabels>",
    description: "The words, for another language. They are listed below.",
  },
  children: { type: "ReactNode", description: "The parts. Default an OrderCardHeader." },
};

const state: PropDocs<OrderCardState> = {
  label: {
    type: "string",
    description: 'The state in words, with its day if there is one: "Arrives Tuesday".',
  },
  tone: {
    type: '"default" | "info" | "success" | "warning" | "error"',
    default: '"default"',
    description: "Its icon and the icon's colour.",
  },
  detail: { type: "ReactNode", description: 'What the label leaves open: "2 of 3 delivered".' },
  icon: {
    type: "ReactNode",
    description: "An icon of your own instead of the tone's. null leaves it out.",
  },
};

const items: PropDocs<OrderCardItemsOwnProps> = {
  items: {
    type: "readonly OrderCardItem[]",
    description: "What was bought. A single thing has its name beside its picture.",
  },
  limit: {
    type: "number",
    default: "4",
    description: 'How many are shown before "+3", which counts pieces and not kinds.',
  },
  look: {
    type: '"pictures" | "names"',
    default: '"pictures"',
    description: "Pictures, or the names in one sentence.",
  },
};

const item: PropDocs<OrderCardItem> = {
  name: { type: "string", description: "What it is. It names the picture." },
  image: {
    type: "ReactNode",
    description:
      "The address of its picture, or a picture of your own. Without one there is a drawing.",
  },
  quantity: { type: "number", default: "1", description: "How many of it." },
};

const actions: PropDocs<OrderCardActionsOwnProps> = {
  actions: {
    type: "readonly OrderCardAction[]",
    description: "What can be done, the most wanted first.",
  },
  fold: {
    type: "number",
    default: "2",
    description: "How many of them are buttons. The others go into a menu.",
  },
  children: {
    type: "ReactNode",
    description: "Parts of your own, after the buttons. They are never folded.",
  },
};

const action: PropDocs<OrderCardAction> = {
  label: {
    type: "string",
    description: "What it does. The order's number is added to its name.",
  },
  href: { type: "string", description: "Makes it a link." },
  onClick: {
    type: "() => unknown",
    description:
      "Makes it a button. While a promise that it returns is pending, the button shows that.",
  },
  render: { type: "ReactElement", description: "Your router's link." },
  variant: {
    type: "ButtonVariant",
    default: '"outline"',
    description: "The look of the button. In the menu only destructive shows.",
  },
  icon: { type: "ReactNode", description: "Before the words." },
  disabled: { type: "boolean", default: "false", description: "It can't be done now." },
};

const labels: PropDocs<OrderCardLabels> = {
  order: { type: "(number) => string", description: 'Default "Order 10482".' },
  name: {
    type: "(order, status) => string",
    description: 'What a screen reader calls the card. Default "Order 10482, Arrives Tuesday".',
  },
  action: {
    type: "(label, number) => string",
    description:
      'What it calls the link and each action. Default "Return items, order 10482". Begin with the label: people who speak to their computer say what they see.',
  },
  item: {
    type: "(name, quantity) => string",
    description: 'One of several goods. Default "2 × Linen shirt", or the name alone.',
  },
  more: { type: "(count) => string", description: 'For "+3". Default "3 more items".' },
  moreActions: {
    type: "(number) => string",
    description: 'The button of the menu. Default "More actions for order 10482".',
  },
};

export default {
  kind: "component",
  id: "order-card",
  title: "Order Card",
  description: "One past order in a list: its state, day, goods, total and what can be done.",
  category: "commerce",
  keywords: ["order history", "past orders", "purchase", "my orders", "account", "order status"],
  imports: ["OrderCard", "OrderCardHeader", "OrderCardItems", "OrderCardActions"],
  usage:
    '<OrderCard\n  number="10482"\n  status={{ label: "Arrives Tuesday", tone: "info" }}\n  placedAt="2026-12-18T09:12:00Z"\n  timeZone="Europe/Dublin"\n  total="96.50"\n  currency="EUR"\n  href="/orders/10482"\n>\n  <OrderCardHeader />\n  <OrderCardItems items={[{ name: "Linen shirt", image: "/shirt.jpg" }]} />\n  <OrderCardActions actions={[{ label: "Track parcel", href: "/track/10482" }]} />\n</OrderCard>',
  examples: ["order-card-basic", "order-card-list", "order-card-partly", "order-card-cancelled"],
  exampleTitles: {
    "order-card-basic": "An order on its way",
    "order-card-list": "A year of orders",
    "order-card-partly": "One parcel still to come",
  },
  notes: [
    {
      id: "states",
      title: "A set of states to start with",
      text: "“Being packed” with `default`, “Arrives Tuesday” with `info`, “Delivered 5 September” with `success`, “Needs your address” with `warning` and “Payment failed” with `error`. A return or a cancelled order that went well is no error: give it `default`. Put the day into the words, as that is what people look for.",
    },
    {
      id: "partly",
      title: "Partly sent or returned",
      text: "Say it in `detail`: “2 of 3 delivered”. Two states side by side that disagree leave people to work out which one is true.",
    },
    {
      id: "day",
      title: "Which day it was",
      text: "An order placed at half past midnight in Berlin was still placed on the day before in Lisbon. Pass the shop's `timeZone`, and the card, the invoice and the email all have the same day. A plain day such as `2026-03-06` is written as it is.",
    },
    {
      id: "link",
      title: "The whole card is a link",
      text: "The link lies on the headline and reaches over the card. Buttons, links and the order's number lie above it. Text of your own that people should be able to select needs `relative z-2` too.",
    },
    {
      id: "header",
      title: "Another headline",
      text: "`OrderCardHeader` holds an `OrderCardStatus` of its own accord. Pass one to give it other words than the card's `status`, which still names the card.",
      code: '<OrderCardHeader>\n  <OrderCardStatus label="Delivered" tone="success" />\n</OrderCardHeader>',
    },
  ],
  props: [
    { component: "OrderCard", rows: props },
    { component: "OrderCardState", rows: state },
    { component: "OrderCardItems", rows: items },
    { component: "OrderCardItem", rows: item },
    { component: "OrderCardActions", rows: actions, inherits: partsNote },
    { component: "OrderCardAction", rows: action },
    { component: "OrderCardLabels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["card", "row"],
      size: ["sm", "md"],
      look: ["pictures", "names"],
      tone: ["default", "info", "success", "warning", "error"],
    },
  },
  keyboard: [
    { keys: "Enter", action: "On the headline: opens the order." },
    { keys: "Enter or Space", action: "Presses an action, or opens the menu with the others." },
    { keys: "Arrow keys", action: "Move through the menu." },
  ],
  accessibility:
    "Each card is an article with a name such as “Order 10482, Arrives Tuesday”. The headline is a heading and the link. The link and every action have the order's number in their names, so that ten “Buy again” can be told apart. Each picture is named by what it shows. The state is in words, and its icon and colour only add to it. The line at the top is hidden from screen readers, because the headline says the same.",
  motion:
    "The line at the top grows for 300 ms, and the edge lights up under the pointer for 150 ms. With reduced motion both change at once.",
  size: { limit: 4500, why: "It has five parts, with folding actions, links and dates." },
  variables: [
    {
      name: "--glowyx-order-card-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the card.",
    },
    {
      name: "--glowyx-order-card-pad",
      default: "1rem",
      description: "The space inside the card.",
      part: "order-card-body",
    },
    {
      name: "--glowyx-order-card-fill",
      type: "color",
      default: "var(--primary)",
      description: "The line along the top that shows how far the order is.",
      part: "order-card-indicator",
    },
  ],
} as const satisfies Item;
