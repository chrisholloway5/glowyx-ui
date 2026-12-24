import type {
  PaymentFieldFrameOwnProps,
  PaymentFieldRowOwnProps,
  UseTokenStylesOptions,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const variantRow = (fallback: string): PropRow => ({
  type: '"outline" | "soft" | "plain"',
  default: '"outline"',
  description: `The look, as Input's. Default: outline, or what ${fallback} says.`,
});

const frameProps: PropDocs<PaymentFieldFrameOwnProps> = {
  label: {
    type: "ReactNode",
    description:
      "What the field asks for. Your provider's own input needs the same name, set in its options.",
  },
  focused: {
    type: "boolean",
    default: "false",
    description:
      "The field inside has the focus. Set it from your provider's focus and blur events.",
  },
  invalid: {
    type: "boolean",
    description:
      "What was typed is wrong. Say it when the field is left, not at the first digit. Default: whether there is an error.",
  },
  complete: {
    type: "boolean",
    description:
      "What was typed is whole. A check fades in at the end, whose room is kept as soon as this is true or false.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Draws the field as out of use. Disable your provider's field as well.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "The provider's field is on its way: a grey line holds its place, and the height stays.",
  },
  error: {
    type: "ReactNode",
    description: "What is wrong, in words. It is shown below, and read out once when it appears.",
  },
  notice: {
    type: "ReactNode",
    description:
      "Stands in the place of the field, for one that didn't load: a sentence and a button to try again. It is read out when it appears.",
  },
  onLabelPress: {
    type: "() => void",
    description:
      "Runs when the label or the room around the field is pressed. Move the focus into the field here.",
  },
  start: { type: "ReactNode", description: "Before the field, such as a Payment Mark." },
  end: { type: "ReactNode", description: "After the field." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, as Input's: 32, 40 or 44px. In a row, the row's.",
  },
  variant: variantRow("the row or a FieldVariantProvider around it"),
  minHeight: {
    type: "number | string",
    description:
      "The least height, for a provider's field with several lines. A number is in pixels.",
  },
  completeLabel: {
    type: "string",
    default: '"Complete"',
    description: "What a screen reader says for the check.",
  },
  children: {
    type: "ReactNode",
    description:
      "The element that your provider puts its field into. It stays on the page while loading.",
  },
};

const rowProps: PropDocs<PaymentFieldRowOwnProps> = {
  label: {
    type: "ReactNode",
    description: "The one label that is seen. The frames' own labels are read by screen readers.",
  },
  onLabelPress: {
    type: "() => void",
    description: "Runs when the label is pressed. Move the focus into the first field here.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of all frames.",
  },
  variant: variantRow("a FieldVariantProvider around it"),
  children: {
    type: "ReactNode",
    description: "Two or more PaymentFieldFrame, the one for the number first.",
  },
};

const styleOptions: Record<"ref", PropRow> & PropDocs<UseTokenStylesOptions> = {
  ref: {
    type: "RefObject<Element | null>",
    description:
      "The first argument: an element whose tokens count, for a page that is dark in one part only. Default: the body.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "In the second argument: the size of the frame, which sets the size of the text.",
  },
};

export default {
  kind: "component",
  id: "payment-field-frame",
  title: "Payment Field Frame",
  description: "Makes a payment provider's own card fields look and behave like your other fields.",
  category: "commerce",
  keywords: ["credit card", "card number", "checkout", "hosted fields", "iframe", "cvc", "expiry"],
  imports: ["PaymentFieldFrame"],
  usage:
    'export function CardNumber() {\n  return (\n    <PaymentFieldFrame label="Card number" loading>\n      {/* Your provider puts its field in here. */}\n      <div id="card-number" />\n    </PaymentFieldFrame>\n  );\n}',
  examples: [
    "payment-field-frame-basic",
    "payment-field-frame-states",
    "payment-field-frame-row",
    "payment-field-frame-theme",
    "payment-field-frame-not-loaded",
  ],
  exampleTitles: {
    "payment-field-frame-basic": "With a provider's field",
    "payment-field-frame-states": "Every state",
    "payment-field-frame-row": "Number, date and code in one",
    "payment-field-frame-theme": "Your theme for the provider",
    "payment-field-frame-not-loaded": "A field that didn't load",
  },
  notes: [
    {
      id: "why-no-input",
      title: "Why there is no card input",
      text: "A page that takes card numbers itself has to meet the strictest rules of the card industry. With your provider's fields the numbers go from its frame to its servers, and your page never sees them. So this library has no input for a card's number, date or code. What is typed in the examples goes nowhere.",
    },
    {
      id: "wire-it",
      title: "Connect it to your provider",
      text: "A page can't look into a frame of another site. So take the provider's events for ready, focus, blur and change, and set `loading`, `focused`, `complete` and `error` from them. In `onLabelPress`, call its function that moves the focus.",
      code: 'const field = provider.create("cardNumber");\nfield.mount(mount.current);\nfield.on("ready", () => setLoading(false));\nfield.on("focus", () => setFocused(true));\nfield.on("blur", () => setFocused(false));\n\n<PaymentFieldFrame\n  label="Card number"\n  loading={loading}\n  focused={focused}\n  onLabelPress={() => field.focus()}\n>\n  <div ref={mount} />\n</PaymentFieldFrame>',
    },
    {
      id: "names",
      title: "Name the provider's input",
      text: "The label here can't name an input in another site's frame. Look for an option such as a label or a title in your provider's settings, and give it the same words, in the language of your page.",
    },
    {
      id: "theme-values",
      title: "Colours the provider understands",
      text: "Its frame knows neither your CSS variables nor your fonts. `useTokenStyles` gives the current colours as `rgb(…)`, the font and its size, and gives new ones when the theme changes. It is `null` until the first look. A font that your page loads itself has to be loaded through the provider's options too.",
      code: "const styles = useTokenStyles();\n\nuseEffect(() => {\n  if (styles) field.update({ style: { base: { color: styles.color, fontSize: styles.fontSize } } });\n}, [styles]);",
    },
  ],
  props: [
    { component: "PaymentFieldFrame", rows: frameProps, inherits: renderNote("div") },
    { component: "PaymentFieldRow", rows: rowProps, inherits: renderNote("div") },
    { component: "useTokenStyles", rows: styleOptions },
  ],
  variants: {
    axes: {
      variant: ["outline", "soft", "plain"],
      size: ["sm", "md", "lg"],
      joined: ["single", "row"],
      state: ["default", "focused", "complete", "invalid", "disabled", "loading"],
    },
    except: [
      {
        when: { variant: ["soft", "plain"], joined: ["row"] },
        why: "The frames of a row share their borders, which these two don't have.",
      },
    ],
  },
  accessibility:
    "Each frame is a group with the label as its name, and an error describes it. The label isn't a label element, which can't reach into another site's frame, so the provider's input has to be named there. An error and a notice are read out once, politely, when they appear. The focus ring is as strong as every field's, and an outline in forced colours. While loading, the group is marked as busy and the field can't be reached.",
  motion:
    "The check fades in within 150 ms. The grey line pulses while the field loads. With reduced motion both stand still.",
} as const satisfies Item;
