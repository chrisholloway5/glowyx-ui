import type { UseWorkerOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs, PropRow } from "../types.ts";

const options: PropDocs<UseWorkerOptions> = {
  overlap: {
    type: '"replace" | "queue"',
    default: '"replace"',
    description:
      'What a second run does while the first is on its way. `"replace"` ends the first with its worker, as a search wants; `"queue"` waits its turn on the same one.',
  },
  keepAlive: {
    type: "number",
    default: "30000",
    description:
      "How long the worker stays without work, in milliseconds. What it holds in memory goes with it. `Infinity` keeps it as long as the component.",
  },
  onProgress: {
    type: "(value: number) => void",
    description: "Called with how far the run is, from 0 to 1, each time the worker says so.",
  },
};

const rows: Record<string, PropRow> = {
  run: {
    type: "(input: Input, transfer?: Transferable[]) => Promise<AsyncActionResult<Output>>",
    description:
      "Sends the input to the worker and gives its answer. The promise never rejects. What is in `transfer` is handed over instead of copied, and is empty on the page from then on.",
    required: true,
  },
  pending: {
    type: "boolean",
    description: "Whether a run is on its way.",
  },
  progress: {
    type: "number",
    description: "How far the run is, from 0 to 1, as the worker says.",
  },
  error: {
    type: "unknown",
    description: "What the last run failed with, or `null`.",
  },
  cancel: {
    type: "() => void",
    description: "Ends the worker and cancels what runs and what waits.",
  },
};

export default {
  kind: "hook",
  id: "use-worker",
  title: "useWorker",
  description: "Does heavy work in a worker, so that typing and scrolling stay smooth.",
  category: "hooks",
  keywords: [
    "web worker",
    "heavy computation",
    "background",
    "thread",
    "csv",
    "search",
    "blocking",
  ],
  imports: ["Button", "useWorker"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Sum({ file }: { file: File }) {
  const { run, pending, error } = useWorker<File, number>(
    () => new Worker(new URL("./sum.worker.ts", import.meta.url), { type: "module" }),
  );
  const [sum, setSum] = useState<number | null>(null);

  const start = async () => {
    const result = await run(file);
    if (result.ok) setSum(result.data);
  };

  return (
    <>
      <Button loading={pending} onClick={start}>
        Add it up
      </Button>
      <p role="status">{error ? "That didn't work." : sum !== null && \`The sum is \${sum}.\`}</p>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-worker-basic", "use-worker-replace"],
  exampleTitles: {
    "use-worker-basic": "Count for some seconds, with a way to stop",
    "use-worker-replace": "A search in which only the newest counts",
  },
  notes: [
    {
      id: "file",
      title: "The worker is a file of its own",
      text: "`answerCalls` is all it needs: it takes the input, gives the answer or the error back, and sends the progress. Write the address as in the usage above, in your own code, or your bundler doesn't find the file. From the worker's file import nothing but types.",
      code: `import { answerCalls } from "glowyx-ui/answer-calls";

answerCalls(async (file: File, { progress }) => {
  const lines = (await file.text()).split("\\n");
  let sum = 0;
  lines.forEach((line, at) => {
    sum += Number(line) || 0;
    progress((at + 1) / lines.length);
  });
  return sum;
});`,
    },
    {
      id: "when",
      title: "When it is worth it",
      text: "For work that takes longer than 50 ms, such as reading a large file or searching 100,000 rows. Below that the sending costs more than it saves. For a slow render a worker doesn't help: `useDeferredValue` does.",
    },
    {
      id: "copies",
      title: "What is sent is copied",
      text: 'Plain data only: no functions, no elements. Let the worker load and keep the large part itself, and send it the question alone. That needs `overlap: "queue"` and a long `keepAlive`: a run that is replaced or cancelled ends the worker, and with it all that it has kept. An `ArrayBuffer` in the second argument of `run` is handed over instead of copied.',
      code: "run(bytes, [bytes.buffer]);",
    },
    {
      id: "end",
      title: "Every run gets an answer",
      text: "`run` never rejects. A run that was replaced, cancelled or left with the page gives the reason `cancelled`, and one whose worker broke, or whose file can't be loaded, gives `failed`. The next run starts a new worker.",
    },
  ],
  signature:
    "useWorker<Input, Output>(create: () => Worker, options?: UseWorkerOptions): UseWorkerReturn<Input, Output>",
  parameters: {
    create: {
      type: "() => Worker",
      description:
        "Makes the worker, from a file of its own. It is called at the first run and after each end, never while rendering.",
      required: true,
    },
    "options.overlap": options.overlap,
    "options.keepAlive": options.keepAlive,
    "options.onProgress": options.onProgress,
  },
  returns: {
    type: "UseWorkerReturn<Input, Output>",
    description: "How to run it, and how it goes. The functions are the same in every render.",
    rows,
  },
  accessibility:
    'Show the way with `Progress`, and say the result in a `role="status"` region. Keep the running percentage out of that region: it would be read out all the time. Give work that takes longer than some seconds a way to stop it.',
} as const satisfies Item;
