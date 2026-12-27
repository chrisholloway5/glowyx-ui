"use client";

import { AddressCheck } from "glowyx-ui";

export default function AddressCheckIncomplete() {
  return (
    <AddressCheck
      className="max-w-md"
      entered={{
        name: "Tom Okafor",
        line1: "48 Harbour Street",
        city: "Bristol",
        postalCode: "BS1 5TY",
        country: "GB",
      }}
      missing={["line2"]}
      from="GB"
    />
  );
}
