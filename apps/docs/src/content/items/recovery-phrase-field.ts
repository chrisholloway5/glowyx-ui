import type { RecoveryPhraseFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<RecoveryPhraseFieldOwnProps> = {
  length: {
    type: "number",
    default: "12",
    description: "How many words the phrase has.",
  },
  words: {
    type: "readonly string[]",
    description: "The words that exist. Without it none is marked wrong.",
  },
  value: {
    type: "readonly string[]",
    description: "The words, when you keep them yourself.",
  },
  defaultValue: {
    type: "readonly string[]",
    description: "The words at the start.",
  },
  onValueChange: {
    type: "(words: string[], details: { complete, valid }) => void",
    description: "Runs when a word changes, with one text for each field.",
  },
  check: {
    type: "(words) => boolean | string | Promise<boolean | string>",
    description: "Says whether the whole is right.",
  },
  covered: {
    type: "boolean",
    default: "true",
    description: "Dots for a word until its field has the focus.",
  },
  name: {
    type: "string",
    description: "The name of the fields in a form: one value for each word.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of the fields.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes the fields out of use.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows, and changes nothing.",
  },
  labels: {
    type: "Partial<Labels>",
    description: "The words, for another language.",
  },
};

export default {
  kind: "component",
  id: "recovery-phrase-field",
  title: "Recovery Phrase Field",
  description: "Takes the twelve or twenty-four words that bring back a key, and checks the whole.",
  category: "forms",
  keywords: ["seed phrase", "mnemonic", "backup words", "wallet recovery", "24 words"],
  imports: ["RecoveryPhraseField"],
  usage:
    'export function Restore({ words }: { words: string[] }) {\n  return <RecoveryPhraseField length={12} words={words} name="phrase" />;\n}',
  examples: ["recovery-phrase-field-basic", "recovery-phrase-field-checked"],
  exampleTitles: {
    "recovery-phrase-field-basic": "Twelve words",
    "recovery-phrase-field-checked": "With a check of the whole",
  },
  notes: [
    {
      id: "secret",
      title: "Keep it at home",
      text: "A recovery phrase opens everything it protects. Send it nowhere unless the person knows where it goes and why, keep it out of logs and analytics, and prefer to use it in the browser. No word stands in the page's HTML, neither here nor from a server. The fields ask the browser not to remember, correct or capitalize them; an extension can still read them.",
    },
    {
      id: "list",
      title: "The word list is yours",
      text: "Glowyx UI brings no list. Pass the 2,048 words of your standard as words, in small letters. Without words any word goes and nothing is offered. Large letters and the two ways to write an accent make no difference.",
    },
    {
      id: "check",
      title: "Checking the whole",
      text: "check runs when every word is there and known. It gives true, or false or a text that says what is wrong; nothing at all counts as wrong.",
    },
  ],
  props: [{ component: "RecoveryPhraseField", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { size: ["sm", "md", "lg"] } },
  keyboard: [
    { keys: "Arrow down, Arrow up", action: "To the next or the previous offered word." },
    {
      keys: "Enter, Space",
      action:
        "Takes the word and goes to the next field. A word that only looks like the typed one is taken when an arrow has chosen it.",
    },
    { keys: "Backspace", action: "In an empty field: back to the one before." },
    { keys: "Escape", action: "Closes the list." },
  ],
  accessibility:
    "A group with a field for each word, named by its number, such as Word 3 of 12. The field with the focus is a combobox with one list of words. Messages name the number of a word, never the word: after a paste, that words 2 and 7 are not in the list.",
} as const satisfies Item;
