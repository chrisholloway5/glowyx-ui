"use client";

import { RightsTable } from "glowyx-ui";

const roles = [
  { id: "member", label: "Member" },
  { id: "editor", label: "Editor", above: "member" },
  { id: "admin", label: "Admin", above: "editor" },
];
const groups = [
  {
    id: "plans",
    label: "Plans",
    rights: [
      { id: "see", label: "See plans" },
      { id: "change", label: "Change plans", needs: ["see"] },
      { id: "delete", label: "Delete plans", needs: ["see"] },
    ],
  },
];

export default function RightsTableBasic() {
  return <RightsTable roles={roles} groups={groups} defaultValue={{ member: { see: "allow" } }} />;
}
