import { WishlistButton, WishlistMenu, type WishlistMenuProps } from "glowyx-ui";
import { useState } from "react";

const start = [
  { id: "kitchen", name: "Kitchen", has: false, count: 4 },
  { id: "gifts", name: "Gifts for Ida", has: false, count: 1 },
];

export function Menu() {
  const [lists, setLists] = useState<WishlistMenuProps["lists"]>(start);
  return (
    <div style={{ padding: 80 }}>
      <WishlistMenu
        variant="outline"
        itemName="Enamel pot"
        lists={lists}
        onListChange={(id, has) =>
          setLists((now) => now.map((list) => (list.id === id ? { ...list, has } : list)))
        }
      />
      <button type="button">After</button>
    </div>
  );
}

/** A card whose link lies over all of it, with the heart above the link. */
export function InCard() {
  return (
    <div style={{ position: "relative", width: 240, height: 200, overflow: "hidden" }}>
      <a href="#followed" style={{ position: "absolute", inset: 0 }}>
        Linen shirt
      </a>
      <WishlistButton
        itemName="Linen shirt"
        variant="overlay"
        style={{ position: "absolute", top: 8, right: 8 }}
      />
    </div>
  );
}

export function Failing() {
  return (
    <div style={{ width: 200, height: 60, overflow: "hidden" }}>
      <WishlistButton
        itemName="Linen shirt"
        shape="label"
        onSavedChange={() => Promise.reject(new Error("offline"))}
      />
    </div>
  );
}
