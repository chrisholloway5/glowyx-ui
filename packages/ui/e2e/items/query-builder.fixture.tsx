import { QueryBuilder, type QueryBuilderProps, type QueryField, type QueryNode } from "glowyx-ui";
import { useState } from "react";

const fields: QueryField[] = [
  { id: "total", label: "Total", kind: "number" },
  { id: "name", label: "Name", kind: "text" },
  { id: "due", label: "Due", kind: "date" },
  { id: "vip", label: "VIP", kind: "boolean" },
  {
    id: "status",
    label: "What has become of the order in the meantime",
    kind: "choice",
    options: [
      { value: "open", label: "Open" },
      { value: "paid", label: "Paid" },
      { value: "wait", label: "Waiting for an answer from the customer" },
    ],
  },
];

const more = (id: string, value: number) => ({ id, field: "total", operator: "more", value });
const deep: QueryNode = {
  id: "root",
  combinator: "and",
  rules: [
    more("a", 1),
    {
      id: "G",
      combinator: "or",
      rules: [
        more("b", 2),
        {
          id: "H",
          combinator: "and",
          rules: [
            { id: "c", field: "status", operator: "is", value: ["open", "wait"] },
            { id: "d", field: "due", operator: "between", value: ["2026-01-01", "2026-12-24"] },
          ],
        },
      ],
    },
    { id: "e", field: "a field with a long name that is gone", operator: "is", value: "لوحة" },
  ],
};

function Page({ width, ...props }: Partial<QueryBuilderProps> & { width?: number }) {
  const [value, setValue] = useState(props.defaultValue ?? deep);
  return (
    <div style={{ fontFamily: "Arial", padding: 16, width }}>
      <button type="button">Before</button>
      <QueryBuilder
        aria-label="Rules"
        locale="en-US"
        fields={fields}
        sortable
        {...props}
        value={value}
        onValueChange={setValue}
      />
      <button type="button">After</button>
      <output data-testid="value" hidden>
        {JSON.stringify(value)}
      </output>
    </div>
  );
}

export function Deep() {
  return <Page />;
}
export function Lines() {
  return <Page look="lines" size="sm" />;
}
export function Empty() {
  return <Page defaultValue={{ id: "root", combinator: "and", rules: [] }} />;
}

export function InForm() {
  const [sent, setSent] = useState("");
  return (
    <form
      style={{ fontFamily: "Arial", padding: 16 }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get("rules")));
      }}
    >
      <QueryBuilder
        aria-label="Rules"
        name="rules"
        fields={fields}
        defaultValue={{
          id: "root",
          combinator: "and",
          rules: [
            more("a", 1),
            { id: "b", field: "status", operator: "is" },
            { id: "c", field: "name", operator: "contains" },
          ],
        }}
      />
      <button type="submit">Send</button>
      <output data-testid="sent">{sent}</output>
    </form>
  );
}

const many: QueryNode = {
  id: "root",
  combinator: "and",
  rules: Array.from({ length: 100 }, (_, at) => more(`r${at}`, at)),
};
/** A hundred rules, whose fields are always the same object, as in a page that keeps them outside. */
export function Many() {
  return <Page defaultValue={many} sentence={false} />;
}
