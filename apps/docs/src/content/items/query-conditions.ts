import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "query-conditions",
  title: "Query Conditions",
  description: "The shape of filters and rules, and functions that test, name and share them.",
  exports: [
    "QueryCondition",
    "QueryEditorProps",
    "QueryField",
    "QueryInput",
    "QueryNode",
    "QueryOperator",
    "QueryOption",
    "QueryTestOptions",
    "QueryTextOptions",
    "QueryWords",
    "conditionsToSearch",
    "isConditionComplete",
    "operatorsFor",
    "queryToText",
    "searchToConditions",
    "testCondition",
    "testQuery",
  ],
  size: {
    limit: 3700,
    why: "It tests conditions, says them and writes them as text. An app carries only what it calls.",
  },
} as const satisfies Item;
