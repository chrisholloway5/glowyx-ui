"use client";

import { DeliveryReturns } from "@/components/delivery-returns/delivery-returns";
import type { CountryCode } from "@/content/shop";
import { useTill } from "./till";

/** Delivery and returns. It begins with the visitor's own country, and another one that is chosen here counts everywhere. */
export function DeliveryCosts() {
  const { country, setCountry } = useTill();
  return (
    <DeliveryReturns
      // Once the browser has told which one it is.
      key={country.code}
      headingLevel={1}
      defaultPlace={country.code}
      onPlaceChange={(id) => setCountry(id as CountryCode)}
    />
  );
}
