import type { InlineListOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<InlineListOwnProps> = {
  items: {
    type: "readonly ReactNode[]",
    description:
      "The names or facts: text, links or anything else that stands in a line. Or give them as children. false, null and empty texts are left out.",
  },
  type: {
    type: '"and" | "or" | "comma" | "dot" | "slash" | "line"',
    default: '"and"',
    description:
      "What stands between them. and, or and comma read as a sentence, in the words and signs of the language. dot, slash and line part facts from each other.",
  },
  max: {
    type: "number",
    description:
      "Shows so many, and says how many more there are. If only one is left over, it is simply shown. By default all are.",
  },
  more: {
    type: '"text" | "button"',
    default: '"text"',
    description: "What says how many more there are: plain text, or a button that shows them.",
  },
  moreLabel: {
    type: "(count: number) => string",
    default: '"3 more"',
    description: "The words for how many more there are.",
  },
  showMoreLabel: {
    type: "(count: number) => string",
    default: '"Show 3 more"',
    description: "What a screen reader calls the button. It has to hold the words of moreLabel.",
  },
  expanded: {
    type: "boolean",
    description: "Whether all of them are shown, when you keep that yourself.",
  },
  defaultExpanded: {
    type: "boolean",
    default: "false",
    description: "Whether all of them are shown at first.",
  },
  onExpandedChange: {
    type: "(expanded: boolean, details: { reason, event }) => void",
    description: "Called when the button asks for all of them.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the words between. By default English on the server, and the visitor's own once the page is awake.",
  },
  fallback: {
    type: "ReactNode",
    default: "null",
    description: "What is shown when there is nothing to list.",
  },
};

export default {
  kind: "component",
  id: "inline-list",
  title: "Inline List",
  description: "Names or facts in one line, joined as the language does: Ana, Ben and 3 more.",
  category: "typography",
  keywords: [
    "comma separated list",
    "and 3 more",
    "join with and",
    "Intl.ListFormat",
    "metadata row",
    "dot separator",
    "byline",
  ],
  imports: ["InlineList"],
  usage:
    'export function Byline() {\n  return <InlineList locale="en-GB" items={["Ana", "Ben", "Chen"]} />;\n}',
  examples: [
    "inline-list-people",
    "inline-list-facts",
    "inline-list-show-the-rest",
    "inline-list-languages",
  ],
  exampleTitles: {
    "inline-list-people": "Who liked it",
    "inline-list-facts": "Facts with dots between them",
    "inline-list-show-the-rest": "A button that shows the rest",
    "inline-list-languages": "The same three countries in four languages",
  },
  notes: [
    {
      id: "language",
      title: "Say which language the page has",
      text: 'Without `locale` the words between go by the visitor\'s browser: a page in English would get a German "und" there. On a page in one language, name it. Links and other elements stay whole, and their words count for the grammar: Spanish has "e" before Irlanda and "y" before Portugal.',
      code: '<InlineList locale="es" items={["Francia", "Irlanda"]} />',
    },
    {
      id: "more-in-other-languages",
      title: "The words for more",
      text: "`moreLabel` gets the number and gives the words, so that a language can bend them as it needs. The button's name for screen readers is `showMoreLabel`; let it hold the same words, because people who speak to their computer say what they see.",
      code: '<InlineList\n  locale="de"\n  max={2}\n  more="button"\n  moreLabel={(count) => `${count} weitere`}\n  showMoreLabel={(count) => `${count} weitere zeigen`}\n  items={names}\n/>',
    },
    {
      id: "as-a-list",
      title: "When it is a list",
      text: "Many links in a row, as in a footer, are easier to get through as a real list: a screen reader then says how many there are. Render a `ul`, and each item is an `li`.",
      code: '<InlineList type="line" render={<ul />} items={links} />',
    },
  ],
  props: [{ component: "InlineList", rows, inherits: renderNote("span") }],
  variants: {
    axes: {
      type: ["and", "or", "comma", "dot", "slash", "line"],
      more: ["none", "text", "button"],
    },
  },
  keyboard: [
    {
      keys: "Enter, Space",
      action:
        "On the button: shows the rest. The focus goes to the first new item, or to the link in it.",
    },
  ],
  accessibility:
    "With and, or and comma it is read as the sentence it is. The other signs are for the eye: screen readers hear a comma instead, and it is what you get when you copy the row. A sign never begins or ends a line. The button in a line has room around it for a finger.",
  variables: [
    {
      name: "--glowyx-inline-list-gap",
      default: "1.375em",
      description: "The space between two items. The sign stands in the middle of it.",
      part: ["inline-list", "inline-list-sign"],
    },
  ],
} as const satisfies Item;
