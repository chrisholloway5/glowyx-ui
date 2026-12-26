"use client";

import {
  PickupPicker,
  type PickupPlace,
  ShippingOption,
  ShippingOptions,
  ShippingOptionsGroup,
} from "glowyx-ui";
import { StoreIcon, TruckIcon, ZapIcon } from "lucide-react";
import { useState } from "react";

const shops: PickupPlace[] = [
  { id: "mill-lane", name: "Mill Lane", address: "4 Mill Lane, Cork", distance: 850 },
  { id: "harbour", name: "Harbour", address: "17 Quay Street, Cork", distance: 1240 },
];

export default function ShippingOptionsPickUp() {
  const [way, setWay] = useState<string | null>("collect");
  const [shop, setShop] = useState<string | null>(null);
  return (
    <ShippingOptions
      className="max-w-md"
      variant="rows"
      currency="EUR"
      timeZone="Europe/Dublin"
      value={way}
      onValueChange={setWay}
    >
      <ShippingOptionsGroup label="To your door">
        <ShippingOption
          value="express"
          title="Express"
          arrives="2027-01-05"
          price="9.90"
          icon={<ZapIcon />}
        />
        <ShippingOption
          value="standard"
          title="Standard"
          arrives={["2027-01-06", "2027-01-08"]}
          price="4.90"
          icon={<TruckIcon />}
        />
      </ShippingOptionsGroup>
      <ShippingOptionsGroup label="Collect it yourself">
        <ShippingOption
          value="collect"
          title="From one of our shops"
          arrivesText="Ready in two hours"
          price={0}
          icon={<StoreIcon />}
        >
          <PickupPicker size="sm" units="km" places={shops} value={shop} onValueChange={setShop} />
        </ShippingOption>
      </ShippingOptionsGroup>
    </ShippingOptions>
  );
}
