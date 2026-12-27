"use client";

import { Button, testQuery, useDashboardState } from "glowyx-ui";

const orders = [
  { id: "1040", country: "de", device: "phone" },
  { id: "1041", country: "de", device: "desktop" },
  { id: "1042", country: "it", device: "phone" },
  { id: "1043", country: "it", device: "desktop" },
  { id: "1044", country: "de", device: "phone" },
  { id: "1045", country: "fr", device: "desktop" },
];

const fields = [
  {
    id: "country",
    label: "Country",
    kind: "choice",
    options: [
      { value: "de", label: "Germany" },
      { value: "fr", label: "France" },
      { value: "it", label: "Italy" },
    ],
  },
  {
    id: "device",
    label: "Device",
    kind: "choice",
    options: [
      { value: "phone", label: "Phone" },
      { value: "desktop", label: "Desktop" },
    ],
  },
] as const;

const labels = { values: { device: { phone: "on phones", desktop: "on desktops" } } };

export default function UseDashboardStateCrossFilter() {
  const state = useDashboardState({ fields, labels, store: "memory" });
  const shown = orders.filter((order) => testQuery(state.filters, order, fields));

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <p role="status" className="text-sm" suppressHydrationWarning>
        {state.describe()}
      </p>
      {fields.map(({ id, label, options }) => {
        const held = [state.filters.find(({ field }) => field === id)?.value].flat();
        // What the other field leaves over: its own picks must not take its other choices away.
        const others = state.filters.filter(({ field }) => field !== id);
        const left = orders.filter((order) => testQuery(others, order, fields));
        return (
          <fieldset key={id} className="flex flex-wrap gap-2">
            <legend className="mb-2 font-medium text-sm">{label}</legend>
            {options.map(({ value, label }) => (
              <Button
                key={value}
                size="sm"
                variant={held.includes(value) ? "default" : "outline"}
                aria-pressed={held.includes(value)}
                onClick={() => state.toggleFilter(id, value)}
              >
                {label} {left.filter((order) => order[id] === value).length}
              </Button>
            ))}
          </fieldset>
        );
      })}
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
