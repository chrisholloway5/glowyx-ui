import {
  Button,
  FilterBar,
  type FilterBarProps,
  type QueryCondition,
  type QueryField,
} from "glowyx-ui";
import { useState } from "react";

const fields: QueryField[] = [
  {
    id: "status",
    label: "Status",
    kind: "choice",
    options: ["Open", "Waiting", "Paid", "Late"].map((label) => ({ value: label, label })),
  },
  { id: "customer", label: "Customer", kind: "text" },
  { id: "total", label: "Total", kind: "number" },
  { id: "due", label: "Due", kind: "date" },
  { id: "gift", label: "Gift", kind: "boolean" },
];
const status: QueryCondition = { id: "a", field: "status", operator: "is", value: ["Open"] };
const customer: QueryCondition = {
  id: "b",
  field: "customer",
  operator: "contains",
  value: "Ana",
};
const total: QueryCondition = { id: "c", field: "total", operator: "more", value: 100 };

/** What the bar has told, without the ids, and something below that would be pushed. */
function Page({ width, ...props }: Partial<FilterBarProps> & { width?: number | string }) {
  const [told, setTold] = useState<unknown>(null);
  const [sent, setSent] = useState(0);
  return (
    <form
      style={{ fontFamily: "Arial", padding: 16, width, boxSizing: "border-box" }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent(sent + 1);
      }}
    >
      <FilterBar
        data-testid="bar"
        locale="en-GB"
        fields={fields}
        onValueChange={(value) => setTold(value.map(({ id, ...rest }) => rest))}
        {...props}
      />
      <p data-testid="below" style={{ marginTop: 320 }}>
        Sent {sent} times. <output data-testid="told">{JSON.stringify(told)}</output>
      </p>
      <Button type="submit">Save</Button>
    </form>
  );
}

export function Invoices() {
  return <Page defaultValue={[status, customer, total]} />;
}

export function Empty() {
  return <Page />;
}

export function Scroll() {
  return <Page width={360} overflow="scroll" defaultValue={[status, customer, total]} />;
}

const wide = "WMWMWMWMWMWMWMWMWMWMWMWMWMWMWMWMWMWMWMWM";
const awkward: QueryField[] = [
  { id: "wide", label: wide, kind: "text" },
  { id: "arabic", label: "اسم العميل", kind: "text" },
  {
    id: "status",
    label: "Status of the invoice in the ledger",
    kind: "choice",
    options: [wide, "Paid in several parts, the last of them late"].map((label) => ({
      value: label,
      label,
    })),
  },
];

/** Names and values that are longer than the room, and a filter whose field is gone. */
export function Awkward() {
  return (
    <Page
      fields={awkward}
      pinned={["arabic"]}
      defaultValue={[
        { id: "a", field: "wide", operator: "contains", value: wide },
        { id: "b", field: "arabic", operator: "is", value: "شركة النور" },
        { id: "c", field: "status", operator: "is", value: [wide] },
        { id: "d", field: "constructor", operator: "is", value: wide },
      ]}
    />
  );
}

/** In a row that gives it only what the button leaves. */
export function BesideAButton() {
  return (
    <div style={{ display: "flex", gap: 8, width: 420, fontFamily: "Arial" }}>
      <FilterBar data-testid="bar" fields={fields} defaultValue={[status, customer, total]} />
      <Button style={{ flexShrink: 0 }}>Export</Button>
    </div>
  );
}
