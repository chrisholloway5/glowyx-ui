import type {
  ErrorBoundaryProps,
  ErrorFallbackLabels,
  ErrorFallbackOwnProps,
  UseErrorBoundaryReturn,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const boundary: PropDocs<ErrorBoundaryProps> = {
  children: { type: "ReactNode", description: "What may crash." },
  fallback: {
    type: "ReactNode | (({ error, reset, eventId, state }) => ReactNode)",
    default: "<ErrorFallback />",
    description: "What stands in its place after a crash.",
  },
  scope: {
    type: '"page" | "section" | "inline"',
    default: '"section"',
    description: "How much of the page it stands for, which sets the size of the ErrorFallback.",
  },
  onError: {
    type: "(error: unknown, info: { componentStack: string }) => string | void",
    description:
      "Called once for each crash, for your reporter. The text it returns, such as the report's id, is shown in the fallback.",
  },
  resetKeys: {
    type: "readonly unknown[]",
    description:
      "After a crash, a change of one of them tries again. Put in what the children depend on, such as the route.",
  },
  onReset: {
    type: '(details: { reason: "retry" | "reset-keys" }) => void',
    description:
      "Called when it tries again. Clear here what made it crash, such as a cached answer.",
  },
  resetLabel: {
    type: "string",
    default: '"Shown again"',
    description: "Said to screen readers when the children are back after a press on the button.",
  },
};

const fallback: PropDocs<ErrorFallbackOwnProps> = {
  title: {
    type: "ReactNode",
    description: "What happened, in a few words. Its default depends on scope and state.",
  },
  description: {
    type: "ReactNode",
    description:
      "What it means, or what to do. null for none. Its default depends on scope and state.",
  },
  scope: {
    type: '"page" | "section" | "inline"',
    default: "the boundary's",
    description: "A whole page, a card or a line of text.",
  },
  error: {
    type: "unknown",
    default: "what the boundary caught",
    description: "What went wrong, for the details.",
  },
  eventId: {
    type: "string",
    default: "what onError returned",
    description: "Shown with a button that copies it, so that people can pass it on.",
  },
  state: {
    type: '"failed" | "failed-again" | "new-version"',
    default: "the boundary's",
    description:
      "failed-again is right after another try, and new-version when a file of the app is gone after a release. Both offer to reload the page.",
  },
  onRetry: {
    type: "() => void",
    default: "the boundary tries again",
    description:
      "Runs when Try again is pressed. Outside a boundary there is no button without it.",
  },
  showDetails: {
    type: "boolean",
    default: "only while developing",
    description:
      "Shows what was thrown and where, behind a button. Not for visitors: it can tell more than they should know.",
  },
  onReport: {
    type: "(report: { error: unknown; eventId: string | undefined }) => unknown",
    description:
      "Adds a Report button. With a promise it loads until that settles, and then says that it is done.",
  },
  homeHref: {
    type: "string | null",
    default: '"/"',
    description: "Where the link of a whole page leads. null for no link.",
  },
  labels: {
    type: "Partial<ErrorFallbackLabels>",
    description: "Its own words, for another language: see Labels.",
  },
};

const labels: PropDocs<ErrorFallbackLabels> = {
  retry: { type: "ReactNode", default: '"Try again"', description: "Tries again." },
  reload: {
    type: "ReactNode",
    default: '"Reload the page"',
    description: "When trying again hasn't helped, and for a new version.",
  },
  home: {
    type: "ReactNode",
    default: '"Go to the start page"',
    description: "The link of a whole page.",
  },
  details: { type: "string", default: '"Details"', description: "Opens what was thrown." },
  eventId: { type: "ReactNode", default: '"Error ID"', description: "Before the id." },
  copy: {
    type: "string",
    default: '"Copy the error ID"',
    description: "The name of the button that copies it.",
  },
  report: { type: "ReactNode", default: '"Report"', description: "Calls onReport." },
  reported: {
    type: "ReactNode",
    default: '"Reported"',
    description: "In place of that once it is done.",
  },
};

const hook: PropDocs<UseErrorBoundaryReturn> = {
  showBoundary: {
    type: "(error: unknown) => void",
    description: "Hands an error to the nearest ErrorBoundary. The same function at every render.",
  },
};

export default {
  kind: "component",
  id: "error-boundary",
  title: "Error Boundary",
  description: "Keeps a crash in one part of a page from taking the rest with it.",
  category: "feedback",
  keywords: [
    "crash",
    "fallback",
    "componentDidCatch",
    "react-error-boundary",
    "ChunkLoadError",
    "something went wrong",
  ],
  imports: ["ErrorBoundary"],
  clientUsage: true,
  usage:
    "export function Dashboard({ route }: { route: string }) {\n  return (\n    <ErrorBoundary resetKeys={[route]} onError={(error) => console.error(error)}>\n      <Visitors />\n    </ErrorBoundary>\n  );\n}\n\n/** Stands in for a part of your page. */\nfunction Visitors() {\n  return <p>812 visitors</p>;\n}",
  examples: [
    "error-boundary-section",
    "error-boundary-inline",
    "error-boundary-reset-keys",
    "error-boundary-handlers",
  ],
  picture: { press: "Break the first card" },
  exampleTitles: {
    "error-boundary-section": "One card of several",
    "error-boundary-inline": "One cell of a table",
    "error-boundary-reset-keys": "Healed by the next page",
    "error-boundary-handlers": "Errors of a click or a request",
  },
  notes: [
    {
      id: "where",
      title: "Where to put them",
      text: 'One round the whole app with `scope="page"`, for what gets past all others. One round each part that people could do without, such as a card or a chart. And `scope="inline"` round what stands in a line or a cell. The nearest one round the crash catches it.',
    },
    {
      id: "what-it-catches",
      title: "What it doesn't catch",
      text: "React hands on what is thrown while drawing and in effects. For clicks, timers and requests, call `showBoundary(error)` from `useErrorBoundary()`. On a server nothing is caught: your framework does that. While developing, React prints every caught error to the console, and most frameworks put a window of their own over the page.",
    },
    {
      id: "trying-again",
      title: "Trying again",
      text: "Try again draws the children anew. If the cause is still there, they crash again. So clear it in `onReset`, such as a cached answer. When it fails again within a second, the button offers to reload the page instead.",
    },
    {
      id: "new-version",
      title: "After a release",
      text: 'A page that was open during a release may ask for a file that no longer exists. That is told apart from other errors, and the fallback says that there is a new version. With `scope="page"` the page then reloads by itself, once in five minutes at most, and never without a network.',
    },
    {
      id: "frameworks",
      title: "In Next.js",
      text: "What Next.js throws to go to another page, or to say that there is none, passes through. `ErrorFallback` also works by itself, such as in `error.tsx`:",
      code: '"use client";\n\nexport default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {\n  return <ErrorFallback scope="page" error={error} onRetry={reset} />;\n}',
    },
  ],
  props: [
    { component: "ErrorBoundary", rows: boundary },
    { component: "ErrorFallback", rows: fallback, inherits: renderNote("div") },
    { component: "ErrorFallback labels", rows: labels },
    { component: "useErrorBoundary()", rows: hook },
  ],
  size: {
    limit: 4_000,
    why: "The boundary, its three sizes of fallback, the way of the focus there and back, and the reload after a release.",
  },
  variants: {
    axes: {
      scope: ["page", "section", "inline"],
      state: ["failed", "failed-again", "new-version"],
      details: ["false", "true"],
    },
    except: [
      { when: { scope: ["inline"], details: ["true"] }, why: "a line has no room for the details" },
    ],
  },
  accessibility:
    "The fallback of a section or a line is an alert, and is read out once. That of a page moves the focus to its title. If the focus was in the part that crashed, it goes to the fallback, and after another try to the part that is back. A focus elsewhere is left alone.",
  variables: [
    {
      name: "--glowyx-error-boundary-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of the note in place of what broke.",
      part: "error-fallback",
    },
    {
      name: "--glowyx-error-boundary-pad",
      default: "1rem",
      description: "The space inside that note.",
      part: "error-fallback",
    },
  ],
} as const satisfies Item;
