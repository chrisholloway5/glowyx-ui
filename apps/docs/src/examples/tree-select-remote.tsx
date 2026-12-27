"use client";

import {
  Field,
  FieldLabel,
  type OptionNode,
  TreeSelect,
  TreeSelectContent,
  TreeSelectTrigger,
} from "glowyx-ui";

const regions: OptionNode[] = [
  { value: "north", label: "North", hasChildren: true },
  { value: "south", label: "South", hasChildren: true },
  { value: "islands", label: "Islands", hasChildren: true },
];

const stations: Record<string, string[]> = {
  north: ["Birch Hill", "Lakeside", "Old Mill"],
  south: ["Harbour", "Market Square"],
};
let isFirstTry = true;

/** Stands for a request to your server. The islands fail once. */
async function loadStations({ value }: OptionNode): Promise<OptionNode[]> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (value === "islands" && isFirstTry) {
    isFirstTry = false;
    throw new Error("The server didn't answer.");
  }
  const names = stations[value] ?? ["Lighthouse"];
  return names.map((label) => ({ value: `${value}/${label}`, label }));
}

export default function TreeSelectRemote() {
  return (
    <Field name="station" className="w-full max-w-xs">
      <FieldLabel>Weather station</FieldLabel>
      <TreeSelect
        options={regions}
        selectable="leaves"
        loadChildren={loadStations}
        defaultValue="north/Lakeside"
        // Its branch isn't here yet, but the field has to say its name.
        knownOptions={[{ value: "north/Lakeside", label: "Lakeside" }]}
      >
        <TreeSelectTrigger />
        <TreeSelectContent searchable={false} />
      </TreeSelect>
    </Field>
  );
}
