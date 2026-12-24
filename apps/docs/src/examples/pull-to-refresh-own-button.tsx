"use client";

import { PullToRefresh, PullToRefreshButton } from "glowyx-ui";
import { useState } from "react";

export default function PullToRefreshOwnButton() {
  const [orders, setOrders] = useState([1041, 1040, 1039]);

  async function fetchOrders() {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setOrders((orders) => [(orders[0] ?? 0) + 1, ...orders].slice(0, 5));
  }

  return (
    <PullToRefresh
      onRefresh={fetchOrders}
      button="none"
      header={
        <div className="flex flex-wrap items-center justify-between gap-2 border-border border-b pb-3">
          <h3 className="font-semibold">Orders</h3>
          <PullToRefreshButton variant="outline">Look for new orders</PullToRefreshButton>
        </div>
      }
      className="w-full max-w-md"
    >
      <ul className="divide-y divide-border">
        {orders.map((order) => (
          <li key={order} className="py-3 text-sm tabular-nums">
            Order {order}
          </li>
        ))}
      </ul>
    </PullToRefresh>
  );
}
