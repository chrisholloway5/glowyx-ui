import type {
  PromptInputAttachOwnProps,
  PromptInputOwnProps,
  PromptInputSubmitOwnProps,
  PromptInputTextareaOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const promptProps: PropDocs<PromptInputOwnProps> = {
  value: {
    type: "string",
    description: "The text, when you keep it yourself. It then clears when you clear it.",
  },
  defaultValue: { type: "string", default: '""', description: "The text to begin with." },
  onValueChange: {
    type: "(value: string, { reason }) => void",
    description:
      'Called when the text changes. reason is "input", "insert", "submit", "restore", "draft" or "reset".',
  },
  onSubmit: {
    type: "({ text }, event) => unknown",
    description:
      "Called to send. The box empties itself afterwards. Return false, or a promise that gives false or rejects, and the text comes back, unless something new was typed.",
  },
  status: {
    type: '"idle" | "submitted" | "streaming" | "error"',
    default: '"idle"',
    description: "Where the conversation is. People can go on typing while an answer runs.",
  },
  onStop: {
    type: "() => void",
    description: "Stops the answer. With it, Send becomes Stop while one runs.",
  },
  submitOn: {
    type: '"enter" | "mod-enter"',
    default: '"enter"',
    description:
      "enter sends with Enter and makes a line with Shift+Enter. mod-enter sends with Ctrl+Enter or Cmd+Enter only.",
  },
  canQueue: {
    type: "boolean",
    default: "false",
    description: "Lets people send with Enter while an answer runs.",
  },
  allowEmpty: {
    type: "boolean",
    default: "false",
    description: "Lets people send without a text, as when a file is attached.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes the whole box out of use. While an answer runs, set status instead.",
  },
  variant: {
    type: '"outline" | "soft" | "elevated"',
    default: '"outline"',
    description: "A border, a quiet fill, or a box that floats over the page.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The size of the text and the room around it. The buttons are 32px, in lg 40px.",
  },
  onFiles: {
    type: "(files: File[], { source, rejected }) => void",
    description:
      'Called with files that were chosen, dropped or pasted. source is "dialog", "drop" or "paste"; rejected holds those that accept doesn\'t allow. Without it, the box takes no files.',
  },
  accept: {
    type: "string",
    description: 'The files to allow, as in "image/*,.pdf". It holds for dropped files too.',
  },
  dropOnPage: {
    type: "boolean",
    default: "false",
    description: "Takes files that are dropped anywhere on the page.",
  },
  pasteAsFileFrom: {
    type: "number",
    description: "From how many letters on a pasted text goes to onFiles as a text file.",
  },
  pastedFileName: {
    type: "string",
    default: '"Pasted text.txt"',
    description: "The name of that file.",
  },
  onPasteUndo: {
    type: "(file: File) => void",
    description:
      "Called when Undo takes such a paste back, and its text goes into the box. Remove the file from your list. Without it, Undo leaves the file alone.",
  },
  draftKey: {
    type: "string",
    description: "Keeps unsent text in this tab under this name: the id of the chat.",
  },
  label: {
    type: "string",
    default: '"Prompt"',
    description: "The name of the form, for screen readers.",
  },
};

const textareaProps: PropDocs<PromptInputTextareaOwnProps> = {
  label: {
    type: "string",
    default: '"Message"',
    description: "Its name for screen readers. A placeholder is no name.",
  },
  minRows: { type: "number", default: "1", description: "How many lines it shows when empty." },
  maxRows: {
    type: "number",
    default: "8",
    description: "How many lines it grows to before it scrolls.",
  },
  submitHint: {
    type: "string | null",
    default: '"Enter sends, Shift+Enter makes a new line."',
    description: "What Enter does, for screen readers. null leaves it out.",
  },
};

const submitProps: PropDocs<PromptInputSubmitOwnProps> = {
  sendLabel: { type: "string", default: '"Send"', description: "Its name while it sends." },
  stopLabel: {
    type: "string",
    default: '"Stop"',
    description: "Its name while it stops an answer.",
  },
};

const attachProps: PropDocs<PromptInputAttachOwnProps> = {
  label: { type: "string", default: '"Attach files"', description: "Its name." },
  tooltip: {
    type: "string | boolean",
    default: '"Attach, drop or paste files"',
    description: "The words of its tooltip, which are its description for screen readers too.",
  },
};

const iconButton = (what: string) => ({
  text: `Also takes ${what} of`,
  label: "Icon Button",
  href: "/docs/components/icon-button/",
});

export default {
  kind: "component",
  id: "prompt-input",
  title: "Prompt Input",
  description: "The box people write to an assistant in, with room for files, tools and Send.",
  category: "ai",
  keywords: ["chat input", "composer", "chat box", "message box", "ask", "attachments", "draft"],
  imports: ["PromptInput", "PromptInputSubmit", "PromptInputTextarea", "PromptInputToolbar"],
  usage:
    'export function Ask() {\n  return (\n    <PromptInput onSubmit={({ text }) => console.log(text)}>\n      <PromptInputTextarea placeholder="Ask anything" />\n      <PromptInputToolbar>\n        <PromptInputSubmit />\n      </PromptInputToolbar>\n    </PromptInput>\n  );\n}',
  clientUsage: true,
  examples: [
    "prompt-input-basic",
    "prompt-input-stop",
    "prompt-input-files",
    "prompt-input-toolbar",
    "prompt-input-mod-enter",
    "prompt-input-in-a-dialog",
    "prompt-input-plus-menu",
  ],
  exampleTitles: {
    "prompt-input-basic": "Write and send",
    "prompt-input-stop": "Stop while an answer runs",
    "prompt-input-files": "Attach, drop and paste files",
    "prompt-input-toolbar": "Model, tools and voice",
    "prompt-input-mod-enter": "For long texts",
    "prompt-input-in-a-dialog": "In a dialog",
    "prompt-input-plus-menu": "Files, camera and screen in a menu",
  },
  notes: [
    {
      id: "sending",
      title: "When it couldn't be sent",
      text: "The box empties itself as soon as `onSubmit` has run. Return a promise, and the text comes back when it rejects or gives `false`, but never over something new. A rejection still reaches your error reporting. With a `value` of your own nothing is cleared or put back: that is yours to do.",
      code: '<PromptInput\n  onSubmit={async ({ text }) => {\n    const response = await fetch("/api/chat", { method: "POST", body: text });\n    return response.ok;\n  }}\n>',
    },
    {
      id: "running",
      title: "While an answer runs",
      text: "Set `status` to `submitted` when the question is on its way, to `streaming` from the first word, and to `idle` at the end. The text stays open for typing. With `onStop`, Send is Stop meanwhile, and Enter sends only with `canQueue`.",
    },
    {
      id: "files",
      title: "Files",
      text: "The box hands files to `onFiles` and keeps none: show them in a PromptInputHeader, and set `allowEmpty` while there are some. Say which were `rejected`, since the box doesn't. While they are uploaded, set `disabled` on PromptInputSubmit: Enter doesn't send then either. Cells from a spreadsheet are pasted as text, though they bring a picture of themselves.",
    },
    {
      id: "drafts",
      title: "Drafts",
      text: "With `draftKey`, unsent text waits in the tab's session storage until people come back to that chat, and goes when it is sent. Give each chat its own key. A draft is never put over something typed.",
    },
    {
      id: "hook",
      title: "Suggestions and dictation",
      text: "`usePromptInput()` works in any component inside the PromptInput. `setText` puts in another text and `insertText` adds one at the caret, with `spaced` as spoken words need it. `focus` and `openFiles` do what they say, and `text`, `status` and `disabled` tell how things stand.",
      code: 'function Suggestion({ children }: { children: string }) {\n  const { setText, focus } = usePromptInput();\n  return (\n    <Button\n      variant="outline"\n      onClick={() => {\n        setText(children);\n        focus();\n      }}\n    >\n      {children}\n    </Button>\n  );\n}',
    },
  ],
  props: [
    { component: "PromptInput", rows: promptProps, inherits: partsNote },
    { component: "PromptInputTextarea", rows: textareaProps },
    { component: "PromptInputSubmit", rows: submitProps, inherits: iconButton("the other props") },
    { component: "PromptInputAttach", rows: attachProps, inherits: iconButton("the other props") },
    {
      component: "PromptInputHeader, PromptInputToolbar",
      rows: { render: renderRow, className: classNameRow },
    },
  ],
  variants: {
    axes: {
      variant: ["outline", "soft", "elevated"],
      size: ["sm", "md", "lg"],
      status: ["idle", "submitted", "streaming", "error"],
      state: ["default", "disabled"],
    },
  },
  keyboard: [
    { keys: "Enter", action: 'Sends. With submitOn="mod-enter" it makes a new line.' },
    { keys: "Shift + Enter", action: "Makes a new line." },
    { keys: "Ctrl or Cmd + Enter", action: "Sends, with either submitOn." },
    {
      keys: "Ctrl or Cmd + Z",
      action: "Right after a long paste became a file: puts it in as text.",
    },
  ],
  accessibility:
    "A form with a name, and a text box with one. What Enter does is its description. An Enter that confirms a word in Japanese, Chinese or Korean doesn't send. After sending, the focus stays in the text. Send and Stop are one button, which keeps the focus while its name changes. That files can be dropped and pasted stands in the description of the Attach button, since dragging is never the only way. Escape neither clears nor stops.",
  motion:
    "The border changes its colour over 150 ms, and Send turns into Stop. While a question is on its way a ring turns on the button. With reduced motion all of it changes at once.",
  size: { limit: 5600, why: "Drafts, files, sending, stopping and growing are one box." },
  variables: [
    {
      name: "--glowyx-prompt-input-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner.",
    },
  ],
} as const satisfies Item;
