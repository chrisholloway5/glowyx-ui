"use client";

import { CustomerCard, CustomerCardSection } from "glowyx-ui";
import { useState } from "react";

export default function CustomerCardLoading() {
  const [status, setStatus] = useState<"error" | "loading" | "ready">("error");
  return (
    <CustomerCard name="Ben Ode" detail="Harbour Books · Free plan since 2025" locale="en-US">
      <CustomerCardSection title="Last orders" status="loading" />
      <CustomerCardSection
        title="Open cases"
        count={1}
        status={status}
        onRetry={async () => {
          setStatus("loading");
          await new Promise((done) => setTimeout(done, 800));
          setStatus("ready");
        }}
      >
        <p>The shelf arrived without screws</p>
      </CustomerCardSection>
      <CustomerCardSection title="Notes" emptyText="No notes yet" />
    </CustomerCard>
  );
}
