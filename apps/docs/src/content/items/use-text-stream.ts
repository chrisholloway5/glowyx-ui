import type { UseTextStreamOptions, UseTextStreamReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseTextStreamOptions> = {
  format: {
    type: '"auto" | "text" | "events" | "lines"',
    default: '"auto"',
    description:
      "How the text is packed: as it is, as server-sent events, or one line after the other, mostly with JSON in each. `auto` goes by the Content-Type of the answer, and takes any other stream as plain text.",
  },
  select: {
    type: "(data: string, type: string) => string | null | undefined",
    description:
      "Picks the text out of the data of an event, or out of a line. `type` is the name of the event. Nothing returned adds nothing, and an error that is thrown ends the answer. Default: the data as it is.",
  },
};

const rows: PropDocs<UseTextStreamReturn> = {
  text: {
    type: "string",
    description: "What has arrived so far. It stays after a stop and after an error.",
  },
  status: {
    type: '"idle" | "submitted" | "streaming" | "error"',
    description:
      "`submitted` until the first piece comes, `streaming` until the last, then `idle`. The `status` of Prompt Input takes it as it is.",
  },
  error: {
    type: "unknown",
    description:
      "Why it failed, or null. A `TextStreamError` when the server said no, with its answer in `response`.",
  },
  start: {
    type: "(source: (signal: AbortSignal) => TextStreamBody | Promise<TextStreamBody>) => Promise<TextStreamResult>",
    description:
      "Begins, with an empty text. What still runs is stopped. The promise never rejects: it tells the `reason`, `finished`, `stopped` or `failed`, and the `text`.",
  },
  retry: {
    type: "() => Promise<TextStreamResult> | null",
    description: "Begins the last source anew. null when there was none.",
  },
  stop: { type: "() => void", description: "Ends it, and keeps the text." },
  reset: { type: "() => void", description: "Ends it, and forgets the text and the error." },
};

export default {
  kind: "hook",
  id: "use-text-stream",
  title: "useTextStream",
  description: "Reads an answer as it arrives from your server, and lets people stop it.",
  category: "hooks",
  keywords: [
    "streaming response",
    "server-sent events",
    "SSE",
    "ReadableStream",
    "ndjson",
    "llm",
    "chat completion",
    "tokens",
  ],
  imports: ["Button", "useTextStream"],
  usage: `export function Summary({ articleId }: { articleId: string }) {
  const { text, status, start, stop } = useTextStream();
  const isRunning = status === "submitted" || status === "streaming";

  return (
    <>
      <p>{text}</p>
      {isRunning ? (
        <Button onClick={stop}>Stop</Button>
      ) : (
        <Button
          onClick={() => start((signal) => fetch("/api/summary/" + articleId, { signal }))}
        >
          Summarise
        </Button>
      )}
      <p role="status">{status === "error" && "The summary broke off."}</p>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-text-stream-basic", "use-text-stream-events"],
  exampleTitles: {
    "use-text-stream-basic": "An answer to stop or ask for again",
    "use-text-stream-events": "Events with JSON in them",
  },
  notes: [
    {
      id: "source",
      title: "Where the text comes from",
      text: "`start` takes a function that begins the request. It may give an answer of `fetch`, a `ReadableStream`, or any async iterable of text. Pass the signal on: then stopping ends the request, and your server can stop paying for words that nobody reads.",
    },
    {
      id: "select",
      title: "Events and lines",
      text: "Most services for language models send events with JSON in them. `select` gets the data of each one and gives back its text. Throw an error in it for an event that tells of a fault.",
      code: 'const { start } = useTextStream({\n  select(data) {\n    if (data === "[DONE]") return null;\n    return JSON.parse(data).choices[0]?.delta?.content;\n  },\n});',
    },
    {
      id: "key",
      title: "Never call a paid service from the page",
      text: "Its key would be in everybody's hands. Let the page ask your own server, and that one the service.",
    },
    {
      id: "refused",
      title: "When the server says no",
      text: "An answer that isn't `ok`, such as 429, is an error before anything is read. `error.response` holds it, so you can read why.",
    },
    {
      id: "one",
      title: "One answer, no history",
      text: "The hook holds a single answer, and a new start empties it. For a chat, add the `text` that `start` resolves with to your own list. With tools and many kinds of parts, an SDK does more.",
    },
    {
      id: "without-react",
      title: "Without React",
      text: "`readTextStream` is the reader underneath, for a server or a script.",
      code: 'const answer = await fetch("https://example.com/api/summary");\nfor await (const piece of readTextStream(answer)) console.log(piece);',
    },
  ],
  signature: "useTextStream(options?: UseTextStreamOptions): UseTextStreamReturn",
  parameters: {
    "options.format": options.format,
    "options.select": options.select,
  },
  returns: {
    type: "UseTextStreamReturn",
    description:
      "The text and how it goes. It renders at most once a frame, however many pieces come. The functions are the same in every render.",
    rows,
  },
  accessibility:
    'Don\'t put the growing text into a live region: a screen reader would begin anew with each piece. Say in an element with `role="status"` that the answer is being written and when it is there, as in the first example, and leave the focus where it is.',
} as const satisfies Item;
