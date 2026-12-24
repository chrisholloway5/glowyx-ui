import type { LoadStateErrorProps, LoadStateOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const loadStateProps: PropDocs<LoadStateOwnProps> = {
  status: {
    type: '"pending" | "success" | "error"',
    description:
      "Required. What is known about the content, in the words of the common query libraries.",
  },
  label: {
    type: "string",
    description:
      'Required. Names the area for screen readers, and is a part of what is said: "Orders" gives "Orders loaded" and "No orders".',
  },
  isEmpty: {
    type: "boolean",
    default: "false",
    description: "Whether there is nothing to show. The content isn't drawn then.",
  },
  refetching: {
    type: "boolean",
    default: "false",
    description:
      "Whether new content is on its way while the present one stands. A thin bar at the top says so.",
  },
  error: {
    type: "unknown",
    description:
      "What went wrong. Its message is shown under the title, or the text itself. Write it for people.",
  },
  onRetry: {
    type: "() => unknown",
    description:
      "Tries again. The button shows that it works while status is pending, while refetching, and until a promise that this returns is settled. Without it there is no button.",
  },
  retryAt: {
    type: "number | null",
    description:
      "When the next try comes by itself, as a time stamp. It is only handed to the function in LoadStateError.",
  },
  updatedAt: {
    type: "number | null",
    description:
      "When the content came, as a time stamp, for the message over old content. By default, when status was last seen to be success. Give it where content from a cache may be there before the first load fails.",
  },
  delay: {
    type: "number",
    default: "200",
    description:
      "How long a load may take before a skeleton shows, in milliseconds. Its room is there from the start.",
  },
  minimum: {
    type: "number",
    default: "400",
    description: "How long a skeleton stays at least, in milliseconds.",
  },
  skeleton: {
    type: '"text" | "rows" | "cards"',
    default: '"rows"',
    description: "The shapes that stand for the content.",
  },
  rows: { type: "number", default: "5, or 3 cards", description: "How many lines, rows or cards." },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The size of the shapes and of the messages. The content keeps its own.",
  },
  keepContent: {
    type: "boolean",
    default: "true",
    description:
      "Leaves the content in place while it is loaded again, and when that fails. false shows the skeleton each time, as high as the content was.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "For the time in the message over old content. Default the visitor's own.",
  },
  labels: {
    type: "Partial<LoadStateLabels>",
    description:
      "The words, for another language: loaded, empty, error and stale are functions of the label (stale also gets the time, or null), reason and retry are texts.",
  },
  children: {
    type: "ReactNode | (() => ReactNode)",
    description:
      "The content, or a function that is only called once it is there. LoadStateLoading, LoadStateEmpty and LoadStateError may stand beside it.",
  },
};

const errorProps: PropDocs<LoadStateErrorProps> = {
  children: {
    type: "ReactNode | ((failure) => ReactNode)",
    description:
      "What stands there. A function gets error, retry, retrying and retryAt. LoadStateLoading and LoadStateEmpty take a node only.",
  },
};

export default {
  kind: "component",
  id: "load-state",
  title: "Load State",
  description: "Switches a region between loading, content, empty and failed, and says so once.",
  category: "feedback",
  keywords: [
    "loading state",
    "error state",
    "async",
    "query",
    "skeleton",
    "retry",
    "refetch",
    "data fetching",
  ],
  imports: ["LoadState"],
  usageImports: [{ from: "react", names: ["type ReactNode"] }],
  usage:
    'export function Orders({ query, children }: {\n  query: { status: "pending" | "success" | "error"; refetch: () => void };\n  children: ReactNode;\n}) {\n  return (\n    <LoadState label="Orders" status={query.status} onRetry={query.refetch}>\n      {children}\n    </LoadState>\n  );\n}',
  examples: ["load-state-basic", "load-state-query", "load-state-table", "load-state-stale"],
  exampleTitles: {
    "load-state-basic": "The four states",
    "load-state-query": "With a query library",
    "load-state-table": "Rows of a table",
    "load-state-stale": "A refetch that fails",
  },
  notes: [
    {
      id: "query",
      title: "With a query library",
      text: "Hand each value over by name. `isEmpty` should also be true while there is no data at all: then the list isn't drawn from nothing, and what was drawn last stays until the new one is there.",
      code: '<LoadState\n  label="Orders"\n  status={query.status}\n  refetching={query.isFetching}\n  isEmpty={!query.data?.length}\n  error={query.error}\n  updatedAt={query.dataUpdatedAt}\n  onRetry={query.refetch}\n>\n  {() => <OrderList orders={query.data!} />}\n</LoadState>',
    },
    {
      id: "own",
      title: "Your own words and shapes",
      text: "Each default is good enough to ship. To replace one, put `LoadStateLoading`, `LoadStateEmpty` or `LoadStateError` straight inside, beside the content. In a component of yours, or in a fragment, they aren't found.",
      code: '<LoadState label="Orders" status={status} isEmpty={orders.length === 0}>\n  <LoadStateError>\n    {({ retry, retrying }) => (\n      <Button onClick={retry} loading={retrying}>Load the orders again</Button>\n    )}\n  </LoadStateError>\n  <OrderList orders={orders} />\n</LoadState>',
    },
    {
      id: "again",
      title: "Loading again",
      text: "Content stays while it is loaded again, under a thin bar. When that fails it stays too, and a line over it says from when it is. An error stays until the new try has an answer, so the page doesn't jump at each one. With `keepContent={false}` the skeleton comes back, as high as the content was.",
    },
    {
      id: "thrown",
      title: "Errors that are thrown",
      text: "It shows the error that you hand it. One that is thrown while your content is drawn goes on to the nearest error boundary.",
    },
  ],
  size: {
    limit: 3300,
    why: "Six views in one, each with its default drawing and its words, and the rules for when they are said.",
  },
  props: [
    { component: "LoadState", rows: loadStateProps, inherits: renderNote("div") },
    { component: "LoadStateError", rows: errorProps },
  ],
  variants: {
    axes: {
      state: ["ready", "loading", "refetching", "empty", "error", "stale"],
      skeleton: ["rows", "text", "cards"],
      size: ["sm", "md"],
    },
    except: [
      {
        when: {
          state: ["ready", "refetching", "empty", "error", "stale"],
          skeleton: ["text", "cards"],
        },
        why: "Only a load shows a skeleton.",
      },
      {
        when: { state: ["ready", "refetching"], size: ["sm"] },
        why: "The content has its own size.",
      },
    ],
  },
  accessibility:
    'It is a group with label as its name and aria-busy while something is loaded. Pass role="region" where it should be a landmark. Each outcome is said once, politely: that the content is there, that there is none, that it failed. A load that is over before the skeleton shows, and new content in place of old, say nothing. A failure is always said. When the retry button goes while it has the focus, the focus moves to the area. Skeletons and the bar are hidden from screen readers.',
  motion:
    "The bar runs through once in 1.4 seconds, and the skeleton pulses. With reduced motion both hold still.",
} as const satisfies Item;
