import { DeliveryEstimate, FreeShippingMeter, MoneyProvider } from "glowyx-ui";

export default function DeliveryEstimateFreeFrom() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <DeliveryEstimate
        variant="card"
        locale="en-IE"
        className="w-full max-w-sm"
        arrives={["2027-01-06", "2027-01-08"]}
        price="4.90"
        now="2027-01-04T10:47:30Z"
        timeZone="Europe/Dublin"
      >
        <FreeShippingMeter size="sm" value="41.60" goal="50.00" />
      </DeliveryEstimate>
    </MoneyProvider>
  );
}
