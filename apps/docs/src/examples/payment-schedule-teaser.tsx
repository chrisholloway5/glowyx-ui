import { PaymentScheduleTeaser, Price } from "glowyx-ui";

export default function PaymentScheduleTeaserExample() {
  return (
    <div className="flex max-w-md flex-col gap-1">
      <h3 className="font-semibold text-lg">Oak side table</h3>
      <Price value="180.00" size="lg" currency="EUR" locale="en-IE" />
      <PaymentScheduleTeaser
        amount="180.00"
        parts={3}
        fees="4.50"
        currency="EUR"
        locale="en-IE"
        provider="You pay the shop, and no bank is asked."
      >
        A payment that is more than ten days late costs €5.00.
      </PaymentScheduleTeaser>
    </div>
  );
}
