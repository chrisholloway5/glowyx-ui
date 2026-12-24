"use client";

import { AddressCheck } from "glowyx-ui";

export default function AddressCheckUnknown() {
  return (
    <AddressCheck
      className="max-w-md"
      entered={{
        name: "Lena Brandt",
        line1: "Am Neuen Hafen 7",
        postalCode: "28217",
        city: "Bremen",
        country: "DE",
      }}
      from="DE"
      onEdit={() => {}}
    />
  );
}
