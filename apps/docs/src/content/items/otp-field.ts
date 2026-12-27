import type { OTPFieldOwnProps, OTPFieldProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, everyPropOf, partsNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<OTPFieldOwnProps> = {
  length: { type: "number", default: "6", description: "How many characters the code has." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The boxes: sm 36px, md 40px, lg 48px. On a narrow page they give way.",
  },
  variant: {
    type: '"separate" | "joined" | "line"',
    default: '"separate"',
    description:
      "Boxes with space between them, boxes that share their borders, or a line under each character.",
  },
  groups: {
    type: "readonly number[]",
    description:
      "How many boxes stand together, with a dash between the groups: [3, 3]. Boxes that it leaves out make a last group.",
  },
  slotLabel: {
    type: "(index: number, length: number) => string",
    description:
      'The name of each box but the first, which has the field\'s. Default: "Character 2 of 6".',
  },
  inputRef: {
    type: "Ref<HTMLInputElement>",
    description:
      "The first box, to focus the field from code. ref is the element around all of them.",
  },
};

const otherProps = {
  value: { type: "string", description: "The code, when you control it. Always a string: 012345." },
  defaultValue: {
    type: "string",
    default: '""',
    description: "The code at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description: "Runs with the code so far, at each change.",
  },
  onValueComplete: {
    type: "(value, details) => void",
    description:
      "Runs once for each complete code, also when somebody types the same one again after an error.",
  },
  autoSubmit: {
    type: "boolean",
    default: "false",
    description: "Sends the form when the code is complete, as its button would.",
  },
  validationType: {
    type: '"numeric" | "alpha" | "alphanumeric" | "none"',
    default: '"numeric"',
    description:
      "The characters it takes, and the keyboard that a phone shows. Digits of an Arabic or Persian keyboard become 0 to 9.",
  },
  normalizeValue: {
    type: "(value: string) => string",
    description: "Changes what is typed or pasted, to capitals for example.",
  },
  mask: {
    type: "boolean",
    default: "false",
    description: "Shows dots in place of the characters.",
  },
} satisfies Partial<PropDocs<OTPFieldProps>>;

export default {
  kind: "component",
  id: "otp-field",
  title: "OTP Field",
  description: "Boxes for a one-time code that fills from a text message, a paste or typing.",
  category: "forms",
  keywords: [
    "one-time code",
    "verification code",
    "pin input",
    "two-factor",
    "2fa",
    "sms code",
    "passcode",
  ],
  imports: ["Field", "FieldLabel", "OTPField"],
  usage:
    'export function CodeField() {\n  return (\n    <Field name="code">\n      <FieldLabel>Verification code</FieldLabel>\n      <OTPField required />\n    </Field>\n  );\n}',
  examples: ["otp-field-basic", "otp-field-groups", "otp-field-check", "otp-field-recovery"],
  exampleTitles: {
    "otp-field-groups": "Groups and looks",
    "otp-field-check": "Checked as soon as it is complete",
    "otp-field-recovery": "Letters and digits",
  },
  notes: [
    {
      id: "wrong-code",
      title: "After a wrong code",
      text: "Mark the Field with `invalid` and leave the code in place. The next key then starts a new code, so nobody has to empty six boxes first. Somebody who moves to one box changes only that character. That counts as another code when it is the last box: after a change in the middle they press the form's button.",
    },
    {
      id: "while-checking",
      title: "While you check it",
      text: "Set `readOnly` while your server answers, not `disabled`. A disabled field loses the focus, and on a phone the keyboard closes.",
    },
    {
      id: "own-layout",
      title: "A layout of your own",
      text: "Put the parts inside, as many `OTPFieldSlot` as `length` says. What stands in `OTPFieldSeparator` takes the place of the dash.",
      code: '<OTPField length={4} aria-label="Room code">\n  <OTPFieldGroup>\n    <OTPFieldSlot />\n    <OTPFieldSlot />\n  </OTPFieldGroup>\n  <OTPFieldSeparator>/</OTPFieldSeparator>\n  <OTPFieldGroup>\n    <OTPFieldSlot />\n    <OTPFieldSlot />\n  </OTPFieldGroup>\n</OTPField>',
    },
    {
      id: "one-input",
      title: "One plain input instead",
      text: "Some people find a row of boxes hard to use, with a braille display or dictation for example. An Input with the same attributes takes a code from a text message as well.",
      code: '<Input name="code" autoComplete="one-time-code" inputMode="numeric" maxLength={6} />',
    },
  ],
  props: [
    {
      component: "OTPField",
      rows: { ...ownProps, ...otherProps },
      inherits: everyPropOf("otp-field", "Base UI OTP Field"),
    },
    {
      component: "OTPFieldSlot",
      rows: {
        "aria-label": {
          type: "string",
          description: "Another name for this box. The first box always has the field's.",
        },
      },
      inherits: {
        text: "Also takes any input attribute. More on it in",
        label: "Base UI OTP Field",
        href: baseUi("otp-field"),
      },
    },
    {
      component: "OTPFieldGroup and OTPFieldSeparator",
      rows: { render: renderRow },
      inherits: partsNote,
    },
  ],
  variants: {
    axes: {
      variant: ["separate", "joined", "line"],
      size: ["sm", "md", "lg"],
      length: [4, 6],
      groups: ["none", "halves"],
      state: ["empty", "filled", "invalid", "disabled", "masked"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves into the field, to the first empty box, and out of it." },
    { keys: "Left or Right Arrow", action: "Moves to the box before or after." },
    { keys: "Home or End", action: "Moves to the first box, or to the first empty one." },
    {
      keys: "Backspace",
      action:
        "Takes out the character, and those after it move up. In an empty box, goes back one and takes out that.",
    },
    { keys: "Delete", action: "Takes out the character, and those after it move up." },
    { keys: "Ctrl or Cmd + Backspace", action: "Clears the whole code." },
  ],
  accessibility:
    'The first box has the name of the field, from FieldLabel, `aria-label` or `aria-labelledby`, and the others say their place. The description and the error belong to the group, so they aren\'t read again at each box. Codes run from left to right on a right-to-left page too, as people write them there; only with `validationType="none"` do the boxes follow the page.',
  motion: "Borders change colour over 150 ms; at once with reduced motion. Nothing moves.",
  size: {
    limit: 3_100,
    why: "It finds the code in a whole message that was pasted, takes another try over a full field, and follows the keyboards of phones and the input methods.",
  },
  variables: [
    {
      name: "--glowyx-otp-field-size",
      default: "2.5rem",
      description: "The height of a box, and the most width of it.",
      part: "otp-field-slot",
    },
    {
      name: "--glowyx-otp-field-gap",
      default: "0.5rem",
      description: "The space between two boxes that don't touch.",
      part: "otp-field-group",
    },
    {
      name: "--glowyx-otp-field-radius",
      type: "radius",
      default:
        "var(--glowyx-fields-corner, var(--glowyx-radius-field, calc(var(--radius) * 0.875)))",
      description: "The corner of a box, and of both ends of a `joined` row.",
      part: "otp-field-slot",
    },
  ],
} as const satisfies Item;
