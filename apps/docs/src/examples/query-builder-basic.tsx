"use client";

import { QueryBuilder, type QueryField, type QueryNode } from "glowyx-ui";
import { useState } from "react";

const fields: QueryField[] = [
  { id: "country", label: "Country", kind: "text" },
  { id: "orders", label: "Orders", kind: "number" },
  { id: "joined", label: "Joined", kind: "date" },
  {
    id: "plan",
    label: "Plan",
    kind: "choice",
    options: [
      { value: "free", label: "Free" },
      { value: "team", label: "Team" },
      { value: "company", label: "Company" },
    ],
  },
  { id: "news", label: "Gets our news", kind: "boolean" },
];

export default function QueryBuilderBasic() {
  const [segment, setSegment] = useState<QueryNode>({
    id: "root",
    combinator: "and",
    rules: [
      { id: "rule-1", field: "plan", operator: "is", value: ["team", "company"] },
      { id: "rule-2", field: "orders", operator: "more", value: 5 },
    ],
  });
  return (
    <QueryBuilder
      aria-label="Customers of this segment"
      className="w-full max-w-2xl"
      fields={fields}
      value={segment}
      onValueChange={setSegment}
    />
  );
}
