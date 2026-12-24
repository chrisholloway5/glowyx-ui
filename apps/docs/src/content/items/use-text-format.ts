import type { UseTextFormatOptions, UseTextFormatReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseTextFormatOptions> = {
  format: {
    type: "(value: string) => string",
    description: "Writes a value as people should see it.",
  },
  parse: {
    type: "(text: string) => string",
    default: "every character that isRaw takes",
    description:
      "Reads the value out of what was typed or pasted. Here you refuse a character, cut what is too long, or turn letters into capitals.",
  },
  isRaw: {
    type: "(char: string) => boolean",
    default: "letters and digits",
    description:
      "Whether a character belongs to the value, and not only to its format. The caret is kept by counting these.",
  },
  when: {
    type: '"input" | "blur"',
    default: '"input"',
    description:
      "Formats with each character, or once the focus leaves. The value changes with each character either way.",
  },
  value: {
    type: "string",
    description: "The value without its format, when you keep it yourself.",
  },
  defaultValue: {
    type: "string",
    default: '""',
    description: "The value to begin with, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called with the new value, without its format, whenever people change it.",
  },
};

const rows: PropDocs<UseTextFormatReturn> = {
  value: { type: "string", description: "The formatted text." },
  ref: {
    type: "RefCallback<HTMLInputElement>",
    description: "Finds the input, to put the caret in its place.",
  },
  onChange: {
    type: "ChangeEventHandler<HTMLInputElement>",
    description: "Reads what was typed, pasted or filled in by the browser.",
  },
  onCompositionStart: {
    type: "CompositionEventHandler<HTMLInputElement>",
    description: "Leaves the text alone while an input method works on a word.",
  },
  onCompositionEnd: {
    type: "CompositionEventHandler<HTMLInputElement>",
    description: "Formats the word once it is finished.",
  },
  onBlur: {
    type: "FocusEventHandler<HTMLInputElement>",
    description: 'Formats the text with when="blur".',
  },
};

export default {
  kind: "hook",
  id: "use-text-format",
  title: "useTextFormat",
  description:
    "Formats a text while people type it, keeps the caret in its place, and gives you the plain value.",
  category: "hooks",
  keywords: ["mask", "input mask", "format input", "caret", "cursor", "grouping", "cleave"],
  imports: ["Input", "useTextFormat"],
  usage:
    'const inFours = (digits: string) => digits.replace(/(.{4})(?=.)/g, "$1 ");\n\nexport function MembershipNumber() {\n  const input = useTextFormat({\n    format: inFours,\n    parse: (text) => text.replace(/\\D/g, "").slice(0, 12),\n    onValueChange: (digits) => console.log(digits),\n  });\n\n  return <Input {...input} aria-label="Membership number" inputMode="numeric" />;\n}',
  clientUsage: true,
  examples: ["use-text-format-basic", "use-text-format-blur", "use-text-format-unit"],
  exampleTitles: {
    "use-text-format-blur": "When the focus leaves",
    "use-text-format-unit": "With a unit",
  },
  notes: [
    {
      id: "own-letters",
      title: "Letters that your format adds",
      text: 'Letters and digits count as the value. If `format` adds some of its own, such as "km" or "+49", say with `isRaw` which characters are the value\'s. Where that can\'t be told from one character alone, take it out in `parse`.',
      code: 'useTextFormat({\n  format: (digits) => digits && digits + " km",\n  isRaw: (char) => /\\d/.test(char),\n});',
    },
    {
      id: "form",
      title: "In a form",
      text: "An input sends the text it shows, spaces and all. To send the plain value, leave `name` off the input and give it to a hidden one.",
      code: '<Input {...input} />\n<input type="hidden" name="membership" value={digits} />',
    },
    {
      id: "own-handlers",
      title: "Handlers of your own",
      text: "Spread the hook's props last, or call its handler from yours. An `onBlur` that replaces the hook's stops the text from being formatted when the focus leaves.",
      code: "<Input\n  {...input}\n  onBlur={(event) => {\n    input.onBlur(event);\n    save();\n  }}\n/>",
    },
    {
      id: "limits",
      title: "What to expect",
      text: "The browser's undo doesn't know about text that a script has written, so Ctrl+Z may skip a step. An input method, which most keyboards on Android are for letters, is left alone until its word is finished. On a page that is read from the right, give an input with groups of digits `dir=\"ltr\"`, or the groups change places.",
    },
  ],
  signature: "useTextFormat(options: UseTextFormatOptions): UseTextFormatReturn",
  parameters: {
    "options.format": options.format,
    "options.parse": options.parse,
    "options.isRaw": options.isRaw,
    "options.when": options.when,
    "options.value": options.value,
    "options.defaultValue": options.defaultValue,
    "options.onValueChange": options.onValueChange,
  },
  returns: {
    type: "UseTextFormatReturn",
    description: "Props to spread on an Input or a plain input.",
    rows,
  },
  accessibility:
    "Nobody should have to type the format: take the value with spaces, dashes or neither, and say in the field's description how long it is. A character that is refused goes without a sound, so refuse only what can't belong there. Screen readers may read a text again when it changes under the caret; for a long one, or one with letters, `when=\"blur\"` is calmer.",
} as const satisfies Item;
