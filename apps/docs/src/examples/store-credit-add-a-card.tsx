"use client";

import { StoreCredit, type StoreCreditBalance, StoreCreditCode } from "glowyx-ui";
import { useState } from "react";

/** Stands for your server. Try any code of eight letters with the PIN 1234. */
async function check(code: string, pin: string): Promise<{ error: string } | StoreCreditBalance> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (code.length < 8) return { error: "" };
  if (pin !== "1234") return { error: "This PIN doesn't fit the code." };
  const last4 = code.slice(-4);
  return { id: code, label: "Gift card", kind: "gift-card", balance: "25.00", last4 };
}

export default function StoreCreditAddACard() {
  const [cards, setCards] = useState<StoreCreditBalance[]>([]);
  return (
    <StoreCredit
      className="max-w-md"
      currency="EUR"
      locale="en-IE"
      due="62.40"
      sources={cards.map((card) => ({ ...card, removable: true }))}
      onRemove={(id) => setCards((all) => all.filter((card) => card.id !== id))}
    >
      <StoreCreditCode
        withPin
        defaultOpen
        onAdd={async (code, pin) => {
          if (cards.some((card) => card.id === code))
            return { error: "This card is here already." };
          const answer = await check(code, pin);
          if ("error" in answer) return answer;
          setCards((all) => [...all, answer]);
        }}
      />
    </StoreCredit>
  );
}
