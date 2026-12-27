import type { AddressFormFieldOwnProps, AddressFormOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<AddressFormOwnProps> = {
  value: {
    type: "AddressFormValue",
    description:
      'The address, when you keep it yourself: name, line1, city and so on. An empty country is "".',
  },
  defaultValue: {
    type: "AddressFormValue",
    default: '{ country: "" }',
    description:
      'What it starts with, and goes back to when its form resets. Give it at least the country you send to most: { country: "DE" }.',
  },
  onValueChange: {
    type: '(address: AddressFormValue, details: { reason: "input" | "lookup" | "postal-code", fields }) => void',
    description:
      "Called with the whole address at every change. It holds only what its country has a use for.",
  },
  countries: {
    type: "readonly CountryCode[]",
    description:
      "The countries to choose from. A single one needs no list, and none is shown. All, when left out.",
  },
  first: {
    type: "readonly CountryCode[]",
    description: "The likely ones, on top of the list.",
  },
  legend: { type: "ReactNode", description: "The name of the group, above the fields." },
  autoComplete: {
    type: '"on" | "off" | "shipping" | "billing"',
    default: '"on"',
    description:
      "What the browser may fill in: a delivery address, a billing address, either or nothing.",
  },
  onLookup: {
    type: "(query, country, signal) => Promise<AddressFormSuggestion[]>",
    description:
      "Turns the first line into a search. A suggestion has an id, a label, and its address or a function that asks for it.",
  },
  onPostalCode: {
    type: "(code, country, signal) => Promise<{ city?, region? } | null>",
    description:
      "Gives the city and the region of a postcode. They are filled in while empty; what people have typed stays.",
  },
  errors: {
    type: "Partial<Record<AddressField, ReactNode>>",
    description:
      "What your server says about a field. It goes when the field is corrected, until new errors come.",
  },
  hideFields: {
    type: "readonly AddressField[]",
    description: "Parts it doesn't ask for. They stay in the address as they are.",
  },
  name: {
    type: "string",
    description:
      'Begins the names that a form sends: "shipping" gives shipping.city. Without it the name is city.',
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of the fields: 32, 40 or 44px.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes all of it out of use. Nothing is sent then.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the countries' names. The visitor's, when left out.",
  },
  container: {
    type: "HTMLElement | ShadowRoot | RefObject",
    description: "Where the lists are put, for a page in a shadow root. The body, when left out.",
  },
  labels: {
    type: "Partial<AddressFormLabels>",
    description:
      "The words, for another language: parts, optional, addLine, chooseRegion, chooseCountry, countries, postalCodeHint, postalCodeCheck, missing, changed, filled, search, byHand, results and searchFailed.",
  },
  children: {
    type: "ReactNode",
    description: "Your own layout of AddressFormFields in place of the country's.",
  },
};

const field: PropDocs<AddressFormFieldOwnProps> = {
  field: {
    type: '"name" | "company" | "line1" | "line2" | "line3" | "district" | "city" | "region" | "postalCode" | "country"',
    required: true,
    description: "The part of the address. Where its country has no use for it, nothing is drawn.",
  },
  label: {
    type: "ReactNode",
    description: "Its name. What the country calls it, when left out.",
  },
  description: {
    type: "ReactNode",
    description: "A line below it. The postcode has one of its own: an example.",
  },
  required: {
    type: "boolean",
    description:
      "Whether it has to be filled in. By itself that is the name, and what the country's mail needs.",
  },
};

export default {
  kind: "component",
  id: "address-form",
  title: "Address Form",
  description:
    "Address fields that follow the chosen country: their order, names and what is needed.",
  category: "commerce",
  keywords: [
    "shipping address",
    "billing address",
    "checkout form",
    "address autocomplete",
    "postcode",
    "country fields",
  ],
  imports: ["AddressForm"],
  usage:
    '<AddressForm\n  legend="Delivery address"\n  name="shipping"\n  autoComplete="shipping"\n  defaultValue={{ country: "US" }}\n/>',
  examples: [
    "address-form-basic",
    "address-form-lookup",
    "address-form-shipping-and-billing",
    "address-form-with-errors",
  ],
  exampleTitles: {
    "address-form-lookup": "Find an address by typing",
    "address-form-shipping-and-billing": "Delivery and invoice",
    "address-form-with-errors": "With errors from a server",
  },
  notes: [
    {
      id: "country",
      title: "The country decides",
      text: "It asks for a state in the United States, for a prefecture in Japan and for no postcode in Hong Kong, in the order in which each writes its addresses. Only what the mail there needs is required, and the rest says that it is optional. The address your handler gets has the same parts, so a postcode that people typed for another country isn't in it; it comes back when they do.",
    },
    {
      id: "services",
      title: "Your address service",
      text: "`onLookup` and `onPostalCode` ask your server, which asks the service you use. Both get the country and a signal to hand to `fetch`, an old answer never replaces a newer one, and people can always type the address by hand. The browser's own suggestions stay away while they search, as they would lie over yours. If your service gives the parts only for the address that was chosen, `address` is a function.",
      code: '<AddressForm\n  onLookup={async (q, country, signal) => {\n    const answer = await fetch("/api/addresses?" + new URLSearchParams({ q, country }), { signal });\n    const found = await answer.json();\n    return found.map(({ id, text }) => ({\n      id,\n      label: text,\n      address: async (signal) => (await fetch("/api/addresses/" + id, { signal })).json(),\n    }));\n  }}\n/>',
    },
    {
      id: "postcode",
      title: "A strange postcode is a question",
      text: "When people leave the field and the code has another shape than its country's, a line below it asks if it is right. It never blocks the form: new codes come up all the time, and people know their own.",
    },
    {
      id: "own-layout",
      title: "A layout of your own",
      text: "Pass `AddressFormField`s as children. Each is one part, drawn only where the country has a use for it. A `FormGrid` around them puts them beside each other.",
      code: '<AddressForm legend="Delivery address" defaultValue={{ country: "DE" }}>\n  <AddressFormField field="company" required />\n  <FormGrid>\n    <AddressFormField field="postalCode" />\n    <AddressFormField field="city" />\n  </FormGrid>\n</AddressForm>',
    },
  ],
  props: [
    {
      component: "AddressForm",
      rows: props,
      inherits: everyPropOf("fieldset", "Base UI's Fieldset"),
    },
    {
      component: "AddressFormField",
      rows: field,
      inherits: everyPropOf("field", "Base UI's Field"),
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      state: ["empty", "filled", "with lookup", "with errors", "disabled", "one country"],
    },
  },
  size: {
    limit: 6000,
    why: "It moves what was typed from one country's fields to another's, and holds the search for an address, the place of a postcode and the words for all of it.",
  },
  keyboard: [
    { keys: "Tab", action: "Goes from field to field, in the order the country writes them." },
    { keys: "Arrow down", action: "Goes into the addresses that the search has found." },
    { keys: "Enter", action: "Takes the address in focus. Without one, it sends the form." },
    { keys: "Escape", action: "Closes a list and leaves what was typed." },
  ],
  accessibility:
    "A fieldset with your legend. Every field has a label that can be seen, and a token by which browsers and other tools fill it in. The focus stays on the country while the other fields change, and a screen reader hears “Fields changed for Japan”. What is missing or wrong is said at its field. On a phone the country is the browser's own list, and a postcode of figures brings up the figures.",
  motion:
    "After another country is chosen the other fields fade in over 150ms. With reduced motion they are there at once.",
} as const satisfies Item;
