"use client";

import { RefreshControl } from "glowyx-ui";
import { useState } from "react";

export default function RefreshControlEveryMinute() {
  const [orders, setOrders] = useState(48);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);

  return (
    <div className="flex flex-col items-center gap-3">
      <p className="m-0 font-semibold text-2xl tabular-nums">{orders} orders today</p>
      <RefreshControl
        updatedAt={updatedAt}
        defaultEvery={60}
        choices={[0, 60, 300]}
        locale="en-US"
        onRefresh={async () => {
          await new Promise((done) => setTimeout(done, 600));
          setOrders((count) => count + 1);
          setUpdatedAt(Date.now());
        }}
      />
    </div>
  );
}
