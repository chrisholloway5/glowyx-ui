import { type BulkOutcome, BulkResult } from "glowyx-ui";

const causes = ["Address missing", "Invoice already sent", "Locked by another person"];
const outcomes: BulkOutcome[] = Array.from({ length: 600 }, (_, i) => ({
  id: String(i),
  title: `Order ${1000 + i}`,
  status: "failed",
  cause: causes[i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0],
}));

export default function BulkResultManyCauses() {
  return (
    <BulkResult
      outcomes={outcomes}
      counts={{ done: 1400, skipped: 0, failed: 600 }}
      verb={{ done: "changed", failed: "couldn’t be changed" }}
      fileName="orders.csv"
      locale="en-US"
    />
  );
}
