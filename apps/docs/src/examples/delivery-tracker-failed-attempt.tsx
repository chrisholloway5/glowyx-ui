import { DeliveryTracker, DeliveryTrackerHeader, DeliveryTrackerSteps, Link } from "glowyx-ui";

const steps = [
  { id: "packed", label: "Packed", at: "2027-01-05" },
  { id: "travelling", label: "On its way", at: "2027-01-06" },
  {
    id: "attempt",
    label: "Nobody was at home",
    status: "failed" as const,
    at: "2027-01-07T11:20+01:00",
    detail: "The courier comes once more tomorrow. After that it waits in the shop on the corner.",
  },
  {
    id: "again",
    label: "Second try",
    detail: <Link href="#neighbour">Leave it with a neighbour</Link>,
  },
  { id: "delivered", label: "Delivered" },
];

export default function DeliveryTrackerFailedAttempt() {
  return (
    <DeliveryTracker steps={steps} current="again" className="max-w-sm">
      <DeliveryTrackerHeader headline="We missed you" arrives="2027-01-08" />
      <DeliveryTrackerSteps />
    </DeliveryTracker>
  );
}
