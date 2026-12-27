import { AuditEntry } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/audit-entry.ts";

export default function AuditEntryVariant({ variant, result }: CombinationOf<typeof entry>) {
  return (
    <AuditEntry
      className="w-full max-w-sm"
      variant={variant}
      locale="en-US"
      entry={{
        id: "1",
        at: "2026-12-24T10:40:12Z",
        action: "Changed the price",
        actor: { name: "Ana Silva" },
        client: "Back office",
        result,
        changes: [{ label: "Price", before: "80 €", after: "64 €" }],
      }}
    />
  );
}
