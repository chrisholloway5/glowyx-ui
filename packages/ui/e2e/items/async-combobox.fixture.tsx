import {
  AsyncCombobox,
  type AsyncComboboxProps,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldLabel,
} from "glowyx-ui";
import type { ReactNode } from "react";

interface Invoice {
  id: string;
  title: string;
}

type Request = Parameters<AsyncComboboxProps<Invoice>["load"]>[0];

/** Told by its text: a browser writes a failed request into the console. */
async function ask(path: string, signal: AbortSignal) {
  const text = await (await fetch(path, { signal })).text();
  if (text === "refused") throw new Error("refused");
  return JSON.parse(text);
}

const load = ({ query, cursor, signal }: Request) =>
  ask(`/invoices?${new URLSearchParams({ query, cursor: cursor ?? "" })}`, signal);

const shared = {
  load,
  delay: 100,
  itemToStringLabel: ({ title }: Invoice) => title,
  itemToStringValue: ({ id }: Invoice) => id,
  onError: () => {},
};

/** Something to reach before and after it, and something below that would be pushed. */
function Page({ children }: { children: ReactNode }) {
  return (
    <form data-testid="form" style={{ fontFamily: "Arial", padding: 16, maxWidth: 420 }}>
      <button type="button">Before</button>
      <Field>
        <FieldLabel>Invoice</FieldLabel>
        {children}
      </Field>
      <button type="button" data-testid="after">
        After
      </button>
    </form>
  );
}

export function Single() {
  return (
    <Page>
      <AsyncCombobox<Invoice> {...shared} name="invoice" placeholder="Find an invoice" />
    </Page>
  );
}

export function Several() {
  return (
    <Page>
      <AsyncCombobox<Invoice, true>
        {...shared}
        multiple
        name="invoice"
        defaultValue={["7", "8"]}
        knownItems={[
          { id: "7", title: "Invoice 7" },
          { id: "8", title: "Invoice 8" },
        ]}
      />
    </Page>
  );
}

/** The form knows the id alone. */
export function Preselected() {
  return (
    <Page>
      <AsyncCombobox<Invoice>
        {...shared}
        name="invoice"
        defaultValue="42"
        loadItem={(id, { signal }) => ask(`/invoice/${id}`, signal)}
      />
    </Page>
  );
}

export function SeveralPreselected() {
  return (
    <Page>
      <AsyncCombobox<Invoice, true>
        {...shared}
        multiple
        name="invoice"
        defaultValue={["42", "43"]}
        loadItem={(id, { signal }) => ask(`/invoice/${id}`, signal)}
      />
    </Page>
  );
}

export function InDialog() {
  return (
    <Dialog defaultOpen>
      <DialogTrigger>Move</DialogTrigger>
      <DialogContent>
        <DialogTitle>Move to another invoice</DialogTitle>
        <AsyncCombobox<Invoice> {...shared} aria-label="Invoice" />
      </DialogContent>
    </Dialog>
  );
}
