import { PaymentSchedule, PaymentScheduleTeaser } from "glowyx-ui";

/** The spec sets the clock to 15 February 2027. */
const payments = [
  { at: "2027-01-15", amount: "1240.00", status: "paid" },
  { at: "2027-02-15", amount: "1240.00" },
  { at: "2027-03-15", amount: "1240.00" },
] as const;

/** Nobody has told any of these which day it is. */
export const Undated = () => (
  <div style={{ padding: 16 }}>
    <PaymentSchedule currency="EUR" locale="en-US" total={90} parts={3} />
    <PaymentSchedule currency="EUR" locale="en-US" payments={payments} />
    <PaymentSchedule currency="EUR" locale="en-US" payments={payments} orientation="vertical" />
    <PaymentSchedule currency="EUR" locale="en-US" payments={payments} variant="table" />
    <PaymentSchedule currency="EUR" locale="en-US" total={90} parts={13} />
  </div>
);

export const Labelled = () => (
  <div style={{ padding: 16 }}>
    <PaymentSchedule
      currency="EUR"
      locale="en-US"
      now="2027-02-15T12:00:00Z"
      timeZone="UTC"
      payments={[
        {
          at: "2027-01-15",
          amount: "12400.00",
          label: "A deposit for the kitchen",
          status: "paid",
        },
        { at: "2027-02-15", amount: "24800.00", label: "When all the cupboards are ready" },
        { at: "2027-03-15", amount: "24800.00", label: "Fitted" },
      ]}
    />
    <PaymentScheduleTeaser currency="EUR" locale="en-US" amount="180.00" parts={3} fees="4.50">
      <a href="#terms">The terms</a>
    </PaymentScheduleTeaser>
  </div>
);
