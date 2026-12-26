import { ShippingOptions } from "glowyx-ui";
import { TruckIcon } from "lucide-react";

export default function ShippingOptionsOneWay() {
  return (
    <ShippingOptions
      className="max-w-md"
      name="delivery"
      currency="EUR"
      timeZone="Europe/Vienna"
      options={[
        {
          value: "freight",
          title: "By lorry, to your kerb",
          arrives: ["2027-01-12", "2027-01-14"],
          price: "39.00",
          icon: <TruckIcon />,
          note: "The driver calls half an hour before.",
        },
      ]}
    />
  );
}
