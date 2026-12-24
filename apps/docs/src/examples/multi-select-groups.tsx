import {
  Field,
  FieldLabel,
  MultiSelect,
  MultiSelectContent,
  MultiSelectEmpty,
  MultiSelectField,
  MultiSelectList,
  MultiSelectSelectAll,
} from "glowyx-ui";

const rights = [
  {
    label: "Orders",
    items: [
      { value: "orders.read", label: "See orders" },
      { value: "orders.edit", label: "Change orders" },
      { value: "orders.refund", label: "Refund orders" },
    ],
  },
  {
    label: "Customers",
    items: [
      { value: "customers.read", label: "See customers" },
      { value: "customers.export", label: "Export customers" },
      { value: "customers.delete", label: "Delete customers", disabled: true },
    ],
  },
];

export default function MultiSelectGroups() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Rights of this key</FieldLabel>
      <MultiSelect items={rights} defaultValue={rights[0]?.items.slice(0, 1)}>
        <MultiSelectField placeholder="None yet" />
        <MultiSelectContent>
          <MultiSelectSelectAll label="All rights" />
          <MultiSelectEmpty />
          <MultiSelectList />
        </MultiSelectContent>
      </MultiSelect>
    </Field>
  );
}
