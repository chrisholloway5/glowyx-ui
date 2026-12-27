// An entry with long values, for audit-entry.spec.ts.
import { AuditEntry } from "glowyx-ui";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    steps?: number;
  }
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <AuditEntry
    locale="en-US"
    next={() => {
      window.steps = (window.steps ?? 0) + 1;
    }}
    entry={{
      id: "1",
      at: "2026-12-24T10:40:12Z",
      action: "Changed the-name-of-a-product-that-has-no-space-anywhere-at-all",
      actor: { name: "Ana Silva" },
      place: { address: "2001:0db8:85a3:0000:0000:8a2e:0370:7334" },
      changes: [
        {
          label: "Description",
          before: "Short",
          after: "A-very-long-value-without-any-space-".repeat(8),
        },
      ],
      raw: { id: 1 },
    }}
  />,
);
