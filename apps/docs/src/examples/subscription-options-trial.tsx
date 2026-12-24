import { SubscriptionOptions } from "glowyx-ui";

export default function SubscriptionOptionsTrial() {
  return (
    <SubscriptionOptions
      className="max-w-md"
      variant="rows"
      order="regular-first"
      currency="EUR"
      once={{ price: 28 }}
      regular={{
        price: 24,
        intervals: [{ value: "1-month", label: "month" }],
        terms:
          "From the second box on it is €24.00 a month. Stop before the 1st, and none follows.",
      }}
      trial={{ price: 9, length: "the first box" }}
      labels={{ once: "A single box", regular: "A box each month" }}
    />
  );
}
