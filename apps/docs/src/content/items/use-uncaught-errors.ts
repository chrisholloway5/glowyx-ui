import type { UseUncaughtErrorsOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseUncaughtErrorsOptions> = {
  ignore: {
    type: "readonly (string | RegExp)[]",
    description:
      "Leaves out what has one of these in its message or in the address of its script.",
  },
  limit: {
    type: "number",
    default: "10",
    description: "The most reports in a minute, for all errors together.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "Whether it listens.",
  },
};

export default {
  kind: "hook",
  id: "use-uncaught-errors",
  title: "useUncaughtErrors",
  description:
    "Hears errors nobody caught, in a click or a promise, and tells them to your own service.",
  category: "hooks",
  keywords: [
    "window.onerror",
    "unhandledrejection",
    "error reporting",
    "error tracking",
    "uncaught exception",
    "promise rejection",
    "error log",
  ],
  imports: ["useUncaughtErrors"],
  usage: `export function ErrorReports() {
  useUncaughtErrors(({ message, source, line, count, error }) => {
    const stack = error instanceof Error ? error.stack : undefined;
    const page = location.href;
    navigator.sendBeacon("/api/errors", JSON.stringify({ message, source, line, count, stack, page }));
  });

  return null;
}`,
  clientUsage: true,
  examples: ["use-uncaught-errors-basic", "use-uncaught-errors-ignore"],
  exampleTitles: {
    "use-uncaught-errors-basic": "In a click, in a promise, and a hundred times",
    "use-uncaught-errors-ignore": "Without the errors of browser extensions",
  },
  notes: [
    {
      id: "where",
      title: "Where to put it",
      text: "Once, high up in the app, in a component that is always there. What goes wrong before the page has woken up isn't heard: for that you need a script in the head of the page.",
    },
    {
      id: "react",
      title: "Errors while rendering",
      text: "Those go to the next error boundary, and are caught there: report them in its `componentDidCatch`, or with `onCaughtError` of `createRoot` in React 19.",
    },
    {
      id: "again",
      title: "The same error again",
      text: "It is reported when it first comes, and then not for a minute. When it comes after that, `count` says how often it was there in the meantime. So an error in an animation doesn't send sixty reports a second.",
    },
    {
      id: "left-out",
      title: "What is left out",
      text: 'Pictures and scripts that don\'t load, the message of browsers about a `ResizeObserver` loop, a request that was stopped (`AbortError`), and what somebody has answered with `preventDefault`. An error in a script from another site says no more than "Script error.", unless its tag has `crossorigin`.',
    },
    {
      id: "private",
      title: "What a report gives away",
      text: "A message or an address may hold a name, a mail address or a key. Look at what you send, and to whom.",
    },
  ],
  signature:
    "useUncaughtErrors(onError: (error: UncaughtError) => void, options?: UseUncaughtErrorsOptions): void",
  parameters: {
    onError: {
      type: "(error: UncaughtError) => unknown",
      required: true,
      description:
        "Called with each report. When it fails itself, now or later, that goes to the console and isn't reported.",
    },
    "error.message": {
      type: "string",
      description: "Something to read, whatever was thrown.",
    },
    "error.error": {
      type: "unknown",
      description: "What was thrown, or what the promise was rejected with.",
    },
    "error.kind": {
      type: '"error" | "promise"',
      description: "`promise` for a promise that failed and that nobody asked.",
    },
    "error.source": {
      type: "string",
      description:
        "The address of the script, with `line` and `column`. Not for a promise: there look into the stack.",
    },
    "error.count": {
      type: "number",
      description: "How often it came since it was last reported, this time included.",
    },
    "options.ignore": options.ignore,
    "options.limit": options.limit,
    "options.enabled": options.enabled,
  },
  returns: {
    type: "void",
    description: "Nothing.",
  },
  accessibility:
    "It has no look of its own. When you tell people that something went wrong, say what they can do now.",
} as const satisfies Item;
