import { PreferenceMatrix } from "glowyx-ui";

export default function PreferenceMatrixReadOnly() {
  return (
    <PreferenceMatrix
      label="What an editor may do"
      readOnly
      size="sm"
      className="max-w-xl"
      columns={[
        { id: "view", label: "View" },
        { id: "change", label: "Change" },
        { id: "share", label: "Share" },
      ]}
      rows={[
        { id: "projects", label: "Projects" },
        { id: "reports", label: "Reports" },
        { id: "members", label: "Members" },
        { id: "invoices", label: "Invoices", without: ["share"] },
      ]}
      value={{
        projects: { view: true, change: true, share: true },
        reports: { view: true, share: true },
        members: { view: true },
      }}
    />
  );
}
