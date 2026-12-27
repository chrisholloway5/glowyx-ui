import { DeliveryEstimate } from "glowyx-ui";

export default function DeliveryEstimateBasic() {
  return (
    <DeliveryEstimate
      arrives="2027-01-07"
      price={0}
      currency="EUR"
      locale="en-IE"
      timeZone="Europe/Dublin"
      // Stands for the time on your server.
      now="2027-01-04T10:47:30Z"
    />
  );
}
