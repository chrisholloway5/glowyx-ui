import type { ObjectDiffOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<ObjectDiffOwnProps> = {
  before: {
    type: "unknown",
    description: "Required. What it was.",
  },
  after: {
    type: "unknown",
    description: "Required. What it is.",
  },
  view: {
    type: '"tree" | "list"',
    default: '"list"',
    description: "A list of paths, or lists inside lists.",
  },
  onlyChanged: {
    type: "boolean",
    default: "true",
    description: "Leaves out what is the same. A switch lets people choose.",
  },
  listKey: {
    type: "string | ((path: string[]) => string | null)",
    description: "The property that tells the items of a list apart.",
  },
  ignore: {
    type: "(path: string[]) => boolean",
    description: "Leaves out what this is true for.",
  },
  labelOf: {
    type: "(path: string[]) => ReactNode",
    description: "The words for a path.",
  },
  hidden: {
    type: "(path: string[]) => boolean",
    description: "Values that are never written.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "The text and the space.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the reader's",
    description: "The language of the counts.",
  },
  labels: {
    type: "Partial<Labels>",
    description: "The words, for another language.",
  },
};

export default {
  kind: "component",
  id: "object-diff",
  title: "Data Diff",
  description:
    "What changed between two records or settings, path by path, with old and new value.",
  category: "data-display",
  keywords: ["json diff", "object compare", "audit log", "change history", "settings changes"],
  imports: ["ObjectDiff"],
  usage:
    'export function Changes() {\n  return (\n    <ObjectDiff\n      before={{ plan: "Team", seats: 5 }}\n      after={{ plan: "Team", seats: 8 }}\n    />\n  );\n}',
  examples: ["object-diff-basic", "object-diff-list-by-key"],
  exampleTitles: {
    "object-diff-basic": "Two states of an order",
    "object-diff-list-by-key": "Lists matched by a key",
  },
  notes: [
    {
      id: "compare",
      title: "What counts as a change",
      text: "The order of the keys of an object does not count. Dates are the same when their moments are, NaN is the same as NaN, and a missing key differs from one that holds undefined. Lists are compared by place, or by listKey, which also finds what moved. A text stands in quotes where it looks like the other value, or begins or ends with a blank.",
    },
    {
      id: "hidden",
      title: "Values that must not show",
      text: "hidden keeps a value and everything under it out of the page: the path stands there once, without the keys below it. A list whose listKey is hidden is compared by place. The data is still in the browser: take secrets out before they are sent, if nobody may have them.",
    },
    {
      id: "math",
      title: "Without the component",
      text: "diffObjects(before, after, { listKey, ignore, hidden }) gives the same entries in your code.",
    },
    {
      id: "many",
      title: "Many paths",
      text: "It shows 100 lines, and a button adds 100 more. It goes 100 levels down and follows no value that holds itself, and says so when it left something out.",
    },
  ],
  props: [{ component: "ObjectDiff", rows: ownProps, inherits: renderNote("div") }],
  variants: { axes: { size: ["sm", "md"], view: ["list", "tree"] } },
  accessibility:
    "A group named by the counts. Each change is one line in plain words with its path, the new value and the old; a sign stands beside it, so that colour is never alone. The tree view is made of plain nested lists.",
} as const satisfies Item;
