"use client";

import { TwoPersonRelease } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/two-person-release.ts";

export default function TwoPersonReleaseVariant(props: CombinationOf<typeof entry>) {
  return (
    <div className="w-80 max-w-full">
      <TwoPersonRelease
        {...props}
        locale="en-US"
        self="ben"
        onRelease={() => {}}
        onRefuse={() => {}}
        change={{
          id: "price",
          title: "Raise the price",
          maker: { id: "mara", name: "Mara Holt" },
          at: "2026-05-02T09:12:00Z",
          fields: [{ name: "price", label: "Price", before: "€320", after: "€345" }],
        }}
      />
    </div>
  );
}
