import { type BulkOutcome, BulkResult } from "glowyx-ui";
import { useState } from "react";

const long = "Pneumonoultramicroscopicsilicovolcanoconiosis";

export function Retry() {
  const [outcomes, setOutcomes] = useState<BulkOutcome[]>([
    { id: "1", title: long, status: "failed", cause: long },
    { id: "2", title: "Second", status: "failed", cause: long },
    { id: "3", title: "Third", status: "failed", cause: "Locked" },
  ]);
  return (
    <BulkResult
      outcomes={outcomes}
      verb={{ done: "changed", failed: "couldn’t be changed" }}
      locale="en-US"
      autoFocus
      onRetry={async (ids) => {
        await new Promise((done) => setTimeout(done, 100));
        setOutcomes((all) => all.filter(({ id }) => !ids.includes(id)));
      }}
    />
  );
}
