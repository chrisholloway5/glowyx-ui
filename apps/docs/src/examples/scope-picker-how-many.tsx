"use client";

import { ScopePicker } from "glowyx-ui";

const units = [
  { id: "sales", name: "Sales", people: 48 },
  { id: "support", name: "Support", people: 17 },
];

export default function ScopePickerHowMany() {
  return (
    <ScopePicker
      className="w-full max-w-sm"
      aria-label="Who gets the notice"
      variant="inline"
      nodes={units}
      getId={(unit) => unit.id}
      getLabel={(unit) => unit.name}
      getChildren={() => undefined}
      defaultValue={{ include: [{ id: "sales", below: true }], except: [] }}
      count={(scope) =>
        units
          .filter((unit) => scope.include.some(({ id }) => id === unit.id))
          .reduce((sum, unit) => sum + unit.people, 0)
      }
      locale="en-US"
    />
  );
}
