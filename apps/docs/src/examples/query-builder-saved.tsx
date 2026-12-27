"use client";

import { Button, QueryBuilder, type QueryField, type QueryNode } from "glowyx-ui";
import { useState } from "react";

const fields: QueryField[] = [
  { id: "city", label: "City", kind: "text" },
  { id: "visits", label: "Visits", kind: "number" },
];

/** Saved two years ago, when there still was a field for the fax. */
const saved: QueryNode = {
  id: "root",
  combinator: "and",
  rules: [
    { id: "rule-1", field: "city", operator: "is", value: "Porto" },
    { id: "rule-2", field: "fax", operator: "not-empty" },
    { id: "rule-3", field: "visits", operator: "more" },
  ],
};

export default function QueryBuilderSaved() {
  const [message, setMessage] = useState("");
  return (
    <form
      className="grid w-full max-w-2xl gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const text = String(new FormData(event.currentTarget).get("rules"));
        setMessage(`Saved ${text.length} letters of JSON`);
      }}
    >
      <QueryBuilder
        aria-label="Who gets the letter"
        look="lines"
        name="rules"
        fields={fields}
        defaultValue={saved}
        sentence={false}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit">Save</Button>
        <Button type="reset" variant="ghost">
          Reset
        </Button>
        <output className="text-muted-foreground text-sm">{message}</output>
      </div>
    </form>
  );
}
