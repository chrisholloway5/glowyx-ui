import { DeliveryTracker, DeliveryTrackerHeader, DeliveryTrackerSteps } from "glowyx-ui";

const steps = [
  { id: "ordered", label: "Ordered", at: "2027-01-04T18:22+01:00" },
  { id: "packed", label: "Packed", at: "2027-01-05T09:10+01:00" },
  { id: "travelling", label: "On its way", detail: "It left Leipzig this morning." },
  { id: "delivered", label: "Delivered" },
];

export default function DeliveryTrackerBasic() {
  return (
    <DeliveryTracker steps={steps} current="travelling" className="max-w-sm">
      <DeliveryTrackerHeader arrives="2027-01-07" carrier="Parcel post" />
      <DeliveryTrackerSteps />
    </DeliveryTracker>
  );
}
