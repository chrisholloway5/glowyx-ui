"use client";

import { addressField, Toggle, ToggleGroup, useAddressState, useCrossFilter } from "glowyx-ui";

const sales = [
  { id: 1, city: "Lisbon", region: "South", channel: "Shop" },
  { id: 2, city: "Porto", region: "North", channel: "Shop" },
  { id: 3, city: "Faro", region: "South", channel: "Web" },
  { id: 4, city: "Braga", region: "North", channel: "Web" },
];
type Sale = (typeof sales)[number];

const dimensions = {
  region: { value: (row: Sale) => row.region },
  channel: { value: (row: Sale) => row.channel },
};
const fields = {
  region: addressField.list([], { values: ["North", "South"] }),
  channel: addressField.list([], { values: ["Shop", "Web"] }),
};
type Name = keyof typeof fields;

export default function UseCrossFilterAddress() {
  const [picked, setPicked] = useAddressState(fields, { prefix: "sales-" });
  const { rows, rowsFor, count, total } = useCrossFilter(sales, dimensions, {
    filters: { region: { in: picked.region }, channel: { in: picked.channel } },
  });
  const many = (name: Name, value: string) =>
    rowsFor(name).filter((row) => row[name] === value).length;

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <ToggleGroup
        multiple
        variant="outline"
        aria-label="Region"
        value={picked.region}
        onValueChange={(next) => setPicked({ region: next as typeof picked.region })}
      >
        <Toggle value="North">North {many("region", "North")}</Toggle>
        <Toggle value="South">South {many("region", "South")}</Toggle>
      </ToggleGroup>
      <ToggleGroup
        multiple
        variant="outline"
        aria-label="Channel"
        value={picked.channel}
        onValueChange={(next) => setPicked({ channel: next as typeof picked.channel })}
      >
        <Toggle value="Shop">Shop {many("channel", "Shop")}</Toggle>
        <Toggle value="Web">Web {many("channel", "Web")}</Toggle>
      </ToggleGroup>
      <ul className="flex flex-col gap-1 text-sm">
        {rows.map((row) => (
          <li key={row.id}>{row.city}</li>
        ))}
      </ul>
      <p role="status" className="text-muted-foreground text-sm">
        {count} of {total} sales
      </p>
    </div>
  );
}
