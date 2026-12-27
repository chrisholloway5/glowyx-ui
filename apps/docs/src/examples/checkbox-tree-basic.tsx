import { CheckboxTree, Field, FieldDescription, FieldLabel } from "glowyx-ui";

const scopes = [
  {
    value: "orders",
    label: "Orders",
    children: [
      { value: "orders.read", label: "See orders" },
      { value: "orders.write", label: "Change orders" },
      { value: "orders.refund", label: "Give money back" },
    ],
  },
  {
    value: "customers",
    label: "Customers",
    children: [
      { value: "customers.read", label: "See names and addresses" },
      { value: "customers.write", label: "Change names and addresses" },
      {
        value: "customers.export",
        label: "Export all of them",
        description: "Only an owner can allow this.",
        disabled: true,
      },
    ],
  },
  { value: "stock", label: "Stock levels" },
];

export default function CheckboxTreeBasic() {
  return (
    <Field name="scopes" className="w-full max-w-sm">
      <FieldLabel>What may this key do?</FieldLabel>
      <CheckboxTree options={scopes} defaultValue={["orders.read", "orders.write", "stock"]} />
      <FieldDescription>You can change this later without a new key.</FieldDescription>
    </Field>
  );
}
