import { PaymentSchedule } from "glowyx-ui";

export default function PaymentScheduleDeposit() {
  return (
    <PaymentSchedule
      className="max-w-sm"
      currency="EUR"
      locale="en-IE"
      orientation="vertical"
      total="1240.00"
      payments={[
        { at: "2026-11-03", amount: "248.00", label: "Deposit", status: "paid" },
        { at: "2027-02-01", amount: "496.00", label: "When the kitchen is ready", status: "due" },
        { at: "2027-03-01", amount: "496.00", label: "After it is fitted", status: "upcoming" },
      ]}
    />
  );
}
