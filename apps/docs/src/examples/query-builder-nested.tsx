import { QueryBuilder, type QueryField, type QueryNode } from "glowyx-ui";

const fields: QueryField[] = [
  { id: "temperature", label: "Temperature", kind: "number" },
  { id: "humidity", label: "Humidity", kind: "number" },
  { id: "door", label: "Door is open", kind: "boolean" },
];

const alarm: QueryNode = {
  id: "root",
  combinator: "or",
  rules: [
    { id: "rule-1", field: "temperature", operator: "more", value: 30 },
    {
      id: "rule-2",
      combinator: "and",
      rules: [
        { id: "rule-3", field: "door", operator: "is", value: true },
        { id: "rule-4", field: "humidity", operator: "between", value: [70, 100] },
      ],
    },
  ],
};

export default function QueryBuilderNested() {
  return (
    <QueryBuilder
      aria-label="When the greenhouse calls"
      className="w-full max-w-2xl"
      fields={fields}
      defaultValue={alarm}
      allowNot
      sortable
    />
  );
}
