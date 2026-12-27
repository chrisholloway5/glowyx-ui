"use client";

import { CheckoutAddress, CheckoutDelivery, type CheckoutWay, Form, PickupPicker } from "glowyx-ui";
import { useState } from "react";

const addresses = [
  {
    id: "home",
    label: "Home",
    usual: true,
    address: { name: "Ida", line1: "Quay Street 12", city: "Galway", country: "IE" },
  },
  {
    id: "work",
    label: "Work",
    address: {
      name: "Ida",
      company: "Pellwick",
      line1: "Mill Lane 3",
      city: "Ennis",
      country: "IE",
    },
  },
];

const shops = [
  {
    id: "quay",
    name: "Pellwick on the quay",
    address: { line1: "Quay Street 40", city: "Galway", country: "IE" },
  },
  {
    id: "station",
    name: "Pellwick at the station",
    address: { line1: "Station Road 2", city: "Ennis", country: "IE" },
  },
];

export default function CheckoutPartsSaved() {
  const [way, setWay] = useState<CheckoutWay>("ship");
  return (
    <Form aria-label="Delivery" className="w-full max-w-lg">
      <CheckoutDelivery
        currency="EUR"
        locale="en-IE"
        options={[
          { value: "post", title: "By post", arrives: "2027-01-08", price: "4.90" },
          { value: "green", title: "By bicycle", arrives: "2027-01-07", price: 0 },
        ]}
        way={way}
        onWayChange={setWay}
        pickup={<PickupPicker name="shop" places={shops} />}
      />
      {/* Who comes to the shop needs no address for a parcel. */}
      {way === "ship" && <CheckoutAddress saved={addresses} first={["IE"]} />}
    </Form>
  );
}
