import { Field, FieldDescription, FieldLabel, Listbox, ListboxItem } from "glowyx-ui";

const columns = ["Order", "Customer", "Date", "Status", "Payment", "Total"];

export default function ListboxSeveral() {
  return (
    <Field name="columns" className="w-full max-w-64">
      <FieldLabel>Columns to show</FieldLabel>
      <Listbox multiple defaultValue={["Order", "Customer", "Total"]}>
        {columns.map((column) => (
          <ListboxItem key={column} value={column} disabled={column === "Order"}>
            {column}
          </ListboxItem>
        ))}
      </Listbox>
      <FieldDescription>The order number always shows.</FieldDescription>
    </Field>
  );
}
