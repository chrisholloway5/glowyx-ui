"use client";

import { Button, LinkGuard, useLinkGuard } from "glowyx-ui";
import { useState } from "react";

function Sources() {
  const { open } = useLinkGuard();

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => open("https://museum.example/hours")}>
        Opening hours
      </Button>
      <Button variant="outline" onClick={() => open("https://museum.example/tickets")}>
        Tickets
      </Button>
    </div>
  );
}

export default function LinkGuardTrusted() {
  // Keep it with the account, so that people decide only once.
  const [trusted, setTrusted] = useState<string[]>([]);

  return (
    <LinkGuard
      trusted={trusted}
      onTrust={(host) => setTrusted((all) => [...all, host])}
      className="flex flex-col items-center gap-3"
    >
      <Sources />
      <p className="text-muted-foreground text-sm">
        {trusted.length > 0
          ? `Opens without asking: ${trusted.join(", ")}`
          : "Every site is asked about."}
      </p>
    </LinkGuard>
  );
}
