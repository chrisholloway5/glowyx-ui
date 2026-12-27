import type { PromptQueueItemOwnProps, PromptQueueOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, partsNote, renderRow } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const labelsRow: PropRow = {
  type: "Partial<PromptQueueLabels>",
  description:
    "The words, for another language: count, paused, pausedMessage, resume, moveUp, moveDown, edit, sendNow, remove, more, removed, undo, action, attachments, movedMessage and removedMessage. Those that depend on a number or a prompt are functions.",
};

const queueProps: PropDocs<PromptQueueOwnProps> = {
  items: {
    type: "{ id: string; text: string; attachments?: number }[]",
    description:
      "The prompts that wait, the next one first. Fields of your own stay on them. Without any, nothing is drawn.",
  },
  onItemsChange: {
    type: "(items, { reason }) => void",
    description:
      'Called with the new list. reason is "move", "remove", "undo", "edit" or "send-now". Without it, the order can\'t be changed and nothing removed.',
  },
  onEdit: {
    type: "(item) => string | { text, … } | void",
    description:
      "Called to put a prompt into the box. Return what stood there until then: it takes the prompt's place in the queue.",
  },
  onSendNow: {
    type: "(item) => void",
    description:
      "Called to stop the present answer and send this prompt. It leaves the queue by itself.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Says that the queue waits for people, as after an error or a Stop.",
  },
  onResume: {
    type: "() => void",
    description: "Called by Resume, which is there while the queue is paused.",
  },
  open: {
    type: "boolean",
    description: "Whether two prompts and more are listed. A single one always is.",
  },
  defaultOpen: { type: "boolean", default: "true", description: "Whether they are at first." },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Called when the list is folded or opened.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "Lines of 28 or 32px, and the corners of a PromptInput of that size.",
  },
  label: {
    type: "string",
    default: '"Up next"',
    description: "The name of the list, for screen readers.",
  },
  undoTimeout: {
    type: "number",
    default: "5000",
    description:
      "How long a removal can be undone, in milliseconds. The time stops under the pointer and while Undo has the focus of a keyboard.",
  },
  promptRef: {
    type: "RefObject<HTMLElement | null>",
    description:
      "What gets the focus after Edit and when the last prompt leaves. By default the text of the PromptInput that has the same parent.",
  },
  labels: labelsRow,
};

const itemProps: PropDocs<PromptQueueItemOwnProps> = {
  text: { type: "string", description: "The prompt. It is cut to one line." },
  attachments: { type: "number", default: "0", description: "How many files go with it." },
  size: { type: '"sm" | "md"', default: '"md"', description: "A line of 28 or 32px." },
  first: {
    type: "boolean",
    default: "false",
    description: "Whether it is the first of its list, and can't move up.",
  },
  last: {
    type: "boolean",
    default: "false",
    description: "Whether it is the last of its list, and can't move down.",
  },
  onMoveUp: { type: "() => void", description: "Brings the button that moves it up." },
  onMoveDown: { type: "() => void", description: "Brings the button that moves it down." },
  onEdit: { type: "() => void", description: "Brings Edit." },
  onSendNow: { type: "() => void", description: "Brings Send now." },
  onRemove: { type: "() => void", description: "Brings Remove." },
  labels: labelsRow,
};

export default {
  kind: "component",
  id: "prompt-queue",
  title: "Prompt Queue",
  description: "Prompts written while the assistant is busy, to reorder, edit or send now.",
  category: "ai",
  keywords: ["message queue", "up next", "queued messages", "follow-ups", "pending prompts"],
  imports: ["PromptInput", "PromptInputTextarea", "PromptQueue"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    'export function Ask() {\n  const [text, setText] = useState("");\n  const [items, setItems] = useState([{ id: "1", text: "Then add a test" }]);\n  return (\n    <div>\n      <PromptQueue\n        items={items}\n        onItemsChange={setItems}\n        onEdit={(item) => {\n          setText(item.text);\n          return text;\n        }}\n      />\n      <PromptInput canQueue status="streaming" value={text} onValueChange={setText}>\n        <PromptInputTextarea />\n      </PromptInput>\n    </div>\n  );\n}',
  clientUsage: true,
  examples: [
    "prompt-queue-basic",
    "prompt-queue-edit",
    "prompt-queue-paused",
    "prompt-queue-side-panel",
  ],
  exampleTitles: {
    "prompt-queue-basic": "Three prompts that wait",
    "prompt-queue-edit": "Edit, with text in the box already",
    "prompt-queue-paused": "After an error or a stop",
    "prompt-queue-side-panel": "Folded, in a narrow panel",
  },
  panel: { example: "prompt-queue-basic", pausesMotion: false },
  notes: [
    {
      id: "sending",
      title: "Sending is yours",
      text: "The queue keeps nothing and sends nothing. Add to `items` when `onSubmit` of a PromptInput with `canQueue` is called while an answer runs. When the answer ends well, send the first and take it out. After an error or a Stop, send nothing and set `paused`: three more prompts after a failure are what makes people distrust a queue.",
      code: "if (paused) return;\nconst [next, ...rest] = items;\nsetItems(rest);\nif (next) send(next.text);",
    },
    {
      id: "editing",
      title: "Edit loses nothing",
      text: "Put the prompt into the box in `onEdit` and return what stood there. The two change places. With files, return an object: `{ text, attachments }` and whatever else your prompts hold.",
    },
    {
      id: "place",
      title: "Where it stands",
      text: "Directly before the PromptInput, both in one plain `div`: a gap between them would pull the strip out from behind the box. An empty queue takes no height. In an app with several chats, give it the id of the chat as `key`, or a prompt removed in one could be brought back in another.",
    },
  ],
  props: [
    { component: "PromptQueue", rows: queueProps, inherits: partsNote },
    { component: "PromptQueueItem", rows: itemProps },
    { component: "Both", rows: { render: renderRow, className: classNameRow } },
  ],
  variants: {
    axes: {
      size: ["sm", "md"],
      state: ["running", "paused"],
      open: ["open", "closed"],
    },
  },
  exceptions: [
    {
      check: "reduced-motion",
      example: "prompt-queue-basic",
      why: "The answer ends after twelve seconds here, and the first prompt that waits leaves the queue: that is its job.",
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes through the buttons of each prompt, which then show." },
    { keys: "Enter, Space", action: "Presses a button. Move up and Move down keep the focus." },
  ],
  accessibility:
    'An ordered list with a name, and its count on the button that folds it. Each button is named with the first words of its prompt, as in "Edit: Add a test". In a narrow place they are in one menu. Moves, removals and a pause are said aloud. Dragging a line is an extra: Move up and Move down do the same. After Remove the focus is on Undo in the same place, after Send now on the next prompt, and after Edit or the last prompt in the box.',
  motion:
    "When the first prompt is sent, the others slide up in 150 ms, where the page moves them at all. A move glides, and the list folds in 150 ms. With reduced motion all of it happens at once.",
  size: {
    limit: 4600,
    why: "Five actions as buttons and as a menu, undo in place, dragging, and the focus that goes on when a prompt leaves.",
  },
  variables: [
    {
      name: "--glowyx-prompt-queue-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The two corners at the top, over the field.",
    },
    {
      name: "--glowyx-prompt-queue-list-height",
      default: "12rem",
      description: "The most height of the prompts before they scroll.",
      part: "prompt-queue-list",
    },
  ],
} as const satisfies Item;
