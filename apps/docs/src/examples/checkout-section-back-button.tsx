"use client";

import {
  Checkout,
  CheckoutSection,
  CheckoutSectionContent,
  CheckoutSectionContinue,
  CheckoutSectionSummary,
  CheckoutSectionTitle,
} from "glowyx-ui";
import { useState, useSyncExternalStore } from "react";

const steps = [
  { id: "basket", title: "Basket", entered: "2 items" },
  { id: "delivery", title: "Delivery", entered: "Collected in the shop" },
  { id: "payment", title: "Payment", entered: "Paid in the shop" },
];

function onHashChange(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

export default function CheckoutSectionBackButton() {
  const [completed, setCompleted] = useState<string[]>([]);
  // With a router, this is its path, and onValueChange goes to another one.
  const hash = useSyncExternalStore(
    onHashChange,
    () => window.location.hash,
    () => "",
  );
  const first = steps.find(({ id }) => !completed.includes(id))?.id ?? null;
  const asked = steps.find(({ id }) => hash === `#step-${id}`)?.id;
  // An address can be typed or kept: nobody gets to a step whose turn hasn't come.
  const step = asked && (completed.includes(asked) || asked === first) ? asked : first;
  return (
    <Checkout
      className="w-full max-w-lg"
      value={hash === "#step-done" ? null : step}
      onValueChange={(next) => {
        window.location.hash = `step-${next ?? "done"}`;
      }}
      completed={completed}
      onCompletedChange={setCompleted}
    >
      {steps.map(({ id, title, entered }) => (
        <CheckoutSection key={id} value={id}>
          <CheckoutSectionTitle>{title}</CheckoutSectionTitle>
          <CheckoutSectionSummary>{entered}</CheckoutSectionSummary>
          <CheckoutSectionContent>
            <p className="text-muted-foreground text-sm">{entered}</p>
            <CheckoutSectionContinue />
          </CheckoutSectionContent>
        </CheckoutSection>
      ))}
    </Checkout>
  );
}
