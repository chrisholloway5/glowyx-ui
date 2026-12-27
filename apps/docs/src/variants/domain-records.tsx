import { DomainRecords } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/domain-records.ts";

export default function DomainRecordsVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <DomainRecords
      size={size}
      domain="example.com"
      records={[
        { id: "verify", type: "TXT", name: "_verify", value: "8f2c91aa", status: "missing" },
      ]}
    />
  );
}
