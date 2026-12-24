"use client";

import {
  SetupChecklist,
  SetupChecklistAction,
  SetupChecklistContent,
  SetupChecklistHeader,
  SetupChecklistItem,
} from "glowyx-ui";

export default function SetupChecklistFloating() {
  return (
    // Leave out this box and `strategy`, and it stands in the corner of the window.
    <div className="relative h-80 w-full max-w-2xl rounded-lg border border-border border-dashed">
      <SetupChecklist
        variant="floating"
        strategy="absolute"
        size="sm"
        value={["shop", "product"]}
        closable
        restoreHint="You find the steps again under Help."
      >
        <SetupChecklistHeader>Open your shop</SetupChecklistHeader>
        <SetupChecklistItem id="shop" title="Name your shop" />
        <SetupChecklistItem id="product" title="Add a product" />
        <SetupChecklistItem id="shipping" title="Say where you ship to">
          <SetupChecklistContent>
            <p>Customers see the price of shipping before they pay.</p>
            <SetupChecklistAction href="#shipping">Set up shipping</SetupChecklistAction>
          </SetupChecklistContent>
        </SetupChecklistItem>
        <SetupChecklistItem id="payment" title="Choose how to get paid">
          <SetupChecklistContent>
            <p>Cards, bank transfer or on delivery.</p>
            <SetupChecklistAction href="#payment">Set up payments</SetupChecklistAction>
          </SetupChecklistContent>
        </SetupChecklistItem>
      </SetupChecklist>
    </div>
  );
}
