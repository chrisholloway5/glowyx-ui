"use client";

import { PendingValue } from "glowyx-ui";
import { useState } from "react";

export default function PendingValueCancel() {
  const [pending, setPending] = useState<string | null>("Ben Okoro");
  return (
    <PendingValue
      layout="stack"
      value="Mara Holt"
      pending={pending}
      by="Mara Holt"
      reason="Parental leave"
      onWithdraw={async () => setPending(null)}
    />
  );
}
