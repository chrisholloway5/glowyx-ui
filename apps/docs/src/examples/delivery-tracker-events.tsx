import {
  Badge,
  DeliveryTracker,
  DeliveryTrackerEvents,
  DeliveryTrackerHeader,
  DeliveryTrackerSteps,
  Separator,
} from "glowyx-ui";

const steps = [
  { id: "ordered", label: "Ordered" },
  { id: "travelling", label: "On its way" },
  { id: "courier", label: "With the courier" },
  { id: "delivered", label: "Delivered" },
];

const events = [
  { at: "2027-01-06T19:40+00:00", label: "Reached the country", place: "Dover" },
  { at: "2027-01-07T07:35+00:00", label: "Loaded for delivery", place: "Bristol" },
  { at: "2027-01-07T04:12+00:00", label: "Reached the depot", place: "Bristol" },
  { at: "2027-01-05T21:48+01:00", label: "Left the depot", place: "Leipzig" },
  { at: "2027-01-05T14:02+01:00", label: "Picked up", place: "Leipzig" },
];

export default function DeliveryTrackerEventsExample() {
  return (
    <DeliveryTracker variant="bar" steps={steps} current="courier" className="max-w-lg">
      <DeliveryTrackerHeader
        arrives="2027-01-07"
        carrier="Parcel post"
        trackingNumber="GX 4471 0932 88"
        href="#carrier"
      >
        <Badge variant="info">Out for delivery</Badge>
      </DeliveryTrackerHeader>
      <DeliveryTrackerSteps />
      <Separator />
      <DeliveryTrackerEvents events={events} />
    </DeliveryTracker>
  );
}
