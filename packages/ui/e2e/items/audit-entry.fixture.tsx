// An entry with long values, for audit-entry.spec.ts.
import { AuditEntry } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    steps?: number;
  }
}

function Log() {
  const [step, setStep] = useState(0);
  return (
    <AuditEntry
      locale="en-US"
      next={() => {
        window.steps = step + 1;
        setStep(step + 1);
      }}
      entry={{
        id: String(step),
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
    />
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Log />);
