import type {
  StreamingTextBlock,
  StreamingTextCaretOwnProps,
  StreamingTextOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<StreamingTextOwnProps> = {
  text: {
    type: "string",
    required: true,
    description: "All of the text so far, not only its newest piece.",
  },
  streaming: {
    type: "boolean",
    default: "false",
    description: "Whether more is to come.",
  },
  smooth: {
    type: "boolean",
    default: "true",
    description:
      "Lets what arrives in lumps appear at an even pace, at most a quarter of a second late.",
  },
  caret: {
    type: '"dot" | "line" | "block" | false',
    default: '"dot"',
    description: "The sign behind the last word while the text grows. false for none.",
  },
  fade: {
    type: "boolean",
    default: "false",
    description: "Lets new letters fade in, in browsers that can.",
  },
  renderMarkdown: {
    type: "(markdown: string, block: StreamingTextBlock) => ReactNode",
    description:
      "Draws a piece of Markdown with the engine of your choice. It gets one block at a time, with nothing left open. Without it the text is plain paragraphs.",
  },
  split: {
    type: "boolean",
    default: "true",
    description: "Pass false to hand renderMarkdown the whole text at once, each time it grows.",
  },
};

const block: PropDocs<StreamingTextBlock> = {
  index: { type: "number", description: "Its place in the text, from 0." },
  settled: {
    type: "boolean",
    description: "Whether it is done. The last block isn't while the text still grows.",
  },
};

const caretProps: PropDocs<StreamingTextCaretOwnProps> = {
  variant: { type: '"dot" | "line" | "block"', default: '"dot"', description: "How it looks." },
};

export default {
  kind: "component",
  id: "streaming-text",
  title: "Streaming Text",
  description: "Shows an answer while it arrives, with the Markdown engine of your choice or none.",
  category: "ai",
  keywords: ["markdown", "token stream", "typewriter", "caret", "chat", "llm", "answer"],
  imports: ["StreamingText"],
  usage:
    "export function Answer({ text, streaming }: { text: string; streaming: boolean }) {\n  return <StreamingText text={text} streaming={streaming} />;\n}",
  examples: [
    "streaming-text-basic",
    "streaming-text-markdown",
    "streaming-text-long",
    "streaming-text-carets",
  ],
  exampleTitles: {
    "streaming-text-basic": "Plain text",
    "streaming-text-markdown": "Markdown, block by block",
    "streaming-text-long": "Five thousand words",
    "streaming-text-carets": "Three carets",
  },
  picture: { example: "streaming-text-carets" },
  notes: [
    {
      id: "engine",
      title: "Your Markdown engine",
      text: "There is none in this component. `renderMarkdown` gets one block of the text at a time: a paragraph, a list, a block of code. What the last one has left open, such as the asterisks of a bold word, is closed before your engine sees it. A text with reference links or footnotes is one block, since any part of it may need their addresses.",
      code: "<StreamingText\n  text={answer}\n  streaming={isStreaming}\n  renderMarkdown={(markdown) => <Markdown>{markdown}</Markdown>}\n/>",
    },
    {
      id: "settled-blocks",
      title: "A block that is done is drawn once",
      text: "It isn't drawn again until its own words change, even if `renderMarkdown` is a new function at every render. If it uses something else that changes, such as a setting, let the component it returns read that from a context or a store.",
    },
    {
      id: "links-and-pictures",
      title: "Links and pictures",
      text: "Your engine draws them, so it has to look at their addresses. A link can run a script. A picture is fetched without anybody pressing it, and its address can carry the conversation to a stranger's server. `safeUrl` answers `null` for an address that must stay text, and with `allow` only your own servers pass.",
      code: 'import { safeUrl } from "glowyx-ui";\n\nfunction Picture({ src, alt }: { src?: string; alt?: string }) {\n  const url = safeUrl(src, { allow: ["https://images.example.com"] });\n  return url ? <img src={url.href} alt={alt} /> : alt;\n}',
    },
    {
      id: "own-pace",
      title: "A pace of your own",
      text: "With `useSmoothText` you choose how late a piece may come, and hear when the last word is drawn, which is a little after the stream has ended. Hand its text on with `smooth={false}`. For text that you draw yourself there is StreamingTextCaret: put it right behind the last word.",
      code: "const { text, done } = useSmoothText(answer, { streaming: isStreaming, lag: 500 });\n\n<StreamingText text={text} streaming={!done} smooth={false} />",
    },
  ],
  props: [
    { component: "StreamingText", rows: props, inherits: renderNote("div") },
    { component: "StreamingTextBlock", rows: block },
    {
      component: "StreamingTextCaret",
      rows: { ...caretProps, className: classNameRow },
    },
  ],
  variants: {
    axes: {
      caret: ["dot", "line", "block", "none"],
      streaming: ["streaming", "done"],
    },
    except: [
      {
        when: { caret: ["line", "block", "none"], streaming: ["done"] },
        why: "Once the text is whole there is no caret, so all four look the same.",
      },
    ],
  },
  // What split changes can't be seen, and plain text has no blocks.
  panel: { controls: { StreamingText: { split: false } } },
  accessibility:
    "Nothing is announced while the words arrive: a screen reader would read every piece. Say when the answer begins and when it is done, for example with useAnnounce. The caret is left out for screen readers. A selection stays while the answer grows: in plain text everywhere, with an engine in the blocks that are done. Plain paragraphs begin at the side of their own language.",
  motion:
    "The caret pulses slowly, and new letters can fade in within a fifth of a second. With reduced motion the caret stands still, and each piece appears at once, as it comes.",
  variables: [
    {
      name: "--glowyx-streaming-text-caret-fill",
      type: "color",
      default: "var(--primary)",
      description: "The mark behind the last word, unless it is a `block`.",
      part: "streaming-text-paragraph",
    },
  ],
} as const satisfies Item;
