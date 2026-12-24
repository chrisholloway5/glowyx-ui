"use client";

import { Button, useAsyncAction } from "glowyx-ui";
import { useState } from "react";

/** Stands for your server, which takes its time. */
async function orderTicket(number: number) {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  return { number };
}

export default function UseAsyncActionBasic() {
  const [presses, setPresses] = useState(0);
  const [orders, setOrders] = useState(0);
  const { run, pending, data } = useAsyncAction(() => {
    setOrders((count) => count + 1);
    return orderTicket(orders + 1);
  });

  return (
    // On its way down: a button that is loading hands on no click.
    <div
      className="flex w-full max-w-sm flex-col gap-4"
      onPointerDownCapture={() => setPresses((count) => count + 1)}
    >
      <div>
        <p className="font-medium">Evening tour of the old harbour</p>
        <p className="text-muted-foreground text-sm">Press as often and as fast as you like.</p>
      </div>
      <Button className="self-start" loading={pending} onClick={() => run()}>
        Order a ticket
      </Button>
      <p role="status" className="min-h-5 text-sm">
        {data && !pending && `Ticket number ${data.number} is yours.`}
      </p>
      <p className="border-border border-t pt-3 text-muted-foreground text-sm tabular-nums">
        Presses: {presses}. Orders: {orders}.
      </p>
    </div>
  );
}
