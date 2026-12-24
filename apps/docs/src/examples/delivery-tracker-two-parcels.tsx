import { Card, DeliveryTracker, DeliveryTrackerHeader, DeliveryTrackerSteps } from "glowyx-ui";

const parcels = [
  { id: "1", what: "Lamp and bulbs", headline: "Delivered on Tuesday", current: null },
  { id: "2", what: "Oak stool", arrives: ["2027-01-08", "2027-01-11"], current: "travelling" },
] as const;

const steps = [
  { id: "packed", label: "Packed" },
  { id: "travelling", label: "On its way" },
  { id: "delivered", label: "Delivered" },
];

export default function DeliveryTrackerTwoParcels() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      {parcels.map(({ id, what, current, ...parcel }) => (
        <Card key={id} className="px-6">
          <DeliveryTracker size="sm" tone="success" steps={steps} current={current}>
            <DeliveryTrackerHeader {...parcel} carrier={`Parcel ${id} of 2: ${what}`} />
            <DeliveryTrackerSteps />
          </DeliveryTracker>
        </Card>
      ))}
    </div>
  );
}
