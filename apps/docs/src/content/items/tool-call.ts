import type {
  ToolCallErrorOwnProps,
  ToolCallInputOwnProps,
  ToolCallLabels,
  ToolCallOutputOwnProps,
  ToolCallOwnProps,
  ToolCallTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<ToolCallOwnProps> = {
  name: {
    type: "string",
    required: true,
    description:
      'The tool\'s name in your code, such as "search_orders". It shows where the trigger has no title.',
  },
  status: {
    type: '"pending" | "running" | "waiting" | "done" | "error" | "stopped"',
    required: true,
    description:
      "Where the call stands. While it is waiting, it opens by itself. A word that isn't known counts as pending.",
  },
  variant: {
    type: '"card" | "line" | "compact"',
    default: '"card"',
    description: "A card, a line without a frame, or a small pill to stand in a line of text.",
  },
  open: {
    type: "boolean",
    description: "Whether it is open, when you hold that state yourself. Use it with onOpenChange.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is open at first. A call that is waiting is, unless you say false.",
  },
  onOpenChange: {
    type: "(open: boolean, details: Collapsible.Root.ChangeEventDetails) => void",
    description:
      'Called when it opens or closes. details.reason is "none" when it opened by itself, and details.cancel() keeps it as it was.',
  },
  labels: {
    type: "Partial<ToolCallLabels>",
    description: "The words, for another language: see Labels.",
  },
};

const trigger: PropDocs<ToolCallTriggerOwnProps> = {
  title: {
    type: "ReactNode",
    default: "the tool's name",
    description: 'What it does, in the reader\'s words: "Searched the orders".',
  },
  summary: {
    type: "ReactNode",
    description:
      'What came of it, in a few words: "14 results". Where there is no room beside the title it goes below it, and it is never longer than a line.',
  },
  icon: {
    type: "ReactNode",
    default: "a wrench",
    description: "The tool's icon. null shows none.",
  },
  startedAt: {
    type: "Date | number | string | null",
    description:
      "When it began: a Date, milliseconds or an ISO text with its zone. The time counts beside the state, from one second on.",
  },
  endedAt: {
    type: "Date | number | string | null",
    description: "When it ended. The time then stands still, on a page that is opened later too.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of the time.",
  },
};

const value = {
  children: {
    type: "ReactNode",
    description: "Your own drawing of it, such as a table, in place of the text.",
  },
} as const;

const input: PropDocs<ToolCallInputOwnProps> = {
  value: {
    type: "unknown",
    description:
      "What the tool was given. JSON that comes as a text may still lack its end. With undefined or an empty text there is no such part.",
  },
  label: {
    type: "ReactNode",
    default: '"Input"',
    description: "What stands above it. null for nothing.",
  },
  ...value,
};

const output: PropDocs<ToolCallOutputOwnProps> = {
  value: {
    type: "unknown",
    description:
      "What came back. With undefined there is no such part, and an empty text says that there is no output.",
  },
  label: {
    type: "ReactNode",
    default: '"Output"',
    description: "What stands above it. null for nothing.",
  },
  ...value,
};

const error: PropDocs<ToolCallErrorOwnProps> = {
  message: {
    type: "ReactNode",
    required: true,
    description: "Why it failed, in words for the reader.",
  },
  attempt: {
    type: "number",
    default: "1",
    description: "Which try this was. From the second on it is written beside the message.",
  },
  onRetry: {
    type: "() => unknown",
    description:
      "Shows a button that runs the tool again. If it returns a promise, the button is busy until that settles.",
  },
};

const labels: PropDocs<ToolCallLabels> = {
  status: {
    type: "(status: RunStatus) => string",
    default: '"Pending", "Running", "Waiting for you", "Done", "Failed", "Stopped"',
    description: "The state in words, which the name of the line holds.",
  },
  input: { type: "string", default: '"Input"', description: "Names what went in." },
  output: { type: "string", default: '"Output"', description: "Names what came out." },
  noOutput: {
    type: "string",
    default: '"No output"',
    description: "In place of an output that is an empty text.",
  },
  showAll: {
    type: "string",
    default: '"Show all"',
    description: "The button below a value that is cut.",
  },
  attempt: {
    type: "(attempt: number) => string",
    default: '"Attempt 2"',
    description: "Which try failed, from the second on.",
  },
  retry: { type: "string", default: '"Try again"', description: "The button of ToolCallError." },
};

export default {
  kind: "component",
  id: "tool-call",
  title: "Tool Call",
  description: "Shows a tool the assistant used: its state, what went in and what came out.",
  category: "ai",
  keywords: [
    "function call",
    "tool use",
    "agent action",
    "tool result",
    "mcp",
    "json output",
    "invocation",
  ],
  imports: ["ToolCall", "ToolCallContent", "ToolCallInput", "ToolCallOutput", "ToolCallTrigger"],
  usage:
    'export function Search() {\n  return (\n    <ToolCall name="search_orders" status="done">\n      <ToolCallTrigger title="Searched the orders" summary="2 orders" />\n      <ToolCallContent>\n        <ToolCallInput value={{ customer: "Ada Berg" }} />\n        <ToolCallOutput value={[{ id: 1042 }, { id: 1039 }]} />\n      </ToolCallContent>\n    </ToolCall>\n  );\n}',
  examples: [
    "tool-call-basic",
    "tool-call-states",
    "tool-call-error",
    "tool-call-own-output",
    "tool-call-web-search",
    "tool-call-streaming-input",
    "tool-call-in-text",
  ],
  picture: { press: false },
  exampleTitles: {
    "tool-call-basic": "What went in, and what came out",
    "tool-call-states": "All six states",
    "tool-call-error": "What went wrong, and another try",
    "tool-call-own-output": "A query, and a table of what it found",
    "tool-call-web-search": "A web search, with the pages it found",
    "tool-call-streaming-input": "Input that is still arriving",
    "tool-call-in-text": "In a line of text",
  },
  notes: [
    {
      id: "values",
      title: "Any value is safe to show",
      text: "`value` takes whatever came over the network. It is written as text and never as HTML. What JSON doesn't know, such as a circle, a `BigInt` or a function, is named in place of an error. Of a long value the first 4,000 characters are drawn, with a button for the rest, so that a result of 2 MB doesn't freeze the page. JSON that comes as a text is written over several lines, unless a number in it has more digits than JavaScript keeps: then it stays as it came.",
    },
    {
      id: "error",
      title: "When it fails",
      text: "Put ToolCallError beside the content and not into it. It stands below the line while the call is closed, so nobody has to open anything to learn why it failed. It shows only while the `status` is `error`, so it can stay in your code for all states. After a press on the button the focus goes to the line.",
      code: "<ToolCall name={part.name} status={part.status}>\n  <ToolCallTrigger title={part.title} />\n  <ToolCallError message={part.error} attempt={tries} onRetry={runAgain} />\n  <ToolCallContent>\n    <ToolCallInput value={part.input} />\n  </ToolCallContent>\n</ToolCall>",
    },
    {
      id: "waiting",
      title: "When somebody has to agree",
      text: "Give a call that asks first the status `waiting`, and put a Tool Approval into its content. It opens by itself, without taking the focus, and stays open until somebody closes it. With `defaultOpen={false}` one that waits from the start stays closed.",
    },
    {
      id: "in-text",
      title: "In a line of text",
      text: "The variant `compact` is a pill as high as a line. Without a ToolCallContent it may stand in a paragraph. With one, use a `div` for the text around it: what opens is a block below that line, which a `p` can't hold.",
    },
  ],
  props: [
    {
      component: "ToolCall",
      rows: root,
      inherits: {
        text: "Also takes every prop of",
        label: "Base UI's Collapsible.Root",
        href: baseUi("collapsible"),
      },
    },
    { component: "ToolCallTrigger", rows: trigger },
    { component: "ToolCallInput", rows: input, inherits: renderNote("div") },
    { component: "ToolCallOutput", rows: output, inherits: renderNote("div") },
    { component: "ToolCallError", rows: error, inherits: renderNote("div") },
    { component: "Labels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["card", "line", "compact"],
      status: ["pending", "running", "waiting", "done", "error", "stopped"],
      open: [false, true],
    },
  },
  keyboard: [
    { keys: "Enter, Space", action: "On the line: opens or closes what went in and came out." },
    { keys: "Tab", action: "Goes to the line, to Try again, and to each value that scrolls." },
  ],
  accessibility:
    "The line is a button whose name holds the title, the state in words, the summary and, once it has ended, the time. Without anything to open it is no button. A change of state isn't announced, since an answer may use a dozen tools: say what goes on once for all of them. A value that scrolls takes the focus and is named by the word above it. Try again is a button of its own beside the line, and is described by the title.",
  motion:
    "The title shimmers and the state's icon turns while the tool runs. The content unfolds in 150 ms. With reduced motion all of it stands still.",
  variables: [
    {
      name: "--glowyx-tool-call-height",
      default: "16rem",
      description: "How high a value gets before it scrolls.",
      part: "tool-call-value",
    },
  ],
  size: {
    limit: 3400,
    why: "Six states in three shapes, a line that is a button or not, and two values with their rest.",
  },
} as const satisfies Item;
