"use client";

import {
  addressField,
  Button,
  Input,
  Label,
  Toggle,
  ToggleGroup,
  useAddressState,
} from "glowyx-ui";

const deliveries = [
  { id: "D-1040", to: "Harbour Café", status: "planned" },
  { id: "D-1041", to: "North School", status: "late" },
  { id: "D-1042", to: "Mill Lane 4", status: "delivered" },
  { id: "D-1043", to: "Harbour Office", status: "late" },
  { id: "D-1044", to: "Old Station", status: "planned" },
  { id: "D-1045", to: "Garden Centre", status: "delivered" },
  { id: "D-1046", to: "North Clinic", status: "planned" },
];
const statuses = ["planned", "late", "delivered"] as const;
const perPage = 3;

const fields = {
  q: addressField.text(),
  status: addressField.list([], { values: statuses }),
  page: addressField.integer(1),
};

export default function UseAddressStateBasic() {
  const [{ q, status, page }, setState] = useAddressState(fields, {
    prefix: "deliveries-",
    resets: { page: ["q", "status"] },
  });
  const found = deliveries.filter(
    (each) =>
      each.to.toLowerCase().includes(q.toLowerCase()) &&
      (status.length === 0 || status.some((one) => one === each.status)),
  );
  const pages = Math.max(1, Math.ceil(found.length / perPage));
  const current = Math.min(page, pages);

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="grid gap-2">
        <Label htmlFor="delivery-search">Search deliveries</Label>
        <Input
          id="delivery-search"
          type="search"
          value={q}
          onChange={(event) => setState({ q: event.target.value })}
        />
      </div>
      <ToggleGroup
        multiple
        variant="outline"
        aria-label="Status"
        className="flex-wrap"
        value={status}
        onValueChange={(next) => setState({ status: next as typeof status })}
      >
        <Toggle value="planned">Planned</Toggle>
        <Toggle value="late">Late</Toggle>
        <Toggle value="delivered">Delivered</Toggle>
      </ToggleGroup>
      <ul className="grid min-h-36 content-start gap-2 text-sm">
        {found.slice((current - 1) * perPage, current * perPage).map((each) => (
          <li
            key={each.id}
            className="flex justify-between gap-3 rounded-lg border border-border px-3 py-2"
          >
            <span>{each.to}</span>
            <span className="text-muted-foreground">{each.status}</span>
          </li>
        ))}
        {found.length === 0 && <li className="text-muted-foreground">No delivery fits.</li>}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          disabled={current === 1}
          focusableWhenDisabled
          onClick={() => setState({ page: current - 1 })}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={current === pages}
          focusableWhenDisabled
          onClick={() => setState({ page: current + 1 })}
        >
          Next
        </Button>
        <p role="status" className="text-muted-foreground text-sm">
          Page {current} of {pages}
        </p>
      </div>
    </div>
  );
}
