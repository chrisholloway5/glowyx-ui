import type { UseSmoothTextOptions, UseSmoothTextReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseSmoothTextOptions> = {
  streaming: {
    type: "boolean",
    default: "false",
    description: "Whether more is to come. A text that isn't streaming is drawn whole.",
  },
  smooth: {
    type: "boolean",
    default: "true",
    description: "Pass false to hand the text straight through.",
  },
  lag: {
    type: "number",
    default: "250",
    description:
      "How many milliseconds a piece may be held back after it has come. Take about the time between two lumps of your stream.",
  },
};

const rows: PropDocs<UseSmoothTextReturn> = {
  text: { type: "string", description: "How much of the text to draw now." },
  done: {
    type: "boolean",
    description: "True once all of it is drawn and streaming is false.",
  },
};

export default {
  kind: "hook",
  id: "use-smooth-text",
  title: "useSmoothText",
  description: "Lets text that arrives in lumps appear at an even pace, without falling behind.",
  category: "hooks",
  keywords: ["streaming text", "typewriter", "ai answer", "token stream", "chat", "llm", "smooth"],
  imports: ["useSmoothText"],
  usage:
    "export function Answer({ text, streaming }: { text: string; streaming: boolean }) {\n  const smooth = useSmoothText(text, { streaming });\n\n  return <p>{smooth.text}</p>;\n}",
  clientUsage: true,
  examples: ["use-smooth-text-basic", "use-smooth-text-even-pace"],
  exampleTitles: {
    "use-smooth-text-basic": "An answer that streams",
    "use-smooth-text-even-pace": "With and without it",
  },
  notes: [
    {
      id: "whole-text",
      title: "Pass the whole text so far",
      text: "Not the last piece: add the pieces up, as most SDKs already do for you. A text that doesn't begin with what is drawn, such as an edited answer or another version, is shown at once and whole.",
    },
    {
      id: "old-answers",
      title: "Old answers don't type themselves",
      text: "What is there in the first render is drawn whole, on a server too. So a conversation that is opened again just stands there, and one that is opened in the middle of an answer goes on from where it is.",
    },
    {
      id: "done",
      title: "Wait for done, not for the stream",
      text: "When the stream ends, the last words are still on their way for up to `lag`. Show what belongs to the whole answer, such as Copy or the sources, when `done` is true.",
    },
    {
      id: "markdown",
      title: "With Markdown",
      text: "Give `text` to your renderer as it is. A cut never goes through an emoji or an accented letter, but it can stand between the two asterisks of a bold word, just as a stream can.",
    },
  ],
  signature: "useSmoothText(full: string, options?: UseSmoothTextOptions): UseSmoothTextReturn",
  parameters: {
    full: { type: "string", description: "The whole text as far as it has come." },
    "options.streaming": options.streaming,
    "options.smooth": options.smooth,
    "options.lag": options.lag,
  },
  returns: {
    type: "UseSmoothTextReturn",
    description:
      "What to draw now. It renders once a frame while text is waiting, and not at all otherwise.",
    rows,
  },
  accessibility:
    "Don't put the growing text in a live region: a screen reader would begin anew with each word. Say once that an answer is being written, and once that it is there, for example with useAnnounce when done turns true.",
  motion:
    "With reduced motion the text is handed straight through, as it comes. In a hidden tab, where a browser draws no frames, it jumps to the end.",
} as const satisfies Item;
