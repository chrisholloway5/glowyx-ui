"use client";

import { WishlistButton } from "glowyx-ui";

export default function WishlistButtonWhenSavingFails() {
  return (
    <WishlistButton
      variant="outline"
      shape="label"
      itemName="Linen shirt"
      onSavedChange={async () => {
        // Stands in for a request to your server that gets no answer.
        await new Promise((resolve) => setTimeout(resolve, 800));
        throw new Error("The server can't be reached.");
      }}
    />
  );
}
