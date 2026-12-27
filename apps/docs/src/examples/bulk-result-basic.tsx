"use client";

import { type BulkOutcome, BulkResult } from "glowyx-ui";
import { useState } from "react";

const start: BulkOutcome[] = [
  { id: "1", title: "Nora Haddad", status: "done" },
  { id: "2", title: "Jonas Weber", status: "done" },
  { id: "3", title: "Lina Park", status: "failed", cause: "Address missing" },
  { id: "4", title: "Omar Aziz", status: "failed", cause: "Address missing" },
  { id: "5", title: "Row 17", status: "skipped", cause: "Already there" },
];

export default function BulkResultBasic() {
  const [outcomes, setOutcomes] = useState(start);
  return (
    <BulkResult
      outcomes={outcomes}
      verb={{ done: "invited", failed: "couldn’t be invited" }}
      locale="en-US"
      onRetry={(ids) =>
        setOutcomes((all) => all.map((o) => (ids.includes(o.id) ? { ...o, status: "done" } : o)))
      }
    />
  );
}
