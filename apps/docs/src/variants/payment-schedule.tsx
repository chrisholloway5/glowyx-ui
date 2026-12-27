import { PaymentSchedule, type PaymentStatus } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type paymentSchedule from "../content/items/payment-schedule.ts";

type Look = CombinationOf<typeof paymentSchedule>;

const states: Record<Look["state"], readonly [PaymentStatus, PaymentStatus, PaymentStatus]> = {
  "all to come": ["upcoming", "upcoming", "upcoming"],
  "partly paid": ["paid", "due", "upcoming"],
  "one late": ["paid", "late", "upcoming"],
};

export default function PaymentScheduleVariant({ orientation, variant, size, state }: Look) {
  const [first, second, third] = states[state];
  return (
    <PaymentSchedule
      className="w-80 max-w-full"
      orientation={orientation}
      variant={variant}
      size={size}
      currency="EUR"
      locale="en-IE"
      total="100.00"
      payments={[
        { at: "2027-01-31", amount: "33.34", status: first },
        { at: "2027-02-28", amount: "33.33", status: second },
        { at: "2027-03-31", amount: "33.33", status: third },
      ]}
    />
  );
}
