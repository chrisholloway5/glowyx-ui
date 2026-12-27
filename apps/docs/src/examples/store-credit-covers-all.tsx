"use client";

import { Button, StoreCredit, type StoreCreditValue } from "glowyx-ui";
import { useState } from "react";

const due = "37.90";

export default function StoreCreditCoversAll() {
  const [value, setValue] = useState<StoreCreditValue>({ card: due });
  const isPaid = Number(value.card ?? 0) >= Number(due);
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <StoreCredit
        currency="EUR"
        locale="en-IE"
        due={due}
        sources={[
          { id: "card", label: "Gift card", kind: "gift-card", balance: "50.00", last4: "4242" },
        ]}
        value={value}
        onValueChange={setValue}
      />
      <Button>{isPaid ? "Place the order" : "Go on to payment"}</Button>
    </div>
  );
}
