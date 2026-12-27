import {
  Link,
  type ShippingOptionOwnProps,
  ShippingOptions,
  type ShippingOptionsProps,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type shippingOptions from "../content/items/shipping-options.ts";

const express: ShippingOptionOwnProps = {
  value: "express",
  title: "Express",
  arrives: "2027-01-05",
  price: "9.90",
};
const standard: ShippingOptionOwnProps = {
  value: "standard",
  title: "Standard",
  arrives: ["2027-01-06", "2027-01-08"],
  price: "4.90",
};

const states: Record<
  CombinationOf<typeof shippingOptions>["state"],
  Omit<ShippingOptionsProps, "ref">
> = {
  default: { options: [express, standard] },
  chosen: { options: [express, standard], defaultValue: "standard" },
  "disabled with a reason": {
    options: [{ ...express, disabled: true, reason: "Not for parcels over 30 kg" }, standard],
  },
  loading: { status: "loading" },
  "one option": { options: [standard] },
  none: { options: [], empty: <Link href="#shops">Find a shop near you</Link> },
};

export default function ShippingOptionsVariant({
  state,
  ...props
}: CombinationOf<typeof shippingOptions>) {
  return (
    <ShippingOptions
      {...props}
      {...states[state]}
      className="w-80 max-w-full"
      currency="EUR"
      locale="en-IE"
      timeZone="Europe/Vienna"
    />
  );
}
