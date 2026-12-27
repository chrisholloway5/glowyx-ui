import type { MessageEditorOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<MessageEditorOwnProps> = {
  value: { type: "string", description: "The text, when your app holds it." },
  defaultValue: {
    type: "string",
    default: '""',
    description: "The text of the message as it was sent.",
  },
  onValueChange: {
    type: "(value: string) => void",
    description: "Called with the text at every change.",
  },
  onSave: {
    type: "(text: string) => unknown",
    description:
      "Required. Called with the new text, without blank lines around it. Return a promise and the editor waits for it. Taking the editor away is your part.",
  },
  onCancel: {
    type: "() => void",
    description: "Called by Cancel and by Escape. Taking the editor away is your part.",
  },
  onSaveError: {
    type: "(error: unknown) => void",
    description: "Called with what onSave threw.",
  },
  changed: {
    type: "boolean",
    default: "false",
    description:
      "Whether something beside the text has changed, such as a file that was removed. Send then works with the text as it was.",
  },
  allowEmpty: {
    type: "boolean",
    default: "false",
    description: "Allows an empty text, as for a message with files.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Shows that it is being saved, when your app knows and onSave returns no promise.",
  },
  error: {
    type: "ReactNode",
    description: "What went wrong, when your app knows. It stands in place of the hint.",
  },
  hint: {
    type: "ReactNode",
    description:
      'What sending does, such as "The answers below will be replaced." A screen reader reads it with the text.',
  },
  submitOn: {
    type: '"enter" | "mod-enter"',
    default: '"enter"',
    description:
      "Which press sends. With enter, Shift+Enter makes a new line. Take the same as in your PromptInput.",
  },
  submitHint: {
    type: "string | null",
    default: '"Enter sends, Shift+Enter makes a new line."',
    description:
      "What Enter does, for screen readers. With mod-enter it names those keys. null leaves it out.",
  },
  variant: {
    type: '"bubble" | "card"',
    default: '"bubble"',
    description: "bubble has the fill of the user's bubble. card is a card with a line around it.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The size of the text, as in Message: 14px and 15px, and 16px on a phone.",
  },
  maxRows: {
    type: "number",
    default: "12",
    description: "How many lines it grows to before it scrolls.",
  },
  autoFocus: {
    type: "boolean",
    default: "true",
    description: "Whether it takes the focus when it opens, with the caret at the end.",
  },
  finalFocus: {
    type: "RefObject<HTMLElement> | (() => HTMLElement | null)",
    description:
      "Where the focus goes when the editor leaves the page. Without it: to what had it before, else to the message.",
  },
  label: {
    type: "string",
    default: '"Edit message"',
    description: "The name of the form and of its text box.",
  },
  saveLabel: {
    type: "string",
    default: '"Send"',
    description: "The word on the button that saves.",
  },
  cancelLabel: {
    type: "string",
    default: '"Cancel"',
    description: "The word on the button that cancels.",
  },
  discardLabel: {
    type: "string",
    default: '"Press Escape again to discard your changes."',
    description: "What the first Escape says when there are changes.",
  },
  errorLabel: {
    type: "string | ((error: unknown) => string)",
    default: '"Not sent. Your text is still here."',
    description: "What it says when onSave fails, or a function that says it from the error.",
  },
};

export default {
  kind: "component",
  id: "message-editor",
  title: "Message Editor",
  description: "Edits a sent prompt in its place, and says what sending it again will do.",
  category: "ai",
  keywords: ["edit message", "edit prompt", "resend", "regenerate", "chat", "inline edit"],
  imports: ["Message", "MessageEditor"],
  usage:
    'export function EditedTurn({ text, onDone }: { text: string; onDone: (text?: string) => void }) {\n  return (\n    <Message from="user">\n      <MessageEditor\n        defaultValue={text}\n        hint="The answers below will be replaced."\n        onSave={(next) => onDone(next)}\n        onCancel={() => onDone()}\n      />\n    </Message>\n  );\n}',
  clientUsage: true,
  examples: ["message-editor-basic", "message-editor-with-files", "message-editor-failed"],
  picture: { example: "message-editor-with-files" },
  exampleTitles: {
    "message-editor-basic": "Edit and send again",
    "message-editor-with-files": "Remove a file while editing",
    "message-editor-failed": "When it can't be sent",
  },
  notes: [
    {
      id: "in-place",
      title: "In the place of the text",
      text: "Show it instead of MessageContent, inside the same Message, which keeps its avatar and its name. It takes the whole column, since a bubble as narrow as its text is no place to write. Each editor keeps its own text, so whether two may be open at once is up to your app.",
    },
    {
      id: "saving",
      title: "Saving",
      text: "Send is off while the text is blank or as it was. Return a promise from `onSave`, and both buttons wait for it. When it rejects, the text stays and the reason stands in place of the hint: `errorLabel` finds the words for it.",
      code: '<MessageEditor\n  defaultValue={message.text}\n  onSave={async (text) => {\n    const response = await fetch("/api/messages/last", { method: "PUT", body: text });\n    if (!response.ok) throw new Error(response.statusText);\n    setEditing(false);\n  }}\n/>',
    },
    {
      id: "files",
      title: "Files",
      text: "What you put inside stands between the text and the buttons. The editor can't see whether a file was removed there, so set `changed` when one was, and `allowEmpty` while some are left.",
    },
  ],
  props: [
    {
      component: "MessageEditor",
      rows: props,
      inherits: {
        text: "Also takes onFiles, accept and the other props for files of",
        label: "PromptInput",
        href: "/docs/components/prompt-input/",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["bubble", "card"],
      size: ["sm", "md"],
      state: ["default", "saving", "error"],
    },
  },
  keyboard: [
    { keys: "Enter", action: 'Sends. With submitOn="mod-enter" it makes a new line.' },
    { keys: "Shift + Enter", action: "Makes a new line." },
    { keys: "Ctrl or Cmd + Enter", action: "Sends, with either submitOn." },
    {
      keys: "Escape",
      action:
        "Cancels. With changes the first press only asks, and the second one throws them away.",
    },
  ],
  accessibility:
    "A form with a named text box, whose description is the hint: people hear what will be replaced before they send. An Enter that confirms a word in Japanese, Chinese or Korean doesn't send. The question after the first Escape and an error are read out, and both describe the text box. When the editor closes, the focus goes back to the button that opened it. If that one has gone, it goes to the message, so that Tab goes on from there.",
  motion:
    "Nothing moves but the ring in the button while it saves, which stands still with reduced motion.",
  variables: [
    {
      name: "--glowyx-message-editor-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner.",
    },
  ],
} as const satisfies Item;
