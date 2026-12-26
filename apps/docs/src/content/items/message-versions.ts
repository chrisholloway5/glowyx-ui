import type { MessageVersionsOwnProps, MessageVersionsProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<
  MessageVersionsOwnProps & Pick<MessageVersionsProps, "disabled" | "priority" | "className">
> = {
  count: {
    type: "number",
    required: true,
    description: "How many versions there are. With fewer than two it shows nothing.",
  },
  index: {
    type: "number",
    description: "The one that is shown, from 0. Use it with onIndexChange.",
  },
  defaultIndex: {
    type: "number",
    default: "the last",
    description: "The one that is shown at first, when it holds the index itself.",
  },
  onIndexChange: {
    type: "(index: number) => void",
    description:
      "Called with the version to show. Show it at once: the row then stays where it is on the screen.",
  },
  label: {
    type: "string",
    default: '"Versions"',
    description: "The name of the two buttons together.",
  },
  previousLabel: {
    type: "string",
    default: '"Previous version"',
    description: "The name of the button back.",
  },
  nextLabel: {
    type: "string",
    default: '"Next version"',
    description: "The name of the button on.",
  },
  format: {
    type: "(index: number, count: number) => string",
    default: "2 / 3",
    description: "What stands between the buttons. index counts from 0.",
  },
  describe: {
    type: "(index: number, count: number) => string",
    default: "Version 2 of 3",
    description:
      "The same for screen readers, also after each step. It can say what sets a version apart, such as the model that wrote it.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Puts both buttons out of use, such as while an answer is written.",
  },
  priority: {
    type: "number",
    description:
      'With overflow="menu" on MessageActions: its rank. The lowest leaves the row first.',
  },
  className: classNameRow,
};

export default {
  kind: "component",
  id: "message-versions",
  title: "Message Versions",
  description: "Steps between the versions of an answer that was asked for again, or of a prompt.",
  category: "ai",
  keywords: ["branch", "regenerate", "alternatives", "variants", "previous answer", "edit"],
  imports: ["MessageActions", "MessageVersions"],
  usage:
    "<MessageActions>\n  <MessageVersions count={answers.length} index={index} onIndexChange={setIndex} />\n</MessageActions>",
  examples: ["message-versions-basic", "message-versions-ask-again", "message-versions-prompt"],
  exampleTitles: {
    "message-versions-ask-again": "A new version with each try",
    "message-versions-prompt": "Versions of a question",
  },
  notes: [
    {
      id: "in-actions",
      title: "It stands in Message Actions",
      text: "Put it first in the row, or alone in a row of its own. It takes the size and the look of that row, and the arrow keys go through it. With one version it shows nothing, so it can always stand there.",
    },
    {
      id: "app",
      title: "Your app keeps the versions",
      text: "It knows how many there are and which one is shown, and no texts. When a new one begins to arrive, raise `count` and set `index` to it. A changed question has an answer of its own: change all that follows with it.",
    },
    {
      id: "place",
      title: "It stays under the pointer",
      text: "A shorter answer would pull the row up, and the next press would miss it. So the page, or the box that scrolls, moves by the difference. That works if the version is there at once. At the very end of a page there may be nothing left to scroll.",
    },
  ],
  props: [
    {
      component: "MessageVersions",
      rows,
      inherits: {
        text: "Also takes any div attribute. It is a group of a Toolbar. See",
        label: "Toolbar",
        href: "/docs/components/toolbar/",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md"],
      state: ["first", "middle", "last", "disabled"],
    },
  },
  keyboard: [
    { keys: "Arrow keys", action: "Go from button to button, as in the whole row." },
    {
      keys: "Enter or Space",
      action: "Shows the version before or after. At the end the focus stays on the button.",
    },
  ],
  accessibility:
    "A group with a name and two buttons. After each step a screen reader hears which version is shown, once, and your words for it if you give describe. At the first and the last version one button has aria-disabled and can still be reached, so nobody loses their place. The arrows point the other way where people read from right to left.",
  motion: "Nothing moves by itself.",
} as const satisfies Item;
