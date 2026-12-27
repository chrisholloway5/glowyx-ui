import { PaymentSchedule } from "glowyx-ui";

export default function PaymentScheduleBasic() {
  return (
    <PaymentSchedule
      className="max-w-xl"
      currency="EUR"
      locale="en-IE"
      total="100.00"
      parts={3}
      start="2027-01-31"
      fees={0}
      now="2027-01-20T09:00:00Z"
    />
  );
}
