"use client";

import { FilterBar, type QueryField } from "glowyx-ui";
import { CircleCheckIcon, CircleDashedIcon, CircleDotIcon } from "lucide-react";

const fields: QueryField[] = [
  {
    id: "status",
    label: "Status",
    kind: "choice",
    options: [
      { value: "new", label: "New", icon: <CircleDashedIcon /> },
      { value: "open", label: "Open", icon: <CircleDotIcon /> },
      { value: "solved", label: "Solved", icon: <CircleCheckIcon /> },
    ],
  },
  {
    id: "topic",
    label: "Topic",
    kind: "choice",
    multiple: true,
    options: ["Delivery", "Invoice", "Login", "Refund", "Other"].map((label) => ({
      value: label.toLowerCase(),
      label,
    })),
  },
  { id: "customer", label: "Customer", kind: "text" },
  { id: "replies", label: "Replies", kind: "number" },
  { id: "created", label: "Created", kind: "date" },
  { id: "urgent", label: "Urgent", kind: "boolean" },
];

export default function FilterBarBasic() {
  return (
    <FilterBar
      fields={fields}
      defaultValue={[
        { id: "1", field: "status", operator: "is", value: ["open"] },
        { id: "2", field: "replies", operator: "more", value: 3 },
      ]}
    />
  );
}
