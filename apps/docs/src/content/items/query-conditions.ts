import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "query-conditions",
  title: "Query Conditions",
  description: "The shape of filters and rules, and functions that test, name and share them.",
  exports: [
    "QueryInput",
    "QueryCondition",
    "QueryEditorProps",
    "QueryField",
    "QueryNode",
    "QueryOperator",
    "QueryOption",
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
    limit: 3500,
    why: "It tests conditions, says them and writes them as text. An app carries only what it calls.",
  },
} as const satisfies Item;
