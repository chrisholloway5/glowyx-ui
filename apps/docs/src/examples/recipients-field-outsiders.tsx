"use client";

import { RecipientsField } from "glowyx-ui";

export default function RecipientsFieldOutsiders() {
  return (
    <RecipientsField
      className="w-full max-w-lg"
      inside={["example.com"]}
      defaultValue={{
        to: [{ name: "Ana Silva", address: "ana@example.com" }],
        cc: [{ name: "Kim Larsen", address: "kim@other.org" }, { address: "lee@partner.net" }],
      }}
    />
  );
}
