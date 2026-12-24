import { CheckboxList, Field, FieldLabel } from "glowyx-ui";

const branches = [
  { value: "harbour", label: "Harbour Street", description: "Open since 2011" },
  { value: "station", label: "Central Station", description: "Closed for repairs", disabled: true },
  { value: "market", label: "Market Hall", description: "Weekends only" },
  { value: "airport", label: "Airport", description: "Two counters" },
];

export default function CheckboxListAllExample() {
  return (
    <Field name="branches" className="w-full max-w-sm">
      <FieldLabel>Which branches does the report cover?</FieldLabel>
      <CheckboxList options={branches} all="All branches" defaultValue={["harbour"]} />
    </Field>
  );
}
