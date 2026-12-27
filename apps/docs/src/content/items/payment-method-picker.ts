import type {
  PaymentMethodActionsOwnProps,
  PaymentMethodOwnProps,
  PaymentMethodPanelOwnProps,
  PaymentMethodPickerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<PaymentMethodPickerOwnProps> = {
  value: {
    type: "string | null",
    description: "The chosen method, null for none. Use it with onValueChange.",
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The one at the start, and after a form's reset. Nothing is chosen for people.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called with the value of the method that people choose.",
  },
  children: {
    type: "ReactNode",
    description: "PaymentMethods, the saved ones first. A heading of yours may stand between them.",
  },
  variant: {
    type: '"cards" | "rows"',
    default: '"cards"',
    description: "Frames of their own, or rows in one.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The room inside, and the text." },
  limit: {
    type: "number",
    default: "5",
    description:
      "How many show at first. The rest is behind a button, but never what is chosen, and never a single one.",
  },
  currency: {
    type: "string",
    description: 'Of the fees: an ISO 4217 code such as "EUR". Default: the MoneyProvider\'s.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the fees. Default: MoneyProvider's, else the visitor's.",
  },
  name: { type: "string", description: "The name in the form's data, which gets the value." },
  required: { type: "boolean", default: "false", description: "Whether the form needs a choice." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes all of it out of use, with the fields in the open panel.",
  },
  labels: {
    type: "Partial<PaymentMethodPickerLabels>",
    description:
      "The words: name, expired and declined are texts; fee, method, actions and showAll take what is written into them.",
  },
};

const method: PropDocs<PaymentMethodOwnProps> = {
  value: {
    type: "string",
    required: true,
    description:
      "What onValueChange gets and the form sends: your own name for the method, never a number of it.",
  },
  title: { type: "string", required: true, description: 'What it is, such as "Debit card".' },
  detail: {
    type: "string",
    description: 'What tells it from others of its kind, such as "Ends in 4242".',
  },
  mark: { type: "ReactNode", description: "A sign before the name, such as a PaymentMark." },
  badge: { type: "ReactNode", description: 'What sets it apart, such as a Badge: "Default".' },
  fee: {
    type: "number | string",
    description:
      "What it costs on top, written as + €1.50. Below 0 it is a saving, without a plus.",
  },
  status: {
    type: '"ok" | "expired" | "declined"',
    default: '"ok"',
    description: "Whether it can be charged. It stays in the list and says what is wrong.",
  },
  message: {
    type: "ReactNode",
    description:
      'What is wrong and what to do about it, while status isn\'t "ok". Default "Expired" or "Declined".',
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "It can't be chosen. Say why in reason.",
  },
  reason: {
    type: "ReactNode",
    description: "Why it can't be. It shows while the method is disabled.",
  },
  children: {
    type: "ReactNode",
    description: "PaymentMethodActions, and PaymentMethodPanel after it.",
  },
};

const panel: PropDocs<PaymentMethodPanelOwnProps> = {
  keepMounted: {
    type: "boolean",
    default: "true",
    description:
      "Keeps it in the page while another method is chosen, with what was typed into it.",
  },
  children: {
    type: "ReactNode",
    description:
      "Your provider's fields in a PaymentFieldFrame, fields of your own, or a sentence on what comes next.",
  },
};

const actions: PropDocs<PaymentMethodActionsOwnProps> = {
  "aria-label": {
    type: "string",
    description: 'The name of the button. Default "Options for Debit card, Ends in 4242".',
  },
  children: {
    type: "ReactNode",
    description: "MenuItems: to rename it, to make it the default, to remove it.",
  },
  open: { type: "boolean", description: "Whether the menu is open, when you hold that." },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when the menu opens or closes.",
  },
};

export default {
  kind: "component",
  id: "payment-method-picker",
  title: "Payment Method Picker",
  description: "Chooses how to pay: a saved card, a new one, a bank, a wallet or later.",
  category: "commerce",
  keywords: ["payment options", "saved cards", "checkout", "credit card", "wallet", "pay later"],
  imports: ["PaymentMethod", "PaymentMethodPanel", "PaymentMethodPicker"],
  usage:
    '<PaymentMethodPicker name="method" defaultValue="card">\n  <PaymentMethod value="card" title="Card">\n    <PaymentMethodPanel>Your payment provider\'s fields</PaymentMethodPanel>\n  </PaymentMethod>\n  <PaymentMethod value="invoice" title="Invoice" detail="Pay within 14 days" />\n</PaymentMethodPicker>',
  examples: [
    "payment-method-picker-basic",
    "payment-method-picker-saved",
    "payment-method-picker-declined",
    "payment-method-picker-fees",
  ],
  exampleTitles: {
    "payment-method-picker-saved": "Saved cards",
    "payment-method-picker-declined": "A card that was refused",
    "payment-method-picker-fees": "A method that costs more",
  },
  notes: [
    {
      id: "holds",
      title: "It holds a choice, and nothing about the payment",
      text: "The picker knows which `value` is chosen. It reads no field, and keeps and sends nothing of what is typed. Card numbers belong into the fields of your payment provider: put those into a `PaymentMethodPanel`, in a `PaymentFieldFrame`. Buttons that pay at once, such as a phone's wallet, have a look of their own and stand above the picker.",
    },
    {
      id: "typed",
      title: "What was typed stays",
      text: "People look at another method and come back. So a closed panel stays in the page with its fields, and a provider's frame doesn't load again. While it is closed its fields can't be reached, aren't checked and send nothing. With `keepMounted={false}` it goes.",
    },
    {
      id: "refused",
      title: "When a card is refused",
      text: 'Set `status="declined"` on it and leave it chosen: people look for the reason where they made their choice. Say in `message` what they can do. A screen reader hears the message when it comes, and the state is in the name of the radio button from then on.',
    },
    {
      id: "gone",
      title: "A method that is gone",
      text: "When the chosen method isn't there any more, nothing takes its place, or another card would be charged than people think. `value` stays as it is, nothing shows as chosen, and the console says so during development. Set it to `null` when you remove a method.",
    },
    {
      id: "single",
      title: "Only one method",
      text: "One method is no choice, so it has no radio button and its panel is open. The form gets its `value` all the same. `onValueChange` isn't called for it. It counts the methods among its children, in fragments and elements too, but can't look into a component of your own.",
    },
  ],
  props: [
    {
      component: "PaymentMethodPicker",
      rows: root,
      inherits: {
        text: "Also takes any div attribute. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    {
      component: "PaymentMethod",
      rows: method,
      inherits: {
        text: "className and style are the card's. ref and every other prop go to the radio button, or to the frame of the only method there is. See",
        label: "Choice Card",
        href: "/docs/components/choice-card/",
      },
    },
    {
      component: "PaymentMethodPanel",
      rows: panel,
      inherits: everyPropOf("fieldset", "Base UI's Fieldset"),
    },
    {
      component: "PaymentMethodActions",
      rows: actions,
      inherits: {
        text: "Every other prop goes to the button that opens the menu. See",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["cards", "rows"],
      size: ["sm", "md"],
      state: ["default", "chosen and open", "expired", "declined", "disabled", "one method"],
    },
    except: [
      {
        when: { variant: ["rows"], state: ["one method"] },
        why: "One frame looks the same either way.",
      },
    ],
  },
  size: {
    limit: 4200,
    why: "It keeps closed panels in the page and out of the form, folds a long list, and draws a single method without a choice.",
  },
  keyboard: [
    {
      keys: "Tab",
      action: "To the chosen method, or the first, then to its menu and into what belongs to it.",
    },
    {
      keys: "Arrow keys",
      action: "Choose another method. The focus stays on the radio button, and out of what opens.",
    },
    { keys: "Space", action: "Chooses the method in focus." },
  ],
  accessibility:
    "A radio group named Payment method, or by the label of its Field. Each radio button is read with title, detail, state and fee: Debit card, Ends in 4242, Expired. Then comes its badge, and what is wrong with it. What belongs to a method follows right after its radio button, as a group with its name.",
  motion:
    "What belongs to a method opens below it over 200 ms, and the row that was pressed stays in sight while another one closes. With reduced motion it is there at once.",
  variables: [
    {
      name: "--glowyx-payment-method-picker-gap",
      default: "0.75rem",
      description: "The space between two cards.",
      part: "radio-group",
    },
  ],
} as const satisfies Item;
