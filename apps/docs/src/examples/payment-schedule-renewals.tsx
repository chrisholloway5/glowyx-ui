import { PaymentSchedule } from "glowyx-ui";

export default function PaymentScheduleRenewals() {
  return (
    <PaymentSchedule
      className="max-w-lg"
      variant="table"
      currency="EUR"
      locale="en-IE"
      labels={{ list: "The next four renewals", payment: "Plan" }}
      payments={[
        { at: "2027-01-14", amount: "12.00", label: "Studio, monthly", status: "late" },
        { at: "2027-02-14", amount: "12.00", label: "Studio, monthly", status: "upcoming" },
        { at: "2027-03-14", amount: "12.00", label: "Studio, monthly", status: "upcoming" },
        { at: "2027-04-14", amount: "15.00", label: "Studio, new price", status: "upcoming" },
      ]}
    />
  );
}
