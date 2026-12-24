"use client";

import { WishlistMenu, type WishlistMenuProps } from "glowyx-ui";
import { useState } from "react";

export default function WishlistButtonSeveralLists() {
  const [lists, setLists] = useState<WishlistMenuProps["lists"]>([
    { id: "kitchen", name: "Kitchen", has: false, count: 4 },
    { id: "summer", name: "Summer house", has: false, count: 11 },
    { id: "gifts", name: "Gifts for Ida", has: false, count: 1 },
  ]);

  return (
    <WishlistMenu
      variant="outline"
      itemName="Enamel pot"
      lists={lists}
      defaultList="kitchen"
      onListChange={(id, has) =>
        setLists((now) =>
          now.map((list) =>
            list.id === id
              ? { ...list, has, count: (list.count ?? 0) + Number(has) - Number(list.has) }
              : list,
          ),
        )
      }
      onCreate={async (name) => {
        // Your server makes the list and gives it an id.
        const list = { id: crypto.randomUUID(), name, has: false, count: 0 };
        setLists((now) => [...now, list]);
        return list;
      }}
    />
  );
}
