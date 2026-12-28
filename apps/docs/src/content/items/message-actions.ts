import type {
  MessageActionCopyOwnProps,
  MessageActionOwnProps,
  MessageActionRatingOwnProps,
  MessageActionRetryOwnProps,
  MessageActionsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const row: PropDocs<MessageActionsOwnProps> = {
  label: {
    type: "string",
    default: '"Message actions"',
    description:
      "Its name for screen readers. With several answers on the page it can say whose they are.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "How high the buttons are: 28 or 32px. For a finger both are 36px.",
  },
  variant: {
    type: '"ghost" | "outline"',
    default: '"ghost"',
    description: "outline draws a line around each button.",
  },
};

const action: PropDocs<MessageActionOwnProps> = {
  label: {
    type: "string",
    required: true,
    description: "What it does, in a word or two: its name, and the words of its tooltip.",
  },
  icon: { type: "ReactNode", description: "Its icon." },
  showLabel: {
    type: "boolean",
    default: "false",
    description: "Shows the label beside the icon, in place of a tooltip.",
  },
  pressed: {
    type: "boolean",
    description: "Makes it a button that stays pressed, such as Save. Use it with onPressedChange.",
  },
  defaultPressed: {
    type: "boolean",
    description: "The same without onPressedChange: whether it is pressed at first.",
  },
  onPressedChange: {
    type: "(pressed: boolean) => void",
    description: "Called with the new state when it is pressed.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "Shows a spinner in the icon's place and takes no presses, while the focus and the name stay.",
  },
};

const copy: PropDocs<MessageActionCopyOwnProps> = {
  text: {
    type: "string | (() => string | Promise<string>)",
    required: true,
    description:
      "The text to copy, or a function that makes or fetches it when the button is pressed. While it fetches, the button shows a spinner.",
  },
  html: {
    type: "string | (() => string)",
    description:
      "The same with its formatting, as HTML, for an email or a word processor. The text goes along for every other place. It is left out when text is fetched.",
  },
  label: {
    type: "string",
    default: '"Copy"',
    description: "What a press does: its name, and the word of its tooltip.",
  },
  copiedLabel: {
    type: "string",
    default: '"Copied"',
    description: "What it says once the text is on the clipboard.",
  },
  errorLabel: {
    type: "string",
    default: '"Not copied"',
    description: "What it says when the text could not be copied.",
  },
  onCopied: {
    type: "(text: string) => void",
    description: "Called with the text once it is on the clipboard.",
  },
  onCopyError: {
    type: "(error: unknown) => void",
    description:
      "Called with what text threw, or with an error that says that the browser refused.",
  },
};

const retry: PropDocs<MessageActionRetryOwnProps> = {
  onRetry: {
    type: "() => unknown",
    description:
      "Has the answer written anew. If it returns a promise, the button is busy until that settles.",
  },
  label: {
    type: "string",
    default: '"Try again"',
    description: "What it does: its name, and the words of its tooltip.",
  },
  children: {
    type: "ReactNode",
    description:
      "Items of a menu for other ways to try again, such as with another model. A press then opens the menu, which begins with the plain one if there is an onRetry.",
  },
};

const rating: PropDocs<MessageActionRatingOwnProps> = {
  value: {
    type: '"up" | "down" | null',
    description: "Which thumb is pressed, null for none. Use it with onValueChange.",
  },
  defaultValue: {
    type: '"up" | "down" | null',
    default: "null",
    description: "The one that is pressed at first.",
  },
  onValueChange: {
    type: '(value: "up" | "down" | null) => void',
    description:
      "Called with the thumb that was pressed, or with null when it was the pressed one.",
  },
  label: {
    type: "string",
    default: '"Rate this answer"',
    description: "The name of the two for screen readers.",
  },
  upLabel: {
    type: "string",
    default: '"Good answer"',
    description: "The name and the tooltip of the thumb that points up.",
  },
  downLabel: {
    type: "string",
    default: '"Bad answer"',
    description: "The name and the tooltip of the thumb that points down.",
  },
};

const everyPropOf = (label: string) => ({
  text: "Also takes every prop of",
  label,
  href: "/docs/components/toolbar/",
});

export default {
  kind: "component",
  id: "message-actions",
  title: "Message Actions",
  description: "The small buttons under an answer: copy, try again, good, bad, and more.",
  category: "ai",
  keywords: [
    "copy answer",
    "regenerate",
    "retry",
    "thumbs up",
    "thumbs down",
    "rate an answer",
    "response actions",
    "chat",
  ],
  imports: [
    "Message",
    "MessageActionCopy",
    "MessageActionRating",
    "MessageActionRetry",
    "MessageActions",
    "MessageContent",
    "MessageFooter",
  ],
  clientUsage: true,
  usage:
    'export function Answer({ text, answerAgain }: { text: string; answerAgain: () => Promise<void> }) {\n  return (\n    <Message from="assistant">\n      <MessageContent>{text}</MessageContent>\n      <MessageFooter className="-ms-2">\n        <MessageActions>\n          <MessageActionCopy text={text} />\n          <MessageActionRetry onRetry={answerAgain} />\n          <MessageActionRating />\n        </MessageActions>\n      </MessageFooter>\n    </Message>\n  );\n}',
  examples: [
    "message-actions-basic",
    "message-actions-more",
    "message-actions-copy-formatted",
    "message-actions-retry-with",
  ],
  exampleTitles: {
    "message-actions-basic": "Copy, try again, rate",
    "message-actions-more": "A menu for the rest",
    "message-actions-copy-formatted": "Text that keeps its formatting",
    "message-actions-retry-with": "Another model from the button's menu",
  },
  notes: [
    {
      id: "place",
      title: "Where it stands",
      text: 'Put it in the MessageFooter, which shows it under the pointer, with the focus in it, on touch screens, and always at the last message. The class `-ms-2` there puts the first icon in line with the text, and with `size="sm"` it is `-ms-1.5`.',
    },
    {
      id: "copying",
      title: "What is copied",
      text: "Give `text` what somebody would want to paste, such as the Markdown of the answer, and `html` the same as it looks. If the text has to be fetched, give the function itself: Safari forgets the press after an `await`. The tick shows only once the text is on the clipboard. When the browser refuses there is a cross, and its tooltip says Not copied.",
    },
    {
      id: "while-an-answer-runs",
      title: "While an answer is written",
      text: "Leave out the actions until the answer is complete, or set `disabled` on the row. Buttons that are out of use can still be reached with the arrow keys, so nobody loses their place. The room for the row is there from the start.",
    },
    {
      id: "many",
      title: "Many actions",
      text: 'Four or five fit below any answer. Put the others into a menu of their own, as in the example above. With `overflow="menu"` those that have no room move into one by themselves. That measures each row, so keep it for a few.',
    },
    {
      id: "rating",
      title: "After a thumb",
      text: "A thumb alone says little. `onValueChange` is the place to ask what was wrong. Keep the value with the answer and not in this component, if people come back to the chat.",
      code: '<MessageActionRating\n  value={answer.rating}\n  onValueChange={(rating) => {\n    save(answer.id, rating);\n    if (rating === "down") askWhy(answer.id);\n  }}\n/>',
    },
  ],
  props: [
    { component: "MessageActions", rows: row, inherits: everyPropOf("Toolbar") },
    { component: "MessageAction", rows: action, inherits: everyPropOf("ToolbarButton") },
    { component: "MessageActionCopy", rows: copy, inherits: everyPropOf("ToolbarButton") },
    { component: "MessageActionRetry", rows: retry, inherits: everyPropOf("ToolbarButton") },
    {
      component: "MessageActionRating",
      rows: rating,
      inherits: everyPropOf("ToolbarToggleGroup"),
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md"],
      variant: ["ghost", "outline"],
      state: ["default", "pressed", "loading", "disabled"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the row, to the button used last, and out of it again." },
    { keys: "Arrow Left or Arrow Right", action: "Moves from button to button." },
    { keys: "Home or End", action: "Moves to the first or the last button." },
    {
      keys: "Enter or Space",
      action: "Presses the button, or opens the menu that it has.",
    },
  ],
  accessibility:
    "A toolbar with a name, and one stop for the Tab key however many answers there are. Each button has a name, and a tooltip that shows with the focus too. Screen readers hear Copied or Not copied once. The thumbs say whether they are pressed with aria-pressed. A button that is busy or out of use keeps the focus. Where people read from right to left, Left and Right swap when the app says so with DirectionProvider.",
  motion:
    "The tick draws itself in 200 ms, colours change over 150 ms, and the spinner turns. With reduced motion all of it is still.",
} as const satisfies Item;
