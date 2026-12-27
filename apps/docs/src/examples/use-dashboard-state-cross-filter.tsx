"use client";

import { Button, useDashboardState } from "glowyx-ui";

const orders = [
  { id: "1040", country: "de", device: "phone", total: 64 },
  { id: "1041", country: "de", device: "desktop", total: 210 },
  { id: "1042", country: "it", device: "phone", total: 38 },
  { id: "1043", country: "it", device: "desktop", total: 145 },
  { id: "1044", country: "de", device: "phone", total: 92 },
  { id: "1045", country: "fr", device: "desktop", total: 180 },
];
const countries = { de: "Germany", fr: "France", it: "Italy" };
const devices = { phone: "on phones", desktop: "on desktops" };

const schema = {
  country: { kind: "options", values: Object.keys(countries), names: countries },
  device: { kind: "options", values: Object.keys(devices), names: devices },
} as const;

export default function UseDashboardStateCrossFilter() {
  const state = useDashboardState({ schema, store: "memory" });
  const held = (field: string) =>
    [state.filters.find((each) => each.field === field)?.value ?? []].flat();
  const shown = orders.filter((order) =>
    (["country", "device"] as const).every(
      (field) => held(field).length === 0 || held(field).includes(order[field]),
    ),
  );

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <p role="status" className="text-sm" suppressHydrationWarning>
        {state.describe()}
      </p>
      {(
        [
          ["country", "Country", countries],
          ["device", "Device", devices],
        ] as const
      ).map(([field, label, names]) => (
        <fieldset key={field} className="flex flex-wrap gap-2">
          <legend className="mb-2 font-medium text-sm">{label}</legend>
          {Object.entries(names).map(([value, name]) => (
            <Button
              key={value}
              size="sm"
              variant={held(field).includes(value) ? "default" : "outline"}
              aria-pressed={held(field).includes(value)}
              onClick={() => state.toggleFilter(field, value)}
            >
              {name}
            </Button>
          ))}
        </fieldset>
      ))}
      <p className="text-muted-foreground text-sm">
        <bdi>
          {shown.length} of {orders.length} orders
        </bdi>
      </p>
      <Button
        variant="ghost"
        size="sm"
        className="self-start"
        disabled={state.isDefault}
        focusableWhenDisabled
        onClick={state.clear}
      >
        Back to normal
      </Button>
    </div>
  );
}
