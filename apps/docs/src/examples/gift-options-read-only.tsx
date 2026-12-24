"use client";

import { GiftOptions } from "glowyx-ui";

export default function GiftOptionsReadOnly() {
  return (
    <GiftOptions
      readOnly
      value={{
        gift: true,
        hidePrices: true,
        wrap: "cloth",
        to: "Mum",
        from: "Ada and Sam",
        message: "Happy birthday!\nThe lamp is for the reading corner.",
      }}
      wraps={[{ id: "cloth", label: "Linen cloth" }]}
      onEdit={() => {}}
      className="max-w-md"
    />
  );
}
