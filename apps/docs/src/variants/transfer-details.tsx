import { TransferDetails } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type transferDetails from "../content/items/transfer-details.ts";

type Combination = CombinationOf<typeof transferDetails>;

const states = {
  waiting: "waiting",
  received: "received",
  "paid too little": "short",
  expired: "expired",
} as const;

export default function TransferDetailsVariant({ variant, size, code, state }: Combination) {
  return (
    <TransferDetails
      className={code === "without" ? "w-80 max-w-full" : "w-xl max-w-full"}
      variant={variant}
      size={size}
      code={code === "without" ? "none" : "auto"}
      status={states[state]}
      received={state === "paid too little" ? "50.00" : undefined}
      name="Lindenhof Garden Supplies"
      iban="DE89370400440532013000"
      amount="64.90"
      currency="EUR"
      locale="en-IE"
      reference="Order 20417"
    />
  );
}
