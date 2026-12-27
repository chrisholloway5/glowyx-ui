import { BulkResult } from "glowyx-ui";

export default function BulkResultAllWell() {
  return (
    <BulkResult
      outcomes={[]}
      counts={{ done: 352, skipped: 0, failed: 0 }}
      verb={{ done: "imported", failed: "couldn’t be imported" }}
      locale="en-US"
    />
  );
}
