"use client";

import { StoreCredit, type StoreCreditBalance, StoreCreditCode } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type storeCredit from "../content/items/store-credit.ts";

type Look = CombinationOf<typeof storeCredit>;

const sources: StoreCreditBalance[] = [
  { id: "card", label: "Gift card", kind: "gift-card", balance: "50.00", last4: "4242" },
  { id: "credit", label: "Store credit", balance: "18.90" },
];
const used: Partial<Record<Look["state"], Record<string, string>>> = {
  "used in part": { card: "20.00" },
  "covers all": { card: "50.00", credit: "12.40" },
};

export default function StoreCreditVariant({ variant, size, state }: Look) {
  return (
    <StoreCredit
      className="w-80 max-w-full"
      variant={variant}
      size={size}
      partial={state === "used in part"}
      status={state === "loading" ? "loading" : "ready"}
      currency="EUR"
      locale="en-IE"
      due="62.40"
      sources={
        state === "run out"
          ? sources.map((source) => ({ ...source, expires: "2024-05-03" }))
          : sources
      }
      now="2027-01-20T09:00:00Z"
      defaultValue={used[state]}
    >
      {state === "a code refused" && (
        <StoreCreditCode defaultCode="AB12CD34" error="This card is empty." onAdd={() => {}} />
      )}
    </StoreCredit>
  );
}
