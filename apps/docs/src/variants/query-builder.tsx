import { QueryBuilder, type QueryField, type QueryNode } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type queryBuilder from "../content/items/query-builder.ts";

const fields: QueryField[] = [
  { id: "orders", label: "Orders", kind: "number" },
  { id: "country", label: "Country", kind: "text" },
];

const flat: QueryNode = {
  id: "root",
  combinator: "and",
  rules: [
    { id: "rule-1", field: "orders", operator: "more", value: 5 },
    { id: "rule-2", field: "country", operator: "is", value: "Portugal" },
  ],
};
const values = {
  empty: { ...flat, rules: [] },
  unfinished: { ...flat, rules: [{ id: "rule-1", field: "orders", operator: "more" }] },
  nested: {
    ...flat,
    rules: [
      { id: "rule-1", field: "orders", operator: "more", value: 5 },
      { ...flat, id: "rule-3", combinator: "or" as const },
    ],
  },
};

export default function QueryBuilderVariant({
  size,
  look,
  depth,
  state,
}: CombinationOf<typeof queryBuilder>) {
  const value =
    state === "empty" || state === "unfinished"
      ? values[state]
      : depth === "nested"
        ? values.nested
        : flat;
  return (
    <QueryBuilder
      aria-label={`${size}, ${look}, ${depth}, ${state}`}
      className="w-80 max-w-full"
      fields={fields}
      defaultValue={value}
      size={size}
      look={look}
      validate={state === "unfinished" ? "always" : "submit"}
      readOnly={state === "read-only"}
      disabled={state === "disabled"}
      sentence={state === "default"}
    />
  );
}
