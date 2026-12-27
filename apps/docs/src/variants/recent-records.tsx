import { RecentRecords } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/recent-records.ts";

const records = [
  { id: "1", kind: "order", title: "Order 1042", href: "#order-1042", at: Date.UTC(2026, 4, 9) },
];

export default function RecentRecordsVariant({ variant, size }: CombinationOf<typeof entry>) {
  return <RecentRecords variant={variant} size={size} records={records} locale="en-US" />;
}
