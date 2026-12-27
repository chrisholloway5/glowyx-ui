"use client";

import { RecipientsField } from "glowyx-ui";

export default function RecipientsFieldBasic() {
  return (
    <RecipientsField
      className="w-full max-w-lg"
      defaultValue={{ to: [{ name: "Ana Silva", address: "ana@example.com" }] }}
    />
  );
}
