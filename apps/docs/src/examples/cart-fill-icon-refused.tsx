"use client";

import { Button, CartFillIcon } from "glowyx-ui";
import { useState } from "react";

const most = 4;

export default function CartFillIconRefused() {
  const [tickets, setTickets] = useState(3);
  const [refused, setRefused] = useState(0);

  function add() {
    if (tickets < most) setTickets(tickets + 1);
    else setRefused(refused + 1);
  }

  return (
    <div className="grid justify-items-center gap-3 text-sm">
      <p className="flex items-center gap-2">
        <CartFillIcon size="lg" count={tickets} full={most} refusedKey={refused} />
        {tickets} of {most} tickets
      </p>
      <Button onClick={add}>Add a ticket</Button>
      <p role="status" className="min-h-5 text-muted-foreground">
        {refused > 0 && `Each person can buy ${most} tickets.`}
      </p>
    </div>
  );
}
