import type { PasswordFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import type { PropDocs } from "../types.ts";

const passwordFieldProps: PropDocs<PasswordFieldOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Button's: 32, 40 or 44 pixels.",
  },
  variant: fieldVariantRow,
  revealed: {
    type: "boolean",
    description: "Whether the password can be read, when you control it.",
  },
  defaultRevealed: {
    type: "boolean",
    default: "false",
    description: "Whether it can be read at the start.",
  },
  onRevealedChange: {
    type: "(revealed: boolean, details: { reason, event }) => void",
    description:
      'Runs when the button is pressed, and when a form hides the password. reason is "press", "submit" or "reset".',
  },
  showCapsLock: {
    type: "boolean",
    default: "true",
    description: "Whether a mark shows that Caps Lock is on.",
  },
  passwordRules: {
    type: "string",
    description:
      'What Safari\'s password generator has to respect, such as "minlength: 12; required: digit;".',
  },
  labels: {
    type: "{ show, hide, shown, hidden, capsLock }",
    description:
      'The words, for another language. Defaults: "Show password", "Hide password", "Password is shown", "Password is hidden", "Caps Lock is on".',
  },
  className: { type: "string", description: "Styles the frame around the input and the button." },
};

export default {
  kind: "component",
  id: "password-field",
  title: "Password Field",
  description: "A password input with a button that shows or hides what was typed.",
  category: "forms",
  keywords: [
    "password input",
    "sign in",
    "show password",
    "hide password",
    "reveal",
    "caps lock",
    "eye",
  ],
  imports: ["Field", "FieldLabel", "PasswordField"],
  usage:
    'export function SignInPassword() {\n  return (\n    <Field name="password">\n      <FieldLabel>Password</FieldLabel>\n      <PasswordField required />\n    </Field>\n  );\n}',
  picture: { example: "password-field-controlled" },
  examples: ["password-field-basic", "password-field-new", "password-field-controlled"],
  exampleTitles: {
    "password-field-new": "A new password",
    "password-field-controlled": "Two passwords at once",
  },
  notes: [
    {
      id: "autocomplete",
      title: "For password managers",
      text: 'It has `autoComplete="current-password"`. Set `"new-password"` where somebody makes one up, so that the browser offers a strong password and not the old one. Put the user name or the email in the same form, with `autoComplete="username"`.',
    },
    {
      id: "length",
      title: "No maxLength",
      text: "A field that cuts a long password as it is pasted locks people out: they never see that some of it is missing. Refuse one that is too long in the Field's `validate`, with a message.",
    },
    {
      id: "submit",
      title: "When the form is sent",
      text: "A password that is shown stands in a text field, and browsers remember what is sent from those. So it is hidden the moment its form is submitted, and after a reset. A script that calls `form.submit()` passes that by: use `requestSubmit()`.",
    },
  ],
  props: [
    {
      component: "PasswordField",
      rows: passwordFieldProps,
      inherits: {
        text: "Every other prop but type goes to the input, and so does ref. See",
        label: "Input",
        href: "/docs/components/input/",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      state: ["default", "revealed", "invalid", "disabled", "read-only"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves from the input to the button." },
    { keys: "Enter or Space", action: "On the button, shows or hides the password." },
  ],
  accessibility:
    'The button is named for what it does next, "Show password" or "Hide password", so it has no pressed state beside that. The new state is announced. Caps Lock is announced once when it is noticed, not at each key. While the password is shown it is in a font in which l, I and 1 differ, and O and 0.',
  motion:
    "The line through the eye draws itself in 180 ms; with reduced motion it is there at once.",
} as const satisfies Item;
