"use client";

import { Button, RecentRecords, useRecentRecords } from "glowyx-ui";

const key = "glowyx-example-recent";

export default function RecentRecordsBasic() {
  const { visit } = useRecentRecords(key);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="secondary"
        onClick={() =>
          visit({ id: "1042", kind: "order", title: "Order 1042, Nordwind", href: "#order-1042" })
        }
      >
        Open an order
      </Button>
      <RecentRecords storageKey={key} locale="en-US" />
    </div>
  );
}
