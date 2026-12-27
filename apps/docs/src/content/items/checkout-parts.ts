import type {
  CheckoutAddressOwnProps,
  CheckoutContactOwnProps,
  CheckoutDeliveryOwnProps,
  CheckoutFrameOwnProps,
  CheckoutGroupOwnProps,
  CheckoutHeaderOwnProps,
  CheckoutMainOwnProps,
  CheckoutPaymentOwnProps,
  CheckoutPlaceOrderOwnProps,
  CheckoutSummaryBarOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const useRender = {
  label: "Base UI's useRender",
  href: "https://base-ui.com/react/utils/use-render",
};
const sectionNote = {
  ...useRender,
  text: "Also takes any section attribute. More on render in",
};

const frame: PropDocs<CheckoutFrameOwnProps> = {
  total: {
    type: "string | number | null",
    description: "What the order costs. The bar, the aside and the button all say this one.",
  },
  busy: {
    type: "boolean",
    default: "false",
    description: "While the total is worked out anew: the figures step back.",
  },
  summary: {
    type: "ReactNode",
    description:
      "The lines, rows and total of an Order Summary, for the bar on a narrow page and the aside on a wide one.",
  },
  summaryLabels: {
    type: "Partial<OrderSummaryLabels>",
    description:
      "The words of that Order Summary, for another language: its title, and the line of the bar.",
  },
  summaryLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "Which heading the title of that Order Summary is.",
  },
  defaultValues: {
    type: "CheckoutValues",
    description:
      'What the fields start with, by their names: { email: "ida@example.com", "delivery.country": "AT" }.',
  },
  draft: {
    type: "CheckoutDraft",
    description:
      "What useCheckoutDraft gives. The fields are kept in it, and filled in from it after a reload.",
  },
};

const header: PropDocs<CheckoutHeaderOwnProps> = {
  shop: {
    type: "ReactNode",
    description:
      "The shop's name, or its logo. A link of your router's goes here too, without href.",
  },
  href: {
    type: "string",
    description: "Where the name leads: back to the cart, or to the start.",
  },
  title: { type: "ReactNode", default: '"Checkout"', description: "What the page is called." },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "1",
    description: "Which heading the title is.",
  },
};

const main: PropDocs<CheckoutMainOwnProps> = {
  restoredLabel: {
    type: "ReactNode",
    default: '"What you entered before is filled in again."',
    description: "Said once fields were filled in from a draft.",
  },
  clearLabel: {
    type: "ReactNode",
    default: '"Start afresh"',
    description: "The button beside it, which empties the fields and forgets the draft.",
  },
};

const bar: PropDocs<CheckoutSummaryBarOwnProps> = {
  open: { type: "boolean", description: "Whether it is unfolded, when you keep it yourself." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is unfolded at the start.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Runs for a press on the bar.",
  },
};

const groupRows = (title: string): PropDocs<CheckoutGroupOwnProps> => ({
  title: {
    type: "ReactNode",
    default: title,
    description:
      "Its heading. null for none, where a step of Checkout Section has the title already.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6",
    default: "2",
    description: "Which heading it is.",
  },
  action: {
    type: "ReactNode",
    description: "What stands beside the heading: a link to sign in.",
  },
});

const contact: PropDocs<CheckoutContactOwnProps> = {
  ...groupRows('"Contact"'),
  phone: {
    type: '"none" | "optional" | "required"',
    default: '"none"',
    description: "Whether it asks for a telephone number, and says why.",
  },
  news: {
    type: "boolean",
    default: "false",
    description: "Whether it asks to send news. The box is never ticked at the start.",
  },
  labels: {
    type: "Partial<CheckoutContactLabels>",
    description:
      "The words: email, emailHint, emailMissing, emailCheck, emailField, phone, phoneHint, phoneMissing, optional and news.",
  },
};

const address: PropDocs<CheckoutAddressOwnProps> = {
  ...groupRows('"Delivery address"'),
  saved: {
    type: "readonly CheckoutSavedAddress[]",
    description:
      'Addresses to choose from, each { id, label, address, usual }. The fields come with "Another address".',
  },
  billing: {
    type: "boolean",
    default: "true",
    description: "Whether it asks if the billing address is the same, which is ticked.",
  },
  onAddressChange: {
    type: "(address: Address) => void",
    description:
      "Called with the address of the delivery as it changes, and when a draft puts one back, so that you can ask what it costs.",
  },
  countries: {
    type: "readonly CountryCode[]",
    description: "The countries to choose from. A single one needs no list. Default: all.",
  },
  first: {
    type: "readonly CountryCode[]",
    description: "The likely ones, on top of the list.",
  },
  onLookup: {
    type: "(query, country, signal) => Promise<AddressFormSuggestion[]> | AddressFormSuggestion[]",
    description: "Turns the first line into a search, as in Address Form.",
  },
  onPostalCode: {
    type: "(code, country, signal) => Promise<{ city, region } | null>",
    description: "Gives the town of a postcode, as in Address Form.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the countries' names. Default: the visitor's.",
  },
  container: {
    type: "HTMLElement | ShadowRoot | RefObject",
    description: "Where the list of countries is put. Default: the body.",
  },
  labels: {
    type: "Partial<CheckoutAddressLabels>",
    description:
      "The words: another, same and billing, and name, which names the choices where there is no title.",
  },
  fieldLabels: {
    type: "Partial<AddressFormLabels>",
    description: "The words of the fields, which are those of Address Form.",
  },
};

const delivery: PropDocs<CheckoutDeliveryOwnProps> = {
  ...groupRows('"Delivery"'),
  options: {
    type: "readonly ShippingOptionOwnProps[]",
    description: "The ways it can be sent, as in Shipping Options. One has to be chosen.",
  },
  status: {
    type: '"ready" | "loading" | "error" | "no-options"',
    default: '"ready"',
    description: "Where the options stand while you ask for them.",
  },
  onRetry: { type: "() => void", description: "Adds a button to a failed list." },
  empty: {
    type: "ReactNode",
    description: "What people can do when there is no way to their address.",
  },
  autoSelect: {
    type: "boolean",
    default: "false",
    description: "Chooses the first option that can be had while nothing is chosen.",
  },
  onOptionChange: {
    type: "(option: string | null) => void",
    description:
      "Called with the delivery that is chosen, also when a draft puts it back, and with null when it isn't possible any more.",
  },
  pickup: {
    type: "ReactNode",
    description:
      "What shows when somebody comes for it: a Pickup Picker. With it people choose between the two.",
  },
  way: {
    type: '"ship" | "pickup"',
    description: "Which of the two is chosen, when you keep it yourself.",
  },
  onWayChange: {
    type: '(way: "ship" | "pickup") => void',
    description: "Called with the other one. Who picks up needs no address for the delivery.",
  },
  currency: {
    type: "string",
    description: "The currency of the prices. Default: MoneyProvider's.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of days and prices. Default: that of the providers.",
  },
  timeZone: {
    type: "string",
    description: "Where it is delivered, which decides what is tomorrow.",
  },
  now: {
    type: "Date | string | number",
    description: "The time on the server, so that its HTML says already what is tomorrow.",
  },
  labels: {
    type: "Partial<CheckoutDeliveryLabels>",
    description: "The words: ship, pickup and missing, and name for the choice between the two.",
  },
  optionLabels: {
    type: "Partial<ShippingOptionsLabels>",
    description: "The words of the Shipping Options.",
  },
};

const payment: PropDocs<CheckoutPaymentOwnProps> = {
  ...groupRows('"Payment"'),
  placeholder: {
    type: "ReactNode",
    default: '"The fields of your payment provider stand here."',
    description: "Shown over three grey bars while it has no children.",
  },
};

const placeOrder: PropDocs<CheckoutPlaceOrderOwnProps> = {
  onPlaceOrder: {
    type: "(attempt: { id, amount, data }) => PayAnswer | Promise<PayAnswer>",
    description:
      "Places the order. Return the promise of your request: until it settles nothing is sent a second time. It runs only when all fields are right.",
  },
};

export default {
  kind: "component",
  id: "checkout-parts",
  title: "Checkout Parts",
  description:
    "The page of a checkout: contact, address, delivery and payment, with the order beside them.",
  category: "commerce",
  keywords: [
    "checkout page",
    "one-page checkout",
    "guest checkout",
    "order form",
    "billing address",
    "checkout draft",
  ],
  imports: [
    "CheckoutAddress",
    "CheckoutAside",
    "CheckoutContact",
    "CheckoutDelivery",
    "CheckoutFrame",
    "CheckoutHeader",
    "CheckoutMain",
    "CheckoutPayment",
    "CheckoutPlaceOrder",
    "CheckoutSummaryBar",
    "Form",
  ],
  usage:
    '<CheckoutFrame total="63.90">\n  <CheckoutHeader shop="Pellwick" href="/cart" />\n  <CheckoutSummaryBar />\n  <CheckoutMain>\n    <Form>\n      <CheckoutContact />\n      <CheckoutAddress />\n      <CheckoutDelivery options={[{ value: "post", title: "By post" }]} />\n      <CheckoutPayment />\n      <CheckoutPlaceOrder currency="EUR" />\n    </Form>\n  </CheckoutMain>\n  <CheckoutAside />\n</CheckoutFrame>',
  examples: [
    "checkout-parts-basic",
    "checkout-parts-contact",
    "checkout-parts-saved",
    "checkout-parts-payment",
    "checkout-parts-draft",
  ],
  exampleTitles: {
    "checkout-parts-contact": "With and without a phone number",
    "checkout-parts-saved": "Saved addresses, and a shop to collect from",
    "checkout-parts-payment": "Your provider's fields, and a refusal",
    "checkout-parts-draft": "What was entered comes back",
  },
  panel: { stage: "fill" },
  notes: [
    {
      id: "form",
      title: "One form, and the names of its fields",
      text: "The groups are ordinary fields in a `Form` of yours: `email`, `phone`, `news`, `delivery.name`, `delivery.line1`, `delivery.postalCode` and so on, the same with `billing.`, `billing.same`, `delivery.saved`, `way` and `shipping`. What your server finds wrong goes into the form's `errors` by these names, and stands at its field.",
    },
    {
      id: "total",
      title: "One total",
      text: "Give the total to `CheckoutFrame`. The bar, the aside and the button say the same then, and none of them works it out. When it changes, the button's new sum is read out, and a press that comes right after it pays nothing.",
    },
    {
      id: "order",
      title: "An order is placed once",
      text: "While `onPlaceOrder` waits, a second press does nothing. Each attempt has an `id`. After a lost answer the next one has the same `id`, so your server can tell that it has this order already. After a refusal it is a new one, and after a reload and in another tab too, so the `id` alone doesn't keep anybody from paying twice: there your server has to see by the cart that it has the order. When the sum isn't the one of the first attempt, the cart was changed in between: undo the first order before you take the second. Refuse only once nothing stands under this `id`.",
    },
    {
      id: "draft",
      title: "What was entered outlives a reload",
      text: 'Hand `useCheckoutDraft("checkout")` to the frame. The fields are kept until the tab is closed, put back at once, and a line says so. Call `clear` when the order is placed. Fields of your own take part with `draft.keep({ note })` and a `defaultValue` from `draft.values`, inside a `CheckoutGroup`.',
    },
    {
      id: "payment",
      title: "Nothing of a card in here",
      text: "No part has a field for the number of a card or an account. Those belong to your payment provider, whose fields stand in a `PaymentFieldFrame`. What is in `CheckoutPayment` never goes into a draft.",
    },
    {
      id: "steps",
      title: "In steps instead of on one page",
      text: "Put each group into a step of Checkout Section, with `title={null}`, since the step has the title. On a single page leave them as they are.",
    },
    {
      id: "height",
      title: "To the bottom of the window",
      text: 'The frame is as high as what is in it. Give it `className="min-h-svh"` as a page of its own, so that the ground of the aside goes all the way down.',
    },
  ],
  props: [
    {
      component: "CheckoutFrame",
      rows: { ...frame, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "CheckoutHeader",
      rows: {
        ...header,
        children: { type: "ReactNode", description: "What stands at its end: a link to help." },
        render: renderRow,
      },
      inherits: { ...useRender, text: "Also takes any header attribute. More on render in" },
    },
    {
      component: "CheckoutSummaryBar",
      rows: { ...bar, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "CheckoutMain",
      rows: { ...main, render: renderRow },
      inherits: renderNote("div"),
    },
    {
      component: "CheckoutAside",
      rows: {
        children: { type: "ReactNode", description: "What stands below the summary." },
        render: renderRow,
      },
      inherits: renderNote("div"),
    },
    {
      component: "CheckoutContact",
      rows: { ...contact, render: renderRow },
      inherits: sectionNote,
    },
    {
      component: "CheckoutAddress",
      rows: { ...address, render: renderRow },
      inherits: sectionNote,
    },
    {
      component: "CheckoutDelivery",
      rows: { ...delivery, render: renderRow },
      inherits: sectionNote,
    },
    {
      component: "CheckoutPayment",
      rows: { ...payment, render: renderRow },
      inherits: sectionNote,
    },
    {
      component: "CheckoutGroup",
      rows: { ...groupRows("none"), render: renderRow },
      inherits: sectionNote,
    },
    {
      component: "CheckoutPlaceOrder",
      rows: placeOrder,
      inherits: {
        text: 'Its amount is the frame\'s total and its action "order" unless you say otherwise. Also takes every prop of Pay Button but onPay. See',
        label: "Pay Button",
        href: "/docs/components/pay-button/",
      },
    },
    {
      component: "useCheckoutDraft",
      rows: {
        key: {
          type: "string | undefined",
          description:
            "Names the draft. undefined while you don't know yet whose it is. With another key the fields begin anew.",
        },
        values: {
          type: "CheckoutValues",
          description: "Given back: what has been entered so far, by the names of the fields.",
        },
        restored: {
          type: "boolean",
          description: "Given back: whether the fields were filled in again after a reload.",
        },
        clear: {
          type: "() => void",
          description: "Given back: empties the fields and forgets the draft.",
        },
        keep: {
          type: "(values: CheckoutValues) => void",
          description:
            'Given back: keeps what a field of your own holds. Names that begin with "payment" are never kept.',
        },
      },
    },
  ],
  variants: null,
  size: {
    limit: 5000,
    why: "Twelve parts that make a whole page, with the names of all its fields, a draft of them, and an order that is placed once.",
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the fields in the order in which they stand." },
    {
      keys: "Enter in a field",
      action: "Places the order, when all fields are right. Else the first wrong one is shown.",
    },
  ],
  accessibility:
    "Each group is a region with a heading, and every field about a person says to the browser what it may fill in. What is optional says so. After sending, wrong fields are named beside them, and an Error Summary in the form takes the focus and links to each. A line that says what was filled in again is read out when it comes, and after Start afresh the focus goes to the column of the fields. The bar and the aside hold the same summary, and only the one you see is read. Pass render={<main />} to CheckoutMain when your page has no other main.",
  motion: "Nothing moves by itself. The bar unfolds at once.",
  variables: [
    {
      name: "--glowyx-checkout-parts-surface",
      type: "color",
      default: "var(--background)",
      description: "The ground of the page.",
      part: "checkout-frame",
    },
    {
      name: "--glowyx-checkout-parts-aside",
      type: "color",
      default: "var(--muted)",
      description: "The ground of the aside, and of the bar on a narrow page.",
      part: ["checkout-summary-bar", "checkout-aside"],
    },
  ],
} as const satisfies Item;
