"use client";

import { PreferenceMatrix } from "glowyx-ui";

const roles = [
  { id: "owner", label: "Owner" },
  { id: "editor", label: "Editor" },
  { id: "guest", label: "Guest" },
];

const rights = [
  { id: "read", label: "Read projects" },
  { id: "edit", label: "Edit projects" },
  { id: "invite", label: "Invite people" },
  { id: "delete", label: "Delete projects", description: "They can be restored for 30 days" },
];

const owner = "An owner may do everything, or nobody could.";

export default function PreferenceMatrixRoles() {
  return (
    <PreferenceMatrix
      label="Who may do what"
      className="max-w-2xl"
      columns={roles}
      rows={rights}
      toggleColumn
      toggleRow
      defaultValue={{
        read: { owner: true, editor: true, guest: true },
        edit: { owner: true, editor: true },
        invite: { owner: true },
        delete: { owner: true },
      }}
      locks={{
        "read:owner": owner,
        "edit:owner": owner,
        "invite:owner": owner,
        "delete:owner": owner,
        "delete:guest": "Guests can't delete anything.",
      }}
    />
  );
}
