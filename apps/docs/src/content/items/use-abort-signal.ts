import type { UseAbortSignalReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UseAbortSignalReturn> = {
  next: {
    type: "(options?: NextSignalOptions) => AbortSignal",
    description:
      "Gives a new signal for a request, and ends the one before. After the component has gone it gives one that has ended.",
  },
  abort: {
    type: "(reason?: unknown) => void",
    description:
      'Ends the present signal. The reason is an "AbortError" unless you give another. So write `onClick={() => abort()}`, or the press would be the reason.',
  },
};

export default {
  kind: "hook",
  id: "use-abort-signal",
  title: "useAbortSignal",
  description: "Ends a request when a newer one begins, takes too long or nobody waits any more.",
  category: "hooks",
  keywords: [
    "AbortController",
    "fetch",
    "cancel request",
    "stale response",
    "race",
    "timeout",
    "cleanup on unmount",
  ],
  imports: ["Input", "useAbortSignal"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function PlaceSearch() {
  const { next } = useAbortSignal();
  const [places, setPlaces] = useState<string[]>([]);

  const search = async (text: string) => {
    const signal = next();
    try {
      const response = await fetch("/api/places?q=" + encodeURIComponent(text), { signal });
      setPlaces(await response.json());
    } catch (error) {
      // Ended by a newer one: that one has the answer.
      if (!signal.aborted) throw error;
    }
  };

  return (
    <>
      <Input aria-label="Search places" onChange={(event) => search(event.target.value)} />
      <ul>{places.map((place) => <li key={place}>{place}</li>)}</ul>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-abort-signal-basic", "use-abort-signal-timeout"],
  exampleTitles: {
    "use-abort-signal-basic": "A search field that keeps only the newest answer",
    "use-abort-signal-timeout": "A request with a limit of two seconds",
  },
  notes: [
    {
      id: "why",
      title: "What it prevents",
      text: "Two requests go out, and the answer to the first comes last: the page then shows places for a text that nobody sees any more. With a signal the browser drops the first request, and its promise fails at once.",
    },
    {
      id: "caught",
      title: "What ended it",
      text: "A request that has ended fails, so catch it. Ask the signal and not the error: `signal.aborted` is `true` whatever a library makes of it, and `signal.reason.name` is `TimeoutError` after your `timeout`, else `AbortError`. Work that takes no signal goes on to its end: ask `signal.aborted` after it, before you use what came.",
      code: `if (!signal.aborted) return setError("The server doesn't answer.");
if (signal.reason.name === "TimeoutError") setError("It took too long.");`,
    },
    {
      id: "elsewhere",
      title: "What else there is",
      text: "In an effect you don't need it: make an `AbortController` there and abort it in the clean-up. For one action with its waiting and its error, take `useAsyncAction`.",
    },
  ],
  signature: "useAbortSignal(): UseAbortSignalReturn",
  parameters: {
    "next.options.timeout": {
      type: "number",
      description:
        'Ends the signal after so many milliseconds, with a "TimeoutError". Never by default.',
    },
    "next.options.signal": {
      type: "AbortSignal",
      description:
        "A signal of the app's. When it ends, the new one does too, with the same reason.",
    },
  },
  returns: {
    type: "UseAbortSignalReturn",
    description: "Two functions, the same in every render.",
    rows,
  },
  accessibility:
    "Say in a status region that something is loading and when it took too long. A request that a newer one has replaced needs no word.",
} as const satisfies Item;
