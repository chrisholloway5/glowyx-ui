import { Card, DeliveryTracker, DeliveryTrackerHeader, DeliveryTrackerSteps } from "glowyx-ui";

const steps = [
  { id: "ordered", label: "Ordered", at: "2027-01-04" },
  { id: "packed", label: "Packed", at: "2027-01-05" },
  { id: "customs", label: "Customs", status: "skipped" as const },
  { id: "travelling", label: "On its way", at: "2027-01-06" },
  { id: "delivered", label: "Delivered" },
];

export default function DeliveryTrackerAcross() {
  return (
    <Card className="w-full px-6">
      <DeliveryTracker steps={steps} current="travelling">
        <DeliveryTrackerHeader arrives="2027-01-07" />
        <DeliveryTrackerSteps />
      </DeliveryTracker>
    </Card>
  );
}
