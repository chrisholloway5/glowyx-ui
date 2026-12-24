import { Field, FieldLabel, SplitInput } from "glowyx-ui";

const funds = [
  { value: "shares", label: "Shares", max: 80 },
  { value: "bonds", label: "Bonds" },
  { value: "property", label: "Property" },
  { value: "cash", label: "Cash", description: "At least 5%", min: 5 },
];

export default function SplitInputLinked() {
  return (
    <Field name="mix" className="w-full max-w-lg">
      <FieldLabel>Your mix</FieldLabel>
      <SplitInput
        mode="linked"
        items={funds}
        defaultValue={{ shares: 50, bonds: 25, property: 15, cash: 10 }}
      />
    </Field>
  );
}
