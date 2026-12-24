"use client";

import { Field, FieldLabel, Input, PayButton } from "glowyx-ui";
import { useRef, useState } from "react";

export default function PayButtonBlocked() {
  const [address, setAddress] = useState("");
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <Field>
        <FieldLabel>Delivery address</FieldLabel>
        <Input
          ref={input}
          autoComplete="street-address"
          value={address}
          onValueChange={setAddress}
        />
      </Field>
      <PayButton
        amount="64.90"
        currency="EUR"
        locale="en-IE"
        blocked={address.trim() ? undefined : "Add a delivery address first."}
        onBlockedPress={() => input.current?.focus()}
        onPay={() => new Promise((resolve) => setTimeout(resolve, 2000))}
      />
    </div>
  );
}
