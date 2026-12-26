import type { CharacterCountOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const characterCountProps: PropDocs<CharacterCountOwnProps> = {
  max: {
    type: "number",
    description: "The most there should be. Nothing stops people from typing more.",
  },
  unit: {
    type: '"characters" | "words" | "code-units" | "bytes"',
    default: '"characters"',
    description:
      'What is counted. An emoji is one character, however it is built. "code-units" is JavaScript\'s length and "bytes" is UTF-8, for a database column that counts so.',
  },
  threshold: {
    type: "number",
    default: "0",
    description:
      "Shows the count only from this part of max on: 0.8 is 80%. Its place is kept free, so nothing moves.",
  },
  variant: {
    type: '"text" | "ring" | "bar"',
    default: '"text"',
    description:
      "Words, a small ring with the number in it from 90% on, or a line as wide as the field.",
  },
  value: {
    type: "string",
    description: "The text to count, for a control that isn't in the same Field or Input Group.",
  },
  format: {
    type: "({ count, max, left, unit }) => string",
    description:
      'The words, shown and read aloud. left is below 0 when there are too many. Default: "12 characters left", "3 characters too many".',
  },
  limitLabel: {
    type: "string",
    description:
      'The limit, which screen readers read with the field. It is shown until the page\'s script runs. Default: "Up to 200 characters".',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the numbers, and of the words that are counted. By default the numbers follow the visitor.",
  },
};

export default {
  kind: "component",
  id: "character-count",
  title: "Character Count",
  description: "Says how many characters or words are left in a field, and when it is too many.",
  category: "forms",
  keywords: ["character counter", "word count", "max length", "remaining characters", "limit"],
  imports: ["CharacterCount", "Field", "FieldLabel", "Textarea"],
  usage:
    'export function Biography() {\n  return (\n    <Field name="bio">\n      <FieldLabel>About you</FieldLabel>\n      <Textarea />\n      <CharacterCount max={160} />\n    </Field>\n  );\n}',
  examples: [
    "character-count-basic",
    "character-count-words",
    "character-count-threshold",
    "character-count-ring",
  ],
  exampleTitles: {
    "character-count-threshold": "Only near the limit, or as a line",
    "character-count-ring": "A ring beside a button",
  },
  notes: [
    {
      id: "limit",
      title: "It counts, and doesn't stop",
      text: "Leave `maxLength` off the field. It cuts a pasted text without a word, and people don't notice what is gone. Here they see how much is too much, and shorten it themselves. To refuse a text that is too long, check it with `countText` in the Field's `validate`, and again on your server: it counts by the same rules.",
      code: '<Field validate={(value) => (countText(String(value)) > 160 ? "Shorten it a little." : null)}>',
    },
    {
      id: "where",
      title: "Where it goes",
      text: "Anywhere in the Field or the Input Group of its control, which it finds by itself, whether you control the value or not. It moves to the end of its line; to put it beside the description, wrap both in a flex row as the first example does. Elsewhere, pass the text as `value`, and say the limit in the control's own description.",
    },
    {
      id: "long",
      title: "Very long texts",
      text: "Above 10,000 characters it counts when the typing pauses, so that no key waits for it.",
    },
  ],
  props: [{ component: "CharacterCount", rows: characterCountProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      variant: ["text", "ring", "bar"],
      unit: ["characters", "words"],
      state: ["default", "near the limit", "over the limit"],
    },
    except: [
      {
        when: { variant: ["ring", "bar"], unit: ["words"] },
        why: "They show no unit, so they look the same for words.",
      },
    ],
  },
  accessibility:
    "Screen readers get the limit with the field's description. What changes at each key is hidden from them. Half a second after the typing stops they hear the count, but only near the limit: from `threshold` on, or from 80% without one. Too many shows in words and weight, not only in red; a bar gets thicker, but has no words, so give its Field an error message.",
  motion: "The ring grows and the bar gets thicker over 150 ms; at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-character-count-fill",
      type: "color",
      default: "var(--primary)",
      description: "The filled part of the bar and of the ring, as long as there is room left.",
      part: "character-count-fill",
    },
  ],
} as const satisfies Item;
