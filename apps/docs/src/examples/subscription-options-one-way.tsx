import { SubscriptionOptions } from "glowyx-ui";

export default function SubscriptionOptionsOneWay() {
  const regular = {
    price: 12,
    intervals: [{ value: "1-week", label: "Saturday" }],
    terms: "Stop by Wednesday, and none comes that week.",
  };
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <SubscriptionOptions
        aria-label="How to buy the vegetable box"
        currency="EUR"
        regular={regular}
      />
      <SubscriptionOptions
        aria-label="How to buy the voucher"
        currency="EUR"
        once={{ price: 12 }}
        regular={{ ...regular, unavailable: "A voucher can only be bought once." }}
      />
    </div>
  );
}
