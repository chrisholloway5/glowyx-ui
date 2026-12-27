"use client";

import { OnDuty } from "glowyx-ui";
import { useState } from "react";

export default function OnDutyStandIn() {
  const [standing, setStanding] = useState(false);
  return (
    <OnDuty
      className="w-full max-w-sm"
      duty={{
        label: "Night desk",
        now: standing
          ? { id: "me", name: "Noor Haddad", standsInFor: "Ana Silva" }
          : { id: "ana", name: "Ana Silva" },
      }}
      self="me"
      onStandIn={standing ? undefined : () => setStanding(true)}
    />
  );
}
