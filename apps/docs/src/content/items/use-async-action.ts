import type { UseAsyncActionOptions, UseAsyncActionReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseAsyncActionOptions<unknown>> = {
  overlap: {
    type: '"ignore" | "replace" | "queue"',
    default: '"ignore"',
    description:
      "What a second run does while the first is on its way: nothing, cancel the first and take its place, or wait its turn.",
  },
  onSuccess: {
    type: "(data: T, ...args: Args) => void",
    description:
      "Called with what the action gave and what it was run with, even when the component has gone.",
  },
  onError: {
    type: "(error: unknown, ...args: Args) => void",
    description:
      "Called with what the action threw, but not for a run that was cancelled or ignored.",
  },
  failedMessage: {
    type: "string",
    default: '"The action failed."',
    description:
      "The message of error when the action failed and threw nothing, as Promise.reject() does.",
  },
};

const rows: PropDocs<UseAsyncActionReturn<unknown>> = {
  run: {
    type: "(...args: Args) => Promise<AsyncActionResult<T>>",
    description: "Runs the action. The promise never rejects.",
  },
  pending: {
    type: "boolean",
    description: "true while a run is on its way or waits its turn.",
  },
  error: {
    type: "unknown",
    description:
      "What the last run threw, as it is, or null. An error with failedMessage if it threw nothing. The next run clears it.",
  },
  data: {
    type: "T | undefined",
    description: "What the last successful run gave. It stays until another one succeeds.",
  },
  reset: {
    type: "() => void",
    description: "Forgets data and error. It doesn't stop a run: that is cancel.",
  },
  cancel: { type: "() => void", description: "Cancels what runs and what waits." },
};

export default {
  kind: "hook",
  id: "use-async-action",
  title: "useAsyncAction",
  description: "Runs something that takes time: with its state, its error, and no double sending.",
  category: "hooks",
  keywords: ["mutation", "submit", "pending", "double click", "abort", "useAsync", "race"],
  imports: ["Button", "useAsyncAction"],
  usage: `export function Pay({ orderId }: { orderId: string }) {
  const { run, pending, error } = useAsyncAction(async ({ signal }) => {
    const answer = await fetch("/api/pay/" + orderId, { method: "POST", signal });
    if (!answer.ok) throw new Error("That didn't work. You haven't paid.");
  });

  return (
    <>
      <Button loading={pending} onClick={() => run()}>
        Pay
      </Button>
      <p role="status">{error instanceof Error && error.message}</p>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-async-action-basic", "use-async-action-replace", "use-async-action-retry"],
  exampleTitles: {
    "use-async-action-basic": "One order, however often you press",
    "use-async-action-replace": "Only the newest question counts",
    "use-async-action-retry": "Three attempts, and a way out",
  },
  notes: [
    {
      id: "overlap",
      title: "A second run",
      text: "`ignore` is for what must happen once, such as a payment. It is decided in the event itself, so the second click of a double click does nothing, even before the button looks disabled. `replace` is for a search: the older run is cancelled, and its answer is dropped if it comes after all. `queue` is for steps that must all happen, in order, such as moving cards. One that fails doesn't stop those behind it, and the next run clears `error`: use `onError` to hear of each.",
    },
    {
      id: "result",
      title: "What run gives back",
      text: "`run` resolves with `{ ok: true, data }` or `{ ok: false, error, reason }`, where `reason` is `failed`, `cancelled` or `ignored`. It never rejects, so nothing needs a `catch`.",
      code: "const result = await run();\nif (result.ok) close();",
    },
    {
      id: "signal",
      title: "Pass the signal on",
      text: "Give `signal` to `fetch`, so that a cancelled request really ends. Without it the answer is dropped all the same, but the server's work goes on. `fetch` doesn't reject for an answer such as 500: throw an error yourself when it isn't `ok`.",
    },
    {
      id: "leaving",
      title: "When the component goes away",
      text: "With `ignore` and `queue` the runs go on, since an order was meant, and `onSuccess` is still called. With `replace` they are cancelled.",
    },
    {
      id: "not-for-loading",
      title: "Not for loading a page",
      text: "It has no cache and runs only when you say so. For what a page shows, use your framework or a query library. For a form in React 19, `useActionState` may be all you need. This hook works in React 18 too, and can cancel.",
    },
  ],
  signature:
    "useAsyncAction<T, Args extends unknown[]>(action: (context: { signal: AbortSignal }, ...args: Args) => Promise<T> | T, options?: UseAsyncActionOptions<T, Args>): UseAsyncActionReturn<T, Args>",
  parameters: {
    action: {
      type: "(context: { signal: AbortSignal }, ...args: Args) => Promise<T> | T",
      description:
        "What to run. It gets a signal that says when it is cancelled, and what run was given.",
    },
    "options.overlap": options.overlap,
    "options.onSuccess": options.onSuccess,
    "options.onError": options.onError,
    "options.failedMessage": options.failedMessage,
  },
  returns: {
    type: "UseAsyncActionReturn<T, Args>",
    description: "How to run it, and how it goes. The functions are the same in every render.",
    rows,
  },
  accessibility:
    'Keep the button in reach while it works: Button\'s `loading` does, but `disabled` drops the focus. Say how it ended in an element with `role="status"` that is there from the start, and an error beside what caused it.',
} as const satisfies Item;
