import { DeliveryTracker, DeliveryTrackerEvents, DeliveryTrackerSteps } from "glowyx-ui";

const steps = [
  { id: "ordered", label: "Ordered", at: "2027-01-04" },
  { id: "packed", label: "Packed", at: "2027-01-05" },
  { id: "travelling", label: "On its way", at: "2027-01-06" },
  { id: "delivered", label: "Delivered" },
];
const long = steps.map((step) => ({
  ...step,
  label: `${step.label} Paketzustellungsbenachrichtigung`,
}));

export function Steps() {
  return (
    <div id="room" style={{ width: 700 }}>
      <DeliveryTracker steps={steps} current="travelling" locale="en-GB">
        <DeliveryTrackerSteps />
      </DeliveryTracker>
    </div>
  );
}

export function LongLabels() {
  return (
    <div id="room" style={{ width: 700 }}>
      <DeliveryTracker steps={long} current="travelling" locale="en-GB">
        <DeliveryTrackerSteps />
      </DeliveryTracker>
    </div>
  );
}

export function Bar() {
  return (
    <div id="room" style={{ width: 700 }}>
      <DeliveryTracker variant="bar" steps={steps} current="travelling" locale="en-GB">
        <DeliveryTrackerSteps />
      </DeliveryTracker>
    </div>
  );
}

export function Events() {
  const at = (time: string) => `2027-01-06T${time}+01:00`;
  return (
    <div id="room" style={{ width: 240 }}>
      <DeliveryTracker steps={steps} current="travelling" locale="en-GB">
        <DeliveryTrackerEvents
          events={[
            { at: at("08:10"), label: "Out for delivery", place: "Porto" },
            { at: at("06:35"), label: "Arrived in the country", place: "Porto" },
          ]}
        />
      </DeliveryTracker>
    </div>
  );
}
