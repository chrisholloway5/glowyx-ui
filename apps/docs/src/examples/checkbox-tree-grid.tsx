import { CheckboxTree } from "glowyx-ui";

const areas = [
  {
    value: "money",
    label: "Money",
    children: [
      { value: "invoices", label: "Invoices" },
      { value: "payouts", label: "Payouts" },
      { value: "audit", label: "Audit log", levels: ["read"] },
    ],
  },
  {
    value: "people",
    label: "People",
    children: [
      { value: "members", label: "Members" },
      { value: "guests", label: "Guests" },
    ],
  },
  { value: "settings", label: "Settings", levels: ["read", "write"] },
];

const levels = [
  { value: "read", label: "Read" },
  { value: "write", label: "Write" },
  { value: "delete", label: "Delete" },
];

export default function CheckboxTreeGrid() {
  return (
    <CheckboxTree
      aria-label="Rights of an accountant"
      name="rights"
      options={areas}
      levels={levels}
      requires={{ write: "read", delete: "write" }}
      defaultValue={["money:read", "invoices:write", "settings:read"]}
      className="max-w-2xl"
    />
  );
}
