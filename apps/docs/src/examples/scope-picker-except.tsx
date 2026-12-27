"use client";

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
    units: [
      { id: "lisbon", name: "Lisbon" },
      { id: "porto", name: "Porto" },
    ],
  },
  { id: "support", name: "Support" },
];

export default function ScopePickerExcept() {
  return (
    <ScopePicker
      className="w-full max-w-sm"
      aria-label="Who is included"
      variant="inline"
      nodes={units}
      getId={(unit) => unit.id}
      getLabel={(unit) => unit.name}
      getChildren={(unit) => unit.units}
      defaultValue={{
        include: [{ id: "sales", below: true }],
        except: [{ id: "porto", below: true }],
      }}
    />
  );
}
