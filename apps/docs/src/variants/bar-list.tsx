"use client";

import { BarList } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type barList from "../content/items/bar-list.ts";

const pages = [
  { name: "Home", value: 4210, before: 3760 },
  { name: "Pricing", value: 2380, before: 2590 },
  { name: "Contact", value: 320, before: 320 },
];

export default function BarListVariant({
  size,
  rows,
  share,
  compare,
}: CombinationOf<typeof barList>) {
  return (
    <BarList
      data={pages}
      size={size}
      share={share === "with"}
      compare={compare === "with"}
      {...(rows === "selectable" ? { defaultValue: "Pricing" } : {})}
      label="Top pages"
      locale="en-US"
      className="w-72"
    />
  );
}
