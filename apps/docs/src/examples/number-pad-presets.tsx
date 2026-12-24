"use client";

import { Button, Form, NumberPad, Price } from "glowyx-ui";
import { useState } from "react";

export default function NumberPadPresets() {
  const [amount, setAmount] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  return (
    <Form className="w-full max-w-72" onFormSubmit={({ amount }) => setSent(String(amount))}>
      <div className="flex justify-center">
        <Price value={amount || 0} currency="EUR" size="lg" free={false} trimZeros />
      </div>
      <NumberPad
        aria-label="Amount to put on the card"
        name="amount"
        required
        currency="EUR"
        digits={0}
        max={200}
        presets={[
          { value: 10, label: "€10" },
          { value: 20, label: "€20" },
          { value: 50, label: "€50" },
        ]}
        value={amount}
        onValueChange={setAmount}
      />
      <Button type="submit">Top up</Button>
      {sent && <p className="text-center text-muted-foreground text-sm">Topped up by €{sent}.</p>}
    </Form>
  );
}
