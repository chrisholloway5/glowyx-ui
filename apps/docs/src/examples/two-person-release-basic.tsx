"use client";

import { TwoPersonRelease } from "glowyx-ui";

export default function TwoPersonReleaseBasic() {
  return (
    <TwoPersonRelease
      className="max-w-lg"
      locale="en-US"
      self="ben"
      change={{
        id: "price-42",
        title: "Raise the price of the desk",
        maker: { id: "mara", name: "Mara Holt" },
        at: "2026-05-02T09:12:00Z",
        reason: "The supplier's price went up.",
        fields: [
          { name: "price", label: "Price", before: "€320", after: "€345" },
          { name: "from", label: "Valid from", before: null, after: "1 June" },
        ],
      }}
      onRelease={() => new Promise((done) => setTimeout(done, 800))}
      onRefuse={() => Promise.resolve()}
    />
  );
}
