"use client";

import { AddressCheck } from "glowyx-ui";

export default function AddressCheckBasic() {
  return (
    <AddressCheck
      className="max-w-xl"
      entered={{
        name: "Femke de Vries",
        line1: "Prinsengracht 263",
        postalCode: "1001 GV",
        city: "Amsterdam",
        country: "NL",
      }}
      suggested={{
        line1: "Prinsengracht 263",
        postalCode: "1016 GV",
        city: "Amsterdam",
        country: "NL",
      }}
      from="NL"
      onEdit={() => {}}
    />
  );
}
