import { SubscriptionOptions } from "glowyx-ui";

export default function SubscriptionOptionsBasic() {
  return (
    <SubscriptionOptions
      className="max-w-md"
      currency="EUR"
      once={{ price: 20 }}
      regular={{
        price: 17,
        intervals: [
          { value: "2-weeks", label: "other week" },
          { value: "1-month", label: "month" },
          { value: "2-months", label: "two months" },
        ],
        terms:
          "Pause, skip or stop whenever you like. We write to you three days before each parcel.",
      }}
    />
  );
}
