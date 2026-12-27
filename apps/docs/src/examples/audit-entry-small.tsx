import { AuditEntry } from "glowyx-ui";

export default function AuditEntrySmall() {
  return (
    <AuditEntry
      className="w-full max-w-sm"
      variant="compact"
      locale="en-US"
      entry={{
        id: "77",
        at: "2026-12-24T07:00:00Z",
        action: "Turned on two-step sign-in",
        actor: { name: "Nightly job", kind: "app" },
        changes: [{ label: "Two-step sign-in", before: "Off", after: "On" }],
      }}
    />
  );
}
