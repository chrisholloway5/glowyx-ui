import type { InlineAssistOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<InlineAssistOwnProps> = {
  field: {
    type: "RefObject<HTMLTextAreaElement | HTMLInputElement | null>",
    description:
      "The Textarea or Input it helps with. It reads what is marked in it, and writes there at Accept.",
  },
  value: {
    type: "string",
    description: "The text to work on, for an editor of your own in place of field.",
  },
  onRequest: {
    type: "(request: InlineAssistRequest) => string | Promise<string> | AsyncIterable<string>",
    required: true,
    description:
      "Asks your model. It gets { prompt, command, text, signal }, and gives back the text or its pieces as they come.",
  },
  onAccept: {
    type: '(text: string, details: { mode: "replace" | "insert" }) => void',
    description:
      "Runs at Accept. The field has the text by then; an editor of your own gets it from here.",
  },
  commands: {
    type: "InlineAssistCommand[]",
    description:
      "Ready-made requests, each { value, label, icon?, when? }. With when they are there for a text, for an empty field, or always. Default: for a text.",
  },
  insertable: {
    type: "boolean",
    default: "false",
    description: "Adds a button that puts the suggestion below the text.",
  },
  renderSuggestion: {
    type: "(text: string, details: { before: string; streaming: boolean }) => ReactNode",
    description: "Draws the suggestion your way: as Markdown, or as changes to before.",
  },
  open: { type: "boolean", description: "Whether it is open, when you decide that." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is open at the start.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Runs when it opens or closes.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "How wide it is: 20 or 26rem." },
  labels: { type: "Partial<InlineAssistLabels>", description: "The words, for another language." },
  children: { type: "ReactNode", description: "An InlineAssistTrigger, wherever it stands." },
};

export default {
  kind: "component",
  id: "inline-assist",
  title: "Inline Assist",
  description: "Has the assistant write or change a text where it stands, for you to keep or not.",
  category: "ai",
  keywords: ["rewrite", "improve writing", "copilot", "generate text", "textarea", "suggestion"],
  imports: ["InlineAssist", "InlineAssistTrigger"],
  usage:
    '<InlineAssist\n  value="The shop is closed on Friday, because of the holiday."\n  commands={[{ value: "shorter", label: "Shorter" }]}\n  onRequest={() => "Closed on Friday."}\n  onAccept={(text) => console.log(text)}\n>\n  <InlineAssistTrigger />\n</InlineAssist>',
  clientUsage: true,
  examples: [
    "inline-assist-basic",
    "inline-assist-changes",
    "inline-assist-below",
    "inline-assist-own-editor",
  ],
  picture: { press: "Assistant" },
  exampleTitles: {
    "inline-assist-basic": "In the corner of a field",
    "inline-assist-changes": "See what differs",
    "inline-assist-below": "Go on below the text",
    "inline-assist-own-editor": "A text that is no field",
  },
  notes: [
    {
      id: "accept",
      title: "Nothing is written before Accept",
      text: "The suggestion stands beside the text until somebody accepts it. It is then typed into the field, so that Ctrl+Z there takes it back. If the text has changed meanwhile, Accept gives way to Copy, and nobody's words are lost.",
    },
    {
      id: "marked",
      title: "Only a part",
      text: "Mark a sentence before you open it, and only that is sent and changed. After closing it is still marked.",
    },
    {
      id: "request",
      title: "Your request",
      text: "Give `signal` to `fetch`: it is aborted when somebody presses Stop or closes the popover. A request after a suggestion works on that suggestion, and One step back leads to the one before it.",
      code: 'async function* onRequest({ prompt, command, text, signal }: InlineAssistRequest) {\n  const reply = await fetch("/api/assist", {\n    method: "POST",\n    body: JSON.stringify({ prompt, command, text }),\n    signal,\n  });\n  if (!reply.ok || !reply.body) throw new Error("No answer");\n  const reader = reply.body.pipeThrough(new TextDecoderStream()).getReader();\n  for (;;) {\n    const { done, value } = await reader.read();\n    if (done) return;\n    yield value;\n  }\n}',
    },
    {
      id: "own-editor",
      title: "An editor of your own",
      text: "Without `field`, give the text as `value` and put the new one in at `onAccept`. Undo is then your editor's part.",
    },
  ],
  props: [
    {
      component: "InlineAssist",
      rows,
      inherits: {
        text: "Also takes every prop of",
        label: "PopoverContent",
        href: "/docs/components/popover/",
      },
    },
    {
      component: "InlineAssistTrigger",
      rows: {
        label: {
          type: "string",
          default: '"Assistant"',
          description: "What it does: its name, and the words of its tooltip.",
        },
        children: { type: "ReactNode", description: "An icon in place of the spark." },
      },
      inherits: {
        text: "Also takes every prop of",
        label: "IconButton",
        href: "/docs/components/icon-button/",
      },
    },
  ],
  variants: {
    axes: { size: ["sm", "md"], state: ["asking", "writing", "ready", "error"] },
  },
  keyboard: [
    { keys: "Arrow Down or Arrow Up", action: "Goes through the ready-made requests." },
    { keys: "Enter", action: "Sends the marked request, or else what is written in the line." },
    { keys: "Ctrl + Enter or ⌘ + Enter", action: "Accepts the suggestion." },
    {
      keys: "Escape",
      action:
        "Closes it. With a suggestion it asks first, and a second Escape goes back to it. While a suggestion is being changed it only stops the writing.",
    },
  ],
  accessibility:
    "A dialog named Assistant that takes the focus on its line and gives it back to the field, where the same words are still marked. The line is a combobox and the ready-made requests are its listbox, so the focus stays in the line. Screen readers hear when the writing begins and when the suggestion is there, and it is a region of its own to read before deciding.",
  motion:
    "A line at the top edge glows softly while it is being written. With reduced motion it stands still.",
  size: {
    limit: 4200,
    why: "It asks, writes, goes on and back, accepts into a field with Undo, and guards what has changed.",
  },
} as const satisfies Item;
