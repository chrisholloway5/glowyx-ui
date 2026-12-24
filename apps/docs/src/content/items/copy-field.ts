import type { CopyFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<CopyFieldOwnProps> = {
  value: {
    type: "string",
    description:
      'Required. The text to take away. With loadSecret it is the short form that shows, such as "sk_…4f2a".',
  },
  label: {
    type: "string",
    description:
      'What it is, such as "API key": the name of the text, and part of the names of its buttons. In a Field, give both the FieldLabel and this the same words.',
  },
  secret: {
    type: "boolean",
    default: "false",
    description:
      "Shows only the ends of the text, and a button that shows all of it. On with loadSecret.",
  },
  ends: {
    type: "{ start: number; end: number }",
    default: "{ start: 3, end: 4 }",
    description:
      "How many characters of a hidden secret show. One shorter than twice as many shows none.",
  },
  loadSecret: {
    type: "() => Promise<string>",
    description:
      "Fetches the secret when it is shown or copied, so that the page doesn't hold it before.",
  },
  revealed: {
    type: "boolean",
    description: "Whether the secret shows. Use with onRevealedChange to control it.",
  },
  defaultRevealed: {
    type: "boolean",
    default: "false",
    description: "Whether it shows at the start, such as right after it was made.",
  },
  onRevealedChange: {
    type: "(revealed: boolean, details) => void",
    description:
      'Runs when the secret is shown or hidden. details.reason is "press", "timeout", "page-hidden", "copy-refused" or "load-failed".',
  },
  hideAfter: {
    type: "number",
    default: "30000",
    description: "How long a secret shows, in milliseconds. Infinity keeps it there.",
  },
  wrap: {
    type: "boolean",
    default: "false",
    description: "Breaks a long text over several lines, anywhere. A secret stays on one.",
  },
  actions: {
    type: "ReactNode",
    description: "More buttons at the end, each an InputGroupButton.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "32, 40 or 44px high." },
  variant: {
    type: '"outline" | "soft" | "plain"',
    default: '"outline"',
    description:
      "A border, a soft fill, or neither until it has the focus. A FieldVariantProvider sets it for all fields inside.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes the text and the buttons out of use.",
  },
  onCopied: {
    type: "(text: string) => void",
    description: "Runs with the whole text once a press on the button has copied it.",
  },
  onLoadError: {
    type: "(error: unknown) => void",
    description: "Runs with what loadSecret threw. The field says itself that it failed.",
  },
  labels: {
    type: "Partial<CopyFieldLabels>",
    description:
      "The words, for another language: copy, copied, refused, show, hide, hidden and loadFailed.",
  },
  className: { type: "string", description: "Styles the frame around the text and the buttons." },
};

export default {
  kind: "component",
  id: "copy-field",
  title: "Copy Field",
  description: "Shows a link, a key or a command to take away, with a button that copies it.",
  category: "forms",
  keywords: ["copy input", "share link", "API key", "secret", "token", "clipboard", "snippet"],
  imports: ["CopyField"],
  usage: '<CopyField label="Invitation link" value="https://example.com/join/27" />',
  examples: [
    "copy-field-basic",
    "copy-field-secret",
    "copy-field-loaded",
    "copy-field-renew",
    "copy-field-wrapped",
  ],
  exampleTitles: {
    "copy-field-secret": "A secret",
    "copy-field-loaded": "A secret from the server",
    "copy-field-renew": "With a button for a new one",
    "copy-field-wrapped": "Over several lines",
  },
  notes: [
    {
      id: "secrets",
      title: "What secret does, and what it doesn't",
      text: "`secret` hides a text from people who look over a shoulder. It is still in the page, where any script can read it. To keep it out, send only the short form as `value` and fetch the rest with `loadSecret`, which runs when somebody shows or copies it. The field forgets the secret when it hides it.",
      code: '<CopyField\n  label="API key"\n  value={key.shortForm}\n  loadSecret={() => fetchKey(key.id)}\n/>',
    },
    {
      id: "refused",
      title: "When the browser doesn't copy",
      text: "Some browsers refuse, in a frame for example. The field then marks the text and names the keys that copy it, in place of a tick that isn't true. A secret is shown for that.",
    },
    {
      id: "no-control",
      title: "Not part of a form",
      text: "It submits nothing, so don't put a `name` on a Field around it. For a value that belongs to the form, use an Input with `readOnly`.",
    },
  ],
  props: [
    { component: "CopyField", rows: ownProps, inherits: everyPropOf("input", "Base UI Input") },
  ],
  variants: {
    axes: {
      content: ["text", "secret"],
      variant: ["outline", "soft", "plain"],
      size: ["sm", "md", "lg"],
      lines: ["one", "wrapped"],
      state: ["default", "revealed", "disabled"],
    },
    except: [
      { when: { content: ["text"], state: ["revealed"] }, why: "It is never hidden." },
      { when: { content: ["secret"], lines: ["wrapped"] }, why: "A secret stays on one line." },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the text, all of it marked, and then to each button." },
    {
      keys: "Ctrl+C or ⌘C",
      action: "Copies what is marked. While a secret is hidden, copies the whole secret.",
    },
    { keys: "Enter or Space", action: "On a button: shows, hides or copies." },
  ],
  accessibility:
    "The text is a read-only input with a name, so it can be reached, read and marked by keys. The copy button keeps its name, and Copied is said once for each press. A hidden secret is described as hidden, with its last characters. The text runs from left to right on every page, as links and keys do.",
  motion:
    "The tick draws itself in about 300 ms and goes after two seconds. With reduced motion it is there at once.",
} as const satisfies Item;
