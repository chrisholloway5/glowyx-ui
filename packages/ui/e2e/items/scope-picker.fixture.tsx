import { ScopePicker } from "glowyx-ui";

interface Unit {
  id: string;
  name: string;
  units?: Unit[];
}
const units: Unit[] = [
  {
    id: "sales",
    name: "Sales",
    units: [{ id: "long", name: "Pneumonoultramicroscopicsilicovolcanoconiosis research unit" }],
  },
];

export function Field() {
  return (
    <ScopePicker
      aria-label="Who"
      nodes={units}
      getId={(unit) => unit.id}
      getLabel={(unit) => unit.name}
      getChildren={(unit) => unit.units}
    />
  );
}
