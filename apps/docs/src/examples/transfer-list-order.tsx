import { TransferList } from "glowyx-ui";

const columns = [
  { value: "name", label: "Name" },
  { value: "email", label: "Email" },
  { value: "company", label: "Company" },
  { value: "country", label: "Country" },
  { value: "plan", label: "Plan" },
  { value: "since", label: "Customer since" },
  { value: "last-order", label: "Last order" },
];

export default function ColumnsOfATable() {
  return (
    <TransferList
      aria-label="Columns of the table"
      items={columns}
      titles={["Hidden", "Shown"]}
      defaultValue={["name", "plan", "last-order", "country"]}
      sortable
      size="sm"
      height="14rem"
      className="max-w-xl"
    />
  );
}
