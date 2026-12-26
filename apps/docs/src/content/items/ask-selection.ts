import type {
  AskSelectionActionOwnProps,
  AskSelectionDetails,
  AskSelectionOwnProps,
  PromptQuoteOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const area: PropDocs<AskSelectionOwnProps> = {
  actions: {
    type: "AskSelectionActionOwnProps[] | ReactNode | ((details: AskSelectionDetails) => ReactNode)",
    required: true,
    description:
      "What can be done with the words: a list of { value, label, icon }, or AskSelectionActions and other tools of a Toolbar. A function gets the words, for tools that onAction doesn't hear of.",
  },
  onAction: {
    type: "(value: string, details: AskSelectionDetails) => unknown",
    description:
      "Called with the value of the action that was pressed, and with the words. The bar goes afterwards, or once a promise that it returns has settled.",
  },
  minLength: {
    type: "number",
    default: "2",
    description: "How many characters have to be marked at least.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Leaves what is marked alone.",
  },
  side: {
    type: '"top" | "bottom"',
    default: '"top"',
    description:
      "The side of the words on which the bar stands where there is room. After marking with a finger it is below.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "A bar 30 or 36px high.",
  },
  label: {
    type: "string",
    default: '"Selected text"',
    description: "Names the bar for screen readers.",
  },
  hintLabel: {
    type: "(keys: string) => string",
    default: '"Actions for the selected text: press Control J"',
    description:
      'What is announced when words were marked by keyboard. keys is "Control J", or "Command J" on a Mac.',
  },
};

const details: PropDocs<AskSelectionDetails> = {
  text: {
    type: "string",
    required: true,
    description:
      "The words, with a line break between blocks and an empty line between paragraphs.",
  },
  range: {
    type: "Range",
    required: true,
    description: "Where they stand. It stays when the selection goes.",
  },
  messageId: {
    type: "string | null",
    required: true,
    description: "The messageId of the Message they stand in, or null.",
  },
  keepOpen: {
    type: "() => void",
    required: true,
    description: "Leaves the bar where it is after this action, as for one that shows a tick.",
  },
  close: {
    type: "() => void",
    required: true,
    description: "Takes the bar away: after such a tick, or for tools of your own.",
  },
};

const action: PropDocs<AskSelectionActionOwnProps> = {
  value: { type: "string", required: true, description: "What onAction gets." },
  label: {
    type: "string",
    required: true,
    description: 'What it says: a short word, such as "Quote".',
  },
  icon: { type: "ReactNode", description: "Stands before the word." },
};

const quote: PropDocs<PromptQuoteOwnProps> = {
  text: {
    type: "string",
    required: true,
    description:
      "The words that are quoted. Two lines of them show, and a screen reader has them all.",
  },
  from: {
    type: "ReactNode",
    description: 'Whose they are, or where they stand: "Assistant".',
  },
  onJump: {
    type: "() => void",
    description: "Goes to where the words stand. It makes the quote a button.",
  },
  onRemove: {
    type: "() => unknown",
    description:
      "Adds a cross that takes the quote away. It works for as long as a returned promise does.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "Letters of 12 or 13px.",
  },
  jumpLabel: {
    type: "string",
    default: '"Go to the quoted words"',
    description: "The name of the button that goes to the words.",
  },
  removeLabel: {
    type: "string",
    default: '"Remove quote"',
    description: "The name of the cross.",
  },
};

export default {
  kind: "component",
  id: "ask-selection",
  title: "Ask Selection",
  description: "Offers to ask about, quote or explain the words somebody has just marked.",
  category: "ai",
  keywords: [
    "text selection",
    "selection toolbar",
    "highlight",
    "quote reply",
    "explain",
    "bubble menu",
    "context",
  ],
  imports: ["AskSelection"],
  clientUsage: true,
  usage:
    'export function Answer({ words, ask }: { words: string; ask: (how: string, text: string) => void }) {\n  return (\n    <AskSelection\n      actions={[{ value: "explain", label: "Explain" }]}\n      onAction={(value, { text }) => ask(value, text)}\n    >\n      <p>{words}</p>\n    </AskSelection>\n  );\n}',
  examples: [
    "ask-selection-ask",
    "ask-selection-quote",
    "ask-selection-in-an-article",
    "ask-selection-sent-quote",
  ],
  exampleTitles: {
    "ask-selection-ask": "Explain, shorten, translate",
    "ask-selection-quote": "Marked words go into the prompt",
    "ask-selection-in-an-article": "Beside a help page, with a copy that shows a tick",
    "ask-selection-sent-quote": "A message that answers a passage",
  },
  picture: { example: "ask-selection-ask", press: "Mark some words", after: 600 },
  notes: [
    {
      id: "words",
      title: "Which words you get",
      text: "The text is as one would write it down: a line for each block, and an empty line between paragraphs. Numbers of sources and what can't be seen aren't in it, nor is what has the class `select-none`. In a chat it always comes from one message: from the one in which the marking began. In a text field nothing appears.",
    },
    {
      id: "own-tools",
      title: "Own tools",
      text: "`actions` also takes elements: AskSelectionActions, and other tools of a Toolbar. As a function it gets the words too, for the items of a menu, say. An action that has something to show, such as a tick, calls `keepOpen()`, and later `close()`.",
      code: 'actions={({ text, close }) => (\n  <>\n    <AskSelectionAction value="ask" label="Ask" />\n    <Menu>\n      <MenuTrigger render={<ToolbarButton />}>Translate</MenuTrigger>\n      <MenuContent>\n        <MenuItem onClick={() => { translate(text, "fr"); close(); }}>French</MenuItem>\n      </MenuContent>\n    </Menu>\n  </>\n)}',
    },
    {
      id: "phones",
      title: "On a phone",
      text: "The phone's own menu stands above the words, so the bar stands below them. A press on it would normally take the selection away, but the words are kept until the action has them.",
    },
    {
      id: "everybody",
      title: "Not everybody can mark text",
      text: "Offer the same actions in another place too, such as in the menu of the message, for all of its text.",
    },
  ],
  props: [
    { component: "AskSelection", rows: { ...area }, inherits: partsNote },
    { component: "AskSelectionDetails", rows: details },
    { component: "AskSelectionAction", rows: action, inherits: partsNote },
    {
      component: "PromptQuote",
      rows: { ...quote, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  size: {
    limit: 3800,
    why: "It follows the marking by mouse, finger and keys, keeps the words when a press takes them away, and brings the quote for a prompt.",
  },
  variants: {
    axes: {
      size: ["sm", "md"],
      from: [false, true],
      onJump: [false, true],
      onRemove: [false, true],
    },
  },
  keyboard: [
    {
      keys: "Ctrl + J, ⌘ + J on a Mac",
      action: "Moves to the first action. It also brings back a bar that was closed.",
    },
    { keys: "Left, Right, Home, End", action: "Go from one action to another." },
    { keys: "Escape", action: "Closes the bar and goes back to the text. The words stay marked." },
  ],
  accessibility:
    'The bar is a toolbar named "Selected text". It comes right after the area in the tab order. When words were marked by keyboard, a screen reader is told which keys lead to it; marked with a mouse, nothing is said. A quote is a blockquote, and the button that goes to its place has a name of its own.',
  motion:
    "The bar fades in and rises by 2px in a tenth of a second. With reduced motion it is there at once.",
} as const satisfies Item;
