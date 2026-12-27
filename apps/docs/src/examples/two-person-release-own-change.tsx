"use client";

import { TwoPersonRelease } from "glowyx-ui";

export default function TwoPersonReleaseOwnChange() {
  return (
    <TwoPersonRelease
      className="max-w-lg"
      locale="en-US"
      self="mara"
      change={{
        id: "bank-7",
        title: "Change the bank account of Harel & Sons",
        maker: { id: "mara", name: "Mara Holt" },
        at: "2026-05-02T09:12:00Z",
        expiresAt: "2099-01-01T00:00:00Z",
        fields: [
          {
            name: "iban",
            label: "IBAN",
            before: "DE89 3704 0044 0532 0130 00",
            after: "DE02 1203 0000 0000 2020 51",
          },
        ],
      }}
      onWithdraw={() => Promise.resolve()}
    />
  );
}
